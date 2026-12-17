// Compares tracked files with their blobs in a signed commit. `git hash-object`
// applies the checkout's line-ending filters, so a CRLF working copy of an
// unchanged LF blob still matches. Any git error (unknown commit, missing file,
// no repository) throws: an unverifiable route never counts as unchanged.
import { execFileSync } from "node:child_process";

export const SIGNED_FREEZE_COMMIT = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export const SIGNED_ROUTE_FILES = Object.freeze([
  "src/game/alpha-route.ts", "src/game/roof-route.ts", "src/game/meadow-route.ts",
  "src/game/ring-route.ts", "src/game/ember-route.ts", "src/game/m2-routes.ts",
]);

const git = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

export function compareSignedBlobs(commit, paths, cwd = process.cwd()) {
  return paths.map((path) => {
    const signed = git(["rev-parse", "--verify", "--quiet", `${commit}:${path}`], cwd);
    const live = git(["hash-object", "--", path], cwd);
    return { path, signed, live, same: signed === live };
  });
}
