// The old field study is a control. These original studies reuse its geometry,
// painted sod, soil and tablet. All maps are sRGB and share the same dimensions.
import { paints as previous } from "../field-study/paint.mjs";
import * as THREE from "three";

function surface(seed) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d");
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function rect(color, x = 0, y = 0, w = 512, h = 512) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function draw(color, d, width = 0) {
    const p = new Path2D(d);
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke(p);
    } else {
      g.fillStyle = color;
      g.fill(p);
    }
  }
  function scatter(n, mark) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        put = mark(i);
      for (const dx of [0, x < 256 ? 512 : -512])
        for (const dy of [0, y < 256 ? 512 : -512]) {
          g.save();
          g.translate(x + dx, y + dy);
          put();
          g.restore();
        }
    }
  }
  function daubs(n, size, colors, ratio = 0.45) {
    scatter(n, () => {
      const angle = rnd() * 0.83 - 0.415,
        width = size * (0.18 + rnd()),
        height = width * ratio * (0.3 + rnd());
      const color = colors[Math.floor(rnd() * colors.length)];
      return () => {
        g.rotate(angle);
        g.scale(width, height);
        draw(
          color,
          "M-1 0 Q-.7 -.7 .04 -.63 L.77 -.44 L.34 -.24 L1 -.07 Q.4 .51 -.23 .46 L-.72 .3 L-.32 .23Z",
        );
      };
    });
  }
  return { canvas, g, rnd, rect, draw, scatter, daubs };
}

function meadow() {
  const { canvas, g, rnd, rect, draw, scatter, daubs } = surface(8325);
  rect("#729452");
  // Cloud-shaped washes wrap at the same coordinates as the brushwork.
  scatter(45, () => {
    const size = 40 + 100 * rnd(),
      gold = rnd() > 0.4;
    return () => {
      const wash = g.createRadialGradient(0, 0, 0, 0, 0, size);
      wash.addColorStop(0, gold ? "#d1cc5245" : "#18544755");
      wash.addColorStop(1, gold ? "#d1cc5200" : "#18544700");
      rect(wash, -size, -size, size * 2, size * 2);
    };
  });
  daubs(330, 29, ["#e2cc4817", "#416f381c", "#f1de5715", "#3b70501b"]);
  daubs(2400, 6, ["#eae38e2c", "#295b4a28", "#54884b2b", "#dbef6b27"], 0.68);
  daubs(8100, 1.7, ["#d7dd742c", "#2857362b", "#edd58530"], 0.9);
  // Small groups with an underpainted shadow. None protrude from the support.
  scatter(155, () => {
    const angle = rnd() * 6.28,
      k = 0.25 + rnd() * 0.6,
      bright = rnd() > 0.35;
    return () => {
      g.rotate(angle);
      g.scale(k, k);
      draw("#3555395c", "M-10 1Q-4 -3 8 0L5 3Q3 5 -10 1Z");
      draw("#416339b5", "M-4 2Q-3 -1 -10 -4Q-6 -5 -1 0L2 -7L3 -1L9 -5L5 2Z");
      draw(
        bright ? "#c7cf6b" : "#9eb559",
        "M-5 0L-11 -5Q-5 -5 -2 -1M-1 -1Q-1 -5 4 -10L2 -2M5 -2Q9 -6 12 -4L6 -1",
      );
    };
  });
  return canvas;
}

// Nonperiodic shifts inside each large face. Perimeter coordinates are still
// the same linear function of world x and z on both sides of every join.
export function meadowTop(geometry) {
  const p = geometry.attributes.position,
    positions = [],
    uv = [],
    colors = [];
  for (let i = 0; i < p.count; i += 6) {
    const box = new THREE.Box3();
    for (let j = i; j < i + 6; j++)
      box.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, j));
    const { min, max } = box;
    const nx = Math.max(1, Math.ceil((max.x - min.x) / 6)),
      nz = Math.max(1, Math.ceil((max.z - min.z) / 6));
    function point(a, b) {
      const x = min.x + ((max.x - min.x) * a) / nx,
        z = min.z + ((max.z - min.z) * b) / nz;
      const inner = a && b && a < nx && b < nz;
      const dx = inner ? 0.71 * Math.sin(x * 0.54 + z * 0.83) : 0;
      const dz = inner ? 0.94 * Math.cos(z * 0.42 - x * 0.97) : 0;
      const tone = inner ? 0.92 + 0.08 * Math.cos((x - z) * 0.55) : 1;
      positions.push(x, max.y, z);
      uv.push((x * 0.944 + z * 0.33 + dx) / 11.4, (x * 0.33 - z * 0.944 + dz) / 11.4);
      colors.push(tone, 0.36 + 0.64 * tone, 0.58 + 0.42 * tone);
    }
    for (let x = 0; x < nx; x++)
      for (let z = 0; z < nz; z++) {
        point(x, z);
        point(x, z + 1);
        point(x + 1, z);
        point(x + 1, z);
        point(x, z + 1);
        point(x + 1, z + 1);
      }
  }
  const result = new THREE.BufferGeometry();
  for (const [name, data, n] of [
    ["position", positions, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    result.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  result.computeVertexNormals();
  return result;
}

function timber() {
  const { canvas, g, rnd, draw, rect, daubs } = surface(137);
  const fills = ["#c79458", "#d4a269", "#c38a51", "#cea064"];
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(0, i * 128);
    g.beginPath();
    g.rect(0, 0, 512, 128);
    g.clip();
    rect(fills[i], 0, 0, 512, 128);
    const x = [127, 347, 225, 408][i],
      y = [43, 78, 64, 52][i];
    for (let j = 0; j < 54; j++) {
      const h = rnd() * 128,
        offset = (h > y ? 1 : -1) * Math.exp(-Math.abs(h - y) / 26) * 16;
      const line = h + 9 * rnd() - 4;
      draw(
        j % 3 ? "#6a351d30" : "#ffe3a058",
        `M0 ${h}Q${x - 66} ${line} ${x - 34} ${h + offset * 0.61}q32 ${offset} 68 0 Q${x + 88} ${line} 512 ${h}`,
        j % 7 === 0 ? 7 : 0.5 + 1.4 * rnd(),
      );
    }
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(x, y, 23 - k * 7, 6 - k * 2, i % 2 ? -0.07 : 0.05, 0, Math.PI * 2);
      g.strokeStyle = ["#8d4e2b80", "#e0ae6c", "#804731cb"][k];
      g.lineWidth = 2.6;
      g.stroke();
    }
    rect("#71432b", 0, 123, 512, 5);
    rect("#a26235", 0, 118, 512, 5);
    rect("#fde0a2", 0, 0, 512, 4);
    rect("#eab273", 0, 4, 512, 5);
    for (const sign of [1, -1]) {
      g.save();
      if (sign === -1) {
        g.translate(512, 0);
        g.scale(-1, 1);
      }
      rect("#8b552b", 0, 0, 4, 124);
      rect("#edbb77", 4, 5, 5, 113);
      const y = 32 + 57 * rnd();
      draw("#713e24ab", `M4 ${y} l32 -3 15 2 38 -2 -38 5 -16 -2 -31 5Z`);
      // Countersunk wooden pin with a worn lower edge, all in the paint.
      for (const [dy, r, color] of [
        [3, 11, "#f7c982"],
        [0, 11, "#804221"],
        [0, 8, "#af7240"],
        [-2, 6, "#cc8d50"],
      ]) {
        g.beginPath();
        g.arc(34, 63 + dy, r, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
      }
      draw("#834620", "M28 61l12 -4M30 65l10 -3", 1.2);
      g.restore();
    }
    g.restore();
  }
  daubs(680, 5, ["#fbe5a326", "#63371a19"], 0.34);
  return canvas;
}
function grain() {
  const { canvas, g, rect, daubs, draw } = surface(15);
  rect("#955832");
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(i * 128, 0);
    g.beginPath();
    g.rect(0, 0, 128, 512);
    g.clip();
    for (let k = 18; k > 0; k--) {
      g.beginPath();
      g.ellipse(i % 2 ? 95 : 26, 420, k * 11, k * 44, 0.035, 0, Math.PI * 2);
      g.fillStyle = ["#90542f", "#ac663e", "#b67647", "#a26339"][k % 4];
      g.fill();
    }
    rect("#67381f", 0, 0, 6, 512);
    rect("#e7af6a", 6, 0, 3, 512);
    rect("#da9851", 0, 0, 126, 23);
    draw("#60351794", `M${27 + i * 13} 512l-7 -111 18 -103 -9 116 4 98Z`);
    g.restore();
  }
  daubs(290, 8, ["#ffda9826", "#59371c21"]);
  return canvas;
}

function limestone() {
  const { canvas, draw, rect, daubs, scatter, g, rnd } = surface(841);
  rect("#e8ddc1");
  daubs(89, 57, ["#fefbf546", "#c6784b18", "#ac9d802c", "#ebc68039"], 0.85);
  daubs(530, 14, ["#faf2df97", "#ac9d8045", "#fbdd9c41", "#a986703d"]);
  daubs(1550, 2.9, ["#f8f5ecbb", "#73533949"], 0.95);
  scatter(42, () => {
    const k = 0.35 + rnd(),
      angle = rnd() * 2.2;
    return () => {
      g.rotate(angle);
      g.scale(k, k);
      draw("#b292736e", "M-8 0l5 -4 9 2 -7 2 -2 5Z");
      draw("#fff1d9", "M-4 4l3 -5 8 -2 -6 3 -3 4Z");
    };
  });
  return canvas;
}
export const revised = { ...previous, meadow, timber, grain, limestone };

// Optional visibility study. Retain the source coin's instances and transform.
// A stamped face and inward rim distinguish it from the higher reward ring.
export function coinFace() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const g = tile.getContext("2d");
  g.fillStyle = "#996028";
  g.fillRect(0, 0, 128, 128);
  for (const [radius, fill] of [
    [61, "#f9d87f"],
    [55, "#d9a548"],
    [47, "#9a571e"],
    [41, "#e6ae44"],
  ]) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(64, 64, radius, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#ffedb3";
  g.fillRect(60, 41, 17, 51);
  g.fillStyle = "#955024";
  g.fillRect(56, 38, 16, 50);
  g.strokeStyle = "#fff6cc";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(64, 64, 57, 3.5, 5.0);
  g.stroke();
  return tile;
}
