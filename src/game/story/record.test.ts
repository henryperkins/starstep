import assert from "node:assert/strict";
import { test } from "node:test";
import { memoryStorage } from "@/game/m2-test-fixture";
import { keepLetter, openRecord, readLetters, STORY_KEY, STORY_READ_KEY, unreadLetters } from "./record.ts";

const holding = (raw: string) => {
  const access = memoryStorage();
  access()!.setItem(STORY_KEY, raw);
  return access;
};

test("a visit starts with nobody heard, and the next one remembers who was", () => {
  const access = memoryStorage(), record = openRecord(access);
  assert.equal(STORY_KEY, "starstep-story-v1", "a new name would forget everybody");
  assert.equal(record.heard.size, 0);
  assert.equal(access()!.getItem(STORY_KEY), null, "looking writes nothing");
  record.hear("pell/start");
  assert.ok(record.heard.has("pell/start"));
  assert.deepEqual(JSON.parse(access()!.getItem(STORY_KEY)!), { v: 1, heard: ["pell/start"] });
  assert.deepEqual([...openRecord(access).heard], ["pell/start"]);
});

test("a damaged record starts empty, and is replaced the next time somebody is heard", () => {
  for (const raw of ["{", "null", "[]", "7", '{"v":2,"heard":["x"]}', '{"v":1,"heard":"x"}', '{"v":1}']) {
    const access = holding(raw), record = openRecord(access);
    assert.equal(record.heard.size, 0, raw);
    record.hear("pell/start");
    assert.deepEqual([...openRecord(access).heard], ["pell/start"], raw);
  }
  assert.deepEqual([...openRecord(holding('{"v":1,"heard":["pell/start",7,null]}')).heard], ["pell/start"]);
});

test("a letter waits for the next visit until it has been read, whoever is heard meanwhile", () => {
  const access = memoryStorage(), record = openRecord(access);
  assert.deepEqual(unreadLetters(access), []);
  for (let i = 0; i < 2; i++) keepLetter("meadow-summit", true, access);
  assert.deepEqual(unreadLetters(access), ["meadow-summit"], "once, however often it's kept");
  record.hear("pell/start");
  assert.deepEqual(unreadLetters(access), ["meadow-summit"]);
  assert.deepEqual([...openRecord(access).heard], ["pell/start"]);
  keepLetter("meadow-summit", false, access);
  assert.deepEqual(unreadLetters(access), []);
  assert.deepEqual(readLetters(access), ["meadow-summit"]);
  assert.deepEqual(JSON.parse(access()!.getItem(STORY_KEY)!), { v: 1, heard: ["pell/start"], read: ["meadow-summit"] }, "the letter can be opened again");
});

test("an older tab that rewrites the story record cannot hide a letter that has been read", () => {
  const access = memoryStorage();
  keepLetter("meadow-summit", false, access);
  access()!.setItem(STORY_KEY, JSON.stringify({ v: 1, heard: ["pell/start"] }));
  assert.deepEqual(readLetters(access), ["meadow-summit"]);
  assert.deepEqual(JSON.parse(access()!.getItem(STORY_READ_KEY)!), ["meadow-summit"]);
});

test("a letter that has been read stays available to open again, and a record from before that has none", () => {
  const access = memoryStorage();
  keepLetter("meadow-summit", true, access);
  assert.deepEqual(readLetters(access), []);
  keepLetter("meadow-summit", false, access);
  openRecord(access).hear("pell/start");
  assert.deepEqual(readLetters(access), ["meadow-summit"]);
  assert.deepEqual(readLetters(holding('{"v":1,"heard":["pell/start"]}')), []);
});

test("a record from before letters were kept has none waiting, and a damaged list of them loses nobody who was heard", () => {
  for (const [raw, waiting] of [['{"v":1,"heard":["pell/start"]}', []], ['{"v":1,"heard":["pell/start"],"unread":"x"}', []],
    ['{"v":1,"heard":["pell/start"],"unread":[7,"meadow-summit",null]}', ["meadow-summit"]]] as const) {
    assert.deepEqual(unreadLetters(holding(raw)), waiting, raw);
    assert.deepEqual([...openRecord(holding(raw)).heard], ["pell/start"], raw);
  }
});

test("a letter closed while storage refuses the write can still be opened again during this visit", () => {
  const refuse = () => { throw new DOMException("refused", "SecurityError"); };
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: refuse, setItem: refuse, removeItem: refuse } });
  try {
    keepLetter("meadow-summit", false);
    assert.deepEqual(readLetters(), ["meadow-summit"]);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
    keepLetter("meadow-summit", true);
  }
});

test("storage that is missing, unreadable or full never stops play, and this visit still remembers", () => {
  const refuse = () => { throw new DOMException("refused", "SecurityError"); };
  for (const access of [() => undefined, refuse, () => ({ getItem: refuse, setItem: refuse }), () => ({ getItem: () => null, setItem: refuse })]) {
    const record = openRecord(access);
    record.hear("pell/start");
    assert.ok(record.heard.has("pell/start"));
    keepLetter("meadow-summit", true, access);
    assert.deepEqual(unreadLetters(access), []);
  }
});

test("a letter read in one tab doesn't come back because another tab heard somebody", () => {
  const access = memoryStorage();
  keepLetter("meadow-summit", true, access);
  const other = openRecord(access);
  keepLetter("meadow-summit", false, access);
  other.hear("pell/start");
  assert.deepEqual(unreadLetters(access), []);
});

test("two open tabs keep what was heard in either", () => {
  const access = memoryStorage(), one = openRecord(access), two = openRecord(access);
  one.hear("pell/start");
  two.hear("pell/first-crest");
  assert.deepEqual([...openRecord(access).heard].sort(), ["pell/first-crest", "pell/start"]);
});
