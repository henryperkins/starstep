import assert from "node:assert/strict";
import test from "node:test";
import { ART, GAME } from "../stage7-materials/protocol.mjs";
import { classify, measurements, reviewSet } from "./devices.mjs";
import { touchSchema } from "./touch/observation.mjs";

// Small in-memory inputs exercise the reader. Never serialize a fixture as device evidence.
const profile = {
  viewport: [390, 844],
  buffer: [526, 1139],
  dpr: 2,
  ratio: 1.35,
  shadowMap: [1024, 1024],
  browser: "Test browser",
  gpu: "Test GL",
  coarse: true,
  maxTouchPoints: 1,
  automation: true,
};
const build = { outputs: { "assets/gold.png": "stamp" }, routeSha256: "route" };
function sample() {
  const frames = Array.from({ length: 70 }, (_, i) => {
    const tick = i + 585,
      grounded = i === 0 || tick >= 614;
    return {
      tick,
      rendered: true,
      hud: [{ label: "Jump" }],
      prompt: "touch",
      state: {
        tick: tick / 60,
        course: "meadow",
        mode: "play",
        grounded,
        support: i === 0 ? 19 : grounded ? 15 : -1,
        health: 8,
        found: [],
        masteryQualified: false,
      },
      actions: {
        moveY: tick <= 586 ? 1 : 0,
        jump: tick === 586,
        jumpPressed: tick === 586,
        jumpReleased: tick === 587,
      },
    };
  });
  return {
    name: "fixture",
    sha256: "fixture",
    r: {
      schema: touchSchema,
      runtime: GAME,
      art: ART,
      routeSha256: "route",
      assets: { "gold.png": "stamp" },
      source: "live jump after scripted approach",
      mode: "A",
      slow: false,
      firstPress: { kind: "touch", trusted: true },
      profile: { ...profile },
      recorded: "2026-12-12T00:00Z",
      completed: "2026-12-12T00:01Z",
      controlHash: "3".repeat(64),
      terrainHash: "c2932fa96a375ca28fcff9e70e20c544006ad23b1b6193d11ee18a7f5e7163e9",
      observation: { model: "Test model", ring: "Unsure", feet: "Unsure", note: "" },
      frames,
      last: frames.at(-1).state,
      disposed: { geometries: 0, textures: 0 },
      rendered: frames.slice(1).map(({ tick }, i) => ({ tick, ms: 16 * i })),
    },
  };
}

test("device coverage uses signed quality and physical orientation, never a filename", () => {
  assert.deepEqual(classify({ ...profile, touch: true, viewport: [844, 390] }, "example"), {
    view: "landscape",
    software: true,
  });
  assert.equal(
    classify({ ...profile, touch: true, automation: false, gpu: "llvmpipe" }, "example").software,
    true,
  );
  assert.equal(
    classify({ ...profile, touch: true, automation: false, browser: "HeadlessChrome" }, "example")
      .software,
    true,
  );
  assert.throws(() => classify({ ...profile, touch: false }, "example"), /Desktop window/);
  assert.throws(() => classify({ ...profile, viewport: [390, 390] }, "example", true), /Ambiguous/);
  assert.throws(() => classify({ ...profile, coarse: false }, "example", true), /touch screen/);
});
test("a trusted event from an automated browser supplies zero physical observations", () => {
  const item = sample();
  const result = reviewSet([item], { build });
  assert.equal(result.touch[0].trustedTouchEvent, true);
  assert.deepEqual(result.touch[0].contacts, [{ tick: 614, support: 15 }]);
  assert.equal(result.missingPhysicalTimings.length, 6);
  assert.deepEqual(result.missingLiveObservations, ["portrait", "landscape"]);
  assert.deepEqual(result.excludedSoftware, ["fixture"]);
  assert.throws(() => reviewSet([item, item], { build }), /Duplicate/);
  assert.throws(() => reviewSet([], { build }), /No device exports/);
});
test("the reader requires a live attempt on the grass and keeps scripted observations separate", () => {
  const item = sample();
  item.r.profile.automation = false;
  const missing = () => reviewSet([item], { build }).missingLiveObservations;
  assert.deepEqual(missing(), ["landscape"]);
  item.r.firstPress.kind = "mouse";
  assert.equal(missing().length, 2);
  item.r.firstPress.kind = "touch";
  item.r.mode = "graybox";
  assert.equal(missing().length, 2);
  item.r.mode = "A";
  const contact = item.r.frames.find((f) => f.tick === 614);
  contact.state.support = 20;
  for (const f of item.r.frames.slice(30)) f.state.support = 20;
  assert.equal(missing().length, 2);
  item.r.source = "scripted touch replay";
  item.r.firstPress = null;
  assert.throws(missing, /miss changed/);
  for (const f of item.r.frames.slice(29)) f.state.support = 15;
  assert.equal(missing().length, 2);
});
test("truncated or altered approach, prompts, critical playback, inputs and observations fail", () => {
  for (const change of [
    (r) => r.frames.pop(),
    (r) => r.rendered.splice(26, 1),
    (r) => (r.frames[4].prompt = "keyboard"),
    (r) => (r.frames[1].actions.jumpPressed = false),
    (r) => (r.frames[29].hud = []),
    (r) => r.frames[29].tick++,
    (r) => (r.assets["gold.png"] = "other"),
    (r) => (r.runtime = ART),
    (r) => (r.terrainHash = "altered"),
    (r) => (r.disposed.geometries = 1),
    (r) => (r.observation.feet = ""),
    (r) => (r.slow = true),
  ]) {
    const item = sample();
    change(item.r);
    assert.throws(() => reviewSet([item], { build }));
  }
});
test("two repeat p95s and a slow segment survive pooling, without inferring a GPU timer", () => {
  const trials = ["A", "B", "B", "A"].map((mode, i) => {
    const frameMs = i === 0 ? [45, 45] : [18, 18];
    const frames = {
      raw: {
        frameMs,
        counts: [
          [1, 2],
          [1, 2],
        ],
        cpuSubmitMs: [1, 1],
      },
      after: { geometries: 2, textures: 3 },
      gpu: { status: "unavailable" },
      intervals: { p95: frameMs[0] },
      fps: 1000 / frameMs[0],
    };
    return {
      mode,
      cold: { sample: { encoded: 9, raw: 10, transfer: 309 } },
      warm: { sample: { encoded: 9, raw: 10, transfer: 0 } },
      assetTiming: { sample: { decodeMs: 5, uploadAndSyncMs: 6 } },
      passes: ["cold", "warm"].map((name) => ({
        name,
        windows: [frames],
        intervals: frames.intervals,
        fps: frames.fps,
      })),
    };
  });
  const [a, b, warm] = measurements({ trials }, "portrait");
  assert.deepEqual(a.repeatP95, [45, 18]);
  assert.deepEqual(a.repeatP95WithinTarget, [false, true]);
  assert.equal(a.phoneWindowsAtLeast30fps, false);
  assert.equal(b.phoneWindowsAtLeast30fps, true);
  assert.equal(a.gpu, null);
  assert.equal(warm.repeats[0].transferBytes, 0);
  assert.equal(warm.repeats[0].decodeMs, undefined);
  assert.equal(measurements({ trials }, "desktop")[0].targetMs, 20);
});
