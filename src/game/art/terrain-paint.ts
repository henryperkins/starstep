import { revised } from "../../../docs/preproduction/specimens/meadow-pass/materials.mjs?terrain";
import { paint as orchard } from "../../../docs/preproduction/specimens/moss-study/atlas.mjs?terrain";
import { sod, bank } from "../../../docs/preproduction/specimens/moss-study/landscape.mjs?terrain";

function sheet(width = 512, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Terrain paint requires Canvas 2D");
  return g;
}

function brush(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Project the signed Meadow brushwork onto K00. The fork and the worn ring
// around K03 are flat washes of color. Both bypasses remain open.
type Layer = (name: "meadow" | "timber" | "grain" | "limestone") => HTMLCanvasElement;

function courtyard(source?: Layer) {
  // Show the same fork and bypasses while the painted lawn is decoding.
  // Only build the full procedural fallback if the illustration fails.
  const scale = source ? 32 : 8;
  const g = sheet(48 * scale, 42 * scale);
  if (source) {
    const grass = g.createPattern(source("meadow"), "repeat")!;
    grass.setTransform(new DOMMatrix().rotate(19).scale(11.4 / 16));
    g.fillStyle = grass;
  } else {
    const base = sheet(96);
    base.fillStyle = "#8dac4b";
    base.fillRect(0, 0, 96, 96);
    const stroke = brush(774);
    for (const ink of ["#577f4938", "#dbdc6345", "#e3d98d38", "#57852d42"]) {
      base.fillStyle = ink;
      for (let i = 0; i < 84; i++) {
        const x = stroke() * 96, y = stroke() * 96;
        const width = 1 + stroke() * 12, height = 1 + stroke() * 4;
        base.fillRect(x, y, width, height);
        if (x + width > 96) base.fillRect(x - 96, y, width, height);
        if (y + height > 96) base.fillRect(x, y - 96, width, height);
      }
    }
    const wash = g.createPattern(base.canvas, "repeat")!;
    wash.setTransform(new DOMMatrix().rotate(19).scale(0.48));
    g.fillStyle = wash;
  }
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.scale(scale, scale);
  g.translate(24, 19);
  const rng = brush(703);
  const path = new Path2D(
    "M0 19 Q1 16 -2.5 13 Q-5.9 10 -3 6 Q-1 4 -4 1 Q-8 -3 -8 -9.2 M-4.1 9.8 C-4 5.4 4 5 4 10 C4 15 -4 15 -4.1 9.8 M-3.1 4 Q0 2 0 -9.2 M0 0 Q8 -1 8 -9.2",
  );
  g.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = i < 4 ? "#e6b55c17" : "#fde49a24";
    g.lineWidth = 3.2 - i * 0.33;
    g.stroke(path);
  }
  // Underpaint the wall contact and the inset route apron. No raised trim.
  const shade = g.createLinearGradient(0, -12, 0, -10);
  shade.addColorStop(0, "#2a332981");
  shade.addColorStop(1, "#2a332900");
  g.fillStyle = shade;
  g.fillRect(-13, -12, 26, 2);
  for (const x of [-8, 0, 8]) {
    for (let i = 0; i < 4; i++) {
      const z = -9.1 + i * 0.57;
      const w = 1.5 - i * 0.16;
      const split = x - 0.36 + (i % 2) * 0.63;
      for (const [a, b] of [
        [x - w, split],
        [split + 0.06, x + w],
      ]) {
        g.fillStyle = i < 2 ? "#e0d09ed9" : "#e0cf949b";
        g.beginPath();
        g.roundRect(a, z, b - a, 0.49, 0.08);
        g.fill();
      }
    }
  }
  if (!source) return g.canvas;
  for (let i = 0; i < 4400; i++) {
    g.fillStyle = i % 2 ? "#e5da762f" : "#3b714030";
    g.beginPath();
    g.ellipse(
      rng() * 48 - 24,
      rng() * 42 - 19,
      0.03 + 0.13 * rng(),
      0.03,
      rng() - 0.5,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  return g.canvas;
}

function masonry(source: Layer) {
  const g = sheet();
  g.drawImage(source("limestone"), 0, 0);
  const rng = brush(128);
  const washes = ["#efd3aa2e", "#b7998054", "#e8c2823e", "#fffde74d", "#95817736"];
  // Staggered hand-cut courses. Redraw the last block at the left seam.
  for (let row = 0; row < 6; row++) {
    const y = (row * 512) / 6,
      h = 512 / 6;
    const stagger = (row % 2) * 74;
    for (let i = 0; i < 3; i++) {
      const fill = washes[Math.floor(rng() * washes.length)];
      const corner = 3 + rng() * 7;
      for (const dx of [0, -512]) {
        const x = (i * 512) / 3 + stagger + dx,
          w = 512 / 3;
        if (x + w < 0) continue;
        g.fillStyle = fill;
        g.fillRect(x, y, w, h);
        g.fillStyle = "#70594470";
        g.fillRect(x, y, w, 3);
        g.fillRect(x, y, 3, h);
        g.fillStyle = "#fff8da91";
        g.fillRect(x + 3, y + 3, w - 6, 4);
        g.fillRect(x + 3, y + 7, 3, h - 12);
        g.fillStyle = "#95634441";
        g.fillRect(x + 3, y + h - 5, w - 3, 5);
        g.beginPath();
        g.moveTo(x + 3, y + h);
        g.lineTo(x + corner + 4, y + h);
        g.lineTo(x + 3, y + h - corner);
        g.fill();
      }
    }
  }
  return g.canvas;
}

type Brush = CanvasRenderingContext2D;

function peg(g: Brush, x: number, y: number, size = 1) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  for (const [offset, radius, color] of [
    [3, 18, "#f4c57c"],
    [0, 18, "#4b2b24"],
    [1, 14, "#271e22"],
    [1, 11, "#785035"],
    [-1, 10, "#cc9851"],
    [-4, 7, "#f8d994"],
  ] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, offset, radius, 0, 2 * Math.PI);
    g.fill();
  }
  g.rotate(-0.64);
  g.fillStyle = "#785034";
  g.fillRect(-9, -2, 18, 4);
  g.restore();
}

// The side frames and lid meet at cut ends. Everything, including the shadow
// cast by each brace, is painted inside the face's own 0..1 UV island.
function crateFace(lid: boolean, source: Layer) {
  const g = sheet(),
    plank = source("timber"),
    ends = source("grain"),
    rng = brush(lid ? 604 : 477);
  g.fillStyle = "#583729";
  g.fillRect(0, 0, 512, 512);
  g.drawImage(plank, 54, 54, 404, 404);
  const inset = g.createLinearGradient(0, 56, 0, 456);
  inset.addColorStop(0, "#441c19a0");
  inset.addColorStop(0.15, lid ? "#ffd99630" : "#8840276b");
  inset.addColorStop(0.85, lid ? "#ffbd562a" : "#853c2b63");
  inset.addColorStop(1, "#60342288");
  g.fillStyle = inset;
  g.fillRect(54, 54, 404, 404);
  function rail(x: number, y: number, length: number, angle: number, row: number) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = "#3e2022a1";
    g.fillRect(0, -34, length, 76);
    g.drawImage(plank, 51, row * 128, 410, 128, 0, -30, length, 60);
    g.fillStyle = "#f8d395";
    g.fillRect(0, -30, length, 4);
    for (let i = 0; i < 14; i++) {
      const pos = rng() * length;
      g.fillStyle = i % 3 ? "#ffe3a575" : "#86452175";
      g.beginPath();
      g.moveTo(pos, -28);
      g.lineTo(pos + 14 + rng() * 20, -28);
      g.lineTo(pos + 5, -23 + rng() * 6);
      g.fill();
    }
    g.restore();
  }
  if (!lid) {
    rail(-4, -4, 740, Math.PI / 4, 0);
    rail(-4, 516, 740, -Math.PI / 4, 1);
    for (const x of [90, 422]) for (const y of [90, 422]) peg(g, x, y, 0.61);
  }
  for (const n of [30, 482]) {
    rail(0, n, 512, 0, n === 30 ? 1 : 3);
    rail(n, 0, 512, Math.PI / 2, n === 30 ? 3 : 2);
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(256, 256);
    g.rotate((i * Math.PI) / 2);
    g.translate(-256, -256);
    g.fillStyle = "#5e3b2f";
    g.fillRect(0, 0, 61, 61);
    g.drawImage(ends, i * 128, 0, 128, 512, 0, 0, 56, 56);
    // Folded bronze corner shoes with a worn lip and a recessed fixing.
    const shoe = new Path2D("M0 0H104L94 22H60L22 60V94L0 104Z");
    for (const [offset, color] of [
      [3, "#633727"],
      [0, "#75503e"],
      [-4, "#b58046"],
      [-10, "#e2ae63"],
    ] as const) {
      g.save();
      g.translate(offset, offset);
      g.fillStyle = color;
      g.fill(shoe);
      g.restore();
    }
    peg(g, 30, 30);
    g.restore();
  }
  return g.canvas;
}

function crateTop(source: Layer) {
  return crateFace(true, source);
}

function roofTile() {
  const g = sheet(768, 512),
    rng = brush(707);
  // Sun-fired terra cotta, broad enough to read across the jump, with a
  // light cut edge tracing only the actual outline of K07.
  g.fillStyle = "#914937";
  g.fillRect(0, 0, 768, 512);
  const fills = ["#d7784b", "#cf6645", "#c36340", "#d3704a", "#c96747", "#dc7c53"];
  for (let row = 0; row < 5; row++) {
    const y = 17 + 96 * row;
    for (let j = -1; j < 6; j++) {
      const x = 17 + 122.5 * (j + (row % 2) * 0.5);
      if (x + 122 < 17) continue;
      const w = Math.min(751, x + 119.5) - Math.max(17, x),
        left = Math.max(17, x);
      const wash = g.createLinearGradient(left, y, left + 8, y + 94);
      wash.addColorStop(0, "#fcaa70");
      wash.addColorStop(0.064, fills[Math.floor(rng() * fills.length)]);
      wash.addColorStop(0.93, fills[Math.floor(rng() * fills.length)]);
      wash.addColorStop(1, "#a34e37");
      g.fillStyle = wash;
      g.beginPath();
      g.roundRect(left, y, w, 94, [4, 3 + rng() * 7, 3, 6]);
      g.fill();
      for (let i = 0; i < 20; i++) {
        g.fillStyle = i % 2 ? "#fff5c52c" : "#89352120";
        g.fillRect(left + rng() * (w - 15), y + 6 + rng() * 80, 3 + rng() * 11, 1 + rng() * 3);
      }
    }
  }
  for (const [inset, color, width] of [
    [5, "#f8b775", 10],
    [11, "#e49461", 3],
    [15, "#75392e", 2],
  ] as const) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.strokeRect(inset, inset, 768 - 2 * inset, 512 - 2 * inset);
  }
  return g.canvas;
}

function pad(source: Layer) {
  const g = sheet(),
    plank = source("timber");
  for (let i = 0; i < 6; i++) {
    const y = (i * 512) / 6;
    g.drawImage(plank, 0, ((3 * i + 1) % 4) * 128, 512, 128, 0, y, 512, 512 / 6 + 0.5);
    for (const x of [34, 478]) peg(g, x, y + 42, 0.72);
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(256, 256);
    g.rotate((i * Math.PI) / 2);
    g.translate(-256, -256);
    g.fillStyle = "#824425";
    g.fillRect(0, 0, 512, 12);
    g.fillStyle = "#f9cb7f";
    g.fillRect(4, 3, 504, 6);
    g.fillStyle = "#563424";
    g.fill(new Path2D("M0 0H88L72 24H24V72L0 88Z"));
    g.fillStyle = "#a66b37";
    g.fill(new Path2D("M0 0H83L70 18H18V70L0 83Z"));
    g.fillStyle = "#ffd483";
    g.fill(new Path2D("M3 2H79L74 8H8V75L3 80Z"));
    g.restore();
  }
  return g.canvas;
}

function padEnd(source: Layer) {
  const g = sheet(512, 128),
    grain = source("grain");
  g.fillStyle = "#543729";
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 6; i++) {
    g.drawImage(grain, (i % 4) * 128, 0, 128, 512, (i * 512) / 6, 0, 512 / 6, 104);
  }
  g.fillStyle = "#58322a";
  g.fillRect(0, 0, 512, 6);
  g.fillStyle = "#f9c16f";
  g.fillRect(0, 1, 512, 3);
  g.fillStyle = "#b06e36";
  g.fillRect(0, 106, 512, 16);
  for (const x of [22, 490]) peg(g, x, 114, 0.5);
  return g.canvas;
}

// Quiet joints on the tread, a continuous ivory arris on the true rim and
// paired inset corners. These are flat paint, with no raised lip to catch a foot.
function lookout(source: Layer) {
  const g = sheet();
  g.drawImage(source("limestone"), 0, 0);
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(256, 256);
    g.rotate((i * Math.PI) / 2);
    g.translate(-256, -256);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 0);
    g.lineTo(256, 256);
    g.closePath();
    g.clip();
    for (const [y, h, tone] of [
      [0, 4, "#a36e4d"],
      [4, 8, "#fff6cf"],
      [12, 32, "#bf8b534a"],
      [44, 5, "#936643b8"],
      [49, 5, "#ffe6a4"],
    ] as const) {
      g.fillStyle = tone;
      g.fillRect(0, y, 512, h);
    }
    for (const x of [0, 134, 256, 378, 511]) {
      g.fillStyle = "#85553a96";
      g.fillRect(x, 5, 3, 42);
      g.fillStyle = "#fff4c0";
      g.fillRect(x + 3, 6, 3, 39);
    }
    g.fillStyle = "#9e785893";
    g.fillRect(255, 55, 3, 202);
    g.fillStyle = "#fff7d5bc";
    g.fillRect(258, 56, 3, 202);
    g.restore();
    g.save();
    g.translate(256, 256);
    g.rotate((i * Math.PI) / 2);
    g.translate(-256, -256);
    const joint = new Path2D("M4 4L51 51");
    g.strokeStyle = "#a77550";
    g.lineWidth = 3;
    g.stroke(joint);
    g.fillStyle = "#986339";
    g.fill(new Path2D("M19 19H94L79 29H30V79L19 94Z"));
    g.fillStyle = "#e8ba60";
    g.fill(new Path2D("M19 19H89L79 25H25V79L19 89Z"));
    g.restore();
  }
  return g.canvas;
}

function wallContact(source: Layer) {
  const g = sheet(640, 352),
    rng = brush(13014);
  g.drawImage(source("limestone"), 0, 0, 640, 352);
  g.fillStyle = "#527b8766";
  g.fillRect(0, 0, 640, 352);
  for (let i = 0; i < 6; i++) {
    const x = i * 106.67;
    g.fillStyle = i % 2 ? "#ac947225" : "#e8d9ae21";
    g.fillRect(x, 0, 106, 352);
    g.fillStyle = "#695444ad";
    g.fillRect(x, 0, 4, 352);
    g.fillStyle = "#fff0c89b";
    g.fillRect(x + 4, 0, 6, 352);
    for (let j = 0; j < 60; j++) {
      g.fillStyle = j % 2 ? "#fffdde44" : "#5a574b28";
      g.fillRect(x + 11 + rng() * 91, rng() * 348, 1 + rng() * 4, 5 + rng() * 32);
    }
  }
  const bevel = g.createLinearGradient(0, 0, 0, 352);
  bevel.addColorStop(0, "#503d33b8");
  bevel.addColorStop(0.12, "#91594000");
  bevel.addColorStop(0.7, "#42605400");
  bevel.addColorStop(1, "#304849aa");
  g.fillStyle = bevel;
  g.fillRect(0, 0, 640, 352);
  for (const x of [19, 555]) {
    g.fillStyle = "#624a3e";
    g.fillRect(x, 0, 66, 352);
    g.fillStyle = "#f6dca3";
    g.fillRect(x + 4, 0, 58, 352);
    g.fillStyle = "#305865";
    g.fillRect(x + 8, 0, 50, 352);
    for (let i = 0; i < 5; i++) {
      g.save();
      g.translate(x + 33, 62 * i + 32);
      g.fillStyle = "#f0cb78";
      g.fill(new Path2D("M-18 9L0 -11L18 9V21L0 3L-18 21Z"));
      g.restore();
    }
  }
  // A pair of arrows in a tooled lozenge, repeated on the floor cue.
  g.translate(320, 163);
  wallBadge(g);
  return g.canvas;
}

export function wallBadge(g: Brush) {
  for (const [r, color] of [
    [101, "#f9deab"],
    [96, "#725545"],
    [88, "#c69958"],
    [79, "#264b5b"],
  ] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r, 0);
    g.lineTo(0, r);
    g.lineTo(-r, 0);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#ffe5a0";
  g.fill(new Path2D("M-39 1L0 -45L39 1V20L0 -20L-39 20ZM-23 27L0 3L23 27V45L0 24L-23 45Z"));
}

function sand() {
  const g = sheet();
  const rng = brush(606);
  g.fillStyle = "#efd6a6";
  g.fillRect(0, 0, 512, 512);
  for (let row = -1; row < 9; row++) {
    const y = row * 64;
    g.strokeStyle = "#fff2b984";
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(128, y - 60, 192, y + 55, 306, y + 26);
    g.bezierCurveTo(366, y + 11, 448, y + 30, 512, y);
    g.stroke();
  }
  for (let i = 0; i < 1700; i++) {
    g.fillStyle = i % 2 ? "#ffecbd9c" : "#9553474d";
    g.fillRect(rng() * 512, rng() * 512, rng() * 6, 2);
  }
  return g.canvas;
}

// The castle's extra grass before the painted lawn arrives. Its own vertex
// washes bring this near the color of K00's first sheet.
function turf() {
  const g = sheet(16);
  g.fillStyle = "#91b841";
  g.fillRect(0, 0, 16, 16);
  return g.canvas;
}

export const paints = {
  courtyard: () => courtyard(),
  fullCourtyard: (source: Layer) => courtyard(source),
  turf,
  masonry,
  sand,
  crate: (source: Layer) => crateFace(false, source),
  crateTop,
  roofTile,
  lookout,
  pad,
  padEnd,
  wallContact,
  orchard,
  bank,
  sod,
  meadow: revised.meadow,
  timber: revised.timber,
  grain: revised.grain,
  limestone: revised.limestone,
};
