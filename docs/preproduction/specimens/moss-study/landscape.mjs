import { sheet } from "./atlas.mjs";

// All three studies reuse existing surfaces. No silhouettes beyond the support edge.
export function sod() {
  const { canvas, g, wash, rect, rand, stamp, path, speckle } = sheet(512, 512, 802);
  rect(wash(512, "#b9cc5e", "#8fad43", "#658444", "#476947", "#533f32"), 0, 0, 512, 512);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 19; i++) {
      const x = ((i + rand() * 0.8) * 512) / 19,
        h = 85 + rand() * 117;
      const color = [
        ["#375540", "#35523b", "#446940"],
        ["#557a3c", "#6d9144", "#59813e"],
        ["#9cb644", "#8eab43", "#86a044"],
      ][row][i % 3];
      for (const offset of [0, x < 256 ? 512 : -512]) {
        stamp(x + offset, [206, 112, 40][row], 0, 1, h / 100, () => {
          path(color, "M-24 0 L20 0 L12 48 Q-2 90 -9 102 L-11 57 L-19 77Z");
          path("#d1dc685e", "M-10 0 L4 0 L-5 61Z");
        });
      }
    }
  rect("#b6c94e", 0, 0, 512, 41);
  rect("#e2de77", 0, 0, 512, 12);
  g.scale(1, 3);
  speckle(512, 170, 1300, 3.5);
  return canvas;
}

export function bank() {
  const { canvas, rand, rect, path, stamp, speckle } = sheet(512, 512, 54);
  rect("#9b7653", 0, 0, 512, 512);
  // Broad strata wrap on both sides of the material. Inclusions stay inside the soil.
  for (const [y, ink] of [
    [55, "#b07e51"],
    [103, "#936e4e"],
    [179, "#9f714d"],
    [232, "#8b6046"],
    [304, "#a07751"],
    [393, "#916644"],
    [464, "#9b7653"],
  ]) {
    const k = rand() * 40 - 20;
    const line = "M0 " + y + " q72 0 133 " + k + " t145 -2 t111 4 Q452 " + y + " 512 " + y;
    path(ink, line + " V512 H0Z");
    path("#714e3988", line, 5);
    path("#deb06d99", line, 1.7);
  }
  for (let i = 0; i < 167; i++) {
    const x = rand() * 512,
      y = rand() * 512;
    const shade = i % 2 ? "#e3b77939" : "#583b2f42";
    const k = rand() * 0.86 + 0.28;
    for (const dx of [0, x < 256 ? 512 : -512]) {
      stamp(x + dx, y, 0, k, k, () =>
        path(shade, "M-45 0 L-18 -5 L-9 -10 L38 -7 L62 0 L14 5 L-30 6Z"),
      );
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = 18 + rand() * 475,
      y = 14 + rand() * 480;
    const k = 0.3 + rand() * 0.78;
    stamp(x, y, rand() - 0.5, k, k, () => {
      path("#654630", "M-12 1 L-8 -5 L0 -8 L12 -3 L14 2 L6 9 L-7 7Z");
      path("#c59d6b", "M-10 -1 L-6 -5 L0 -8 L12 -3 L7 3 L-7 4Z");
      path("#ecc48a", "M-8 -4 L0 -8 L7 -5 L-5 -3Z");
    });
  }
  speckle(512, 512, 4300, 2.6);
  return canvas;
}

// A quiet painted panorama on the original sky sphere. Keep the skyline soft so
// nothing in the distance suggests another landing or a collectible.
export function sky() {
  const w = 2048,
    h = 1024;
  const { canvas, g, rect, rand, path, dot, stamp } = sheet(w, h, 7498);
  const blue = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of [
    [0, "#397ccc"],
    [0.34, "#63abec"],
    [0.435, "#8bcef2"],
    [0.51, "#d7eff0"],
    [0.65, "#e3f3d7"],
    [1, "#c3e9cf"],
  ])
    blue.addColorStop(t, c);
  rect(blue, 0, 0, w, h);
  function repeat(x, y, s, paint) {
    for (const offset of [0, x < w / 2 ? w : -w]) stamp(x + offset, y, 0, s, s, paint);
  }
  for (let i = 0; i < 39; i++) {
    const x = rand() * w,
      y = 348 + rand() * 161;
    repeat(x, y, rand() * 0.62 + 0.21, () => {
      dot("#fffde594", 0, 0, 58, 2.3);
      dot("#f6fcf9c4", -33, -5, 17, 1.6);
    });
  }
  function cloud() {
    path(
      "#fefcee",
      "M-93 3 Q-88 -3 -76 -4 Q-73 -14 -59 -10 Q-56 -26 -32 -20 Q-17 -49 4 -37 Q23 -37 31 -18 Q46 -25 56 -9 Q79 -10 85 1 Q30 9 -93 3Z",
    );
    path(
      "#e6f1ed",
      "M-86 3 Q-59 -10 -45 -5 Q-39 -16 -27 -13 Q-12 -37 8 -29 Q23 -28 30 -11 Q45 -16 53 -3 Q68 -7 85 1 L52 6 L68 8 Q32 14 -32 6Z",
    );
    path(
      "#c7e4ee",
      "M-65 4 Q-46 -3 -35 1 Q-19 -14 7 -2 Q16 -11 33 -5 Q46 -10 51 0 L74 1 Q8 9 -65 4Z",
    );
    dot("#fffff0b0", 14, 10, 28, 1.5);
  }
  for (let i = 0; i < 14; i++)
    repeat(((i + rand() * 0.52) * w) / 14, 419 + rand() * 45, 0.55 + rand() * 0.7, cloud);
  for (const x of [1340, 1690]) repeat(x, 490, 1, cloud);
  // Receding blue ridges have no flat tops, detail cues or contact shadows.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 18; i++) {
      const x = ((i + rand() * 0.6) * w) / 18;
      const size = 0.65 + rand() * 0.58;
      repeat(x, 586 + row * 19, size, () => {
        path(
          row ? "#91bdc8" : "#a1cad9",
          "M-154 64 L-95 -2 Q-70 -21 -57 -44 Q-46 -77 -21 -69 Q-4 -101 20 -68 Q32 -47 57 -39 Q69 -10 154 71Z",
        );
        path(
          row ? "#a7ced0" : "#b8dce2",
          "M-95 -2 Q-70 -21 -57 -44 Q-46 -77 -21 -69 Q-4 -101 20 -68 Q3 -78 -8 -56 L-15 -43 Q-33 -48 -48 -28Z",
        );
      });
    }
  const haze = g.createLinearGradient(0, 475, 0, 652);
  haze.addColorStop(0, "#d5eeee00");
  haze.addColorStop(0.64, "#dbf1ead6");
  haze.addColorStop(1, "#e3f3d7");
  rect(haze, 0, 475, w, 177);
  rect("#e3f3d7", 0, 652, w, h - 652);
  for (let i = 0; i < 22; i++) {
    g.globalAlpha = 0.55;
    repeat(((i + rand() * 0.65) * w) / 22, 573 + rand() * 48, 1 + rand(), cloud);
  }
  g.globalAlpha = 1;
  return canvas;
}
