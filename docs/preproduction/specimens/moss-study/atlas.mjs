// An sRGB study atlas for all six forms. Canvas coordinates run down from the top.
export const regions = {
  coat: [3, 3, 506, 188],
  eye: [4, 202, 120, 120],
  soles: [134, 204, 122, 114],
  bark: [268, 204, 240, 114],
  canopy: [3, 334, 506, 175],
};

export function sheet(width, height, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function rect(ink, x, y, w, h) {
    g.fillStyle = ink;
    g.fillRect(x, y, w, h);
  }
  function wash(h, ...colors) {
    const fill = g.createLinearGradient(0, 0, 0, h);
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
    return fill;
  }
  function path(ink, d, line = 0) {
    const p = new Path2D(d);
    if (line) {
      g.strokeStyle = ink;
      g.lineWidth = line;
      g.stroke(p);
    } else {
      g.fillStyle = ink;
      g.fill(p);
    }
  }
  function dot(ink, x, y, w, h = w, a = 0) {
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    g.fillStyle = ink;
    g.fill();
  }
  function stamp(x, y, a, w, h, paint) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(w, h);
    paint();
    g.restore();
  }
  function leaf(ink, x, y, w, h, a) {
    stamp(x, y, a, w, h, () => path(ink, "M0 1 Q-1.65 -.1 0 -1 Q1.3 -.02 0 1Z"));
  }
  function speckle(w, h, count, r, light = "#ffffbc22", dark = "#122f371e") {
    for (let i = 0; i < count; i++) {
      const s = (0.35 + rand()) * r;
      dot(i % 2 ? light : dark, rand() * w, rand() * h, s, s * (0.26 + rand() * 0.38), rand() * 5);
    }
  }
  return { canvas, g, rect, rand, wash, path, dot, stamp, leaf, speckle };
}

export function paint() {
  const { canvas, g, rand, rect, wash, path, dot, leaf, stamp, speckle } = sheet(512, 512, 837);
  rect("#476947", 0, 0, 512, 512);
  function panel(name, fn) {
    const [x, y, w, h] = regions[name];
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(-3, -3, w + 6, h + 6);
    g.clip();
    g.lineCap = "round";
    g.lineJoin = "round";
    fn(w, h);
    g.restore();
  }
  panel("coat", (w, h) => {
    rect(wash(h, "#bbcc58", "#85a23f", "#587c3a", "#355e43", "#214439"), -3, -3, w + 6, h + 6);
    // The moss is a pattern on the rounded surface. Nothing breaks the crown.
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 33; col++) {
        const x = ((col + rand() * 0.7) * w) / 33,
          y = 8 + row * 16 + rand() * 13;
        if (Math.abs(x - 253) < 60 && y > 48) continue;
        const side = x < 253 ? -1 : 1;
        const tint = ["#38563350", "#526b386e", "#c3da6652", "#e6e88569"][Math.floor(rand() * 4)];
        leaf(tint, x, y, 2 + rand() * 3, 4 + rand() * 5, -side * (0.25 + rand() * 0.65));
        if (col % 3 === 1) leaf("#e6eb9066", x + side * 5, y - 4, 1.8, 3.5, side * 0.27);
      }
    }
    speckle(w, h, 2500, 1.4);
    // Folded oat-coloured bib with a two-lobed upper edge.
    const bib =
      "M253 94 C240 85 225 91 212 111 Q199 129 196 151 Q191 177 219 185 Q253 192 287 185 Q315 177 310 151 Q307 129 294 111 C281 91 266 85 253 94Z";
    path("#304a36a0", bib, 5);
    path(wash(185, "#fffcdb", "#fff4cc", "#ffedbb", "#e5bf84"), bib);
    g.save();
    g.clip(new Path2D(bib));
    speckle(w, h, 1800, 1.05, "#fff9df60", "#b47c3629");
    for (const [x, y, k] of [
      [239, 139, 1],
      [267, 139, 1],
      [253, 150, 0.8],
    ]) {
      stamp(x, y, 0, k, k, () => path("#c3914d7b", "M-6 -2 Q-5 3 0 5 Q5 3 6 -2 L0 1Z"));
    }
    g.restore();
    // A moss-green seam, small curved mouth and a flush seed marking.
    path("#4a392b", "M247 104 Q252 99 259 104", 2.75);
    dot("#3c372d", 247, 104, 1.48);
    dot("#3c372d", 259, 104, 1.48);
    for (const side of [-1, 1]) {
      const x = 253 + side * 29;
      dot("#27493699", x, 74, 24, 36, 0.04 * side);
      dot("#c57644bb", 253 + side * 49, 100, 10, 5, side * -0.35);
      for (const [dx, y] of [
        [47, 98],
        [55, 95],
        [51, 103],
      ])
        dot("#ffe49e", 253 + side * dx, y, 1.7, 2.05);
      leaf("#ccdd73", 253 + side * 10, 35, 3, 6.5, -side * 0.85);
      leaf("#f1e8a3", 253 + side * 10, 34, 1.6, 4, -side * 0.85);
    }
    leaf("#e6e683", 253, 30, 3.4, 8, 0);
  });
  panel("eye", (w, h) => {
    rect("#162f2f", -3, -3, w + 6, h + 6);
    dot("#436744", 60, 61, 58, 59);
    dot("#172e2a", 60, 60, 56, 57);
    dot(wash(122, "#fffcdf", "#fffbe9", "#fff2c9", "#dfc58f"), 60, 60, 51, 52);
    // Mirrored eye charts turn the pupils slightly inward.
    dot("#23352b", 54, 64, 30, 37);
    dot(wash(105, "#151d27", "#1a2a31", "#273940", "#457571"), 54, 64, 28, 35);
    dot("#18232a", 54, 57, 24, 27);
    dot("#fffef1", 46, 45, 10.2, 11.5);
    dot("#d2f4e8", 68, 76, 4, 4.4);
  });
  panel("soles", (w, h) => {
    rect(wash(h, "#402f2a", "#4c322a", "#663e2b", "#392b29", "#2f2425"), -3, -3, w + 6, h + 6);
    for (let i = 0; i < 3; i++) {
      const x = 43 + i * 18;
      dot("#aa6945", x, 48 + Math.abs(i - 1) * 3, 6, 11, (i - 1) * 0.22);
      dot("#d69568", x, 45 + Math.abs(i - 1) * 3, 3.5, 5);
    }
    speckle(w, h, 250, 0.8);
  });
  panel("bark", (w, h) => {
    rect(wash(h, "#4f3126", "#77442e", "#a76c40", "#65442f"), -3, -3, w + 6, h + 6);
    for (let i = 0; i < 23; i++) {
      const x = rand() * w,
        y = rand() * 70;
      stamp(x, y, rand() * 0.4 - 0.2, 1, 1, () => {
        path("#402b2690", "M-1 -32 L3 11 L0 41 L6 86 L-4 33 L-1 12Z");
        path("#e1a061a8", "M4 0 L6 23 L3 34Z");
      });
    }
    for (const x of [36, 136, 208]) {
      dot("#5c3426", x, 59, 9, 16, 0.14);
      dot("#c38147", x, 58, 6.5, 11, 0.14);
      dot("#6b402b", x, 58, 4, 8, 0.14);
    }
    speckle(w, h, 520, 1.6);
  });
  panel("canopy", (w, h) => {
    rect(
      wash(h, "#d2df6a", "#aaca52", "#78a442", "#527e3f", "#305e43", "#254539"),
      -3,
      -3,
      w + 6,
      h + 6,
    );
    // Broken overlapping leaf clusters. Keep the undercut cool and quiet.
    for (let j = 6; j >= 0; j--)
      for (let i = -1; i < 23; i++) {
        const x = (i + rand() * 0.8) * 24,
          y = j * 22 + rand() * 21,
          a = rand() * 1.7 - 0.85;
        const pale = rand() < 0.3 ? "#ffec8773" : "#c6e06b62";
        const shade = j < 3 ? "#6288396b" : "#143e3570";
        for (const offset of [-0.5, 0.48]) {
          const k = 9 + rand() * 8;
          leaf(shade, x + offset * 13, y + 5, 10, k, a + offset);
          leaf(rand() > 0.4 ? pale : "#8bb74c7f", x + offset * 13, y, 9, k, a + offset);
          leaf("#fffbad4a", x + offset * 13 - 1, y - 2, 2, k * 0.62, a + offset);
        }
      }
    speckle(w, h, 2100, 2.35);
  });
  return canvas;
}
