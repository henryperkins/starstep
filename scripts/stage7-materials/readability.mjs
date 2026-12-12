// Screen measurements and diagnostic art layers. The production camera is read only.
import * as T from "three";
import { check } from "./protocol.mjs";
import { freeze } from "./pinned.mjs";

const colors = {
  pip: 0xff3355,
  meadow: 0x77ff33,
  sod: 0x41b934,
  bank: 0xf35e20,
  timber: 0xffd21c,
  grain: 0xe29454,
  limestone: 0x208aff,
  tablet: 0x8b47db,
};
export function sheet(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true });
}
export function readFrame(canvas) {
  const { width: w, height: h } = canvas;
  const g = sheet(w, h);
  g.drawImage(canvas, 0, 0);
  const raw = g.getImageData(0, 0, w, h),
    pixels = raw.data;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i++) {
    const j = 4 * i;
    const value = Math.round(0.2126 * pixels[j] + 0.7152 * pixels[j + 1] + 0.0722 * pixels[j + 2]);
    gray[i] = pixels[j] = pixels[j + 1] = pixels[j + 2] = value;
  }
  g.putImageData(raw, 0, 0);
  return { gray, grayUrl: g.canvas.toDataURL() };
}

// The mask is a separate unlit ID render after both color frames. Opaque scene
// geometry still occludes the subjects. Transparent effects are excluded.
export function mask(world, sim) {
  const swapped = [],
    materials = new Map(),
    canvas = world.renderer.domElement;
  function replace(m) {
    const role = m.userData.study?.role ?? "background",
      key = [role, m.side, m.depthWrite, m.depthTest, m.transparent].join("/");
    if (!materials.has(key)) {
      const flat = new T.MeshBasicMaterial({
        color: colors[role] ?? 0,
        side: m.side,
        depthWrite: m.depthWrite,
        depthTest: m.depthTest,
        fog: false,
        toneMapped: false,
      });
      flat.visible = m.visible && !m.transparent;
      materials.set(key, flat);
    }
    return materials.get(key);
  }
  try {
    world.scene.traverseVisible((o) => {
      if (!o.isMesh) return;
      swapped.push([o, o.material]);
      o.material = Array.isArray(o.material) ? o.material.map(replace) : replace(o.material);
    });
    world.render(sim);
    const g = sheet(canvas.width, canvas.height);
    g.drawImage(canvas, 0, 0);
    const { data } = g.getImageData(0, 0, canvas.width, canvas.height);
    const labels = new Uint8Array(canvas.width * canvas.height);
    const keys = Object.keys(colors),
      lookup = new Map(Object.values(colors).map((c, i) => [c, i + 1]));
    for (let i = 0; i < labels.length; i++) {
      const j = i * 4;
      labels[i] = lookup.get((data[j] << 16) | (data[j + 1] << 8) | data[j + 2]) ?? 0;
    }
    check(labels.includes(1), "Pip fully obscured");
    return { image: g.canvas.toDataURL(), labels, keys, colors };
  } finally {
    for (const [o, m] of swapped) o.material = m;
    for (const m of materials.values()) m.dispose();
  }
}
function hist() {
  const bins = new Uint32Array(256);
  let n = 0,
    s = 0;
  function pct(p) {
    let r = Math.ceil(p * n);
    for (let k = 0; k < 256; k++) {
      r -= bins[k];
      if (r <= 0) return k;
    }
    return 255;
  }
  return {
    add(i) {
      s += i;
      n++;
      bins[i]++;
    },
    stats() {
      return n ? { n, mean: s / n, p05: pct(0.05), p50: pct(0.5), p95: pct(0.95) } : null;
    },
  };
}
export function compare(a, b, mask, w) {
  const { labels, keys } = mask;
  const roles = [null, ...keys.map(() => ({ A: hist(), B: hist(), absolute: hist() }))];
  const boundary = { A: hist(), B: hist() };
  const landing = { A: hist(), B: hist() };
  const stride = Math.max(2, Math.round(w * 0.003));
  let top = Infinity,
    bottom = -1,
    left = w,
    right = -1,
    total = 0;
  for (let i = 0; i < labels.length; i++) {
    const id = labels[i];
    if (!id) continue;
    const r = roles[id];
    total++;
    r.A.add(a[i]);
    r.B.add(b[i]);
    r.absolute.add(Math.abs(a[i] - b[i]));
    const x = i % w,
      y = Math.floor(i / w);
    if (id === 1) {
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
      for (const direction of [-1, 1, -w, w]) {
        if (Math.abs(direction) === 1 && (x < stride || x + stride >= w)) continue;
        if (
          labels[i + direction] === 1 ||
          labels[i + direction * stride] === 1 ||
          labels[i - direction] !== 1
        )
          continue;
        const k = i + direction * stride;
        if (k < 0 || k >= labels.length) continue;
        boundary.A.add(Math.abs(a[i] - a[k]));
        boundary.B.add(Math.abs(b[i] - b[k]));
      }
    }
    // Pair neighboring pixels across the visible sod/soil seam.
    if (id === 3 && labels[i + w] !== 3 && labels[i + w * stride] === 4) {
      landing.A.add(Math.abs(a[i] - a[i + w * stride]));
      landing.B.add(Math.abs(b[i] - b[i + w * stride]));
    }
  }
  const pair = (h) => ({ A: h.A.stats(), B: h.B.stats() });
  return {
    pixels: total,
    heroRect: [left, top, right + 1, bottom + 1],
    stride,
    edge: pair(boundary),
    soil: pair(landing),
    byRole: Object.fromEntries(
      keys.flatMap((k, i) => {
        const r = roles[i + 1];
        return r.A.stats() ? [[k, { ...pair(r), absolute: r.absolute.stats() }]] : [];
      }),
    ),
  };
}
export function wire(world, sim) {
  const { camera, renderer } = world,
    { width: w, height: h } = renderer.domElement;
  const c = sheet(w, h),
    px = Math.max(1, Math.min(w, h) / 620);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function line(a, b, color, dash = false) {
    let p = a.clone().applyMatrix4(camera.matrixWorldInverse),
      q = b.clone().applyMatrix4(camera.matrixWorldInverse);
    const plane = -camera.near - 0.0001;
    if (p.z > plane && q.z > plane) return;
    if (p.z > plane) p.lerp(q, (plane - p.z) / (q.z - p.z));
    if (q.z > plane) q.lerp(p, (plane - q.z) / (p.z - q.z));
    p.applyMatrix4(camera.projectionMatrix);
    q.applyMatrix4(camera.projectionMatrix);
    c.beginPath();
    c.moveTo(((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2);
    c.lineTo(((1 + q.x) * w) / 2, ((1 - q.y) * h) / 2);
    c.setLineDash(dash ? [4 * px, 5 * px] : []);
    c.lineWidth = (dash ? 2.4 : 3.5) * px;
    c.strokeStyle = "#132639af";
    c.stroke();
    c.lineWidth = (dash ? 1 : 1.55) * px;
    c.strokeStyle = color;
    c.stroke();
  }
  function box(min, max, color) {
    const [x, y, z] = min,
      [a, b, d] = max;
    const lower = [V(x, y, z), V(x, y, d), V(a, y, d), V(a, y, z)];
    const upper = lower.map((v) => v.clone().setY(b));
    for (let k = 0; k < 4; k++) {
      line(lower[k], lower[(k + 1) % 4], color, true);
      line(lower[k], upper[k], color, true);
      line(upper[k], upper[(k + 1) % 4], color);
    }
  }
  const ids = sim.level.id === "keep" ? [0, 1] : [0, 1, 7];
  for (const i of ids) box(sim.solids[i].min, sim.solids[i].max, "#54ffff");
  const { x, y, z } = sim.player.pos,
    { halfX: dx, halfY: dy } = freeze.movement,
    dz = dx;
  check([dx, dy, dz].every(Number.isFinite), "Body half extents");
  box([x - dx, y - dy, z - dz], [x + dx, y + dy, z + dz], "#ffafdc");
  const { point, surfaceY } = world.landingAnchor();
  for (const d of [0, 1])
    line(
      V(point[0] - 0.24 * d, surfaceY, point[2] - 0.24 * (1 - d)),
      V(point[0] + 0.24 * d, surfaceY, point[2] + 0.24 * (1 - d)),
      "#fff78e",
    );
  return c.canvas.toDataURL();
}
