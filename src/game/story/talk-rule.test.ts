import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { TALKS, type Line, type Talk } from "./script.ts";
import { nextTalk } from "./talk-rule.ts";

const ask = (crests: string[] = [], heard: string[] = [], talks = TALKS, land: Talk["land"] = "keep") => {
  const next = nextTalk(talks, "pell", land, new Set(crests), new Set(heard));
  return next && (next.again ? "again:" : "") + next.talk.id;
};

test("Pell greets a new courier once, then repeats himself", () => {
  assert.equal(ask(), "pell/start");
  assert.equal(ask([], ["pell/start"]), "again:pell/start");
});

test("any crest moves Pell on to the ledger, whether or not he has been met", () => {
  assert.equal(ask(["keep-lookout"]), "pell/first-crest");
  assert.equal(ask(["keep-lookout"], ["pell/start"]), "pell/first-crest");
  assert.equal(ask(["keep-lookout"], ["pell/start", "pell/first-crest"]), "again:pell/first-crest");
});

test("a late save that has met nobody hears only what is current", () => {
  const late = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "clouds-far", "ember-vault"];
  assert.equal(ask(late), "pell/first-crest");
});

const line: Line = { text: "A line.", audio: "none.mp3" };
const said = (id: string, when: Talk["when"], more: Partial<Talk> = {}): Talk =>
  ({ id, who: "pell", land: "meadow", when, lines: [line], again: line, ...more });

test("two talks for the same moment come in order, and the last one is repeated", () => {
  const talks = [said("old", "start"), said("one", "summit"), said("two", "summit")];
  const meadow = (heard: string[]) => ask(["meadow-summit"], heard, talks, "meadow");
  assert.equal(meadow([]), "one");
  assert.equal(meadow(["one"]), "two");
  assert.equal(meadow(["one", "two"]), "again:two");
});

test("the Vault counts as the summit, because an older save can reach it first", () => {
  assert.equal(ask(["ember-vault"], [], [said("old", "start"), said("new", "summit")], "meadow"), "new");
});

test("somebody whose last talk has ended isn't there, and nor is somebody from another land", () => {
  const talks = [said("small talk", "start", { until: "ember-vault" })];
  assert.equal(ask(["meadow-summit"], [], talks, "meadow"), "small talk");
  assert.equal(ask(["ember-vault"], [], talks, "meadow"), null);
  assert.equal(ask([], [], talks, "keep"), null);
});

test("every line has its recording and fits in a bubble", () => {
  for (const { text, audio } of TALKS.flatMap(talk => [...talk.lines, talk.again])) {
    assert.ok(existsSync(new URL("./voices/" + audio, import.meta.url)), audio);
    assert.ok(text.length <= 90, text);
  }
});
