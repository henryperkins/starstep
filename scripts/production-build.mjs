import { spawnSync } from "node:child_process";
import { verifyPreview } from "./build-proof.mjs";
import { buildInputs } from "./qa-inputs.mjs";
import { gameEntry } from "./game-entry.mjs";
import { exitStatusFromChild, projectRoot } from "./with-app-env.mjs";

if (process.argv.length > 2) throw Error("Use npm run build without campaign or mode flags.");
gameEntry(process.env, { command: "build", mode: "production" });
const root = projectRoot();
const env = process.env;
// Never skip a hosted build, migration, or explicit release rebuild.
if (!env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_TARGET_ENV && !env.DATABASE_URL && env.STARSTEP_FORCE_BUILD !== "1") {
  try {
    const proof = verifyPreview(root, env);
    if (proof.output === ".output") {
      console.log("Reused verified integrated STARSTEP", proof.digest);
      process.exit(0);
    }
  } catch {
    // Missing or stale proof. Perform a full build and revalidate the served graph.
  }
}
const inputs = buildInputs(root);
for (const args of [
  ["scripts/with-app-env.mjs", "vite", "build"],
  ["scripts/build-proof.mjs"],
  ["scripts/migrate.mjs"],
]) {
  const child = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", windowsHide: true,
    env: args[0] === "scripts/build-proof.mjs" ? { ...env, STARSTEP_BUILD_INPUTS: inputs } : env });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(exitStatusFromChild(child.status, child.signal));
}
