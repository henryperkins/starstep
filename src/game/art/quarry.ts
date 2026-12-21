import * as T from "three";
import { seedStream } from "@/game/presentation";
import { paint } from "@/game/art/skykeep-paint";

export type StoneType = "clouds" | "ember";
const tile = 128;

// One small sheet per course. Four upper faces, three side cuts and
// a white cell for thin seams, the neutral brass and very narrow ends.
// The grain is painted at construction and minified by the renderer.
export function quarry(style: StoneType) {
  const sky = style === "clouds";
  const rand = seedStream(sky ? 0x403184 : 0x1f917);
  return paint(4 * tile, 2 * tile, c => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, tile * 4, tile * 2);
    for (let i = 0; i < 7; i++) {
      c.save();
      c.translate((i % 4) * tile, i < 4 ? 0 : tile);
      c.beginPath();
      c.rect(0, 0, tile, tile);
      c.clip();
      const face = i < 4;
      const stain = sky ? "#65758a" : "#9d613c";
      const shadow = sky ? "#2c4269" : "#3d2641";
      const light = sky ? "#fffdf6" : "#ffefd4";
      const wash = c.createLinearGradient(37, 0, 91, tile);
      wash.addColorStop(0, face ? "#ffffff" : light);
      wash.addColorStop(0.4, face ? (sky ? "#f7fbfa" : "#fff9ef") : "#fdfbf2");
      wash.addColorStop(1, face ? (sky ? "#edebef" : "#f8eee7") : (sky ? "#c2c8df" : "#d4b5b5"));
      c.fillStyle = wash;
      c.fillRect(0, 0, tile, tile);
      // Each broad wash breaks into flattened pigment shapes, then
      // fine flecks. Keep the tread calmer than the cut slate.
      for (let n = 0; n < 175; n++) {
        const x = 158 * rand() - 15, y = 158 * rand() - 15;
        const rx = n < 75 ? 12 + rand() * 32 : 1.4 + rand() * 7;
        const ry = rx * (0.19 + 0.55 * rand()) * (face ? 1 : 0.45);
        c.fillStyle = n % 3 === 0 ? "#ffffff" : n % 5 === 2 ? shadow : stain;
        c.globalAlpha = (n % 3 === 0 ? 0.24 : 0.075) * (0.3 + 0.7 * rand()) * (face ? 0.78 : 1);
        c.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = j * Math.PI / 4, r = (0.72 + 0.28 * rand());
          c.lineTo(x + rx * r * Math.cos(a), y + ry * r * Math.sin(a) - rx * 0.15 * Math.cos(a));
        }
        c.closePath();
        c.fill();
      }
      for (let n = 0; n < 3; n++) {
        const y = rand() * 128;
        c.lineWidth = 0.8 + rand() * 2;
        c.strokeStyle = n === 1 ? "#fff" : stain;
        c.globalAlpha = n === 1 ? 0.45 : 0.094;
        c.beginPath();
        c.moveTo(-4, y);
        c.bezierCurveTo(63, y + 34 * rand() - 18, 87, y - 37 * rand(), 135, y - 9);
        c.stroke();
      }
      // Scuffed bevel and a few hand-cut nicks along each joint.
      for (let k = 0; k < 4; k++) {
        const bright = k === 0 || k === 1;
        c.fillStyle = bright ? "#ffffff" : shadow;
        c.globalAlpha = bright ? 0.74 : face ? 0.16 : 0.27;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(128, 0);
        for (let j = 12; j >= 0; --j) {
          c.lineTo(128 * j / 12, 2.5 + 2.3 * rand());
          if (rand() < 0.19) c.lineTo(128 * j / 12 - 4, 6 + 6 * rand());
        }
        c.fill();
        for (let j = 0; j < 20; j++) {
          c.globalAlpha = 0.055 + 0.12 * rand();
          c.fillRect(rand() * 128, rand() * rand() * 44, 1 + rand() * 2.6, 1.2 + rand() * 1.5);
        }
        c.translate(0, tile);
        c.rotate(-Math.PI / 2);
      }
      c.restore();
    }
  });
}

// The existing M3 stone builders emit six independent vertices per
// quad. Cut each UV island on that face without shifting a single corner.
export function chartStone(g: T.BufferGeometry, style: StoneType) {
  const attr = g.attributes.position;
  if (g.index || attr.count % 6 || g.hasAttribute("uv")) throw new Error("Expected uncharted M3 stone faces");
  const uv = new T.BufferAttribute(new Float32Array(attr.count * 2), 2);
  const rand = seedStream(style === "clouds" ? 3401 : 3141);
  for (let i = 0; i < attr.count; i += 6) {
    let x = Infinity, X = -Infinity, y = Infinity, Y = -Infinity, z = Infinity, Z = -Infinity;
    for (let j = i; j < i + 6; j++) {
      const a = attr.getX(j), b = attr.getY(j), c = attr.getZ(j);
      x = Math.min(x, a); X = Math.max(X, a);
      y = Math.min(y, b); Y = Math.max(Y, b);
      z = Math.min(z, c); Z = Math.max(Z, c);
    }
    const flat = Y - y < 0.0001, along = X - x > 0.0001;
    const width = along ? X - x : Z - z;
    const height = flat ? Z - z : Y - y;
    const detail = Math.min(width, height) > 0.201;
    const cell = !detail ? 7 : flat ? Math.floor(4 * rand()) : 4 + Math.floor(3 * rand());
    for (let j = i; j < i + 6; j++) {
      const a = detail ? (along ? attr.getX(j) - x : attr.getZ(j) - z) / width : 0.5;
      const b = detail ? (flat ? Z - attr.getZ(j) : attr.getY(j) - y) / height : 0.5;
      uv.setXY(j, (cell % 4 + 0.017 + 0.966 * a) / 4,
        (Number(cell < 4) + 0.017 + 0.966 * b) / 2);
    }
  }
  g.setAttribute("uv", uv);
}

// A focus change can swap a chart on the live island or wall, including
// its camera-cover material. Both sides keep their own original palette.
export function hewn(
  style: StoneType, supports: readonly T.Mesh[], texture: T.Texture = quarry(style),
) {
  const materials = new Set<T.MeshToonMaterial>();
  for (const support of supports) {
    const material = support.material;
    if (!(material instanceof T.MeshToonMaterial) || material.map || !material.color.equals(new T.Color()))
      throw new Error("Expected neutral stone underpaint in " + style);
    chartStone(support.geometry, style);
    materials.add(material);
  }
  const tone = style === "clouds" ? new T.Color(1.045, 1.08, 1.156) : new T.Color(1.14, 1.065, 1.027);
  let active = false;
  function show(on: boolean) {
    if (active === on) return;
    active = on;
    for (const m of materials) {
      m.map = on ? texture : null;
      if (on) m.color.copy(tone);
      else m.color.setHex(0xffffff);
      m.needsUpdate = true;
    }
  }
  return { show, dispose() { show(false); texture.dispose(); } };
}
