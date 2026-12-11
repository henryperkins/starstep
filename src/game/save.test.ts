import assert from "node:assert/strict";
import { test } from "node:test";
import { SaveRepository, SAVE_KEY } from "@/game/save";
import { LEGACY_M1_CREST_IDS, M2_CREST_MANIFEST, hasM2OnlyCrests } from "@/game/catalog";
import { ALL_STARS } from "@/game/levels";

function fixture(initial: string | null = null, ids: readonly string[] = ["keep-roof", "meadow-summit"]) {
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
  const repo = new SaveRepository(ids, () => port);
  return { repo, port, raw: () => raw, fail: (next: boolean) => { fail = next; }, discard: (next: boolean) => { discard = next; }, replace: (next: string) => { raw = next; } };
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

test("M2 expands V1 without erasing any of the eight inherited crests", () => {
  const raw = JSON.stringify({ v: 1, muted: true, stars: LEGACY_M1_CREST_IDS });
  const f = fixture(raw, M2_CREST_MANIFEST);
  assert.deepEqual(f.repo.load().save.stars, [...LEGACY_M1_CREST_IDS]);
  const newOnly = M2_CREST_MANIFEST.filter((id) => hasM2OnlyCrests([id]));
  assert.deepEqual(newOnly, ["keep-courtyard", "keep-lookout", "meadow-mastery"]);
  assert.equal(f.repo.save({ v: 1, muted: true, stars: [...newOnly, ...newOnly] }).ok, true);
  assert.equal(f.repo.load().save.stars.length, 11);
  assert.deepEqual(new Set(f.repo.load().save.stars), new Set(M2_CREST_MANIFEST));
});

test("isolated origins restore exact V1 backups; the legacy writer is unsafe on an M2 origin", () => {
  const old = JSON.stringify({ v: 1, stars: LEGACY_M1_CREST_IDS, muted: false }, null, 2);
  const upgraded = fixture(old, M2_CREST_MANIFEST);
  assert.equal(upgraded.repo.readRaw(), old);
  assert.ok(upgraded.repo.save({ v: 1, stars: [...M2_CREST_MANIFEST], muted: false }).ok);
  const backup = upgraded.repo.readRaw();
  assert.ok(backup);
  const sameOriginLegacy = new SaveRepository(LEGACY_M1_CREST_IDS, () => upgraded.port);
  assert.ok(sameOriginLegacy.save({ v: 1, muted: true, stars: [] }).ok);
  assert.equal(hasM2OnlyCrests(upgraded.repo.load().save.stars), false);

  const isolated = fixture(null, M2_CREST_MANIFEST);
  assert.equal(isolated.repo.restoreRaw(old).ok, true);
  assert.equal(isolated.repo.readRaw(), old);
  assert.equal(isolated.repo.restoreRaw(backup).ok, true);
  assert.equal(isolated.repo.readRaw(), backup);
  for (const invalid of ["{broken", '{"v":2,"stars":[],"muted":false}', '{"v":1,"stars":[7],"muted":false}']) {
    assert.equal(isolated.repo.restoreRaw(invalid).ok, false);
    assert.equal(isolated.repo.readRaw(), backup);
  }
  isolated.discard(true);
  assert.equal(isolated.repo.restoreRaw(old).ok, false);
  assert.equal(isolated.repo.readRaw(), backup);
});

test("discarding a newer V1 write cannot confirm IDs beyond the last verified save", () => {
  const f = fixture('{"v":1,"stars":["keep-roof"],"muted":false}', M2_CREST_MANIFEST);
  f.discard(true);
  assert.equal(f.repo.save({ v: 1, muted: false, stars: ["keep-courtyard"] }).ok, false);
  assert.deepEqual(f.repo.load().save.stars, ["keep-roof"]);
});

test("the ordered 11-crest manifest covers the level catalog and every legacy ID", () => {
  assert.deepEqual([...M2_CREST_MANIFEST], [
    "keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds",
    "meadow-mastery", "clouds-far", "clouds-reds", "ember-vault", "ember-reds",
  ]);
  const ids = new Set<string>(M2_CREST_MANIFEST);
  assert.ok([...LEGACY_M1_CREST_IDS, ...ALL_STARS.map((star) => star.id)].every((id) => ids.has(id)));
});
