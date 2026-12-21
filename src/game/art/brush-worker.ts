import { paints } from "./terrain-paint";

// Only this dedicated worker sees the tiny canvas adapter. It allows the
// same archived, seeded painting recipes to run without changing a study.
// Readback is deliberate. The owner can upload these exact sRGB pixels
// without waiting for the compositor to finish a queue of brush strokes.
function createElement(tag: string) {
  if (tag !== "canvas") throw new Error("The opening painter only makes canvases");
  const paper = new OffscreenCanvas(1, 1);
  if (!paper.getContext("2d", { willReadFrequently: true })) throw new Error("No 2D canvas");
  return paper;
}

type Role = keyof typeof paints;
const paintings = new Map<Role, HTMLCanvasElement>();
function paint(name: Role): HTMLCanvasElement {
  const existing = paintings.get(name);
  if (existing) return existing;
  const tile = paints[name](paint);
  paintings.set(name, tile);
  return tile;
}

if (typeof document === "undefined" && typeof self !== "undefined") {
  Object.defineProperty(self, "document", { value: { createElement } });
  self.onmessage = ({ data }: MessageEvent<Role[]>) => {
    try {
      for (const name of data) {
        const canvas = paint(name);
        const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
        self.postMessage({ name, pixels }, { transfer: [pixels.data.buffer] });
      }
      self.postMessage(null);
    } finally {
      paintings.clear();
      self.close();
    }
  };
}
