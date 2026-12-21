import { produced } from "@/game/production";
import { supplyBrushes, type BrushSources } from "@/game/art/terrain";
import { paintQueue } from "./brush-queue";
import type { Texture } from "three";
import limestone from "./assets/brush-limestone.webp?url";
import timber from "./assets/brush-timber.webp?url";
import bank from "./assets/brush-bank.webp?url";
import grain from "./assets/brush-grain.webp?url";
import sod from "./assets/brush-sod.webp?url";
import orchard from "./assets/brush-orchard.webp?url";

// Start as soon as this integrated entry is evaluated. A painter that
// the network cannot beat still works from the original seeded recipe.
function request(sheets: BrushSources, retry = false) {
  for (const [key, url] of Object.entries({ bank, orchard, sod, timber, limestone, grain })) {
    if (retry && (!sheets.has(key) || sheets.get(key))) continue;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "low";
    image.src = url;
    sheets.set(key, image);
    void image.decode().catch(() => sheets.delete(key));
  }
}

const query = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
function startBrushes() {
  if (query?.get("p5-paint") !== "files" && location.protocol !== "file:" &&
    typeof Worker === "function" && typeof OffscreenCanvas === "function") {
    try {
      const worker = new Worker(new URL("./brush-worker.ts", import.meta.url), { type: "module" });
      return paintQueue(worker, queue => request(queue, true));
    } catch { /* Use the compact images if a worker cannot start. */ }
  }
  const sheets: BrushSources = new Map();
  request(sheets);
  return { sheets, stop() {} };
}

let first = query && query.get("p4-art") !== "graybox" && query.get("p4-load") !== "before" &&
  produced("garden") ? startBrushes() : undefined;

export function takeBrushes(ramp: Texture) {
  const next = first ?? startBrushes();
  first = undefined;
  supplyBrushes(ramp, next.sheets);
  return next.stop;
}
