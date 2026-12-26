import { spawnSync } from "node:child_process";
import { gameEntry } from "./game-entry.mjs";
import { exitStatusFromChild, projectRoot } from "./with-app-env.mjs";

if (process.argv.length > 2) throw Error("Use npm run build without campaign or mode flags.");
gameEntry(process.env, { command: "build", mode: "production" });
for (const args of [
  ["scripts/with-app-env.mjs", "vite", "build"],
  ["scripts/build-proof.mjs"],
  ["scripts/migrate.mjs"],
]) {
  const child = spawnSync(process.execPath, args, { cwd: projectRoot(), stdio: "inherit", windowsHide: true });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(exitStatusFromChild(child.status, child.signal));
}
