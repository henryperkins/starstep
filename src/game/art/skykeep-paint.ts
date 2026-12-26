import * as THREE from "three";
import type { DoorDef } from "@/game/levels";
import type { gateCopy } from "@/game/progression";
import type { SealProjection } from "@/game/course-rules";

type Brush = CanvasRenderingContext2D;
type Point = [number, number];
export type Paint = (width: number, height: number, draw?: (brush: Brush) => void) => THREE.CanvasTexture;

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

/** Paint a canvas from blank. Setting its width clears it and its brush. */
export function repaint(canvas: HTMLCanvasElement, draw: (brush: Brush) => void) {
  const { width } = canvas;
  canvas.width = width;
  // Skykeep reads these paintings back into fresh WebGL textures on each
  // return. Ask for CPU backing up front to avoid copying between GPU contexts.
  draw(canvas.getContext("2d", { willReadFrequently: true })!);
}

// Skykeep's pictures by name. Each ramp belongs to one world.
const paintings = new WeakMap<THREE.Texture, Map<string, HTMLCanvasElement>>();

/** Paint a picture on the first visit and reuse its canvas on every return. */
export function painting(
  world: THREE.Texture, name: string, width: number, height: number, draw?: (brush: Brush) => void,
) {
  let made = paintings.get(world);
  if (!made) paintings.set(world, (made = new Map()));
  let canvas = made.get(name);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    if (draw) repaint(canvas, draw);
    made.set(name, canvas);
  }
  return canvas;
}

/** Paint them all again on the next visit. */
export function forgetPaintings(world: THREE.Texture) {
  paintings.delete(world);
}

/** Each visit has its own texture, which it filters, uploads and disposes. */
export function picture(
  world: THREE.Texture, name: string, width: number, height: number, draw?: (brush: Brush) => void,
  brushes?: (() => void)[],
) {
  const finish = () => painting(world, name, width, height, draw);
  // Blank until its turn in the queue, at its final size.
  const texture = new THREE.CanvasTexture(
    brushes ? Object.assign(document.createElement("canvas"), { width, height }) : finish(),
  );
  brushes?.push(() => {
    texture.image = finish();
    texture.needsUpdate = true;
  });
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
export function limestone(brushes: (() => void)[] | undefined, world: THREE.Texture) {
  // Three surfaces use precisely the same artwork. Reuse its pixels while
  // leaving texture filtering, uploads and disposal to each material.
  const texture = picture(world, "limestone", 512, 512, (c) => {
    c.fillStyle = "#e8ddc1";
    c.fillRect(0, 0, 512, 512);
    scuff(c, 486, 165, 66, 29, "#fff7d040", "#ac9d8028");
    scuff(c, 487, 700, 7, 5, "#fff9dc55", "#98816844");
  }, brushes);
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

// A small painted prospect behind a bold glyph. The horizon is below the
// symbol on both tablets so the negative space stays readable in grayscale.
function islesEnamel(c: Brush) {
  const sky = c.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, "#182f5c");
  sky.addColorStop(0.6, "#407ca9");
  sky.addColorStop(1, "#c5e4dc");
  c.fillStyle = sky;
  c.fillRect(22, 0, 468, 365);
  for (const [x, y, k] of [
    [48, 160, 1],
    [395, 129, 0.75],
    [358, 252, 1],
    [80, 285, 0.65],
    [40, 338, 1.2],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    fill(c, "#c2edfa96", "M0 0Q16 -14 36 -14Q60 -55 89 -23Q120 -31 136 -8L164 1Z");
    fill(c, "#fff5dfce", "M20 -7Q36 -16 39 -13Q65 -48 92 -18Q65 -36 43 -8Z");
    c.restore();
  }
  for (const [x, y, k] of [
    [62, 240, 0.55],
    [406, 196, 0.62],
    [259, 269, 1.1],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    fill(c, "#254568", "M-89 0L-34 -17L80 -5L39 54L9 49L-24 87L-68 28Z");
    fill(c, "#5186a1", "M-87 1L-17 14L-24 80L-40 41L-64 26Z");
    fill(c, "#183358", "M-11 21L78 -5L26 15L-19 74Z");
    fill(c, "#f9ce75", "M-95 -3L-34 -17L87 -9L76 6L-16 27L-87 9Z");
    fill(c, "#e4f7ef", "M-95 -3L-34 -19L87 -9L-15 14Z");
    c.restore();
  }
  const ring = c.createLinearGradient(131, 45, 348, 258);
  for (const [t, k] of [
    [0, "#fffde1"],
    [0.33, "#ffefaa"],
    [0.63, "#e2a450"],
    [0.86, "#fffad6"],
    [1, "#d68c3b"],
  ] as const)
    ring.addColorStop(t, k);
  for (const [radius, width, shade] of [
    [91, 51, "#193457"],
    [91, 40, ring],
    [91, 25, "#fff8de"],
  ] as const) {
    c.beginPath();
    c.arc(256, 150, radius, 0, 2 * Math.PI);
    c.strokeStyle = shade;
    c.lineWidth = width;
    c.stroke();
  }
  fill(c, "#213f63", "M85 258Q93 173 315 166Q440 156 433 97Q468 168 334 196Q128 215 85 258Z");
  fill(c, "#94e5ed", "M83 255Q105 180 318 161Q441 151 429 92Q465 161 330 184Q128 204 83 255Z");
  fill(c, "#fff9df", "M87 246Q117 178 316 161Q438 150 432 105Q435 160 315 172Q136 182 87 246Z");
  fill(
    c,
    "#f2f6e3",
    "M44 357Q80 327 101 331Q137 293 194 326L244 350Q315 344 338 323Q382 287 431 316L490 287V363H44Z",
  );
}

function emberEnamel(c: Brush) {
  const sky = c.createLinearGradient(0, 0, 0, 354);
  sky.addColorStop(0, "#4c2033");
  sky.addColorStop(0.68, "#bd4330");
  sky.addColorStop(1, "#ffba51");
  c.fillStyle = sky;
  c.fillRect(22, 0, 468, 364);
  fill(
    c,
    "#f5793b",
    "M33 230L81 209L104 150L118 207L153 196L174 230L223 194L271 219L380 136L407 194L462 128L488 202V359H33Z",
  );
  fill(
    c,
    "#682639",
    "M22 228L61 223L96 256L123 223L199 290L272 308L381 225L402 246L466 174L492 179V363H22Z",
  );
  fill(c, "#381c2a", "M22 292L153 273L247 322L370 277L431 221L489 228V364H22Z");
  fill(c, "#ffc966", "M427 225L365 291L263 317L341 336L271 363H129L291 335L204 317L349 283Z");
  fill(c, "#fff3ae", "M209 317L345 288L246 317L319 335L224 360H174L301 335Z");
  // Thick copper risers with a continuous bright tread.
  const step = new Path2D("M105 269V226H170V170H235V114H300V58H393V99H353V154H289V211H224V269Z");
  c.lineJoin = "round";
  c.strokeStyle = "#491b26";
  c.lineWidth = 18;
  c.stroke(step);
  c.fillStyle = "#ffdf87";
  c.fill(step);
  for (let i = 0; i < 4; i++) {
    const x = 105 + i * 65,
      y = 226 - i * 56;
    c.save();
    c.translate(x, y);
    fill(c, "#c76833", "M0 9L30 40H54V9Z");
    fill(c, "#fff7cf", "M0 0H66L49 13H8Z");
    c.restore();
  }
  fill(
    c,
    "#ff9e35",
    "M117 182Q79 139 132 103Q123 138 151 136Q136 85 203 46Q172 99 212 119L168 163Z",
  );
  fill(c, "#fffabe", "M123 171Q109 144 135 129Q137 142 151 142Q145 111 175 92Q161 128 186 137Z");
  for (let i = 0; i < 32; i++) {
    const x = 51 + ((i * 83) % 410),
      y = 106 + ((i * 121) % 209);
    if ((x < 160 && y < 101) || (x > 339 && y > 159) || (x < 83 && y > 160)) {
      c.fillStyle = "#ffcb67";
      c.fillRect(x, y, 3, 7);
    }
  }
}

// Three peaks, a split enamel band and the same four-point socket as the
// court beacon. The paving and the gate share a silhouette at different scales.
function diadem(c: Brush) {
  fill(c, "#292344", "M-118 -52L-46 -6L0 -87L46 -6L118 -52L91 58Q0 75 -91 58Z");
  fill(c, "#ffea98", "M-107 -39L-43 4L0 -72L43 4L107 -39L83 51Q0 66 -83 51Z");
  fill(c, "#dd803b", "M-107 -39L-58 31L-79 30ZM107 -39L58 31L79 30ZM0 -72L23 29L49 16Z");
  fill(c, "#fff9ce", "M-44 6L0 -72L-23 29L-54 19ZM-83 37Q0 45 83 37L82 43Q0 55 -82 43Z");
  fill(c, "#3f3262", "M0 -33L10 -9L32 0L10 9L0 31L-10 9L-32 0L-10 -9Z");
  fill(c, "#65e1cf", "M0 -20L6 -5L20 0L6 5L0 18L-6 5L-20 0L-6 -5Z");
}

export function crownInlay(c: Brush) {
  c.translate(128, 128);
  for (const [radius, ink] of [[127, "#342f4e"], [121, "#f4ba60"], [115, "#fff5ae"], [110, "#47376a"]] as const) {
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * Math.PI);
    c.fillStyle = ink;
    c.fill();
  }
  c.scale(0.85, 0.85);
  diadem(c);
}

function crownEnamel(c: Brush) {
  const sky = c.createLinearGradient(0, 5, 0, 360);
  sky.addColorStop(0, "#242457");
  sky.addColorStop(0.58, "#77518b");
  sky.addColorStop(1, "#ffc17c");
  c.fillStyle = sky;
  c.fillRect(22, 0, 468, 366);
  for (const [x, y, s] of [[95, 157, 5], [156, 85, 8], [328, 72, 5], [410, 141, 10], [367, 210, 4]]) {
    polygon(c, "#fff4ce", [x, y - s * 1.6], [x + s, y], [x, y + s * 1.6], [x - s, y]);
  }
  fill(c, "#ffdfab", "M22 300Q62 269 87 289Q109 241 157 279Q178 275 207 302H22ZM301 286Q328 251 366 265Q410 214 444 262Q466 248 490 265V288Z");
  for (const [x, y, scale] of [[71, 213, 0.7], [434, 184, 0.8], [149, 277, 0.72], [354, 283, 0.7], [254, 242, 1]]) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    fill(c, "#38315a", "M-29 170V43H-41L0 -34L41 43H29V170Z");
    fill(c, "#9c566a", "M-29 170V43H0V170ZM-41 43L0 -34L-12 43Z");
    c.fillStyle = "#ffdd8b";
    c.fillRect(-21, 58, 9, 23);
    c.fillRect(-40, 39, 80, 5);
    c.restore();
  }
  fill(c, "#30284e", "M22 345Q70 308 119 339Q161 313 196 349Q225 325 278 343Q300 303 354 333Q448 278 490 320V370H22Z");
  c.save();
  c.translate(256, 158);
  c.scale(1.21, 1.21);
  diadem(c);
  c.restore();
}

export function tablet(c: Brush, door: DoorDef, open: boolean, copy?: ReturnType<typeof gateCopy>, face = 0) {
  const meadow = door.course === "meadow",
    isles = door.course === "clouds", crown = door.course === "crown";
  const ink = meadow ? "#064335" : isles ? "#0b396f" : crown ? "#381a67" : "#781d17";
  const paper = "#fffada";
  c.save();
  c.fillStyle = ink;
  c.fillRect(0, 0, 512, 640);
  c.fillStyle = meadow ? "#315d57" : isles ? "#345e89" : "#9e4839";
  c.fillRect(22, 22, 468, 596);
  c.save();
  c.translate(0, face ? 29 : 38);
  if (face) c.scale(1, 0.785);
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
  } else if (isles) islesEnamel(c);
  else if (crown) crownEnamel(c);
  else emberEnamel(c);
  scuff(c, 95, 460, 9, 6, "#fffee50f", "#13333526");
  c.restore();
  c.fillStyle = ink;
  c.fillRect(18, face ? 268 : 396, 476, face ? 360 : 232);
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
  const compact = copy?.showDetail;
  if (face) {
    // Put the name on the fixed arch above the 1.52 cover line. The
    // faceted inner moulding has a shaded return below the lit reveal.
    const drop = c.createLinearGradient(0, 25, 0, 274);
    drop.addColorStop(0, "#1c1426d0");
    drop.addColorStop(0.44, "#1c142600");
    drop.addColorStop(1, "#1c142637");
    c.fillStyle = drop;
    c.fill(new Path2D("M44 275V160Q256 -79 468 160V275Z"));
    c.lineWidth = 13;
    c.strokeStyle = "#140f233d";
    c.stroke(new Path2D("M54 276V166Q256 -58 459 166V276"));
    c.fillStyle = trim;
    c.fillRect(32, 261, 448, 9);
    c.fillRect(36, 354, 440, 8);
    c.fillStyle = ink;
    c.fillRect(23, 388, 466, 18);
    c.strokeStyle = trim;
    c.lineWidth = 3;
    c.stroke(new Path2D("M44 390V588H468V390"));
  }
  c.font = face ? "800 77px system-ui, sans-serif" : compact ? "bold 60px Georgia, serif" : "bold 72px Georgia, serif";
  c.fillStyle = paper;
  c.fillText(door.label, 256, face ? 340 : compact ? 450 : 476, face ? 446 : 442);
  if (face) c.translate(0, -82);
  else if (compact) c.translate(0, -44);
  c.strokeStyle = open ? "#c4ed97" : "#ffdb8e";
  c.lineWidth = 12;
  c.lineCap = "round";
  c.lineJoin = "round";
  if (face === 2) {
    fill(c, "#ffda70", "M113 497L130 528L159 542L130 558L113 590L96 558L68 542L96 528Z");
    fill(c, paper, "M113 516L124 536L140 543L123 552L113 570L104 552L86 543L104 536Z");
  } else c.stroke(new Path2D(open ? "M88 547L106 565L140 524" : "M95 543V531A19 19 0 0 1 133 531V543"));
  if (!open) {
    c.fillStyle = "#ffdb8e";
    c.fillRect(82, 539, 64, 43);
    c.fillStyle = ink;
    c.fillRect(108, 550, 12, 22);
  }
  c.font = "bold 64px system-ui, sans-serif";
  c.fillStyle = paper;
  c.fillText(face === 2 ? "Complete" : copy?.caption ?? door.need + " crest" + (door.need === 1 ? "" : "s"), 296, 569, 255);
  if (face) c.translate(0, 38);
  if (compact) {
    const missing = copy.routes;
    c.font = missing.length > 1 ? "bold 31px system-ui, sans-serif" : "bold 42px system-ui, sans-serif";
    c.fillStyle = "#ffdf96";
    const lines = face === 2 ? ["All saved · Open"] : missing.length > 1 ? [missing[0], missing.slice(1).join(" · ")] : [missing[0] ?? copy.detail];
    lines.forEach((line, i) => c.fillText(line, 256, (lines.length > 1 ? 599 : 617) + 33 * i, 422));
  } else if (face) {
    c.font = "bold 40px system-ui, sans-serif";
    c.fillStyle = "#ffdf96";
    c.fillText(face === 2 ? "All saved · Open" : "Enter", 256, 617, 406);
  }
  c.restore();
}

// Same cut lines and raised facets as the original Skykeep inlay and brass studies.
// The pending overlay is separate so the stone underneath stays unearned.
export function inlay(state: SealProjection["state"], cut: boolean, target: Paint | THREE.CanvasTexture) {
  const live = typeof target === "function" ? undefined : target;
  if (live && live.userData.cut === cut) return live;
  const stroke = (c: Brush) => {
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
    if (cut) {
      const pending = state === "pending";
      plate(65, 0, "#51382c");
      plate(61, 8, brass ? "#fff0a7" : "#a88e71");
      polygon(c, brass ? "#bf741e" : "#edcc94", [-60, 51], [60, -47], [60, 51], [51, 60], [-51, 60]);
      plate(53, 7, brass ? "#b66a20" : "#382e30");
      plate(46, 6, brass ? "#ffda51" : "#52423e");
      const rose = new Path2D("M0 -46L14 -14L46 0L14 14L0 46L-14 14L-46 0L-14 -14Z");
      c.strokeStyle = brass ? "#994d16" : pending ? "#402520" : "#a8875e";
      c.lineWidth = 7;
      c.stroke(rose);
      c.fillStyle = brass ? "#fffce2" : "#322832";
      c.fill(rose);
      if (pending) {
        // Cut just the left half. The exposed right side and interrupted
        // corners remain visible even without motion, glow or color.
        fill(c, "#ffeba3", "M0 -44V44L-14 14L-44 0L-14 -14Z");
        c.strokeStyle = "#fff6dc";
        c.lineWidth = 11;
        c.stroke(new Path2D("M-55 -22V-55H-22 M55 22V55H22"));
        c.lineWidth = 5;
        c.stroke(new Path2D("M-2 -54V54"));
      } else if (brass) {
        fill(c, "#fffef4", "M0 -43L14 -14L44 0H0L-13 13L-43 0L-14 -14Z");
        fill(c, "#ef9728", "M0 0L43 0L14 14L0 44Z");
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          polygon(c, "#ffe998", [32, 21], [42, 31], [32, 41], [22, 31]);
        }
      }
      return;
    }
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
    // Short graver marks stay below the corners of the pending insert.
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.lineCap = "round";
      c.lineWidth = 1.75;
      c.strokeStyle = brass ? "#9e571a" : "#b79c79";
      c.stroke(new Path2D("M-37 -18Q-36 -33 -20 -36"));
      c.strokeStyle = brass ? "#fff3a1" : "#493934";
      c.stroke(new Path2D("M-34 -18Q-33 -30 -20 -33"));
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
  };
  const map = typeof target === "function" ? target(256, 256, stroke) : target;
  if (live) {
    repaint(live.image, stroke);
    live.needsUpdate = true;
  }
  map.userData.cut = cut;
  return map;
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
