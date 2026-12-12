// Original, reproducible sRGB studies. The seed is local to each surface.
function brush(seed) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d");
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function box(color, x = 0, y = 0, w = 512, h = 512) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function path(color, d, weight = 0) {
    const shape = new Path2D(d);
    if (weight) {
      g.lineWidth = weight;
      g.strokeStyle = color;
      g.stroke(shape);
    } else {
      g.fillStyle = color;
      g.fill(shape);
    }
  }
  // Wrap every brush mark as a whole so its strokes agree across tile boundaries.
  function stamp(count, draw) {
    for (let i = 0; i < count; i++) {
      const x = rand() * 512,
        y = rand() * 512;
      const mark = draw(i);
      for (const dx of [0, x < 256 ? 512 : -512]) {
        for (const dy of [0, y < 256 ? 512 : -512]) {
          g.save();
          g.translate(x + dx, y + dy);
          mark();
          g.restore();
        }
      }
    }
  }
  function scuff(n, length, depth, light, dark) {
    stamp(n, () => {
      const color = rand() > 0.5 ? light : dark;
      const w = (0.2 + rand()) * length,
        h = (0.3 + rand()) * depth,
        angle = rand() * 0.46 - 0.23;
      return () => {
        g.rotate(angle);
        g.scale(w, h);
        path(color, "M-1 0 L-.4 -.52 L.82 -.34 L.42 -.1 L1 .03 L.2 .42 L-.74 .36Z");
      };
    });
  }
  return { canvas, g, rand, box, path, stamp, scuff };
}

function meadow() {
  const { canvas, g, box, scuff, stamp, rand, path } = brush(132);
  box("#729452");
  scuff(80, 82, 52, "#e3db602d", "#2b6f5716");
  scuff(490, 22, 9, "#e3ef8a1b", "#235b431a");
  scuff(2100, 3, 2, "#edf59f30", "#395d4b26");
  stamp(40, () => {
    const s = 0.32 + rand() * 0.48,
      rot = rand() * 6.28;
    return () => {
      g.rotate(rot);
      g.scale(s, s);
      path("#395f4780", "M-13 3 Q-5 -1 10 2 L6 5 L-7 6Z");
      path("#5a8046", "M-4 4 Q-7 -4 -13 -6 Q-4 -6 0 2 Q-1 -7 8 -12 L4 2 L14 -4 L7 4Z");
      path(
        "#b7ce69",
        "M-5 2 Q-8 -4 -16 -7 Q-5 -7 -1 1 M0 0 Q-1 -11 8 -13 Q3 -8 3 -1 M5 1 Q10 -5 16 -5 L10 0Z",
      );
    };
  });
  return canvas;
}

function bank() {
  const { canvas, box, rand, path, scuff } = brush(81);
  box("#9b7653");
  // Undulating strata with a shared tangent at the left/right seam.
  for (let i = 0; i < 7; i++) {
    const y = 22 + i * 78;
    const line = `M0 ${y} c80 0 120 ${rand() * 70 - 35} 260 0 S432 ${y} 512 ${y}`;
    path(i % 2 ? "#856447" : "#ab805b", line + " v90 h-512Z");
    path("#624738", line, 5);
  }
  scuff(310, 29, 14, "#edbc8840", "#46292240");
  scuff(950, 4, 3, "#ffedb640", "#391d2633");
  for (let i = 0; i < 20; i++) {
    const x = 24 + rand() * 464,
      y = 28 + rand() * 456;
    path("#684933", `M${x} ${y} l-9 9 5 7 18 -1 5 -7 -8 -8Z`);
    path("#d1aa7b", `M${x} ${y} l-9 9 15 1 5 -7 -2 -3Z`);
  }
  return canvas;
}

function sod() {
  const { canvas, box, rand, path, scuff } = brush(18);
  box("#476947");
  box("#709547", 0, 0, 512, 295);
  for (let i = 0; i < 24; i++) {
    const x = (i * 512) / 24;
    path(i % 2 ? "#678642" : "#79974a", `M${x} 185 h22 v${120 + rand() * 95} l-11 43 -11 -80Z`);
  }
  box("#92b154", 0, 0, 512, 142);
  box("#bdd16e", 0, 0, 512, 38);
  scuff(260, 9, 22, "#d1ed7840", "#304f322b");
  return canvas;
}

function timber() {
  const { canvas, g, box, path, rand } = brush(27);
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(0, i * 128);
    box(["#c79458", "#d19c60", "#bf8651", "#d9a668"][i], 0, 0, 512, 128);
    const knot = [134, 335, 249, 393][i];
    for (let j = 0; j < 46; j++) {
      const h = 10 + rand() * 108;
      const d = (h < 64 ? -1 : 1) * Math.exp(-Math.abs(h - 64) / 21) * 19;
      const y = h + rand() * 9 - 4;
      path(
        j % 3 ? "#713b2426" : "#ffe09949",
        `M0 ${h} Q${knot - 54} ${y} ${knot - 33} ${y + d * 0.48} q31 ${d} 66 0 Q${knot + 84} ${y} 512 ${h}`,
        0.6 + rand() * 3,
      );
    }
    path("#7f4d3299", `M${knot - 21} 64 q19 -13 43 0 q-24 12 -43 0Z`);
    path("#d6a560", `M${knot - 10} 64 q7 -7 17 0Z`);
    box("#8c512d", 0, 124, 512, 4);
    box("#f9ca8a", 0, 0, 512, 4);
    box("#ac703a", 0, 119, 512, 5);
    for (const x of [33, 479]) {
      for (const [y, r, c] of [
        [66, 9, "#f5c581"],
        [64, 9, "#774428"],
        [64, 6, "#a46a3a"],
      ]) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = c;
        g.fill();
      }
    }
    g.restore();
  }
  return canvas;
}

function grain() {
  const { canvas, g, box, scuff } = brush(39);
  box("#b77745");
  for (let i = 0; i < 4; i++) {
    g.save();
    g.beginPath();
    g.rect(i * 128, 0, 128, 512);
    g.clip();
    for (let k = 1; k < 15; k++) {
      g.beginPath();
      g.ellipse(i * 128 + 35, 390, k * 12, k * 48, -0.04, 0, Math.PI * 2);
      g.strokeStyle = k % 2 ? "#89492d" : "#ce9253";
      g.lineWidth = 3;
      g.stroke();
    }
    box("#77412e", i * 128, 0, 5, 512);
    g.restore();
  }
  scuff(330, 9, 15, "#fff3bb29", "#753d2f24");
  return canvas;
}

function limestone() {
  const { canvas, box, scuff } = brush(486);
  box("#e8ddc1");
  scuff(165, 66, 29, "#fff7d040", "#ac9d8028");
  scuff(700, 7, 5, "#fff9dc55", "#98816844");
  return canvas;
}

function tablet(name) {
  const { canvas, g, box, path, scuff } = brush(95);
  box("#213e40");
  box("#315d57", 22, 22, 468, 468);
  path("#193f3d", "M24 302Q128 232 260 290 T490 277V488H24Z");
  path("#527c61", "M24 315Q120 260 250 306T490 292V488H24Z");
  path("#7d9c66", "M24 326Q96 350 212 320T490 325V488H24Z");
  path("#213e40", "M24 354H490V488H24Z");
  path(
    "#e8ddc1",
    "M256 296Q262 194 322 135Q255 172 241 250Q123 117 392 60Q362 263 269 241L266 295Z",
  );
  path(
    "#bad483",
    "M243 297Q229 210 159 177Q202 207 214 261Q120 271 108 128Q242 146 240 222L254 294Z",
  );
  path("#e8ddc1", "M42 96V64L76 38 H436L470 64V96 M44 460H468", 4);
  scuff(460, 9, 6, "#fffee50f", "#13333526");
  g.textAlign = "center";
  g.font = "bold 59px 'DejaVu Serif',serif";
  g.fillStyle = "#fff4d6";
  g.fillText(name, 256, 430, 406);
  return canvas;
}

export const paints = { meadow, bank, sod, timber, grain, limestone, tablet };
