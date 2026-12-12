// Measurements use CSS pixels. Ray queries count opaque surfaces, independently of the DOM.
import * as T from "three";
import { requireThat as check } from "./look.mjs";

export function project(camera, point) {
  const p = point.clone().project(camera);
  return {
    x: ((1 + p.x) * innerWidth) / 2,
    y: ((1 - p.y) * innerHeight) / 2,
    inFrame: Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1,
  };
}
export function surfaces() {
  return Array.from(document.querySelectorAll("[data-hud-surface]"))
    .filter((el) => el.getClientRects().length)
    .map((el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return {
        label: el.getAttribute("aria-label") || el.textContent.trim(),
        left,
        top,
        right,
        bottom,
      };
    });
}
export function covered(hud, { x, y }) {
  return hud
    .filter((h) => h.left <= x && h.right >= x && h.top <= y && h.bottom >= y)
    .map((h) => h.label);
}
export function extent(object, camera, index) {
  const mat = new T.Matrix4();
  if (index !== undefined) object.getMatrixAt(index, mat);
  mat.premultiply(object.matrixWorld);
  const p = new T.Vector3(),
    bounds = new T.Box2();
  for (let i = 0; i < object.geometry.attributes.position.count; i++) {
    object.getVertexPosition(i, p).applyMatrix4(mat);
    const { x, y } = project(camera, p);
    bounds.expandByPoint(new T.Vector2(x, y));
  }
  const { min, max } = bounds;
  return {
    left: min.x,
    right: max.x,
    top: min.y,
    bottom: max.y,
    inside: min.x >= 0 && max.x < innerWidth && min.y >= 0 && max.y < innerHeight,
  };
}
export function landmarks(world, sim, trial, hud, route, tick) {
  const { camera } = world;
  const at = (x, y, z) => {
    const p = project(camera, new T.Vector3(x, y, z));
    return { ...p, hud: covered(hud, p) };
  };
  const supports = {
    hedge: [4, 5, 6],
    west: [4, 5, 6],
    summit: [3],
    coins: [1],
    timber: [19, 20],
    miss: [15, 19, 20],
  }[route];
  const top = {};
  for (const i of supports) {
    const { min, max } = sim.solids[i];
    top[i] = [
      [min[0], min[2]],
      [max[0], min[2]],
      [max[0], max[2]],
      [min[0], max[2]],
    ].map(([x, z]) => at(x, max[1], z));
  }
  const roots = trial.bases.map(({ anchor: a, outline }) => ({
    point: at(a.x, a.y, a.z),
    ring: outline.map(([x, z]) => at(x, a.y, z)),
  }));
  const stripe = world.levelRoot.children.filter((o) => o.name === "practice-marker-stripe");
  check(
    stripe.length === 4 &&
      stripe[1].position.z === 9.84 &&
      stripe[1].geometry.parameters.depth === 0.12,
    "Stripe spacing",
  );
  const pick = (s) => ({ id: s.id, got: s.got, anchor: at(s.x, s.y, s.z) });
  const coins = sim.coins.filter((c) => ["m1", "m2", "m10", "m11"].includes(c.id)).map(pick);
  const stars = sim.stars.map((s, i) => ({
    ...pick(s),
    active: world.starMeshes[i].visible,
    ring: world.starRings[i].visible,
  }));
  const landing = world.landingAnchor();
  const points = {
    top,
    roots,
    stars,
    coins,
    landing: landing ? at(...landing.point) : null,
    stripe: stripe.map((o) => at(...o.position.toArray())),
    launchEdge: [at(13.8, 2.25, 9.9), at(16.8, 2.25, 9.9)],
    launchStripe: [at(14.45, 2.265, 9.84), at(16.15, 2.265, 9.84)],
  };
  if (route === "timber" || route === "miss") {
    const h = route === "miss" && tick >= 586 ? 0 : 2.25;
    points.destination =
      h === 0 ? at(15.95414715691264, h, 8.221) : at(16.001022465938412, h, 7.147276081107699);
  }
  return points;
}

export function targetPatch(sim, route, tick) {
  if (route === "coins") return [1];
  if (route === "summit") return [3];
  if (route === "hedge" || route === "west") {
    if (tick < 1333) return [5];
    if (tick < 1463) return [6];
    if (tick < 1617) return [5];
    if (tick < 1795) return [4];
    return [0, 8, 12, 4.5, 9];
  }
  if (route === "miss" && tick >= 586) return [15, 13.8, 16.8, 7.9, 9.9];
  if (tick === 420) return [17];
  if (tick === 466) return [18];
  if (tick < 566) return [19];
  return [20];
}
export function footprint(world, sim, trial, hud, route, tick) {
  const target = targetPatch(sim, route, tick);
  const { min, max } = sim.solids[target[0]];
  const [index, x0 = min[0], x1 = max[0], z0 = min[2], z1 = max[2]] = target;
  const { camera, scene } = world,
    ray = new T.Raycaster(),
    meshes = [];
  scene.traverseVisible((o) => {
    if (o.isMesh && (Array.isArray(o.material) || (!o.material.transparent && o.material.visible)))
      meshes.push(o);
  });
  const out = {
    index,
    limits: [x0, x1, z0, z1],
    samples: 0,
    inFrame: 0,
    visible: 0,
    beforeHud: 0,
    hud: 0,
    blocked: {},
    grid: [],
  };
  const foliage = new Set([...trial.instances.values()].map((p) => p.batch));
  for (let j = 0; j < 7; j++) {
    let row = "";
    for (let i = 0; i < 11; i++) {
      const point = new T.Vector3(
        x0 + ((i + 0.5) * (x1 - x0)) / 11,
        max[1],
        z0 + ((j + 0.5) * (z1 - z0)) / 7,
      );
      const p = project(camera, point);
      out.samples++;
      if (!p.inFrame) {
        row += "-";
        continue;
      }
      out.inFrame++;
      const underHud = covered(hud, p).length > 0;
      const d = point.clone().sub(camera.position);
      ray.set(camera.position, d.clone().normalize());
      ray.far = d.length() + 0.001;
      const hit = ray.intersectObjects(meshes, false)[0];
      const clear = hit && hit.point.distanceTo(point) < 0.001;
      if (clear) out.beforeHud++;
      if (underHud) {
        out.hud++;
        row += "H";
        continue;
      }
      if (clear) {
        out.visible++;
        row += ".";
        continue;
      }
      const o = hit?.object;
      const by = !o
        ? "noHit"
        : trial.extra.includes(o)
          ? "heldTree"
          : foliage.has(o)
            ? "foliage"
            : world.hero.getObjectById(o.id)
              ? "Pip"
              : o === world.coins || o === world.reds
                ? "coin"
                : o.name === "practice-marker-stripe"
                  ? "stripe"
                  : world.enemyRoots.some((r) => r.getObjectById(o.id))
                    ? "actor"
                    : o.geometry.type;
      out.blocked[by] = (out.blocked[by] ?? 0) + 1;
      row +=
        { heldTree: "T", foliage: "F", Pip: "P", coin: "C", stripe: "S", actor: "A" }[by] ?? "x";
    }
    out.grid.push(row);
  }
  return out;
}

// Match the Arrival study's 25 x 25 rays. The nearest opaque hit determines
// the obstruction. Count the cap ornament separately by the accepted face ranges.
// Only sample color on rays that clear the two competing shapes.
export function pickup(world, art, trial, hud, index, measurePaint) {
  const { coins, camera, renderer } = world;
  const bounds = extent(coins, camera, index),
    hero = extent(art.pip, camera);
  const ray = new T.Raycaster(),
    side = 25;
  const result = {
    id: "m" + (index + 1),
    bounds,
    side,
    hits: 0,
    post: 0,
    pom: 0,
    body: 0,
    ring: 0,
    clear: 0,
    hud: 0,
  };
  const gl = renderer.getContext(),
    w = gl.drawingBufferWidth,
    h = gl.drawingBufferHeight;
  const x0 = Math.max(0, Math.floor((bounds.left * w) / innerWidth)),
    y0 = Math.max(0, Math.floor((1 - bounds.bottom / innerHeight) * h));
  const width = Math.min(w, Math.ceil((bounds.right * w) / innerWidth)) - x0,
    height = Math.min(h, Math.ceil((1 - bounds.top / innerHeight) * h)) - y0;
  const data = measurePaint && width > 0 && height > 0 ? new Uint8Array(width * height * 4) : null;
  if (data) gl.readPixels(x0, y0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
  const values = [];
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const x = bounds.left + ((i + 0.5) * (bounds.right - bounds.left)) / side;
      const y = bounds.top + ((j + 0.5) * (bounds.bottom - bounds.top)) / side;
      ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
      ray.far = Infinity;
      const hit = ray.intersectObject(coins, false).find((s) => s.instanceId === index);
      if (!hit) continue;
      result.hits++;
      if (covered(hud, { x, y }).length) result.hud++;
      ray.far = hit.distance;
      const maybePip = x >= hero.left && x <= hero.right && y >= hero.top && y <= hero.bottom;
      const block = ray.intersectObjects(
        maybePip ? [...trial.pieces, art.pip] : trial.pieces,
        false,
      )[0];
      if (!block) {
        result.clear++;
        if (ray.intersectObject(world.starRings[2], false).length) {
          result.ring++;
          continue;
        }
        if (data) {
          const col = Math.floor((x * w) / innerWidth) - x0,
            line = Math.floor((1 - y / innerHeight) * h) - y0;
          if (col >= 0 && col < width && line >= 0 && line < height) {
            const k = (line * width + col) * 4;
            values.push(Math.round(0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]));
          }
        }
      } else if (block.object !== art.pip) result.post++;
      else if (block.faceIndex >= trial.pom.start && block.faceIndex < trial.pom.end) result.pom++;
      else result.body++;
    }
  check(
    result.hits > 0 && result.clear + result.pom + result.body + result.post === result.hits,
    "Coin rays",
  );
  values.sort((a, b) => a - b);
  if (values.length)
    result.luma = {
      samples: values.length,
      p05: values[Math.floor(0.05 * values.length)],
      p95: values[Math.floor(0.95 * values.length)],
    };
  return result;
}

// Actual landing marker contribution to the drawing buffer. The diagnostic
// render is never saved as a game view. Repaint and verify before the HUD capture.
export function markerPixels(world, sim, hud) {
  const gl = world.renderer.getContext(),
    w = gl.drawingBufferWidth,
    h = gl.drawingBufferHeight;
  const bounds = extent(world.blob, world.camera);
  const x = Math.max(0, Math.floor((bounds.left * w) / innerWidth) - 1),
    y = Math.max(0, Math.floor((1 - bounds.bottom / innerHeight) * h) - 1);
  const width = Math.min(w, Math.ceil((bounds.right * w) / innerWidth) + 1) - x,
    height = Math.min(h, Math.ceil((1 - bounds.top / innerHeight) * h) + 1) - y;
  const result = { bounds, pixels: 0, outsideHud: 0 };
  if (width <= 0 || height <= 0) return result;
  const read = () => {
    const bytes = new Uint8Array(width * height * 4);
    gl.readPixels(x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    check(gl.getError() === gl.NO_ERROR, "Landing marker read");
    return bytes;
  };
  const withDisc = read();
  check(world.blob.visible, "Marker disabled");
  let without;
  try {
    world.blob.visible = false;
    world.render(sim);
    without = read();
  } finally {
    world.blob.visible = true;
    world.render(sim);
  }
  const restored = read();
  for (let i = 0; i < withDisc.length; i += 4) {
    let changed = false;
    for (let c = 0; c < 3; c++) {
      if (withDisc[i + c] !== restored[i + c]) throw Error("Marker diagnostic changed color");
      if (withDisc[i + c] !== without[i + c]) changed = true;
    }
    if (!changed) continue;
    result.pixels++;
    const p = {
      x: ((x + ((i / 4) % width) + 0.5) * innerWidth) / w,
      y: (1 - (y + Math.floor(i / 4 / width) + 0.5) / h) * innerHeight,
    };
    if (!covered(hud, p).length) result.outsideHud++;
  }
  return result;
}
