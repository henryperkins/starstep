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
  const told = { shakes: 0, heard: new Set<string>() as ReadonlySet<string> };
  const story = createStory({
    standing: () => pell.standing, prepare: clips => asked.push([...clips]),
    say: clip => said.push(clip), hush: () => { pell.hushed++; },
    news: (who, on) => { if (on) signs.add(who); else signs.delete(who); }, face: at => pell.faced.push(at),
    shake: () => { told.shakes++; }, heard: talks => { told.heard = talks; },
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
  /** Presses through one whole talk, and gives the recordings that played. */
  const hear = () => {
    const before = said.length;
    do press(); while (words());
    return said.slice(before);
  };
  /** Beside somebody, `far` to the east of them, in whichever land they are. */
  const beside = (who: Who, land: string = "keep", far = 1.5) => {
    const { at: [x, y, z] } = PLACES.find(place => place.who === who && place.land === land)!;
    if (sim.level.id !== land) sim.load(land as "keep", false);
    go(x + far, z, y + 0.58); step([], 3);
  };
  sim.start();
  go(-10.6 + away);
  step([], 3);
  return { sim, story, pell, signs, told, said, asked, record, go, step, press, hear, beside };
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

const clips = (talk: string, ...lines: (number | string)[]) => lines.map(line => `${talk}-${line}.mp3`);

test("where Pip has an answer the button says it, and pressing it shakes his head", t => {
  const { told, press, beside } = visit(t);
  beside("handsel");
  press(); press();
  assert.equal(button(), "Next");
  press();
  assert.equal(words(), "You’re fetching the crests, I hear. Do take this bag. It’s a gift.");
  assert.equal(button(), "Shake head");
  assert.equal(told.shakes, 0, "he hasn't answered yet");
  press();
  assert.equal(told.shakes, 1);
  assert.equal(words(), "No? And such good manners.", "in Skykeep Handsel has something to say to that");
  assert.equal(button(), "Done");
  press();
  assert.equal(told.shakes, 1);
  beside("handsel", "meadow");
  press(); press(); press();
  assert.equal(button(), "Shake head");
  press();
  assert.equal(told.shakes, 2);
  assert.equal(words(), undefined, "in Meadow Rise that's the end of it");
});

test("leaving without an answer shakes nothing", t => {
  const leaving: Record<string, (v: ReturnType<typeof visit>) => void> = {
    "walking away": ({ go, step }) => { go(0, 0); step([], 2); },
    "a pause": ({ sim, story }) => { sim.pause(); story.tick(sim, true); },
    "a hidden page": ({ story }) => story.interrupt(),
  };
  for (const [name, leave] of Object.entries(leaving)) {
    const v = visit(t);
    v.beside("handsel");
    v.press(); v.press(); v.press();
    assert.equal(button(), "Shake head", name);
    leave(v);
    assert.equal(words(), undefined, name);
    assert.equal(v.told.shakes, 0, name);
  }
});

test("the scene knows what has been heard as the last bubble opens, which is when the strap turns up", t => {
  const { told, press, beside } = visit(t);
  beside("handsel", "meadow");
  press(); press();
  assert.equal(told.heard.has("handsel/meadow-rise"), false);
  press();
  assert.equal(words(), "I’ve found you a better bag. This one has a strap.");
  assert.equal(told.heard.has("handsel/meadow-rise"), true);
});

test("Gran and Burr introduce themselves before anything newer too, and Gran leaves out what Pip has already done", t => {
  const { hear, beside } = visit(t, { crests: ["meadow-summit"] });
  beside("gran", "meadow");
  assert.deepEqual(hear(), clips("gran/start", 1, 2));
  assert.deepEqual(hear(), clips("gran/rise-crate", 1, 2, 3, "again"));
  assert.deepEqual(hear(), clips("gran/rise-plate", 1, 2, 3, 4));
  assert.deepEqual(hear(), clips("gran/rise-plate", "again"));
  beside("burr", "meadow");
  assert.deepEqual(hear(), clips("burr/start", 1, 2, 3));
  assert.deepEqual(hear(), clips("burr/top-of-the-rise", 1, 2, 3));
  assert.deepEqual(hear(), clips("burr/top-of-the-rise", "again"));
});

test("before Top of the Rise Gran says where it is, and with a crest from further on she and Burr go straight to the newest", t => {
  const early = visit(t);
  early.beside("gran", "meadow");
  assert.deepEqual(early.hear(), clips("gran/start", 1, 2, 3));
  assert.deepEqual(early.hear(), clips("gran/start", "again"));
  const late = visit(t, { crests: ["meadow-summit", "clouds-far"] });
  late.beside("gran", "meadow");
  assert.deepEqual(late.hear(), clips("gran/rise-crate", 1, 2, 3, "again"));
  late.beside("burr", "meadow");
  assert.deepEqual(late.hear(), clips("burr/top-of-the-rise", 1, 2, 3));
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
  Object.assign(sim, { pendingConfirm: { token: 1, kind: "return-hub" } }); story.tick(sim, false);
  assert.equal(pell.news, false, "a question about leaving");
  Object.assign(sim, { pendingConfirm: null }); story.tick(sim, false);
  assert.equal(pell.news, true);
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

test("from the ledge over Burr's head there is nobody to talk to, because the ledge hides Burr", t => {
  const { sim, go, step, beside, press } = visit(t);
  beside("burr", "meadow");
  assert.equal(button(), "Talk to Burr");
  press();
  go(-4.4, -5.6, 2.15 + 0.58); step([], 3);
  assert.ok(sim.player.grounded && Math.abs(sim.player.pos.y - 2.73) < 0.01, "really standing up there");
  assert.equal(words(), undefined, "climbing up is leaving");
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

test("where Pip lands in Meadow Rise, Gran's recordings and Handsel's are both asked for, once each", t => {
  const { sim, asked, go, step } = visit(t, { away: 9 });
  sim.load("meadow", false);
  go(0, 18); step([], 30);
  const [gran, handsel] = ["gran/start", "handsel/meadow-rise"].map(id => bubbles(TALKS.find(talk => talk.id === id)!).map(line => line.audio));
  assert.deepEqual(asked.flat().sort(), [...gran, ...handsel].sort());
  go(-1, 17); step([], 30); go(1, 17); step([], 30);
  assert.equal(asked.flat().length, gran.length + handsel.length);
});

test("Burr's recordings are asked for from the ground below Burr's step, before Pip has climbed it", t => {
  const { sim, asked, go, step } = visit(t, { away: 9 });
  sim.load("meadow", false);
  go(-8.5, -4.7); step([], 30);
  assert.ok(sim.player.grounded && sim.player.pos.y < 0.7, "really on the ground");
  assert.deepEqual(asked, [clips("burr/start", 1, 2, 3, "again")]);
  assert.equal(button(), null, "though nobody up there can be spoken to yet");
});

test("a line that is left out isn't asked for", t => {
  const { asked } = visit(t, { crests: m3Campaign.objectives.map(({ id }) => id) });
  assert.deepEqual(asked, [clips("pell/first-crest", 2, 3, "again")]);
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
