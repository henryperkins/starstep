import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { TALKS, bubbles, type Line, type Talk } from "./script.ts";
import { nextTalk } from "./talk-rule.ts";

const ask = (crests: string[] = [], heard: string[] = [], talks = TALKS, land: Talk["land"] = "keep") => {
  const next = nextTalk(talks, "pell", land, new Set(crests), new Set(heard));
  return next && (next.again ? "again:" : "") + next.talk.id;
};

test("Pell greets a new courier once, then repeats himself", () => {
  assert.equal(ask(), "pell/start");
  assert.equal(ask([], ["pell/start"]), "again:pell/start");
});

const opening = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery"];

test("Pell introduces himself before anything newer, to anybody still in the first two lands", () => {
  for (const crests of [["keep-courtyard"], ["meadow-summit"], opening]) {
    assert.equal(ask(crests), "pell/start");
    assert.equal(ask(crests, ["pell/start"]), "pell/first-crest");
    assert.equal(ask(crests, ["pell/start", "pell/first-crest"]), "again:pell/first-crest");
  }
});

test("somebody who heard about the ledger first still gets the introduction, once", () => {
  assert.equal(ask(["keep-courtyard"], ["pell/first-crest"]), "pell/start");
  assert.equal(ask(["keep-courtyard"], ["pell/first-crest", "pell/start"]), "again:pell/first-crest");
});

test("a crest from further on means the introduction has had its day", () => {
  for (const crests of [["clouds-far"], [...opening, "clouds-secret"], ["ember-vault"]]) assert.equal(ask(crests), "pell/first-crest");
});

test("a crest's name starts with its land, which is how the rule tells", () => {
  for (const { id, course } of m3Campaign.objectives) assert.ok(id.startsWith(course + "-"), id);
});

test("what there is to say is the talk's own lines the first time, and one short line after that", () => {
  const [{ lines, again }] = TALKS;
  const now = (heard: string[]) => nextTalk(TALKS, "pell", "keep", new Set(), new Set(heard))?.lines;
  assert.deepEqual(now([]), lines);
  assert.deepEqual(now(["pell/start"]), [again]);
});

test("a late save that has met nobody hears only what is current", () => {
  const late = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "clouds-far", "ember-vault"];
  assert.equal(ask(late), "pell/first-crest");
});

const line: Line = { text: "A line.", audio: "none.mp3" };
const said = (id: string, when: Talk["when"], more: Partial<Talk> = {}): Talk =>
  ({ id, who: "pell", land: "meadow", when, lines: [line], again: line, ...more });

const all = m3Campaign.objectives.map(({ id }) => id);

test("after the Crown, Pell leaves out the line about stamping something for the first time", () => {
  const says = (crests: string[]) => nextTalk(TALKS, "pell", "keep", new Set(crests), new Set())?.lines.map(line => line.audio);
  assert.deepEqual(says(all), ["pell/first-crest-2.mp3", "pell/first-crest-3.mp3"]);
  assert.deepEqual(says(all.filter(id => id !== "crown-finale")), ["pell/first-crest-1.mp3", "pell/first-crest-2.mp3", "pell/first-crest-3.mp3"]);
});

test("whatever ends a talk or a line is a real crest, and a talk always has something left to say, then and again", () => {
  for (const { id, until, lines, again } of TALKS) {
    for (const crest of [until, ...lines.map(line => line.until)]) assert.ok(!crest || all.includes(crest), `${id}: ${crest}`);
    assert.ok(lines.some(line => !line.until), id);
    assert.ok(!(again ?? lines.at(-1)!).until, id);
  }
});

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
  for (const { text, audio } of TALKS.flatMap(bubbles)) {
    assert.ok(existsSync(new URL("./voices/" + audio, import.meta.url)), audio);
    assert.ok(text.length <= 90, text);
  }
});
