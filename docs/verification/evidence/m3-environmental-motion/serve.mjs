// Serve one finished bundle until stopped, and write its address to a file.
//   node serve.mjs <checkout> <sha> <integrated|ordinary> <address file>
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [checkout, sha, kind, file] = process.argv.slice(2);
const { serve } = await import(pathToFileURL(join(checkout, "scripts/study-build.mjs")).href);
const { origin, stop } = await serve({ sha, checkout }, kind === "integrated" ? "integrated" : "m2",
  mkdtempSync(join(tmpdir(), "starstep-serve-")));
writeFileSync(file, origin);
const idle = setInterval(() => {}, 60000);
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, async () => { clearInterval(idle); await stop(); });
