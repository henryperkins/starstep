import { produced } from "@/game/production";
import { supplyBrushes, type BrushSources } from "@/game/art/terrain";
import type { Texture } from "three";
import limestone from "./assets/brush-limestone.webp?url";
import timber from "./assets/brush-timber.webp?url";
import bank from "./assets/brush-bank.webp?url";
import grain from "./assets/brush-grain.webp?url";
import sod from "./assets/brush-sod.webp?url";
import orchard from "./assets/brush-orchard.webp?url";

// Start as soon as this integrated entry is evaluated. A painter that
// the network cannot beat still works from the original seeded recipe.
function request() {
  const sheets: BrushSources = new Map();
  for (const [key, url] of Object.entries({ bank, orchard, sod, timber, limestone, grain })) {
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "low";
    image.src = url;
    sheets.set(key, image);
    void image.decode().catch(() => sheets.delete(key));
  }
  return sheets;
}

const query = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
let first = query && query.get("p4-art") !== "graybox" && query.get("p4-load") !== "before" &&
  produced("garden") ? request() : undefined;

export function takeBrushes(ramp: Texture) {
  supplyBrushes(ramp, first ?? request());
  first = undefined;
}
