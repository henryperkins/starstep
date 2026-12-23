import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { buildIntegratedContext } from "@/game/content/review-context";
import { m3Campaign } from "@/game/content/campaign";
import { memoryCampaign, memoryStorage, v2Record } from "@/game/m2-test-fixture";
import { Input } from "@/game/input";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";
import { createStory, useStory } from "./layer.ts";
import { openRecord } from "./record.ts";
import { PLACES, TALKS, bubbles, type Who } from "./script.ts";

const [start, ledger] = TALKS;
const G = ["KeyG"];

/** The real game with everybody in it. Pip starts `away` from Pell. */
function visit(t: TestContext, { away = 2.1, crests = [] as string[], record = openRecord(memoryStorage()) } = {}) {
  const sim = new Sim(memoryCampaign(crests.length ? v2Record(crests) : null), "smart", buildIntegratedContext());
  const input = new Input(), said: string[] = [], asked: string[][] = [], signs = new Set<Who>();
  const pell = { standing: true, hushed: 0, get news() { return signs.has("pell"); }, faced: [] as unknown[] };
  const story = createStory({
    standing: () => pell.standing, prepare: clips => asked.push([...clips]),
    say: clip => said.push(clip), hush: () => { pell.hushed++; },
    news: (who, on) => { if (on) signs.add(who); else signs.delete(who); }, face: at => pell.faced.push(at),
  }, record);
  t.after(() => { story.interrupt(); input.dispose(); });
  const go = (x: number, z = 1.6, y = 0.58) => Object.assign(sim.player.pos, { x, y, z });
  const step = (keys: string[] = [], count = 1) => {
    for (let i = 0; i < count; i++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      story.tick(sim, input.sample().interactPressed);
      input.clearEdges();
    }
  };
  const press = () => { step(G); step(); };
  /** Beside somebody, `far` to the east of them, in whichever land they are. */
  const beside = (who: Who, land: string = "keep", far = 1.5) => {
    const { at: [x, y, z] } = PLACES.find(place => place.who === who && place.land === land)!;
    if (sim.level.id !== land) sim.load(land as "keep", false);
    go(x + far, z, y + 0.58); step([], 3);
  };
  sim.start();
  go(-10.6 + away);
  step([], 3);
  return { sim, story, pell, signs, said, asked, record, go, step, press, beside };
}
const button = () => useStory.getState().button;
const words = () => useStory.getState().line?.text;

test("Pell offers to talk only beside him, on the ground, and only while he is really there", t => {
  const { sim, pell, go, step } = visit(t);
  assert.equal(button(), "Talk to Pell");
  assert.equal(words(), undefined);
  go(-10.6 + 2.25); step([], 2);
  assert.equal(button(), null);
  go(-10.6 + 2.15); step([], 2);
  assert.equal(button(), "Talk to Pell");
  step(["Space"], 6);
  assert.equal(sim.player.grounded, false);
  assert.equal(button(), null);
  step([], 90);
  assert.equal(button(), "Talk to Pell");
  pell.standing = false; step();
  assert.equal(button(), null);
});

test("each press shows the next bubble and says its own recording, and the last bubble is what counts as heard", t => {
  const { said, record, pell, press, step } = visit(t);
  start.lines.forEach(({ text }, i) => {
    assert.equal(record.heard.has(start.id), false, "before bubble " + (i + 1));
    press();
    assert.equal(words(), text);
    assert.equal(useStory.getState().line?.name, "Postmaster Pell");
    assert.equal(button(), i < 4 ? "Next" : "Done");
  });
  assert.deepEqual(said, start.lines.map(line => line.audio));
  assert.ok(record.heard.has(start.id));
  assert.equal(pell.hushed, 0, "a new line cuts the old one short by itself");

  step(G);
  assert.equal(words(), undefined);
  assert.equal(button(), "Talk to Pell", "the button stays under the thumb");
  assert.equal(pell.hushed, 1);
  assert.equal(said.length, 5, "Done doesn't open the next talk");

  step(); press();
  assert.equal(words(), start.again!.text);
  assert.equal(button(), "Done");
  press();
  assert.equal(words(), undefined);
});

test("a held button is one press", t => {
  const { step } = visit(t);
  step(G, 60);
  assert.equal(words(), start.lines[0].text);
});

test("a crest taken before he has finished doesn't cost his introduction, and the ledger comes after it", t => {
  const { sim, go, step, press } = visit(t);
  press(); press();
  assert.equal(words(), start.lines[1].text);
  go(-10.6 + 5); step([], 2);
  assert.equal(words(), undefined);
  sim.found.add("keep-courtyard");
  go(-10.6 + 2); step([], 2);
  for (const { text } of start.lines) { press(); assert.equal(words(), text); }
  press();
  assert.equal(words(), undefined);
  assert.equal(button(), "Talk to Pell");
  press();
  assert.equal(words(), ledger.lines[0].text);
});

test("once he has introduced himself, a first crest moves him on to the ledger", t => {
  const record = openRecord(memoryStorage());
  record.hear("pell/start");
  const { press } = visit(t, { crests: ["keep-lookout"], record });
  press();
  assert.equal(words(), ledger.lines[0].text);
  press(); press();
  assert.equal(words(), ledger.lines[2].text);
  press(); press();
  assert.equal(words(), ledger.again!.text);
});

test("with every crest home he starts at the ledger, and two bubbles are the whole talk", t => {
  const { said, record, press } = visit(t, { crests: m3Campaign.objectives.map(({ id }) => id) });
  press();
  assert.equal(words(), ledger.lines[1].text);
  assert.equal(button(), "Next");
  assert.equal(record.heard.size, 0);
  press();
  assert.equal(words(), ledger.lines[2].text);
  assert.equal(button(), "Done");
  assert.deepEqual([...record.heard], [ledger.id]);
  assert.deepEqual(said, [ledger.lines[1].audio, ledger.lines[2].audio]);
});

test("walking away ends it and stops the voice, and coming back starts from the top", t => {
  const { pell, record, go, step, press } = visit(t);
  press(); press(); press();
  assert.equal(words(), start.lines[2].text);
  go(-10.6 + 2.95); step([], 2);
  assert.equal(words(), start.lines[2].text, "a step back is not leaving");
  go(-10.6 + 3.05); step([], 2);
  assert.equal(words(), undefined);
  assert.equal(button(), null);
  assert.equal(pell.hushed, 1);
  assert.equal(record.heard.size, 0);
  go(-10.6 + 2); step([], 2); press();
  assert.equal(words(), start.lines[0].text);
});

test("nothing pauses, so a jump on the spot goes on listening and can press on", t => {
  const { sim, go, step, press } = visit(t);
  press();
  go(-10.6 + 2.9);
  const { y } = sim.player.pos;
  step(["Space"], 20);
  assert.ok(sim.player.pos.y - y > 1.5, "higher than anybody can stand and still be beside him");
  assert.equal(words(), start.lines[0].text);
  step(["Space", ...G]);
  assert.equal(words(), start.lines[1].text);
});

test("anything else that wants the button or the player ends the talk, and that press opens nothing", async t => {
  type Visit = ReturnType<typeof visit>;
  const interruptions: Record<string, (v: Visit) => void> = {
    pause: ({ sim }) => sim.pause(),
    "a crest card": ({ sim }) => { sim.mode = "crest"; },
    "a confirmation": ({ sim }) => Object.assign(sim, { pendingConfirm: { token: 1, kind: "return-hub" } }),
    "a gate or portal": () => useHud.setState({ prompt: "Enter Meadow Rise" }),
    "being hurt": ({ sim }) => { sim.player.action = "hurt"; },
    "a respawn": ({ sim }) => { sim.effectEpoch++; },
    "another land": ({ sim }) => sim.load("meadow", false),
    "a person who has gone": ({ pell }) => { pell.standing = false; },
  };
  for (const [name, interrupt] of Object.entries(interruptions)) {
    await t.test(name, t => {
      const v = visit(t);
      t.after(() => useHud.setState({ prompt: null }));
      v.press(); v.press();
      interrupt(v);
      v.story.tick(v.sim, true);
      assert.equal(words(), undefined);
      assert.equal(v.pell.hushed, 1);
      v.story.tick(v.sim, false);
      assert.equal(v.said.length, 2);
      assert.equal(v.pell.hushed, 1, "stopped once");
    });
  }
  await t.test("a hidden page or lost graphics, when no step runs", t => {
    const v = visit(t);
    v.press();
    v.story.interrupt();
    assert.deepEqual(useStory.getState(), { button: null, line: null });
    assert.equal(v.pell.hushed, 1);
    v.story.interrupt();
    assert.equal(v.pell.hushed, 1);
  });
});

test("Pell has a sign exactly while he has something new to say, from anywhere in the land", t => {
  const { sim, pell, go, step, press } = visit(t, { away: 12 });
  assert.equal(pell.news, true, "a new courier, across the court");
  go(-10.6 + 2); step([], 2); press();
  assert.equal(pell.news, false, "not while he is saying it");
  go(-10.6 + 5); step([], 2);
  assert.equal(pell.news, true, "left too soon");
  go(-10.6 + 2); step([], 2);
  for (const { text } of start.lines) { press(); assert.equal(words(), text); assert.equal(pell.news, false); }
  press();
  assert.equal(words(), undefined);
  assert.equal(pell.news, false, "heard him out");
  press();
  assert.equal(words(), start.again!.text);
  assert.equal(pell.news, false, "saying it again isn't news");
  press();
  sim.found.add("keep-courtyard"); step();
  assert.equal(pell.news, true, "a crest gives him something new");
});

test("everybody in the land has a sign of their own", t => {
  const { sim, signs, step, press, beside } = visit(t, { away: 5 });
  assert.deepEqual([...signs].sort(), ["handsel", "pell", "quince"]);
  beside("quince"); press();
  assert.deepEqual([...signs].sort(), ["handsel", "pell"], "Quince is saying it");
  press(); press(); press();
  assert.equal(words(), undefined);
  assert.deepEqual([...signs].sort(), ["handsel", "pell"], "Quince has said it");
  // The scene stands people up afresh in each land, with no signs yet.
  sim.load("meadow", false); signs.clear(); step([], 2);
  assert.deepEqual([...signs].sort(), ["burr", "gran", "handsel"]);
});

test("nobody stands so near somebody else that one button could mean both", () => {
  for (const a of PLACES) for (const b of PLACES) {
    if (a !== b && a.land === b.land) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 2 * 2.2 + 1, `${a.who} and ${b.who}`);
  }
});

test("every recorded line can be reached by playing, and nothing else is ever said", t => {
  const { sim, said, step, press, beside } = visit(t);
  const listen = (who: Who, land: string) => {
    beside(who, land);
    // The longest talk is five bubbles. Going round three times also hears the short line.
    for (let i = 0; i < 24; i++) press();
    while (words()) press();
  };
  const round = () => { for (const { who, land } of PLACES) listen(who, land); };
  round();
  sim.found.add("keep-courtyard"); step(); round();
  sim.found.add("meadow-summit"); step(); round();
  assert.deepEqual([...new Set(said)].sort(), TALKS.flatMap(bubbles).map(line => line.audio).sort());
});

test("the picture is told where he is with every bubble, and told once when the talk is over", t => {
  const { story, pell, go, step, press } = visit(t), at = [-10.6, 0, 1.6];
  assert.deepEqual(pell.faced, []);
  press(); press();
  assert.deepEqual(pell.faced, [at, at]);
  go(-10.6 + 5); step([], 5);
  assert.deepEqual(pell.faced, [at, at, null]);
  go(-10.6 + 2); step([], 2); press(); story.interrupt(); story.interrupt();
  assert.deepEqual(pell.faced, [at, at, null, at, null]);
});

test("no sign floats over a menu, a card, the title or anything that takes the screen", t => {
  const { sim, story, pell, step } = visit(t, { away: 5 });
  for (const mode of ["pause", "crest", "title"] as const) {
    assert.equal(pell.news, true);
    sim.mode = mode; story.tick(sim, false);
    assert.equal(pell.news, false, mode);
    sim.mode = "play"; story.tick(sim, false);
  }
  story.interrupt();
  assert.equal(pell.news, false, "an introduction, an ending or a hidden page");
  step();
  assert.equal(pell.news, true);
});

test("somebody on a ledge overhead or below isn't beside Pip", t => {
  const { sim, story, go } = visit(t);
  go(-10.6 + 1, 1.6, 0.58 + 2);
  sim.player.grounded = true;
  story.tick(sim, false);
  assert.equal(button(), null);
});

test("the recordings are asked for once, as Pip comes near", t => {
  const { asked, go, step, press } = visit(t, { away: 9 });
  assert.deepEqual(asked, []);
  go(-10.6 + 7.5); step([], 30);
  assert.deepEqual(asked, [bubbles(start).map(line => line.audio)]);
  go(-10.6 + 2); step();
  for (let i = 0; i < 6; i++) press();
  step([], 30);
  assert.equal(asked.length, 1, "his short line came with the rest");
});

test("the game ends every tick in the same state with the story on and off", t => {
  const input = new Input(), plain = new Sim(memoryCampaign(), "smart", buildIntegratedContext());
  const { sim, story, said } = visit(t, { away: 5 });
  t.after(() => input.dispose());
  plain.start();
  // Match the three settled steps and the spot that the visit began with.
  Object.assign(plain.player.pos, { x: -5.6, y: 0.58, z: 1.6 });
  const both = (keys: string[]) => {
    input.setOverride(keys);
    input.beginFrame();
    plain.step(1 / 60, true, input);
    const presses = input.sample().interactPressed;
    sim.step(1 / 60, true, input);
    story.tick(sim, presses);
    input.clearEdges();
  };
  input.setOverride([]);
  for (let i = 0; i < 3; i++) { input.beginFrame(); plain.step(1 / 60, true, input); input.clearEdges(); }
  for (let i = 0; i < 600; i++) {
    const keys = i < 28 ? ["KeyA"] : i < 420 ? (i % 40 < 3 ? G : i % 90 < 8 ? ["Space"] : []) : ["KeyD"];
    both(keys);
    assert.deepEqual(sim.snapshot(), plain.snapshot(), "tick " + i);
    assert.deepEqual(sim.replayState(), plain.replayState(), "tick " + i);
  }
  assert.ok(said.length > 5, "the run really talked to him");
  assert.equal(words(), undefined, "and really left");
});
