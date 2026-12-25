// Fixed sizes contain defective responses and guard the startup budget.
// The terrain module takes a sheet at most once. A reply that lost that
// race is dropped, never swapped onto a visible or retired surface.
export const formats = {
  bank: [512, 512], sod: [512, 512], orchard: [512, 512],
  limestone: [512, 512], timber: [512, 512], grain: [512, 512],
  masonry: [512, 512], wallContact: [640, 352], roofTile: [768, 512],
  courtyard: [384, 336], crate: [512, 512], crateTop: [512, 512],
  pad: [512, 512], padEnd: [512, 128], lookout: [512, 512],
  sand: [512, 512], turf: [16, 16],
} as const;

type Role = keyof typeof formats;
export type BrushSources = Map<string, HTMLImageElement | ImageData | undefined>;

export function paintQueue(worker: Worker, fallback: (queue: BrushSources) => void) {
  const roles = Object.keys(formats) as Role[];
  const sheets: BrushSources = new Map(roles.map(role => [role, undefined]));
  let done = false;
  const watchdog = setTimeout(stop, 12000);
  function stop() {
    if (done) return;
    done = true;
    clearTimeout(watchdog);
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    worker.terminate();
  }
  function fail() {
    if (done) return;
    stop();
    fallback(sheets);
  }
  worker.onerror = worker.onmessageerror = fail;
  worker.onmessage = ({ data }: MessageEvent<{ name: Role; pixels: ImageData } | null>) => {
    if (done) return;
    if (!data) return stop();
    const { name, pixels } = data;
    if (!Object.hasOwn(formats, name) || !sheets.has(name) || sheets.get(name)) return;
    const [width, height] = formats[name];
    if (pixels?.width === width && pixels.height === height && pixels.data?.byteLength === width * height * 4)
      sheets.set(name, pixels);
  };
  try { worker.postMessage(roles); } catch { fail(); }
  return { sheets, stop };
}
