import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkCameraEvidence,
  checkView,
  checkReplay,
  checkRevision,
  runtime,
  toolsBase,
} from "./checks.mjs";

const profile = { touch: false, viewport: [1920, 1080] };
function fixture() {
  const v = {
    calls: 1,
    triangles: 2,
    hero: { inside: true },
    coin: { left: 921 },
    coinSightline: { clearOfBoth: 299 },
    terrace: { samples: 55, visible: 46, blockedByHud: 0 },
  };
  return {
    tick: 0,
    roundTrip: true,
    variants: { graybox: v, A: { ...structuredClone(v), soleY: 0 } },
    shared: {
      crestHud: [],
      camera: {
        heroVisible: true,
        landingVisible: true,
        fov: 52,
        near: 0.12,
        eyeDist: 5.7,
        eye: { x: 0, y: 2.793029395511871, z: 23.410641883069914 },
      },
      landing: { point: [0, 0.04, 18], surfaceY: 0 },
      target: { visible: true, y: 252.72 },
      contact: { visible: true },
      crest: { visible: true },
      pose: { cameraYaw: 0, yaw: 0, pitch: 0.32 },
      player: {
        mode: "play",
        course: "meadow",
        grounded: true,
        support: 0,
        x: 0,
        y: 0.58,
        z: 18,
        found: [],
        durableFound: [],
        health: 8,
      },
      lighting: [
        { type: "HemisphereLight", intensity: 1.15 },
        { type: "DirectionalLight", intensity: 2.35 },
      ],
      hud: {
        surfaces: [{ label: "Pause" }],
        covered: [],
        state: { courseId: "meadow", health: 8 },
        touch: false,
      },
      save: null,
    },
  };
}
test("standing control has the approved camera and support", () => checkView(fixture(), profile));
for (const [issue, edit] of [
  ["a different support", (f) => (f.shared.player.support = 1)],
  ["a hidden landing", (f) => (f.shared.camera.landingVisible = false)],
  ["a displaced landing", (f) => (f.shared.landing.point[1] = 0.02)],
  ["a lifted sole", (f) => (f.variants.A.soleY = 0.1)],
  ["an obscured terrace", (f) => (f.variants.A.terrace.visible = 0)],
  ["a HUD collision", (f) => f.shared.hud.covered.push("Jump")],
  ["a camera shift", (f) => (f.shared.camera.eye.x = 0.2)],
  ["an altered light", (f) => (f.shared.lighting[1].intensity = 2.55)],
  ["a different save", (f) => (f.shared.save = "{}")],
  ["a moved coin", (f) => (f.variants.A.coin.left = 923)],
  ["an unclean round trip", (f) => (f.roundTrip = false)],
])
  test("rejects " + issue, () => {
    const f = fixture();
    edit(f);
    assert.throws(() => checkView(f, profile), { code: "ERR_ASSERTION" });
  });

test("rejects missing touch controls in the phone profile", () => {
  const f = fixture();
  f.shared.hud.touch = true;
  assert.throws(() => checkView(f, { ...profile, touch: true }), /missing signed control/);
});
test("rejects a partial camera run or a HUD issue", () => {
  const s = {
    scenariosChecked: 26,
    uniqueSightlines: 13,
    violations: 0,
    wallLaneViolations: 0,
    mp04LandingOk: true,
    mp00bLandingOk: true,
    errors: [],
  };
  const hud = { passed: true, captures: 64, errors: [], issues: [] };
  const crest = { passed: true, errors: [] };
  checkCameraEvidence(s, hud, crest);
  assert.throws(() => checkCameraEvidence({ ...s, scenariosChecked: 25 }, hud, crest));
  assert.throws(() => checkCameraEvidence(s, { ...hud, issues: ["overlap"] }, crest));
});
test("rejects a diverging replay or a consistent but changed reference", () => {
  const stateHash = "e7d7db2b387f40cc032266a6764f7d25fabb076acd73a38e411228885ec19872";
  const r = {
    entryDigest: "5262815b",
    firstMeadowTick: 259,
    touchdown: 275,
    referenceTicks: 649,
    checkedStates: 649,
    stateHash,
    referenceHash: stateHash,
    final: { support: 0, grounded: true, health: 8, mode: "play", found: [], durableFound: [] },
  };
  checkReplay(r);
  assert.throws(() => checkReplay({ ...r, stateHash: "different" }), /replay changed/);
  assert.throws(
    () => checkReplay({ ...r, stateHash: "different", referenceHash: "different" }),
    /signed reference changed/,
  );
});
test("rejects the wrong Git revision before any capture", () => {
  checkRevision(runtime, runtime, "game");
  assert.throws(() => checkRevision(toolsBase, runtime, "game"), /wrong revision/);
});
