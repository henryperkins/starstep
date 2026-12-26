import * as T from "three";
import { Inlay, turn } from "@/game/art/inlay";
import { chart, paintChart } from "@/game/art/skykeep-chart";
import { picture } from "@/game/art/skykeep-paint";
import { seedStream } from "@/game/presentation";

// One small sheet for the whole castle. The unpainted corner is white so
// the same draw can carry the older solid-colour reliefs and moving flags.
const width = 512, height = 768;

export class CastleBrush extends Inlay {
  private readonly marks: number[] = [];

  /** Map the last quad, in brush order from lower left to upper left. */
  wash(x: number, y: number, w: number, h: number) {
    const i = this.vertexCount - 4;
    this.marks.push(i, x, y + h, i + 1, x + w, y + h, i + 2, x + w, y, i + 3, x, y);
  }
  /** One sector of the half-round arch at the top of a window. */
  rose(a: number, b: number) {
    const v = this.vertexCount;
    this.marks.push(v - 3, 314, 70, v - 2, 314 + 54 * Math.cos(a), 70 - 54 * Math.sin(a),
      v - 1, 314 + 54 * Math.cos(b), 70 - 54 * Math.sin(b));
  }
  // One flat fan. North lies to the right when looking home, so the
  // clouds run towards the hall. No separate decal, depth or shadow pass.
  starChart(x: number, y: number, z: number) {
    const n = 72;
    this.at("top", x, y, z);
    const rim = (i: number) => [chart.x + chart.radius * Math.sin(i * turn / n),
      chart.y + chart.radius * Math.cos(i * turn / n)];
    const start = this.vertexCount;
    this.rim(0, 0, 0, 4.78, 0.016, 0xffffff, n);
    for (let i = 0; i < n; i++) {
      const v = start + i * 3;
      this.marks.push(v, chart.x, chart.y, v + 1, ...rim(i), v + 2, ...rim(i + 1));
    }
  }
  override geometry() {
    const g = super.geometry(), uv = new Uint16Array(2 * this.vertexCount);
    const mark = (i: number, x: number, y: number) => {
      uv[2 * i] = Math.round(65535 * x / width);
      uv[2 * i + 1] = Math.round(65535 * (1 - y / height));
    };
    for (let i = 0; i < this.vertexCount; i++) mark(i, 484, 236);
    for (let k = 0; k < this.marks.length; k += 3) mark(this.marks[k], this.marks[k + 1], this.marks[k + 2]);

    g.setAttribute("uv", new T.BufferAttribute(uv, 2, true));
    return g;
  }
}

type Brush = CanvasRenderingContext2D;
function gradient(c: Brush, y: number, h: number, ...inks: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
  return g;
}

// Offset the joints on alternate courses. The roof colour and the fall
// of light round the tower come from the vertices, not the tile sheet.
function shingles(c: Brush) {
  c.save();
  c.beginPath(); c.rect(0, 0, 244, 116); c.clip();
  c.fillStyle = "#676879";
  c.fillRect(0, 0, 244, 116);
  for (let j = 4; j >= -1; j--) {
    const y = 8 + 24 * j;
    c.fillStyle = gradient(c, y - 1, 24, "#8993b1", "#edeff6", "#fefcf4");
    for (let i = -1; i <= 4; i++) {
      const x = 8 + 56 * i - (j & 1) * 28;
      c.beginPath(); c.roundRect(x + 0.8, y - 3, 54.4, 26, [1, 1, 6, 6]); c.fill();
      c.save();
      c.fillStyle = "#ffffff90"; c.fillRect(x + 2, y + 4, 1.5, 14);
      c.fillStyle = "#21233844"; c.fillRect(x + 5, y + 21, 46, 2);
      c.restore();
    }
  }
  c.restore();
}

// The stone voussoirs share a centre with the recessed blue glass.
// Cut the shoulders from the geometry, so no blended window cards are needed.
function lancet(c: Brush) {
  c.save();
  c.translate(314, 70);
  const arch = (r: number, fill: string | CanvasGradient) => {
    c.beginPath(); c.arc(0, 0, r, Math.PI, 2 * Math.PI);
    c.lineTo(r, 169); c.lineTo(-r, 169); c.closePath();
    c.fillStyle = fill; c.fill();
  };
  arch(60, "#926449");
  arch(54, gradient(c, -54, 218, "#fff5cf", "#efc280", "#ffdfaa", "#d19659"));
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.arc(0, 0, 49, Math.PI * (1 + (i + 0.022) / 9), Math.PI * (1 + (i + 0.978) / 9));
    c.lineWidth = 9;
    c.strokeStyle = ["#fff0c7", "#e8ae65", "#ffe2a3"][i % 3]; c.stroke();
  }
  for (const s of [-1, 1]) {
    const x = s * 49;
    c.fillStyle = "#ad7042"; c.fillRect(x - 5, 0, 10, 167);
    c.fillStyle = "#ffe4ab"; c.fillRect(x - 4, 0, 7, 163);
    c.fillStyle = "#fff9d0"; c.fillRect(x - 2, 1, 3, 160);
    for (const y of [0, 150]) {
      c.fillStyle = gradient(c, y, 13, "#fff3c5", "#e69e45", "#794a32");
      c.fillRect(x - 8, y, 16, 13);
    }
  }
  arch(43, "#744234");
  arch(40, "#e0a853");
  arch(37, "#17243d");
  arch(33, gradient(c, -32, 195, "#0b1934", "#152d50", "#447994", "#215074"));
  c.clip();
  c.fillStyle = "#7ed9fd4d";
  for (const y of [33, 55]) {
    c.beginPath(); c.moveTo(-34, y); c.lineTo(34, y - 42);
    c.lineTo(34, y - 35); c.lineTo(-34, y + 7); c.fill();
  }
  c.fillStyle = "#83532d"; c.fillRect(-3, -36, 7, 207); c.fillRect(-36, 14, 72, 6);
  c.fillStyle = "#ffe493"; c.fillRect(-2, -36, 2, 207); c.fillRect(-36, 14, 72, 2);
  c.translate(0, 16); c.rotate(Math.PI / 4);
  c.fillRect(-6, -6, 12, 12);
  c.restore();
}

// Drip moulding, two dressed blocks and a pale cap. The gold lozenge
// repeats the enamel band below without glowing like a collectible.
function coping(c: Brush) {
  c.fillStyle = gradient(c, 128, 56, "#ffedc9", "#cf9762", "#885134", "#efc898", "#fff0c4", "#e7be91");
  c.fillRect(3, 124, 234, 64);
  c.fillStyle = "#ffde9e";
  c.fillRect(8, 133, 224, 3);
  c.fillStyle = "#956143";
  c.fillRect(119, 152, 2, 32);
  c.fillStyle = gradient(c, 200, 48, "#cfac80", "#fff2cd", "#fff5d9", "#ebc599");
  c.fillRect(3, 196, 234, 56);
  c.save(); c.translate(120, 164); c.rotate(Math.PI / 4);
  c.fillStyle = "#ae6e34"; c.fillRect(-11, -11, 22, 22);
  c.fillStyle = "#fbd284"; c.fillRect(-9, -9, 18, 18);
  c.fillStyle = "#275964"; c.fillRect(-6, -6, 12, 12);
  c.restore();
}

function walkway(c: Brush) {
  c.save(); c.translate(388, 16);
  c.fillStyle = "#90654a"; c.fillRect(-3, -2, 118, 116);
  c.fillStyle = gradient(c, 0, 112, "#f4d4a3", "#d7ac83", "#e8c99c");
  c.fillRect(13, 2, 86, 108);
  c.fillStyle = "#ffe4b0"; c.fillRect(15, 2, 82, 3);
  for (const x of [1, 100]) {
    c.fillStyle = "#ffdc89"; c.fillRect(x, 0, 11, 112);
    c.fillStyle = "#426362"; c.fillRect(x + 2, 0, 7, 112);
    c.fillStyle = "#284552"; c.fillRect(x + 2, 0, 2, 112);
    c.fillStyle = "#ffe3a6"; c.fillRect(x + 2, 53, 7, 6);
  }
  const random = seedStream(746);
  for (let i = 0; i < 318; i++) {
    c.fillStyle = i % 2 ? "#87362922" : "#fffbdd44";
    c.fillRect(12 + random() * 84, random() * 112, 1 + random() * 5, 1 + random() * 2);
  }
  c.restore();
}

// Two staggered columns turn around the turrets. A single block from
// the same patch dresses a jamb or wedge. Leave a white patch at lower right.
function joinery(c: Brush) {
  const rand = seedStream(5464);
  c.save();
  c.translate(388, 142);
  c.fillStyle = "#ac9b93";
  c.fillRect(-3, -3, 70, 110);
  c.beginPath(); c.rect(0, 0, 64, 104); c.clip();
  for (let j = 0; j < 4; j++) {
    for (let i = -1; i < 2; i++) {
      const x = 32 * i + (j % 2 ? 16 : 0), y = j * 26;
      c.fillStyle = gradient(c, y, 26, "#fff", "#fcfff8", rand() < 0.5 ? "#efecef" : "#f2efe9", "#ded2ca");
      c.beginPath(); c.roundRect(x + 0.45, y + 0.55, 31.1, 24.9, 2); c.fill();
      c.fillStyle = "#fff"; c.fillRect(x + 2, y + 1, 28, 1.25);
    }
  }
  for (let i = 0; i < 340; i++) {
    c.fillStyle = i % 2 ? "#775b5522" : "#ffffff66";
    c.fillRect(rand() * 64, rand() * 104, 0.6 + rand() * 2.6, 0.5 + rand() * 1.2);
  }
  c.restore();

  c.save();
  c.translate(462, 142);
  for (const x of [0, 20]) {
    const knot = x ? -14 : 23;
    c.fillStyle = gradient(c, 0, 72, "#ede6d5", "#fff", "#ffeed0", "#d9b69d");
    c.fillRect(x, 0, 20, 72);
    for (let j = 0; j < 14; j++) {
      const u = 1 + j * 1.32;
      c.beginPath();
      for (let v = 0; v <= 72; v += 2) {
        const bend = (u - 10) * 0.7 * Math.exp(-((v - knot) ** 2) / 70);
        c.lineTo(x + u + Math.sin(v * 0.17 + u * 0.29) * 0.68 + bend + rand() * 0.34, v);
      }
      c.strokeStyle = j % 3 ? "#91471f3b" : "#fffcdb99"; c.lineWidth = 0.75; c.stroke();
    }
    if (knot > 0) {
      c.beginPath(); c.ellipse(x + 10, knot, 2, 4, 0.16, 0, 2 * Math.PI);
      c.fillStyle = "#7742364c"; c.fill(); c.strokeStyle = "#71472850"; c.stroke();
    }
    c.fillStyle = "#8e551666"; c.fillRect(x + 18, 0, 2, 72);
  }
  c.restore();
}

export function castlePaint(ramp: T.Texture) {
  return picture(ramp, "spire", width, height, c => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, width, height);
    shingles(c);
    lancet(c);
    coping(c);
    walkway(c);
    joinery(c);
    paintChart(c);
    const random = seedStream(193);
    for (let i = 0; i < 1580; i++) {
      c.fillStyle = i % 2 ? "#43240b10" : "#fffed717";
      c.fillRect(random() * 236, 2 + random() * 248, 1 + 4 * random(), 1.5);
    }
  });
}
