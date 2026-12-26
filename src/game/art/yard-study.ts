import { CanvasTexture, Mesh, MeshToonMaterial, type Group, type Texture } from "three";

export function yardChoice(query: URLSearchParams | null) {
  const values = query?.getAll("yard");
  const choice = values?.length === 1 ? values[0] : null;
  if (choice === "today") return; // Original sand, retained for matched comparisons.
  return choice === "code" ? "code" : "painted";
}

type Choice = NonNullable<ReturnType<typeof yardChoice>>;
const sheets = new WeakMap<Texture, { choice: Choice; tile: HTMLCanvasElement }>();

// Only called for illustrated Skykeep. Its one sand batch is piece 21.
// The original CPU sand canvas also supplies Meadow and must stay untouched.
export async function paintYard(
  root: Group,
  ramp: Texture,
  choice: Choice,
  signal: AbortSignal,
  bake: () => HTMLCanvasElement | Promise<HTMLCanvasElement>,
) {
  const yard = root.getObjectByName("terrain-sand");
  if (signal.aborted || !(yard instanceof Mesh) || !(yard.material instanceof MeshToonMaterial))
    return;
  const material = yard.material;
  const old = material.map;
  if (!old) return;

  // The return path matches tiles by image identity before the next draw.
  const saved = sheets.get(ramp);
  const source = saved?.choice === choice ? saved.tile : bake();
  const tile = source instanceof Promise ? await source : source;
  if (signal.aborted || material.map !== old) return;
  if (tile !== saved?.tile) {
    sheets.set(ramp, { choice, tile });
    tile.addEventListener(
      "contextlost",
      () => {
        if (sheets.get(ramp)?.tile === tile) sheets.delete(ramp);
      },
      { once: true },
    );
  }

  const map = new CanvasTexture(tile);
  map.name = "yard-" + choice;
  map.colorSpace = old.colorSpace;
  map.wrapS = old.wrapS;
  map.wrapT = old.wrapT;
  map.flipY = old.flipY;
  map.anisotropy = old.anisotropy;
  // The existing sand UVs repeat every four metres. Keep both finishes at
  // the same scale and set the brushwork a little off the axis of the wall.
  map.repeat.setScalar(4 / 9.5);
  map.rotation = 0.23;
  material.map = map;
  old.dispose();
}

function paper(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("No yard painting context");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

export function earthFromTile(image: HTMLImageElement) {
  // Blend a narrow overlap on each axis. A nominally seamless painting
  // can still have a hard edge after resizing and WebP compression.
  const overlap = 24,
    size = 512 + overlap;
  const g = paper(size);
  g.drawImage(image, 0, 0, size, size);
  const pixels = g.getImageData(0, 0, size, size);
  const p = pixels.data;
  for (const [step, row] of [
    [4, size * 4],
    [size * 4, 4],
  ]) {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < overlap; x++) {
        const t = (x + 0.5) / overlap;
        for (let k = 0; k < 3; k++) {
          const i = y * row + x * step + k;
          p[i] = p[i] * t + p[i + 512 * step] * (1 - t);
        }
      }
  }
  // Lighten the orange clay to buff under the warm Keep light.
  for (let i = 0; i < p.length; i += 4) {
    const grain = (p[i + 1] - 172) * 0.4;
    p[i] += grain + 3;
    p[i + 1] += grain + 13;
    p[i + 2] += grain + 27;
  }
  g.canvas.width = g.canvas.height = 512;
  g.putImageData(pixels, 0, 0);
  return g.canvas;
}

export function earthFromPaint(grass: HTMLImageElement, stone: HTMLImageElement) {
  const g = paper();
  let seed = 21;
  const pick = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = "#eabc89";
  g.fillRect(0, 0, 512, 512);

  // Take the brushwork inside the limestone blocks, well clear of the
  // mortar. Feather each dab to zero and wrap it across both tile edges.
  const cuts = [
    [86, 32],
    [246, 180],
    [382, 330],
    [495, 466],
    [349, 38],
    [48, 752],
    [709, 746],
  ];
  const dab = paper(96);
  const fade = dab.createRadialGradient(48, 48, 6, 48, 48, 47);
  fade.addColorStop(0, "#fffb");
  fade.addColorStop(1, "#fff0");
  for (let i = 0; i < 170; i++) {
    const [u, v] = cuts[Math.floor(pick() * cuts.length)];
    dab.globalCompositeOperation = "copy";
    dab.drawImage(stone, u, v, 120, 72, 0, 0, 96, 96);
    dab.globalCompositeOperation = "destination-in";
    dab.fillStyle = fade;
    dab.fillRect(0, 0, 96, 96);
    const x = pick() * 512,
      y = pick() * 512,
      angle = pick() * Math.PI * 2;
    const w = 34 + pick() * 70,
      h = w * 0.6;
    for (const dx of [-512, 0, 512])
      for (const dy of [-512, 0, 512]) {
        if (Math.abs(x + dx - 256) > 256 + w || Math.abs(y + dy - 256) > 256 + w) continue;
        g.save();
        g.translate(x + dx, y + dy);
        g.rotate(angle);
        g.drawImage(dab.canvas, -w, -h, w * 2, h * 2);
        g.restore();
      }
  }

  // Borrow the lawn's grain without its green pigment.
  g.globalCompositeOperation = "luminosity";
  g.globalAlpha = 0.14;
  g.drawImage(grass, 0, 0, 512, 512);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    g.fillStyle = i % 2 ? "#fff3c53d" : "#9b5b3e33";
    g.fillRect(pick() * 512, pick() * 512, 1 + pick() * 2, 1 + pick());
  }
  return g.canvas;
}
