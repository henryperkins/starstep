// Build one finished bundle in an isolated copy, with the project's own
// guarded local environment. Run it once per copy, never in a shared checkout.
//   node build.mjs <checkout> <sha> <integrated|ordinary> <out.json>
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [checkout, sha, kind, out] = process.argv.slice(2);
if (!["integrated", "ordinary"].includes(kind)) throw new Error("Choose integrated or ordinary");
const { localEnv, studyEnvironment, studyRoot } = await import(pathToFileURL(join(checkout, "scripts/study-build.mjs")).href);
const candidate = { sha, checkout };
let env = localEnv(candidate);
if (kind === "integrated") {
  env = { ...studyEnvironment(candidate, kind), VITE_GROK_EXTENSIONS: "1" };
  mkdirSync(studyRoot(candidate, kind), { recursive: true });
}
const log = out.replace(/\.json$/, ".log"), fd = openSync(log, "w"), started = Date.now();
const { status } = spawnSync("npm", ["run", "build"], { cwd: checkout, env, stdio: ["ignore", fd, fd], timeout: 600000 });
closeSync(fd);
const result = { kind, sha, command: "npm run build", exit: status, seconds: Math.round((Date.now() - started) / 1000) };
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result), status === 0 ? "" : "see " + log);
process.exit(status ?? 1);
