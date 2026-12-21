import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("warm game checks see edits and new tests and propagate failures", (t) => {
  const root = mkdtempSync(join(tmpdir(), "starstep-check-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const game = join(root, "src/game");
  mkdirSync(game, { recursive: true });
  mkdirSync(join(root, "scripts"));
  for (const script of [
    "check-game-tests.mjs",
    "game-test-cache.mjs",
    "game-test-register-sync.mjs",
    "game-test-hook.mjs",
  ]) {
    copyFileSync(new URL(script, import.meta.url), join(root, "scripts", script));
  }
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const check = () =>
    spawnSync(
      process.execPath,
      ["--experimental-strip-types", "scripts/check-game-tests.mjs", "1"],
      {
        cwd: root,
        env,
        encoding: "utf8",
      },
    );

  const source = join(game, "score.ts");
  writeFileSync(source, "export const score: number = 1;");
  writeFileSync(
    join(game, "score.test.ts"),
    `
    import test from "node:test";
    import assert from "node:assert/strict";
    import { score } from "@/game/score";
    test("score matches", () => assert.equal(score, 1));
  `,
  );
  const first = check();
  assert.equal(first.status, 0, first.stdout + first.stderr);

  writeFileSync(source, "export const score: number = 2;");
  writeFileSync(
    join(game, "extra.test.ts"),
    'import test from "node:test"; test("new case", () => {});',
  );
  const changed = check();
  assert.equal(changed.status, 1, changed.stdout + changed.stderr);
  assert.match(changed.stdout, /score matches/);
  assert.match(changed.stdout, /new case/);

  writeFileSync(source, "export const score: number = 1;");
  const fixed = check();
  assert.equal(fixed.status, 0, fixed.stdout + fixed.stderr);
});
