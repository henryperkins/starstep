import assert from "node:assert/strict";
import { test } from "node:test";
import { SaveRepository, SAVE_KEY } from "@/game/save";

function fixture(initial: string | null = null) {
  let raw = initial;
  let fail = false;
  let discard = false;
  const port = {
    getItem(key: string) { assert.equal(key, SAVE_KEY); return raw; },
    setItem(key: string, next: string) {
      assert.equal(key, SAVE_KEY);
      if (fail) throw new Error("quota");
      if (!discard) raw = next;
    },
  };
  const repo = new SaveRepository(["keep-roof", "meadow-summit"], () => port);
  return { repo, raw: () => raw, fail: (next: boolean) => { fail = next; }, discard: (next: boolean) => { discard = next; }, replace: (next: string) => { raw = next; } };
}

test("new save and valid v1 save round-trip with known unique crest IDs", () => {
  const f = fixture();
  assert.equal(f.repo.load().status, "empty");
  assert.equal(f.repo.save({ v: 1, stars: ["keep-roof", "keep-roof", "invalid"], muted: true }).ok, true);
  assert.deepEqual(f.repo.load().save, { v: 1, stars: ["keep-roof"], muted: true });
  assert.equal(f.repo.save({ v: 1, stars: ["meadow-summit"], muted: false }).ok, true);
  assert.deepEqual(f.repo.load().save.stars, ["keep-roof", "meadow-summit"]);
});
for (const [name, raw] of [["unsupported", '{"v":2,"stars":["keep-roof"],"extra":true}'], ["corrupt", "{broken"], ["corrupt", "null"], ["corrupt", '{"v":1,"stars":false,"muted":false}']]) {
  test("protects " + name + " payload " + raw, () => {
    const f = fixture(raw);
    assert.equal(f.repo.load().status, name);
    assert.equal(f.repo.save({ v: 1, stars: ["meadow-summit"], muted: false }).ok, false);
    assert.equal(f.raw(), raw);
  });
}
test("write failure is explicit and retry preserves crests", () => {
  const f = fixture('{"v":1,"stars":["keep-roof"],"muted":false}');
  f.fail(true);
  assert.equal(f.repo.save({ v: 1, stars: ["meadow-summit"], muted: true }).ok, false);
  assert.deepEqual(f.repo.load().save.stars, ["keep-roof"]);
  f.fail(false);
  assert.equal(f.repo.save({ v: 1, stars: ["meadow-summit"], muted: true }).ok, true);
  assert.deepEqual(f.repo.load().save.stars, ["keep-roof", "meadow-summit"]);
});
test("a discarded storage write is not reported as saved", () => {
  const f = fixture();
  f.discard(true);
  assert.equal(f.repo.save({ v: 1, stars: ["keep-roof"], muted: false }).ok, false);
  assert.equal(f.raw(), null);
});
test("storage denial and replacement by a future version are protected", () => {
  const denied = new SaveRepository(["keep-roof"], () => { throw new Error("denied"); });
  assert.equal(denied.load().status, "unavailable");
  assert.equal(denied.save({ v: 1, stars: ["keep-roof"], muted: false }).ok, false);
  const f = fixture();
  assert.equal(f.repo.load().status, "empty");
  const future = '{"v":7,"data":"keep me"}';
  f.replace(future);
  assert.equal(f.repo.save({ v: 1, stars: ["keep-roof"], muted: false }).ok, false);
  assert.equal(f.raw(), future);
});
