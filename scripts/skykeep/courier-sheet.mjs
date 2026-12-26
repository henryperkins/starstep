// node --experimental-strip-types scripts/skykeep/courier-sheet.mjs [--check]
// Skykeep's Chromium WebP workflow. Original printing dies, no mockup pixels.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { dies } from "../../src/game/art/courier-marks.ts";
import { cuts } from "../../src/game/art/courier-cuts.ts";

function engrave({ dies, cuts }) {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 2048;
  const c = paper.getContext("2d", { alpha: false });
  c.scale(2, 2);
  const { PI, cos, sin } = Math;
  let seed = 2936;
  const roll = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const fill = (ink, x, y, w, h) => { c.fillStyle = ink; c.fillRect(x, y, w, h); };
  const disc = (ink, x, y, r) => {
    c.fillStyle = ink;
    c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill();
  };
  const path = (ink, d, w = 0) => {
    if (w) { c.lineWidth = w; c.strokeStyle = ink; c.stroke(new Path2D(d)); }
    else { c.fillStyle = ink; c.fill(new Path2D(d)); }
  };
  const gradient = (x, y, u, v, ...inks) => {
    const g = c.createLinearGradient(x, y, u, v);
    inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
    return g;
  };
  const plate = ([x, y, w, h], draw, bleed = 3) => {
    c.save(); c.translate(x, y);
    c.beginPath(); c.rect(-bleed, -bleed, w + bleed * 2, h + bleed * 2); c.clip();
    draw(w, h); c.restore();
  };
  const brass = (height) => gradient(0, 0, 0, height, "#fff8bc", "#ffdd68", "#ce791b", "#ffc439", "#9d4810");
  const glaze = h => gradient(0, 0, 0, h, "#042a34", "#0c5156", "#0b414b", "#042632");
  const dust = (w, h, count) => {
    for (let i = 0; i < count; i++) fill(i % 2 ? "#30143013" : "#fff6c31c", roll() * w, roll() * h, 0.4 + roll() * 1.75, 0.35 + roll() * 0.7);
  };
  const raised = (ink, d, w = 0) => {
    c.save(); c.translate(0, 2);
    path("#2e100cba", d, w);
    c.translate(0, -3);
    path("#fff7b1", d, w);
    c.translate(0, 1);
    path(ink, d, w);
    c.restore();
  };
  fill("#fff", 0, 0, 1024, 1024);
  c.lineCap = c.lineJoin = "round";

  function stamp(mark, gold) {
    fill(gold ? "#c58223" : "#143a41", 0, 0, 112, 112);
    const ring = (ink, r) => disc(ink, 56, 56, r);
    ring(gradient(21, 9, 80, 104, "#87511e", "#ffce46", "#8e4311", "#fff297"), 55);
    ring(gold ? brass(115) : glaze(113), 51.5);
    ring(gold ? "#895119" : "#00202b", 48.2);
    ring(gold ? "#ffea91" : "#275c61", 46.9);
    ring(gold ? gradient(25, 12, 66, 99, "#ffdb59", "#ffeb90", "#efab32", "#f8bf38") :
      gradient(10, 10, 40, 102, "#03242d", "#0a343a", "#105159"), 45);
    dust(112, 112, 760);
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2;
      const x = 56 + 49.8 * cos(a), y = 56 + 49.8 * sin(a);
      disc("#793d17", x, y + 0.7, 2.2);
      disc("#ffe273", x, y, 2);
      disc("#fff6ae", x - 0.7, y - 0.6, 1.05);
    }
    c.translate(11.8, 11.8); c.scale(1.39, 1.39);
    function impression(ink) {
      if (mark.head) disc(ink, ...mark.head, 6.1);
      path(ink, mark.shape);
      if (mark.line) path(ink, mark.line, 5.9);
    }
    c.translate(0, 0.94);
    impression(gold ? "#fff29b" : "#041d28");
    c.translate(0, -1.5);
    impression(gold ? "#ac6c20" : "#000f14");
    c.translate(0, 0.56);
    impression(gold ? "#002f38" : gradient(2, 4, 27, 58, "#417c78", "#7eb8a0", "#669f91"));
  }

  Object.values(dies).forEach((die, i) => {
    for (const row of [0, 1]) plate([112 * i, row * 112, 112, 112], () => stamp(die, !row), 0);
  });
  plate(cuts.sign, (w, h) => {
    fill(glaze(h), -3, -3, w + 6, h + 6);
    const words = "Courier School";
    c.font = "bold 80px Georgia, serif";
    c.textBaseline = "middle";
    const spacing = 1.3;
    const advances = [...words].map(char => c.measureText(char).width + spacing);
    const stretch = (w - 50) / advances.reduce((a, b) => a + b);
    let x = 25;
    for (const [i, char] of [...words].entries()) {
      const step = advances[i] * stretch, off = (x + step / 2) / w - 0.5;
      c.save();
      c.translate(x, 49 + 126 * off ** 2);
      c.rotate(0.4 * off);
      c.scale(stretch, 1);
      c.fillStyle = "#031014"; c.fillText(char, 0, 5);
      c.fillStyle = "#b1792c"; c.fillText(char, 0, 2.3);
      c.fillStyle = gradient(0, -34, 0, 30, "#fffbe0", "#fff5c6", "#f6cf73");
      c.fillText(char, 0, 0);
      c.restore();
      x += step;
    }
    for (const y of [4, h - 34]) {
      path(brass(h), `M-6 ${y + 31}Q${w / 2} ${y - 31} ${w + 6} ${y + 31}`, 3.4);
    }
  });
  function letter(w, h) {
    fill(glaze(h), -5, -5, w + 10, h + 10);
    c.save(); c.translate(w * 0.5, h * 0.5); c.scale(w / 336, h / 136);
    const metal = gradient(0, -55, 0, 53, "#fff187", "#f6b134", "#e78818", "#ffda57");
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      for (const d of ["M60 21C76 -55 114 -26 151 -61Q150 -24 110 -17Q92 -12 60 21Z",
        "M61 31C89 -21 123 -3 144 -29Q138 3 105 6Q85 7 61 31Z",
        "M62 36Q89 10 123 8Q108 31 89 28Q75 28 62 36", "M63 41Q82 29 101 38Q83 49 63 41"]) raised(metal, d);
      c.restore();
    }
    c.beginPath(); c.roundRect(-62, -37, 124, 82, 8);
    c.fillStyle = metal; c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff18f"; c.stroke();
    path("#985323", "M-59 -32L0 13L59 -32M-59 40L-9 5M59 40L9 5", 5);
    path("#ffec98", "M-59 -34L0 10L59 -34M-59 37L-9 2M59 37L9 2", 2);
    disc("#a23320", 0, 6, 18); disc("#ed3f24", 0, 4, 16); disc("#ab1d1b", 0, 4, 12);
    disc("#fb5131", -1, 2, 10); disc("#ffb873", -4, -2, 3);
    c.restore();
  }
  plate(cuts.wings, letter);
  function vine(w, h) {
    fill(glaze(h), -4, -4, w + 8, h + 8);
    for (const y of [2, h - 3]) fill("#efb943", 0, y, w, 2);
    const gold = brass(h);
    c.save(); c.translate(w / 2, h / 2);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      const ink = gradient(0, -22, 0, 23, "#fff194", "#e69023", "#ffe37c");
      raised(ink, "M0 8C43 27 76 -25 119 -14S174 24 208 12S249 -15 300 -7", 3.8);
      for (const [x, y, r] of [[0, 9, -0.47], [47, 7, 0.08], [79, -9, -0.63], [134, -9, 1.32], [190, 16, -0.58], [224, 4, 0.03], [263, -8, -0.38]]) {
        c.save(); c.translate(x, y); c.rotate(r);
        raised(ink, "M0 0Q8 -12 29 -5Q24 8 0 0");
        path("#97521a", "M4 -1Q12 -4 22 -4", 1);
        c.restore();
      }
      c.restore();
    }
    raised(gold, "M0 8Q-15 -9 0 -28Q15 -9 0 8");
    disc("#ffdd6f", 0, 15, 5); c.restore();
  }
  plate(cuts.vine, vine);
  plate(cuts.strap, (w, h) => {
    fill(glaze(h), -4, -4, w + 8, h + 8);
    fill(brass(14), -4, -3, w + 8, 14); fill("#bd6a1b", -4, h - 10, w + 8, 14);
    fill("#fff3a1", -4, h - 11, w + 8, 3);
    for (const x of [20, w / 2, w - 20]) {
      disc("#392d1d", x, 39, 10);
      disc(brass(h), x, 37, 9); disc("#fff4ab", x - 2, 34, 4);
    }
  });

  function walnut(w, h, count, tiled = false) {
    const inc = h / count;
    fill("#562a1b", -4, -4, w + 8, h + 8);
    for (let j = 0; j < count; j++) {
      const y = j * inc, x = 30 + roll() * (w - 60), cy = y + inc * 0.57;
      const base = tiled ? ["#bc6636", "#ed9d5c", "#cb783f"] : ["#6c3219", "#b26435", "#924123"];
      const dye = gradient(0, y, 0, y + inc, ...base);
      fill(dye, -4, y + 1.3, w + 8, inc - 2.8);
      fill("#ffcc7aac", -4, y + 2, w + 8, 1.8);
      for (let k = 0; k < inc * 0.83; k++) {
        const v = y + roll() * (inc - 8) + 4;
        const amp = (v - cy) / inc, left = roll() * w - 75;
        const end = Math.min(w + 4, left + 32 + roll() * 235);
        c.beginPath();
        for (let u = left; u <= end; u += 4) {
          const swale = (v > cy ? 1 : -1) * 5 * Math.exp(-(((u - x) / 26) ** 2)) * (1 - Math.abs(amp) * 1.68);
          c.lineTo(u, v + 1.5 * sin(u * 0.026 + v * 0.1) + swale + roll() * 0.6);
        }
        c.strokeStyle = k % 3 ? "#411c134a" : "#ffc88669"; c.lineWidth = roll() * 1.8 + 0.36; c.stroke();
      }
      if (j % 2) {
        c.fillStyle = "#491e1266";
        c.beginPath(); c.ellipse(x, cy, 11, 3.6, 0, 0, 2 * PI); c.fill();
        c.strokeStyle = "#efaa65"; c.lineWidth = 1.1; c.stroke();
      }
    }
    dust(w, h, 1280);
  }
  plate(cuts.plank, (w, h) => {
    walnut(w, h, 6, true);
    for (let j = 1; j < 6; j++) {
      const y = j * h / 6;
      fill("#78371e", -3, y - 1.74, w + 6, 3.48);
      fill("#431f12", -3, y - 0.87, w + 6, 1.74);
      fill("#ffd595", -3, y + 1.74, w + 6, 1.58);
    }
  });
  plate(cuts.post, (w, h) => walnut(w, h, 1));
  plate(cuts.launch, (w, h) => {
    fill(glaze(h), -3, -3, w + 6, h + 6);
    for (let i = 1; i < 5; i++) {
      fill("#001c2d", 0, i * h / 5, w, 1);
      fill("#7bb190", 0, i * h / 5 + 1, w, 1);
    }
    const metal = gradient(30, 0, 167, h, "#ffe370", "#fff1a7", "#ea9a28", "#ffdd55");
    for (const y of [36, 107]) {
      c.save(); c.translate(w / 2, y);
      raised(metal, "M0 0L72 60H35L0 31L-35 60H-72Z");
      path("#fff6b4", "M-65 57L0 3L65 57", 2); c.restore();
    }
    dust(w, h, 1990);
  });
  plate(cuts.foot, (w, h) => {
    fill(gradient(0, 0, w, h, "#ffe2ac", "#ebb677", "#cf8958"), -3, -3, w + 6, h + 6);
    for (const [r, ink] of [[48, "#ffe8b0"], [45, "#995633"], [40, "#d5995e"]]) {
      c.fillStyle = ink; c.beginPath(); c.roundRect(w / 2 - r, 90 - r, 2 * r, 126 + r, [r, r, 1, 1]); c.fill();
    }
    dust(w, h, 2140);
  });
  function ashlar(w, h, rows, cols) {
    fill("#996144", -3, -3, w + 6, h + 6);
    const dw = w / cols, dh = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols + 1; i++) {
      const x = dw * (i - 0.5 * (j % 2)), y = j * dh;
      const sandstone = ["#f8ce90", "#f6d39e", "#fcd9a0", "#f1c189"][Math.floor(roll() * 4)];
      c.fillStyle = gradient(0, y, 0, y + dh, "#ffefbd", sandstone, sandstone, "#daa46e");
      c.beginPath(); c.roundRect(x + 1, y + 1.4, dw - 2, dh - 2, 3); c.fill();
      fill("#fff2c9", x + 3, y + 1.4, dw - 5, 1.5);
      dust(w, h, 340);
    }
  }
  plate(cuts.wall, (w, h) => ashlar(w, h, 4, 1));
  plate(cuts.slab, (w, h) => ashlar(w, h, 4, 2));
  plate(cuts.wax, (w, h) => {
    walnut(w, h, 4);
    const ring = (color, r) => disc(color, w / 2, h / 2, r);
    ring("#552717", 149); ring(brass(h), 146); ring("#933514", 138);
    ring(gradient(0, 0, 90, h, "#e1351a", "#ff6934", "#ac171b", "#8c1719"), 132);
    ring("#ff7548", 116); ring("#9d1c1d", 112);
    ring(gradient(150, 39, 188, 255, "#ab181c", "#da2c20", "#e84121"), 106);
    dust(w, h, 2100);
    for (const s of [-1, 1]) {
      c.save(); c.translate(150 + s * 43, 150); c.rotate(-s * 0.17);
      const ink = gradient(-23, -50, 23, 54, "#fff6a9", "#ffc542", "#fff198");
      raised(ink, "M-22 -29L-22 -49Q-20 -65 0 -65Q21 -65 22 -49V-28Z");
      raised(ink, "M-22 -20H22L27 27C32 77 -30 77 -27 27Z");
      c.restore();
    }
  });
  plate(cuts.tile, (w, h) => {
    fill("#073337", -4, -4, w + 8, h + 8);
    for (let j = 3; j >= 0; j--) for (let k = -1; k < 5; k++) {
      const x = w / 4 * (k + (j % 2) * 0.5), y = j * h / 4;
      c.save(); c.translate(x, y - 22);
      path("#462f15", "M0 0H59V33C57 64 2 64 0 33Z");
      path(brass(50), "M1 0H58V32C57 62 2 62 1 32Z");
      path(gradient(0, 3, 0, 49, "#032b32", "#064b50", "#02867b"), "M2 0H57V30C56 58 3 58 2 30Z");
      path("#52b3a1", "M7 26Q7 40 22 42", 2.3);
      c.restore();
    }
  });
  plate(cuts.kick, (w, h) => {
    fill(glaze(h), -4, -4, w + 8, h + 8);
    for (const x of [2, w - 10]) fill(brass(h), x, 0, 8, h);
    for (const y of [39, 189]) {
      c.save(); c.translate(0, y);
      raised(brass(62), "M18 39L63 2L108 39V62L63 25L18 62Z"); c.restore();
    }
  });
  const final = document.createElement("canvas");
  final.width = final.height = 1024;
  const f = final.getContext("2d", { alpha: false });
  f.imageSmoothingQuality = "high"; f.drawImage(paper, 0, 0, 1024, 1024);
  return final.toDataURL("image/webp", 0.9);
}

const target = new URL("../../src/game/art/assets/courier.webp", import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const encoded = await page.evaluate(engrave, { dies, cuts });
  assert.ok(encoded.startsWith("data:image/webp;base64,"));
  const bytes = Buffer.from(encoded.split(",")[1], "base64");
  if (process.argv.includes("--check")) {
    assert.ok(readFileSync(target).equals(bytes), "Print differs. Compare Chromium and the installed serif face on the authoring host.");
  } else writeFileSync(target, bytes);
  console.log("Garden Post WebP", bytes.length, browser.version());
} finally {
  await browser.close();
}
