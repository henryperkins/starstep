import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { m2Context } from "@/game/content/m2-context";
import { Input, setTouchButton, setTouchMove, releaseTouch } from "@/game/input";
import { Sim } from "@/game/sim";
import { m2LegacyCampaign } from "@/game/m2-routes";
import { applyRecordedCommand, captureTick, checkRecording, createRecorder, contentFingerprint, replayDigest, validateRecording, type Recording } from "@/game/replay-recording";
import { createRouteTrace, createSessionDiagnostics } from "@/game/session-diagnostics";
import { SAVE_KEY } from "@/game/save";
import { DEFAULT_PREFS, PREFS_KEY, type PrefsV1 } from "@/game/prefs";

Object.assign(globalThis, {
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});
function fixture(limit?: number, initialPrefs?: PrefsV1, rules: "smart" | "free" | "legacy" = "smart") {
  const memory = new Map<string, string>();
  if (initialPrefs) memory.set(PREFS_KEY, JSON.stringify(initialPrefs));
  const storage = () => ({
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, raw: string) => { memory.set(key, raw); },
  });
  const sim = new Sim(storage, rules);
  const input = new Input();
  const recorder = createRecorder(sim, storage, null, limit);
  const step = (first = true) => {
    const captured = captureTick(input, first);
    sim.step(1 / 60, first, input);
    recorder.tick(captured);
    input.clearEdges();
  };
  const command = (name: Parameters<typeof applyRecordedCommand>[1]) => {
    assert.equal(applyRecordedCommand(sim, name), true);
    input.cancelAll();
    recorder.command(name);
  };
  return { sim, input, recorder, storage, memory, step, command, dispose() { input.dispose(); releaseTouch(); } };
}

function sampleRecording() {
  const f = fixture();
  try {
    f.input.beginFrame();
    f.step();
    f.command("start");
    // A touch tap entirely between polls must retain ordered press/release.
    setTouchMove(.3, .8);
    setTouchButton("jump", true);
    setTouchButton("jump", false);
    f.input.setLooking(true);
    f.input.addLook(34, -8);
    f.input.beginFrame();
    const captured = captureTick(f.input, true);
    assert.deepEqual(captured.actions.jumpSeq, [true, false]);
    assert.deepEqual(f.input.peekLook(), { x: 34, y: -8 });
    f.step();
    f.step(false);
    f.input.setLooking(false);
    setTouchMove(0, 0);
    f.input.beginFrame();
    f.step();
    f.command("pause");
    f.command("toggleMute");
    f.command("resume");
    for (let n = 0; n < 60; n++) { f.input.beginFrame(); f.step(); }
    const result = f.recorder.finish();
    assert.equal(result.invalidReason, null);
    return result;
  } finally { f.dispose(); }
}

test("resolved touch, look, first-tick cadence and ordered commands round-trip without global save writes", () => {
  const recording = sampleRecording();
  const result = checkRecording(recording);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(checkRecording(recording), result);
  assert.equal(recording.content, contentFingerprint());
  if (result.ok) assert.equal(result.saved?.muted, true);
});

test("first altered effective input is identified at the exact event", () => {
  const recording = sampleRecording();
  const index = recording.events.findIndex((e) => e.kind === "tick" && e.input.actions.moveY > .1);
  const event = recording.events[index];
  assert.ok(event && event.kind === "tick");
  event.input.actions.moveY = -.8;
  const result = checkRecording(recording);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.event, index + 1);
});

test("a recording replays look sampled with non-default camera sensitivity", () => {
  const prefs = { ...DEFAULT_PREFS, sensitivity: 1.65 };
  const f = fixture(undefined, prefs);
  try {
    f.command("start");
    f.input.setLooking(true);
    f.input.addLook(16, -3);
    f.input.beginFrame();
    f.step();
    const recording = f.recorder.finish();
    assert.equal(recording.invalidReason, null);
    assert.deepEqual(recording.startPrefs, prefs);
    const verified = checkRecording(recording);
    assert.equal(verified.ok, true, JSON.stringify(verified));
    assert.equal(checkRecording({ ...recording, startPrefs: DEFAULT_PREFS }).ok, false);
  } finally { f.dispose(); }
});

test("reject incompatible content, invalid command, extra mutation fields and invalid recordings", () => {
  const recording = sampleRecording();
  const wrong = structuredClone(recording);
  wrong.content = "00000000";
  assert.equal(checkRecording(wrong).ok, false);
  const illegal = structuredClone(recording);
  illegal.events.unshift({ kind: "command", command: "hub", after: recording.initial });
  const result = checkRecording(illegal);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /command not allowed/);
  const mutation = structuredClone(recording);
  Object.assign(mutation.events[0], { teleport: [0, 9, 0] });
  assert.throws(() => validateRecording(mutation), /field/);
  const invalid = { ...recording, invalidReason: "debug input injection used" };
  assert.equal(checkRecording(invalid).ok, false);
});

test("recording overflow fails closed and injection flag is sticky", () => {
  const f = fixture(1);
  try {
    f.input.beginFrame(); f.step(); f.step();
    assert.match(f.recorder.finish().invalidReason ?? "", /limit/);
    f.input.setOverride(["Space"]);
    f.input.cancelAll();
    assert.equal(f.input.debugInjected, true);
  } finally { f.dispose(); }
});

test("external save changes prevent a recording from being accepted", () => {
  const f = fixture();
  try {
    f.input.beginFrame(); f.step();
    f.memory.set(SAVE_KEY, JSON.stringify({ v: 1, stars: ["keep-roof"], muted: false }));
    assert.match(f.recorder.finish().invalidReason ?? "", /saved progress differs/);
  } finally { f.dispose(); }
});

test("v2 round-trip of existing legal eight-crest fixture preserves all acquisitions and final save", () => {
  const f = fixture(undefined, undefined, "legacy");
  const trace = createRouteTrace();
  try {
    let tick = 0;
    // Test fixture, not evidence of live human input: the actual historical
    // keyboard replay enters the same physical-key binding path.
    for (const input of m2LegacyCampaign.tickInputs) {
      if (input.menu) f.command(input.menu);
      if (input.command) f.command(input.command);
      const before = f.sim.mode, course = f.sim.level.id;
      f.input.applyReplayKeys(input.keys);
      f.input.beginFrame();
      f.step();
      if (before !== f.sim.mode || course !== f.sim.level.id) f.input.cancelAll();
      trace.observe(f.sim, ++tick);
    }
    const record: Recording = f.recorder.finish();
    assert.equal(record.invalidReason, null);
    const result = checkRecording(record);
    assert.equal(result.ok, true, JSON.stringify(result));
    if (result.ok) {
      assert.equal(result.ticks, 5460);
      assert.equal(result.snapshot.found.length, 8);
      assert.equal(result.saved?.stars.length, 8);
    }
    const report = trace.report();
    assert.equal(report.events.filter((e) => e.kind === "crest").length, 8);
    assert.equal(report.overlapEpisodes.length, 13);
    assert.equal(report.truncated, false);
  } finally { f.dispose(); }
});

test("historical drag, release, Q, pad orbit and reset match the pre-follow V2 capture byte for byte", () => {
  // Digest captured on 1f81ef6 before the steering change. Rebuilding the
  // input avoids storing 165 nearly identical JSON events in the repository.
  const f = fixture(undefined, undefined, "legacy");
  try {
    f.sim.start();
    f.recorder.command("start");
    for (let n = 0; n < 165; n++) {
      f.input.applyReplayKeys([...(n < 120 ? ["KeyD"] : []), ...(n >= 72 && n < 80 ? ["KeyQ"] : []), ...(n === 95 ? ["KeyR"] : [])]);
      f.input.setLooking(n >= 47 && n < 55);
      if (f.input.looking) f.input.addLook(32.625, -7);
      f.input.beginFrame();
      if (n >= 81 && n <= 87) f.input.stickLook = { x: -0.65, y: 0.27 };
      f.step();
    }
    const recording = f.recorder.finish();
    assert.equal(replayDigest(recording), "e2e104b8");
    assert.equal(createHash("sha256").update(JSON.stringify(recording)).digest("hex"),
      "2db8e9b96b49cc507cb91dc0c3a89860736d435d8f94233c928617a5add55e7a");
    assert.equal("cameraMode" in recording, false);
    assert.equal(checkRecording(recording).ok, true);
    assert.equal(checkRecording({ ...recording, cameraMode: "free" }).ok, false);
  } finally { f.dispose(); }
});

test("both live modes replay camera changes and reject ambiguous or mismatched camera rules", () => {
  for (const mode of ["smart", "free"] as const) {
    const f = fixture(undefined, undefined, mode);
    try {
      f.command("start");
      for (let i = 0; i < 85; i++) {
        f.input.applyReplayKeys(["KeyD"]);
        f.input.beginFrame();
        if (i === 60) f.input.addLook(-153, 36);
        f.step();
      }
      f.command("pause");
      f.command(mode === "smart" ? "camera-free" : "camera-smart");
      f.command("resume");
      f.input.beginFrame();
      f.step();
      const recording = f.recorder.finish();
      assert.equal(recording.cameraMode, mode);
      assert.notEqual(recording.content, contentFingerprint(true));
      assert.equal(checkRecording(recording).ok, true);
      assert.equal(checkRecording({ ...recording, cameraMode: "legacy" }).ok, false);
      assert.equal(checkRecording({ ...recording, cameraMode: mode === "smart" ? "free" : "smart" }).ok, false);
      const unmarked = structuredClone(recording);
      delete unmarked.cameraMode;
      assert.equal(checkRecording(unmarked).ok, false);
    } finally { f.dispose(); }
  }
});

test("session reports per-course raw p95/p99, discarded time, resource plateau samples and overflow", () => {
  const trace = createSessionDiagnostics(false, 3);
  for (let n = 1; n <= 4; n++) {
    const course = n < 3 ? "keep" : "meadow";
    trace.frame({ tick: n, course, mode: "play", rawMs: n * 10, simulatedTicks: 1, discardedMs: n === 2 ? 5 : 0, simCpuMs: 2, renderCpuMs: 3 },
      () => ({ tick: n, course, mode: "play", counts: { calls: 3, triangles: 9, geometries: 4, textures: 2 } }));
  }
  trace.interrupt("hidden", 3);
  const report = trace.report();
  assert.equal(report.rawFrameMs?.p95, 30);
  assert.equal(report.rawFrameMs?.p99, 30);
  assert.equal(report.discardedSimulationMs, 5);
  assert.equal(report.courses.length, 2);
  assert.equal(report.resources.length, 2);
  assert.equal(report.interruptions.length, 1);
  assert.equal(report.droppedFrames, 1);
  assert.equal(report.truncated, true);
});

test("transition metrics keep completed and superseded first-submission timings distinct", () => {
  const trace = createSessionDiagnostics();
  trace.transitionLoaded({ tick: 3, from: "keep", to: "meadow", reason: "gate", firstVisitThisMount: true, worldLoadMs: 9, startMs: 100 });
  trace.transitionRendered(130);
  trace.transitionLoaded({ tick: 5, from: "meadow", to: "keep", reason: "hub", firstVisitThisMount: false, worldLoadMs: 3, startMs: 150 });
  trace.transitionLoaded({ tick: 6, from: "keep", to: "keep", reason: "restart", firstVisitThisMount: false, worldLoadMs: 2, startMs: 160 });
  const report = trace.report();
  assert.deepEqual(report.transitions.map((t) => [t.firstSubmissionMs, t.superseded]), [[30, false], [null, true], [null, false]]);
});

// Accepted reference digests measured on 818a15d before the campaign context existed.
test("the M2 context keeps both accepted Recording V2 content fingerprints", () => {
  assert.equal(contentFingerprint(true, m2Context), "2d720900");
  assert.equal(contentFingerprint(false, m2Context), "8b36028d");
});
