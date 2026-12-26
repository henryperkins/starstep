import { seedStream } from "@/game/presentation";

const turn = 2 * Math.PI;
const brass = "#986131", glint = "#ffe0a1";

// The chart occupies the square below the old 512 × 256 castle swatches.
// Leave an eight-pixel bleed all round for the edge of the circular cut.
export const chart = { x: 256, y: 512, radius: 248 };

export function paintChart(c: CanvasRenderingContext2D) {
  const random = seedStream(879);
  const line = (colour: string, width: number) => {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.stroke();
  };
  const fill = (colour: string) => {
    c.fillStyle = colour;
    c.fill();
  };
  const ring = (r: number, stroke: string, w: number) => {
    c.beginPath();
    c.arc(0, 0, r, 0, turn);
    line(stroke, w);
  };
  c.save();
  c.translate(chart.x, chart.y);
  c.lineJoin = c.lineCap = "round";

  // Sea glass and warm chalk, divided into broad wedges. The patina
  // deepens toward the rim, leaving the meridian on a pale sun-wash.
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 246);
  wash.addColorStop(0, "#f7deba");
  wash.addColorStop(0.44, "#d0c5b3");
  wash.addColorStop(0.57, "#ead5b5");
  wash.addColorStop(0.63, "#e2caa7");
  wash.addColorStop(0.64, "#bac0b8");
  wash.addColorStop(0.94, "#9caaa9");
  wash.addColorStop(1, "#a7b5ae");
  c.fillStyle = wash;
  c.fillRect(-256, -256, 512, 512);
  for (let i = 0; i < 24; i++) {
    const a = i * turn / 24;
    c.beginPath();
    c.arc(0, 0, 239, a, a + turn / 24);
    c.arc(0, 0, i % 3 ? 157 : 108, a + turn / 24, a, true);
    c.closePath();
    fill(["#fff2ca22", "#91482909", "#fff0d021", "#6a747d13", "#fff1cf06"][i % 5]);
    line("#70533a4d", 0.8);
  }
  ring(247, "#f2d6aa", 24);

  // Uneven short strokes break up the larger stones without tiling.
  for (const [ink, size] of [["#ffeab928", 8], ["#5b646415", 8], ["#fff9e936", 5], ["#9b6e5125", 4]] as const) {
    c.beginPath();
    for (let i = 0; i < 1024; i++) {
      const x = (random() - 0.5) * 490, y = (random() - 0.5) * 490;
      const w = (0.25 + random()) * size, h = w * 0.56;
      c.moveTo(x - w, y + h);
      c.lineTo(x, y - h);
      c.lineTo(x + w, y - h * 0.4);
      c.lineTo(x + w * 0.32, y + h * 0.6);
      c.closePath();
    }
    fill(ink);
  }

  // Thin latitude lines, worn metal edges and a pair of off-axis orbits.
  for (const r of [108, 157, 207, 235, 247]) {
    ring(r - 0.95, "#ffefbfbd", 1.3);
    ring(r, r === 207 ? "#87634492" : "#946536cd", r === 157 || r === 247 ? 1.7 : 1.05);
  }
  for (const slant of [-0.54, 0.79]) {
    c.beginPath();
    c.ellipse(0, 0, 234, 81, slant, 0, turn);
    line("#996136ab", 1.05);
  }

  function star(x: number, y: number, w: number, h: number, edge = 0.9) {
    c.beginPath();
    c.moveTo(x - w, y);
    for (const sign of [-1, 1]) {
      c.quadraticCurveTo(x, y, x, y + sign * h);
      c.quadraticCurveTo(x, y, x - sign * w, y);
    }
    fill("#e2aa51");
    line(brass, edge);
    c.beginPath(); c.moveTo(x - w * 0.65, y); c.lineTo(x, y); c.lineTo(x, y - h * 0.78);
    line(glint, Math.min(1.35, w * 0.22));
  }
  for (let i = 0; i < 48; i++) {
    const a = i * turn / 48;
    star(241 * Math.cos(a), 241 * Math.sin(a), 2.2, 3.1, 0.62);
  }
  for (const chain of [
    [[-226, 22], [-176, 41], [-138, 12], [-106, -41]],
    [[-132, 170], [-69, 123], [-24, 131], [23, 91], [66, 124]],
    [[166, 134], [184, 68], [146, 38], [163, 6]],
    [[48, -131], [22, -171], [-66, -190], [-137, -160]],
  ]) {
    c.beginPath();
    for (const [x, y] of chain) c.lineTo(x, y);
    line("#996432af", 1.12);
    for (const [x, y] of chain) {
      c.beginPath(); c.arc(x, y, 2.45, 0, turn); fill("#f7ce7e"); line(brass, 1);
    }
  }
  for (let i = 0; i < 57; i++) {
    const a = i * 2.4, r = 64 + random() * 163, size = 1.55 + random() * 2.35;
    star(r * Math.cos(a), r * Math.sin(a), size, size * 1.42);
  }

  // A curl of ivory cloud in the outer band. Orient each wisp along
  // the same horizon as the three carved swifts on the way home.
  function cloud(x: number, y: number, scale: number, mirror = 1) {
    c.save(); c.translate(x, y); c.scale(scale * mirror, scale);
    c.beginPath(); c.moveTo(-61, 9);
    c.quadraticCurveTo(-56, 4, -43, 4);
    c.bezierCurveTo(-40, -4, -35, -8, -26, -7);
    c.bezierCurveTo(-25, -31, 12, -30, 14, -8);
    c.bezierCurveTo(24, -14, 32, -6, 34, 0);
    c.quadraticCurveTo(52, 0, 61, 10);
    c.quadraticCurveTo(0, 16, -61, 9);
    fill("#f7dfbce6"); line("#996337bb", 1.3);
    c.beginPath(); c.moveTo(-47, 7);
    c.bezierCurveTo(-35, 7, -41, -8, -23, -4);
    c.bezierCurveTo(-21, -26, 9, -26, 9, -7);
    c.bezierCurveTo(8, 7, -12, 4, -8, -5);
    c.bezierCurveTo(-6, -9, -1, -7, 0, -5);
    c.moveTo(13, 0); c.quadraticCurveTo(23, -12, 32, 3);
    c.quadraticCurveTo(48, 3, 53, 8);
    line("#fff3d1", 3); line("#c99a62", 0.82);
    c.restore();
  }
  cloud(-155, 115, 0.66);
  cloud(-78, 184, 0.8, -1);
  cloud(-142, -95, 0.63);
  cloud(128, -113, 1.05, -1);

  // The meridian points toward the bend. Carry its engraved sight
  // lines to the inner rim so the centre reads as part of the floor.
  c.rotate(0.57);
  c.beginPath(); c.moveTo(0, -157); c.lineTo(0, 157);
  c.moveTo(-157, 0); c.lineTo(157, 0); line("#94623199", 1.04);
  c.beginPath(); c.moveTo(-54, 0);
  for (const s of [-1, 1]) {
    c.bezierCurveTo(s * 15, s, s * 8, s * 1.5, s * 5, s * 6);
    c.quadraticCurveTo(s * 1.5, s * 11, 0, s * 116);
    c.quadraticCurveTo(-s * 1.5, s * 11, -s * 5, s * 6);
    c.bezierCurveTo(-s * 8, s * 1.5, -s * 15, s, -s * 54, 0);
  }
  fill("#dda858"); line("#965727", 1.22);
  c.beginPath(); c.moveTo(-37, 0); c.lineTo(0, 0); c.lineTo(0, -84);
  line("#ffe29d", 1.35);
  c.beginPath(); c.arc(0, 0, 2.9, 0, turn); fill("#efbe68"); line("#a67039", 1);
  c.restore();
}
