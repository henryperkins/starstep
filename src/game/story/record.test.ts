import assert from "node:assert/strict";
import { test } from "node:test";
import { memoryStorage } from "@/game/m2-test-fixture";
import { openRecord, STORY_KEY } from "./record.ts";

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

test("storage that is missing, unreadable or full never stops play, and this visit still remembers", () => {
  const refuse = () => { throw new DOMException("refused", "SecurityError"); };
  for (const access of [() => undefined, refuse, () => ({ getItem: refuse, setItem: refuse }), () => ({ getItem: () => null, setItem: refuse })]) {
    const record = openRecord(access);
    record.hear("pell/start");
    assert.ok(record.heard.has("pell/start"));
  }
});

test("two open tabs keep what was heard in either", () => {
  const access = memoryStorage(), one = openRecord(access), two = openRecord(access);
  one.hear("pell/start");
  two.hear("pell/first-crest");
  assert.deepEqual([...openRecord(access).heard].sort(), ["pell/first-crest", "pell/start"]);
});
