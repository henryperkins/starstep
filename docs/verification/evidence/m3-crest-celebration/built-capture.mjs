// Serve the built isolated integrated bundle and run the record's capture.mjs
// against it (desktop and portrait), then stop the server. Run from the
// repository root so capture.mjs resolves playwright.
//   node built-capture.mjs <checkout> <captureScript> <outDir>
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [checkout, capture, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { serve } = await import(pathToFileURL(join(checkout, "scripts/study-build.mjs")).href);
const candidate = { sha: "a70436f55a7914e579802cc7f906771c7939d7f5", checkout };
const server = await serve(candidate, "integrated", out);
let failed = 0;
try {
  for (const view of ["desktop", "portrait"]) {
    const r = spawnSync(process.execPath, [capture, server.origin, join(out, "cap"), "built-" + view, "", view],
      { cwd: process.cwd(), encoding: "utf8", timeout: 240000 });
    console.log(`== ${view} exit ${r.status}\n${r.stdout}\n${r.stderr}`);
    if (r.status !== 0) failed++;
  }
} finally { await server.stop(); }
process.exit(failed ? 1 : 0);
