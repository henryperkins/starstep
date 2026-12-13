import * as THREE from "three";
import type { DoorDef } from "@/game/levels";
import type { SealProjection } from "@/game/course-rules";

type Brush = CanvasRenderingContext2D;
type Point = [number, number];

export function paint(width: number, height: number, draw: (brush: Brush) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function polygon(c: Brush, fill: string, ...points: Point[]) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function fill(c: Brush, color: string, d: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
}

function scuff(
  c: Brush,
  seed: number,
  count: number,
  length: number,
  depth: number,
  light: string,
  dark: string,
) {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < count; i++) {
    const x = rand() * 512,
      y = rand() * 512;
    const hue = rand() > 0.5 ? light : dark;
    const w = (0.2 + rand()) * length,
      h = (0.3 + rand()) * depth;
    const a = rand() * 0.46 - 0.23;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    polygon(c, hue, [0, 0], [w * 0.8, -h * 0.2], [w, h * 0.45], [w * 0.27, h]);
    c.restore();
  }
}

// Field study limestone and G1 leaf tablet, with a single name and a live
// threshold on each plaque. Gate glyphs must stay distinct without color.
export function limestone() {
  const texture = paint(512, 512, (c) => {
    c.fillStyle = "#e8ddc1";
    c.fillRect(0, 0, 512, 512);
    scuff(c, 486, 165, 66, 29, "#fff7d040", "#ac9d8028");
    scuff(c, 487, 700, 7, 5, "#fff9dc55", "#98816844");
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// A tiny landscape in the enamel. Paint the further ridges first, then pick
// out the near edges with a single warm brush stroke. Keep the sprout bold.
function meadowEnamel(c: Brush) {
  const sky = c.createLinearGradient(0, 0, 0, 322);
  sky.addColorStop(0, "#114259");
  sky.addColorStop(0.58, "#207974");
  sky.addColorStop(1, "#86bf99");
  c.fillStyle = sky;
  c.fillRect(22, -16, 468, 376);
  fill(
    c,
    "#cee8c564",
    "M22 154H91Q107 138 132 151Q151 123 175 150Q201 151 208 154ZM327 222Q346 212 357 213Q381 180 400 203Q420 190 435 208L490 217V222Z",
  );
  fill(c, "#376854", "M22 187Q73 184 147 249L251 302Q319 253 369 263T490 237V360H22Z");
  fill(c, "#679446", "M22 224Q72 210 199 288T490 258V360H22Z");
  fill(
    c,
    "#d9cd77",
    "M22 228Q88 227 156 272Q81 234 22 241ZM302 315Q376 308 490 267V273Q390 317 302 315Z",
  );
  fill(c, "#11493b", "M22 258Q77 248 171 291T378 328Q443 327 490 294V360H22Z");
  fill(c, "#9cb44e", "M22 334Q108 348 188 306Q260 277 384 332Q432 348 490 324V360H22Z");
  fill(c, "#f2d184", "M90 360Q120 327 201 318Q239 307 264 305L256 307Q147 341 170 360Z");
  for (const [x, y] of [
    [89, 190],
    [122, 203],
    [325, 263],
    [356, 253],
    [428, 231],
    [386, 253],
  ]) {
    c.save();
    c.translate(x, y);
    fill(c, "#10463c", "M-11 29L-4 5L-9 5L0 -17L9 5L5 5L11 29Z");
    fill(c, "#7a9c65", "M-10 24L-4 5L-9 5L0 -17L-3 6L0 6Z");
    c.restore();
  }
}

export function tablet(c: Brush, door: DoorDef, open: boolean) {
  const meadow = door.course === "meadow",
    isles = door.course === "clouds";
  const ink = meadow ? "#163b37" : isles ? "#193353" : "#542a29";
  const paper = "#fff4d6";
  c.save();
  c.fillStyle = ink;
  c.fillRect(0, 0, 512, 640);
  c.fillStyle = meadow ? "#315d57" : isles ? "#345e89" : "#9e4839";
  c.fillRect(22, 22, 468, 596);
  c.save();
  c.translate(0, 38);
  fill(c, ink, "M22 302Q128 232 260 290 T490 277V488H22Z");
  fill(
    c,
    meadow ? "#527c61" : isles ? "#5286af" : "#ba623d",
    "M22 315Q120 260 250 306T490 292V488H22Z",
  );
  fill(
    c,
    meadow ? "#7d9c66" : isles ? "#94cde1" : "#e2955b",
    "M22 326Q96 350 212 320T490 325V488H22Z",
  );
  if (meadow) {
    meadowEnamel(c);
    c.save();
    c.shadowColor = "#103435";
    c.shadowBlur = 13;
    c.shadowOffsetY = 8;
    fill(
      c,
      paper,
      "M256 296Q262 194 322 135Q255 172 241 250Q123 117 392 60Q362 263 269 241L266 295Z",
    );
    fill(
      c,
      "#d4eb85",
      "M243 297Q229 210 159 177Q202 207 214 261Q120 271 108 128Q242 146 240 222L254 294Z",
    );
    c.restore();
    fill(c, "#eac675", "M269 240Q321 219 375 91Q382 206 317 233Z");
    fill(c, "#81b156", "M112 138Q142 227 214 261Q120 266 112 138Z");
  } else if (isles) {
    c.beginPath();
    c.arc(256, 169, 91, 0, Math.PI * 2);
    c.strokeStyle = paper;
    c.lineWidth = 33;
    c.stroke();
    fill(c, "#bee3f7", "M90 233L175 207L175 246L90 261ZM422 192L337 218L337 179L422 162Z");
    fill(c, paper, "M130 166L47 184L80 148L137 127Z M382 252L465 234L432 270L375 291Z");
  } else {
    fill(c, paper, "M119 277V231H183V178H244V126H307V74H386V119H351V171H288V224H227V277Z");
    fill(c, "#ffd37e", "M140 126L214 55L230 137L191 112L152 161Z");
  }
  scuff(c, 95, 460, 9, 6, "#fffee50f", "#13333526");
  c.restore();
  c.fillStyle = ink;
  c.fillRect(18, 396, 476, 232);
  const trim = c.createLinearGradient(0, 0, 512, 256);
  trim.addColorStop(0, "#ad7534");
  trim.addColorStop(0.27, "#ffecad");
  trim.addColorStop(0.65, "#dcb26a");
  trim.addColorStop(1, "#ffe5a0");
  c.strokeStyle = trim;
  c.lineWidth = 5;
  c.stroke(new Path2D("M43 390V160Q256 -79 469 160V390 M46 395H466 M46 600H466"));
  c.lineWidth = 2;
  c.stroke(new Path2D("M33 390V155Q256 -99 479 155V390 M46 610H466"));
  c.textAlign = "center";
  c.font = "bold 72px Georgia, serif";
  c.fillStyle = paper;
  c.fillText(door.label, 256, 476, 442);
  c.strokeStyle = open ? "#c4ed97" : "#ffdb8e";
  c.lineWidth = 12;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(new Path2D(open ? "M88 547L106 565L140 524" : "M95 543V531A19 19 0 0 1 133 531V543"));
  if (!open) {
    c.fillStyle = "#ffdb8e";
    c.fillRect(82, 539, 64, 43);
    c.fillStyle = ink;
    c.fillRect(108, 550, 12, 22);
  }
  c.font = "bold 64px system-ui, sans-serif";
  c.fillStyle = paper;
  c.fillText(door.need + " crest" + (door.need === 1 ? "" : "s"), 296, 569, 255);
  c.restore();
}

// Same cut lines and raised facets as stage7-skykeep/inlay and followup/brass.
// The pending overlay is separate so the stone underneath stays unearned.
export function inlay(state: SealProjection["state"]) {
  return paint(256, 256, (c) => {
    c.setTransform(2, 0, 0, 2, 128, 128);
    const plate = (r: number, k: number, color: string) =>
      polygon(
        c,
        color,
        [-r + k, -r],
        [r - k, -r],
        [r, -r + k],
        [r, r - k],
        [r - k, r],
        [-r + k, r],
        [-r, r - k],
        [-r, -r + k],
      );
    const brass = state === "lit";
    if (brass) {
      plate(65, 0, "#75421f");
      plate(61, 9, "#fff8bd");
      polygon(c, "#a95c1e", [-61, 47], [61, -50], [61, 52], [52, 61], [-52, 61], [-61, 52]);
      plate(56, 7, "#e6a11e");
      plate(52, 6, "#ffdf6c");
      polygon(c, "#ffeb8c", [-52, 22], [-52, -46], [-46, -52], [46, -52], [52, -46], [52, -22]);
    } else {
      plate(65, 0, "#4b4141");
      plate(61, 8, "#b5a087");
      polygon(c, "#71604f", [-61, 52], [61, -50], [61, 53], [53, 61], [-53, 61]);
      plate(55, 7, "#887667");
      plate(48, 6, "#665955");
      plate(44, 5, "#807167");
    }
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      if (brass) {
        polygon(c, "#a96720", [-44, -39], [-39, -44], [-34, -39], [-39, -34]);
        polygon(c, "#fff6ab", [-43, -40], [-39, -44], [-35, -40], [-39, -36]);
      } else if (state === "pending") {
        polygon(
          c,
          "#432f29",
          [-62, -20],
          [-62, -53],
          [-53, -62],
          [-20, -62],
          [-20, -38],
          [-36, -38],
          [-38, -36],
          [-38, -20],
        );
        polygon(
          c,
          "#ffdb84",
          [-61, -23],
          [-61, -53],
          [-53, -61],
          [-23, -61],
          [-23, -43],
          [-40, -43],
          [-43, -40],
          [-43, -23],
        );
      } else {
        polygon(c, "#b4a08a", [-39, -36], [-36, -39], [-33, -36], [-36, -33]);
      }
    }
    const r = brass ? 48 : 40,
      k = brass ? 15 : 11;
    const rose: Point[] = [
      [0, -r],
      [k, -k],
      [r, 0],
      [k, k],
      [0, r],
      [-k, k],
      [-r, 0],
      [-k, -k],
    ];
    polygon(c, brass ? "#9a5721" : "#c2aa8a", ...rose);
    const scale = brass ? 0.81 : 0.88;
    c.translate(0, brass ? 0 : -2);
    c.scale(scale, scale);
    const facets = brass
      ? ["#fffdeb", "#fff5b7", "#fffef3", "#ffe794", "#fffbe0", "#ffeda3", "#fffef2", "#fff6be"]
      : ["#5d4c46", "#483f3c", "#554b47", "#a7957d", "#73665c", "#a7957d", "#5b5049", "#493f3b"];
    rose.forEach((p, i) => polygon(c, facets[i], [0, 0], p, rose[(i + 1) % 8]));
  });
}

export function pool(c: Brush) {
  c.translate(256, 256);
  const water = c.createRadialGradient(-22, -36, 44, 0, 0, 256);
  water.addColorStop(0, "#86d6c7");
  water.addColorStop(0.76, "#58b4be");
  water.addColorStop(0.92, "#418997");
  water.addColorStop(1, "#245569");
  c.fillStyle = water;
  c.fillRect(-256, -256, 512, 512);
  c.lineCap = "round";
  for (let i = 0; i < 15; i++) {
    const a = i * 2.3999;
    c.beginPath();
    c.arc(0, 0, 90 + 10 * i, a, a + 0.2 + (i % 5) * 0.12);
    c.lineWidth = i % 4 === 0 ? 8 : 4;
    c.strokeStyle = i % 4 === 0 ? "#f7f7cd" : "#c6f4d582";
    c.stroke();
  }
  fill(c, "#438b95", "M0 -92L20 -20L92 0L20 20L0 92L-20 20L-92 0L-20 -20Z");
  fill(c, "#bce6bc", "M0 -66L14 -14L66 0L14 14L0 66L-14 14L-66 0L-14 -14Z");
}
