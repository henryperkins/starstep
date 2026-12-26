import assert from "node:assert/strict";
import { test } from "node:test";
import { STAMPS } from "@/game/courier-moves";
import { ALL_STAMPS, COURIER_KEY, openBook, stampBit } from "@/game/courier-record";
import { SAVE_KEY, type StorageAccess } from "@/game/save";
import { V2_KEY } from "@/game/save-v2";
import { STORY_KEY } from "@/game/story/record";
import { v2Record } from "@/game/test-fixture";

function origin(raw?: string) {
  const records = new Map([[V2_KEY, JSON.stringify(v2Record(["keep-lookout"]))], [STORY_KEY, "story"], [SAVE_KEY, "V1"]]);
  if (raw !== undefined) records.set(COURIER_KEY, raw);
  const read: string[] = [], writes: string[] = [];
  const storage = () => ({
    getItem(key: string) {
      read.push(key);
      return records.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      writes.push(key);
      records.set(key, value);
    },
  });
  return { storage, records, writes, read };
}

test("one independent monotone v1 record survives every earn, repeat and reload, with no boot writes", () => {
  const { storage, records, writes, read } = origin();
  const original = [...records.entries()];
  let book = openBook(storage);
  assert.equal(book.mask, 0);
  assert.equal(writes.length, 0);
  assert.equal(STAMPS.length, 9);
  assert.equal(ALL_STAMPS, 511);
  for (const [i, stamp] of [...STAMPS].reverse().entries()) {
    assert.equal(stampBit(stamp), 1 << (8 - i));
    assert.equal(book.earn(stamp), true);
    assert.equal(book.earn(stamp), false);
    const mask: number = book.mask;
    book = openBook(storage);
    assert.equal(book.mask, mask);
    assert.equal(book.earn(stamp), false);
    assert.equal(writes.length, i + 1);
    assert.equal(book.mask === ALL_STAMPS, i === 8);
  }
  assert.deepEqual(JSON.parse(records.get(COURIER_KEY)!), { v: 1, mask: 511 });
  assert.ok(writes.every(k => k === COURIER_KEY) && read.every(k => k === COURIER_KEY));
  assert.deepEqual([...records.entries()].filter(([k]) => k !== COURIER_KEY), original);
});

test("bad records start blank and cannot light slots or trigger completion. Reads never rewrite the original", () => {
  for (const raw of ["{", "", "true", "null", "[]", "{}", ...["511", -1, 512, 1.3, null, {}, false].map(mask => JSON.stringify({ v: 1, mask }))]) {
    const { storage, records, writes } = origin(raw);
    const book = openBook(storage);
    assert.equal(book.mask, 0, raw);
    assert.equal(writes.length, 0);
    assert.equal(records.get(COURIER_KEY), raw);
    assert.ok(book.earn("wall"));
    assert.equal(openBook(storage).mask, stampBit("wall"));
  }
});

test("unrecognized versions and inaccessible storage are left alone, and memory still works", () => {
  const { storage, writes } = origin('{"v":2,"mask":511}');
  const denied = () => { throw new Error("blocked"); };
  const stores: StorageAccess[] = [() => undefined, denied, storage,
    () => ({ getItem: denied, setItem: key => { writes.push(key); } }),
    () => ({ getItem: () => null, setItem: denied })];
  for (const unavailable of stores) {
    const book = openBook(unavailable);
    assert.equal(book.mask, 0);
    for (const stamp of STAMPS) {
      assert.equal(book.earn(stamp), true);
      assert.equal(book.earn(stamp), false);
    }
    assert.equal(book.mask, ALL_STAMPS);
  }
  assert.deepEqual(writes, []);
});

test("a later writer keeps intervening stamps, including after quota failure, and cannot repeat an existing award", () => {
  const { storage, records, writes } = origin();
  const a = openBook(storage), b = openBook(storage);
  let full = true;
  const c = openBook(() => ({ ...storage(), setItem: (key, value) => {
    if (full) throw new Error("quota exceeded");
    storage().setItem(key, value);
  } }));
  assert.ok(a.earn("wall"));
  assert.ok(b.earn("long"));
  assert.ok(c.earn("pound"));
  assert.equal(a.earn("long"), false);
  full = false;
  assert.ok(c.earn("climb"));
  const mask = stampBit("wall") | stampBit("long") | stampBit("pound") | stampBit("climb");
  assert.equal(openBook(storage).mask, mask);
  assert.equal(writes.length, 3);
  assert.ok(records.get(COURIER_KEY));
});
