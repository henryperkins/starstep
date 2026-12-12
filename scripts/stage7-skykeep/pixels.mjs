// Compare decoded pixels, with a narrow allowance around the projected target,
// independent of the in-game UI. The stored proof includes both color and luma.
export async function comparePixels({ mode, url, data }) {
  const [w, h] = data.viewport;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const img = new Image();
  img.src = url;
  await img.decode();
  ctx.drawImage(img, 0, 0);
  const bytes = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer);
  window.referencePixels ??= {};
  if (data.key === "empty") window.referencePixels[mode] = bytes;
  const base = window.referencePixels[mode];
  const windows = data.seals
    .filter((s) => s.state !== "inactive")
    .map((s) => ({ id: s.id, center: s.center, r: s.pixelWidth * 0.68 + 1 }));
  if (data.beacon.expected !== "inactive")
    windows.push({
      id: "beacon",
      center: data.beacon.center,
      r: data.seals[0].pixelWidth * 0.81 + 1,
    });
  const counts = {};
  let outside = 0,
    changed = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === base[i]) continue;
    changed++;
    const x = (i % w) + 0.5,
      y = Math.floor(i / w) + 0.5;
    const target = windows.find(
      ({ center: [u, v], r }) => Math.abs(x - u) < r && Math.abs(y - v) < r,
    );
    if (!target) outside++;
    else counts[target.id] = (counts[target.id] ?? 0) + 1;
  }
  ctx.filter = "grayscale(1)";
  ctx.drawImage(img, 0, 0);
  return {
    gray: canvas.toDataURL(),
    counts,
    changed,
    outside,
    targets: windows.map((t) => t.id).sort(),
    observed: Object.keys(counts).sort(),
  };
}
