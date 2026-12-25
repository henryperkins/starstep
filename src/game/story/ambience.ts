import type { Painting } from "@/game/story/book";

// Coordinates belong to the paintings, 1672 by 941. The drawings sit on top of them and never move the paint.
const fract = (n: number) => n - Math.floor(n);
const rnd = (i: number) => fract(Math.sin(i * 17.16335 + 798.156) * 18323.1724);

function lamp(c: CanvasRenderingContext2D, x: number, y: number, r: number, f: number, base: number, t: number, strength: number) {
  const a = base * (1 + .085 * Math.sin(t * 7.9) + .105 * Math.cos(12.3 * t + f) + .055 * Math.cos(21.1 * t));
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(255,238,145,1)");
  g.addColorStop(.34, "rgba(255,160,50,.55)");
  g.addColorStop(1, "rgba(245,97,17,0)");
  c.globalCompositeOperation = "screen";
  c.globalAlpha = strength * a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalCompositeOperation = "source-over";
}

function rain(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, n: number, op: number, t: number, strength: number) {
  c.strokeStyle = "#b8dff5";
  c.lineCap = "round";
  for (let i = 1; i <= n; i++) {
    const z = rnd(500 + i), speed = 760 + z * 900;
    const y = y0 + fract(t * speed / h + rnd(i + 20)) * h;
    const len = speed * (.012 + .013 * z);
    const x = x0 + fract(rnd(900 + i) + t * (-speed * .24) / w + .004 * Math.sin(2 * t)) * w;
    c.globalAlpha = strength * op * (.22 + .78 * z);
    c.lineWidth = .55 + z * .73;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - len * .24, y + len);
    c.stroke();
  }
}

function motes(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, t: number, strength: number) {
  c.fillStyle = "#ffedc0";
  for (let i = 1; i <= n; i++) {
    const ph = fract(t * (.05 + .15 * rnd(i * 3)) + rnd(i * 7 + 22));
    const px = x + w * rnd(i * 14 + 44) + ph * 68 + 11 * Math.cos(t * .9 + i);
    const py = y + h * rnd(344 + i) - ph * 48 + 9 * Math.sin(t * 1.18 + i * 23);
    c.globalAlpha = strength * .64 * (.16 + .68 * rnd(i + 17)) * Math.sin(Math.PI * ph) ** 2;
    c.beginPath();
    c.arc(px, py, .7 + 1.36 * rnd(i * 11), 0, Math.PI * 2);
    c.fill();
  }
}

/** Rain, lantern light and drifting petals, drawn in the painting's own frame. */
export function paintAmbience(c: CanvasRenderingContext2D, id: Painting, t: number, amount = 1) {
  if (amount <= .002) return;
  c.save();
  const strength = c.globalAlpha * amount;
  if (id === "summit") {
    motes(c, 820, 292, 758, 360, 34, t, strength);
    for (let i = 0; i < 7; i++) {
      const ph = fract(rnd(i + 18) + t * (.07 + .015 * rnd(i * 7)));
      const x = 1690 - ph * 905, y = 375 + 325 * rnd(8 + i) + Math.sin(i * 12 + t * 1.85) * 24 - ph * 57;
      c.save();
      c.translate(x, y);
      c.rotate(t * 2.15 + i);
      c.fillStyle = i % 3 ? "#fff7d7" : "#dfa947";
      c.globalAlpha = strength * .87 * Math.sin(Math.PI * ph);
      c.beginPath();
      c.ellipse(0, 0, 4.8, 1 + 1.42 * Math.abs(Math.cos(i + t * 3.6)), 0, 0, 2 * Math.PI);
      c.fill();
      c.restore();
    }
  }
  if (id === "crate") {
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(995, 0);
    c.lineTo(921, 426);
    c.lineTo(674, 361);
    c.lineTo(512, 387);
    c.lineTo(399, 470);
    c.lineTo(403, 855);
    c.lineTo(0, 860);
    c.closePath();
    c.clip();
    rain(c, -30, -40, 1070, 940, 144, .43, t, strength);
    c.restore();
    rain(c, -45, -40, 1750, 1020, 79, .20, t, strength);
    lamp(c, 1201, 248, 165, 1, .31, t, strength);
    c.strokeStyle = "#ffe2ad";
    c.lineWidth = 1.75;
    for (let i = 0; i < 21; i++) {
      const age = fract(t * (.9 + .65 * rnd(i + 11)) + rnd(i + 43)), x = rnd(i + 887) * 1660;
      const y = 827 + rnd(230 + i) * 108;
      c.globalAlpha = strength * (1 - age) * .5;
      c.beginPath();
      c.ellipse(x, y, 2 + age * 26, 1 + age * 5.5, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
  if (id === "chair") {
    c.save();
    c.beginPath();
    c.moveTo(218, 596);
    c.lineTo(210, 106);
    c.bezierCurveTo(305, 0, 561, -25, 644, 126);
    c.lineTo(669, 581);
    c.closePath();
    c.clip();
    rain(c, 175, -40, 541, 720, 109, .38, t, strength);
    c.restore();
    lamp(c, 94, 559, 298, 1, .28, t, strength);
  }
  c.restore();
}

export const paintingFrame = { width: 1672, height: 941 };
