import assert from "node:assert/strict";
import test from "node:test";
import { observedAssets, sha } from "./m3-evidence.mjs";

test("a fallback, missing request, unrelated host, altered bytes or cancellation alone cannot verify a bound asset", () => {
  const origin = "http://127.0.0.1:12345";
  const hero = { path: "study/basin.glb", sha256: sha("Pip"), bytes: 3 };
  const module = { path: "art/ring.ts", sha256: sha("source") };
  const urls = ["/assets/basin-1111111A.glb", "/assets/ring-1111111B.js"];
  const inventory = urls.map((path, i) => ({ path, bytes: i === 0 ? 3 : 4, brotli: 2 }));
  const observed = urls.map(path => [origin + path, 200, 100]);
  const bytes = path => Buffer.from(path === urls[0] ? "Pip" : "code");
  const check = (sources, data, read = bytes) => observedAssets(sources, { files: inventory }, origin, data, read);
  const result = check([hero, module], [[observed[0][0], 0, 0], ...observed]);
  assert.deepEqual(result.map(a => a.path), urls);
  assert.deepEqual(result.map(a => a.sha256), [sha("Pip"), sha("code")]);
  for (const sample of [[], [[observed[0][0], 0, 0]], [[observed[0][0], 404, 100]],
    [["https://example.invalid" + urls[0], 200, 100]]]) assert.throws(() => check([hero], sample));
  assert.throws(() => check([hero], observed, () => Buffer.from("bad")));
  assert.throws(() => check([{ ...hero, path: "study/missing.glb" }], observed));
});

test("M3 production requires the exact observed public hero, even beside a hashed study file", () => {
  const origin = "http://127.0.0.1:8081";
  const hero = { path: "public/assets/hero/pip.glb", sha256: sha("Pip"), bytes: 3 };
  const path = "/assets/hero/pip.glb", other = "/assets/pip-craft-B.glb";
  const files = [path, other].map(p => ({ path: p, bytes: 3 }));
  const check = (url, status = 200, bytes = "Pip") =>
    observedAssets([hero], { files }, origin, [[origin + url, status, 357]], () => Buffer.from(bytes));
  assert.equal(check(path)[0].source, hero.path);
  assert.throws(() => check(other));
  assert.throws(() => check(path, 404));
  assert.throws(() => check(path, 200, "bad"));
});

test("narration with the same prefix cannot stand in for a requested soundtrack", () => {
  const origin = "http://127.0.0.1:8091";
  const item = { path: "src/game/music/skykeep.mp3", sha256: sha("approved"), bytes: 8 };
  const requested = ["skykeep-1-12345678", "skykeep-ABC_12-X", "skykeep-ABCDE123"].map(name => "/assets/" + name + ".mp3");
  const inventory = { files: requested.map(path => ({ path, bytes: 8 })) };
  const bind = paths => observedAssets([item], inventory, origin, paths.map(path => [origin + path, 200, 8]), () => Buffer.from("approved"));
  assert.equal(bind(requested.slice(0, 2))[0].path, requested[1]);
  assert.throws(() => bind(requested.slice(0, 1)), /exactly one/);
  assert.throws(() => bind(requested), /exactly one/);
});
