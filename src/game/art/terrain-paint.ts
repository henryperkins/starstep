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
function courtyard() {
  const g = sheet(1536, 1344);
  const grass = g.createPattern(revised.meadow(), "repeat")!;
  grass.setTransform(new DOMMatrix().rotate(19).scale(11.4 / 16));
  g.fillStyle = grass;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.scale(32, 32);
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

function masonry() {
  const g = sheet();
  g.drawImage(revised.limestone(), 0, 0);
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

function crate() {
  const g = sheet();
  const plank = revised.timber();
  g.drawImage(plank, 0, 0);
  function slat(x: number, y: number, length: number, angle: number) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = "#643a29bd";
    g.fillRect(0, -32, length, 73);
    g.drawImage(plank, 0, 128, 512, 124, 0, -28, length, 56);
    g.restore();
  }
  slat(-4, -4, 740, Math.PI / 4);
  slat(-4, 516, 740, -Math.PI / 4);
  for (const n of [30, 482]) {
    slat(0, n, 512, 0);
    slat(n, 0, 512, Math.PI / 2);
  }
  for (const x of [30, 482])
    for (const y of [30, 482]) {
      g.fillStyle = "#654835";
      g.beginPath();
      g.arc(x, y, 12, 0, 2 * Math.PI);
      g.fill();
      g.fillStyle = "#d6ab64";
      g.fillRect(x - 6, y - 8, 12, 5);
    }
  return g.canvas;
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

export const paints = {
  courtyard,
  masonry,
  sand,
  crate,
  orchard,
  bank,
  sod,
  meadow: revised.meadow,
  timber: revised.timber,
  grain: revised.grain,
  limestone: revised.limestone,
};
