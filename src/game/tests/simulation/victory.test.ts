import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { courtTrim } from "@/game/art/court-trim";
import { buildIntegratedContext } from "@/game/content/integrated";
import { projectRestoreSeals } from "@/game/course-rules";
import { postgame } from "@/game/hud-model";
import { Input } from "@/game/input";
import { memoryCampaign, v2Record } from "@/game/test-fixture";
import type { World } from "@/game/render";
import { restoredCourt, sealSurround } from "@/game/restoration";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";
import { frameRestoration, revealSeconds } from "@/game/victory";
import { directViews } from "@/game/view-director";
import { useViewing } from "@/game/viewing";

const context = buildIntegratedContext();
const { objectives, facade, finale } = context.campaign;
const ids = objectives.map(o => o.id);
const twelve = objectives.filter(o => o.course !== "keep" && o.course !== "crown").map(o => o.id);
const ordinary = ids.filter(id => id !== finale);
const finished = [...twelve, finale!];

// Only place Pip at the new acknowledgement boundaries. Sim still awards
// each crest and queues its save. Results are delivered explicitly below.
function fixture(t: TestContext, initial: string[]) {
  const record = (stars: string[]) => v2Record(stars, { completed: stars.includes(finale!) });
  const port = memoryCampaign(record(initial));
  const sim = new Sim(port, "smart", context);
  const input = new Input();
  const camera = new PerspectiveCamera(52, 1.6, 0.12, 240);
  // What the renderer is asked to do, in order. A number is seconds of scenery.
  const drawn: (number | "draw")[] = [];
  const world = {
    camera, sync() {},
    linger(_: Sim, elapsed: number) { drawn.push(elapsed); },
    render() { drawn.push("draw"); },
  };
  const views = directViews(world as unknown as World, sim, () => input.cancelAll(), () => false);
  const controls = useViewing.getState().controls!;
  t.after(() => { views.dispose(); input.dispose(); });
  sim.start();
  function tick() {
    input.setOverride([]);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
    views.celebrate();
  }
  function contact(id: string) {
    const item = sim.stars.find(star => star.id === id)!;
    Object.assign(sim.player.pos, { x: item.x, y: item.y, z: item.z });
    for (let i = 0; i < 60 && sim.mode === "play"; i++) tick();
    assert.equal(sim.crestId, id);
  }
  function land() {
    for (let i = 0; i < 60 && !sim.player.grounded; i++) tick();
    assert.ok(sim.player.grounded);
    views.celebrate();
  }
  function confirm(stars: string[]) {
    sim.applySave({ durable: record(stars), pending: {}, warnings: [] });
    views.celebrate();
  }
  function crown() {
    sim.load("crown", false);
    contact(finale!);
  }
  return { sim, views, controls, camera, port, confirm, contact, land, crown, drawn };
}

const mode = () => useViewing.getState().mode;

test("D16 · the sixteen sockets exchange pending and saved IDs at equal totals", () => {
  const a = new Set(ordinary);
  const b = new Set(ids.filter(id => id !== "keep-roof"));
  const projection = (saved: Set<string>) => projectRestoreSeals(ids, new Set(ids), saved, facade).seals;
  const seals = projection(a);
  assert.deepEqual(facade.rowY.map(y => seals.filter(s => s.y === y).length), [8, 8]);
  assert.equal(new Set(seals.map(s => s.id)).size, 16);
  assert.deepEqual(seals.filter(s => s.state === "pending").map(s => s.id), [finale]);
  assert.deepEqual(projection(b).filter(s => s.state === "pending").map(s => s.id), ["keep-roof"]);
  const frame = sealSurround(ids.length, facade);
  assert.ok(seals.every(s => Math.abs(s.x) + facade.tileSize[0] / 2 < frame.half && s.z === facade.facadeZ));
  assert.ok(frame.half < frame.pier - 0.44);
  const show = (held: Set<string>) => restoredCourt(held, { ids, finale });
  const site = new Group(), relief = new Group();
  site.add(relief);
  const trim = courtTrim(site, relief, facade, frame);
  trim(show(a), 1, true);
  assert.equal(site.getObjectByName("finale-crown"), undefined);
  trim(show(new Set(finished)), 2, true);
  assert.ok(site.getObjectByName("finale-crown")?.visible && site.getObjectByName("finale-constellations")?.visible);
  assert.equal(site.getObjectByName("collection-frame")?.visible, false);
  trim(show(new Set(ids)), 3, true);
  assert.equal(site.getObjectByName("collection-frame")?.visible, true);
  trim.dispose();
});

test("D16 · a pending star with a denied write cannot start a reveal or unlock Credits", t => {
  const { sim, views, controls, land, crown, confirm } = fixture(t, twelve);
  crown();
  sim.applySave({ durable: v2Record(twelve), pending: { earned: [finale!] }, warnings: ["Save unavailable"] });
  sim.returnFromCrest();
  assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
  sim.confirmPending(sim.pendingConfirm!.token);
  land();
  assert.equal(postgame(useHud.getState()), null);
  sim.pause();
  controls.credits();
  assert.equal(mode(), null);
  confirm(finished);
  assert.equal(mode(), null);
  sim.resume();
  views.celebrate();
  assert.equal(mode(), "reveal");
  controls.exit(); // The first frame can be skipped before its first render.
  assert.equal(mode(), "victory");
  controls.credits();
  assert.equal(mode(), "credits");
  controls.exit();
  confirm(finished);
  assert.equal(mode(), null);
  assert.equal(postgame(useHud.getState())?.remaining.length, 3);
});

test("D16 · safe return, motion change and interruption never replay the ending", t => {
  const { sim, views, camera, land, crown, confirm } = fixture(t, twelve);
  crown();
  confirm(finished);
  assert.equal(mode(), null);
  sim.returnFromCrest();
  views.celebrate();
  assert.equal(mode(), null);
  land();
  assert.equal(mode(), "reveal");
  const pos = { ...sim.player.pos };
  views.render(0.1);
  sim.setSystemReducedMotion(true);
  views.render(0.1);
  assert.equal(mode(), "victory");
  assert.deepEqual(sim.player.pos, pos);
  assert.equal(camera.fov, 52);
  views.interrupt();
  sim.pause();
  sim.resume();
  views.celebrate();
  assert.equal(mode(), null);
});

test("D16 · finale last earns the victory and a separate complete collection just once", t => {
  const { sim, views, controls, crown, land, confirm } = fixture(t, ordinary);
  sim.setSystemReducedMotion(true);
  crown();
  confirm(ids);
  sim.returnFromCrest();
  land();
  assert.equal(mode(), "victory");
  controls.credits();
  controls.exit();
  assert.equal(mode(), "complete");
  controls.exit();
  confirm(ids);
  assert.ok(!views.active());
});

test("D16 · after a 13-crest reopen, optional cleanup reaches 16 without a second victory", t => {
  const { sim, contact, confirm, land, controls, port } = fixture(t, finished);
  land();
  assert.equal(mode(), null);
  const saved = [...finished];
  for (const id of ["keep-lookout", "keep-roof", "keep-courtyard"]) {
    contact(id);
    saved.push(id);
    confirm([...saved]);
    assert.equal(mode(), null);
    sim.continueFromCrest();
    land();
    assert.equal(mode(), saved.length === 16 ? "complete" : null);
  }
  controls.exit();
  confirm(ids);
  assert.equal(mode(), null);
  assert.equal(port.saves.length, 3);
  assert.equal(postgame(useHud.getState())?.remaining.length, 0);
});

test("D16 · a 16-crest reload and a saved finale revisit stay quiet", t => {
  const { sim, controls, land, port, confirm } = fixture(t, ids);
  land();
  assert.equal(mode(), null);
  sim.load("crown", false);
  assert.equal(sim.stars[0].got, true);
  sim.hub();
  land();
  confirm(ids);
  assert.equal(mode(), null);
  sim.pause();
  controls.credits();
  assert.equal(mode(), "credits");
  controls.exit();
  assert.equal(sim.mode, "pause");
  assert.equal(port.saves.length, 0);
});

test("Every ending card keeps the scenery playing, and never steps the game", t => {
  const { sim, views, controls, crown, land, confirm, drawn } = fixture(t, ordinary);
  crown();
  confirm(ids);
  sim.returnFromCrest();
  land();
  const seen: string[] = [];
  function watch(frames: number) {
    const held = JSON.stringify(sim.replayState());
    for (let i = 0; i < frames; i++) {
      seen.push(mode()!);
      drawn.length = 0;
      views.render(0.04);
      assert.deepEqual(drawn, [0.04, "draw"], mode() + " held the scenery");
    }
    assert.equal(JSON.stringify(sim.replayState()), held);
  }
  assert.equal(mode(), "reveal");
  watch(Math.ceil(revealSeconds / 0.04) - 1);
  assert.equal(mode(), "reveal", "The reveal ended early");
  watch(1);
  assert.equal(mode(), "victory", "The reveal ran on");
  watch(3);
  controls.credits();
  watch(3);
  controls.exit();
  watch(3);
  assert.deepEqual([...new Set(seen)], ["reveal", "victory", "credits", "complete"]);
});

test("D16 · the independent reveal lens contains both seal rows through the pullback", () => {
  assert.ok(revealSeconds <= 3);
  const seals = projectRestoreSeals(ids, new Set(), new Set(), facade).seals;
  for (const castle of [false, true]) for (const aspect of [0.42, 1280 / 800, 390 / 844, 320 / 568, 0.92, 844 / 390]) {
    const camera = new PerspectiveCamera(52, aspect, 0.12, 240);
    for (let i = 0; i <= 64; i++) {
      frameRestoration(camera, facade, revealSeconds * i / 64, castle);
      camera.updateMatrixWorld();
      if (i === 64 && castle) {
        if (aspect === 1.6) assert.equal(camera.fov, 61);
        if (aspect === 390 / 844) assert.equal(camera.fov, 48);
        assert.ok(new Vector3(0, 26.24, -36).project(camera).y < 1, "keep the raised finial in the picture");
      }
      for (const s of seals) for (const dx of [-0.39, 0.39]) for (const dy of [-0.39, 0.39]) {
        const point = new Vector3(s.x + dx, s.y + dy, s.z).project(camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1,
          [castle, aspect, i, point.toArray()].join(" "));
      }
    }
  }
});

test("D16 retry · an unrelated successful settings outcome keeps a denied finale actionable", t => {
  const { sim, crown, confirm } = fixture(t, twelve);
  crown();
  const pending = { earned: [finale!] };
  sim.applySave({ durable: v2Record(twelve), pending, warnings: [] });
  assert.equal(sim.saveWarning, null, "ordinary in-flight credit has no failure warning");
  sim.applySave({ durable: v2Record(twelve), pending, warnings: ["Could not save"] });
  const newer = v2Record(twelve, { revision: 2 });
  newer.settings = { ...newer.settings, muted: !newer.settings.muted };
  sim.applySave({ durable: newer, pending, warnings: [] });
  assert.equal(useHud.getState().saveWarning, "Could not save");
  assert.equal(postgame(useHud.getState()), null);
  sim.returnFromCrest();
  assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
  confirm(finished);
  assert.equal(sim.saveWarning, null);
  assert.equal(sim.pendingConfirm, null);
  assert.equal(sim.level.id, "crown");
  assert.equal(mode(), null);
});

test("D16 retry · the last optional reward can recover inside a Meadow return warning", t => {
  const held = ids.filter(id => id !== "meadow-secret");
  const { sim, contact, land, controls, confirm } = fixture(t, held);
  sim.load("meadow", false);
  contact("meadow-secret");
  sim.applySave({
    durable: v2Record(held, { completed: true }), pending: { earned: ["meadow-secret"] }, warnings: ["Save denied"],
  });
  sim.returnFromCrest();
  const warning = sim.pendingConfirm!;
  assert.equal(warning.kind, "save-warning-return");
  assert.ok(sim.confirmPending(warning.token, "retry-save"));
  assert.equal(sim.pendingConfirm, warning, "wait for readback");
  confirm(ids);
  assert.equal(sim.pendingConfirm, null);
  assert.equal(sim.level.id, "meadow");
  assert.equal(sim.mode, "crest");
  assert.equal(mode(), null);
  assert.ok(sim.continueFromCrest());
  land();
  assert.equal(mode(), "complete");
  controls.exit();
  confirm(ids);
  assert.equal(mode(), null);
});
