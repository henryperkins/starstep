import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const runtime = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export const toolsBase = "c65aa283998f443937c61a754c0e6b4c2b61e35b";
export const study = "91dd8e99ec6832765ca0ca5a8c212f3934c07d7e";
export const pipHash = "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81";
export const freezeHash = "7e2a8e7300d42bd709ac1f6d880debfcf3a3b969608959cabf751ec378f61704";
export const hash = (data) => createHash("sha256").update(data).digest("hex");
export const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

export function checkRevision(head, sha, location) {
  assert.equal(head, sha, "wrong revision at " + location);
}

export function clean(cwd, sha) {
  checkRevision(git(cwd, "rev-parse", "HEAD"), sha, cwd);
  assert.equal(
    git(cwd, "status", "--porcelain", "--untracked-files=all"),
    "",
    "dirty checkout at " + cwd,
  );
}

export function checkedInput(root, path, digest) {
  const bytes = readFileSync(join(root, path));
  assert.equal(hash(bytes), digest, "SHA-256 mismatch for " + path);
  return bytes;
}

export function checkCameraEvidence(summary, hud, crest) {
  assert.deepEqual(
    [
      summary.scenariosChecked,
      summary.uniqueSightlines,
      summary.violations,
      summary.wallLaneViolations,
    ],
    [26, 13, 0, 0],
  );
  assert.ok(summary.mp04LandingOk && summary.mp00bLandingOk && crest.passed && hud.passed);
  assert.equal(hud.captures, 64);
  assert.deepEqual([...summary.errors, ...hud.errors, ...hud.issues, ...crest.errors], []);
}

export function checkGateLogs(course, asset, focused) {
  const parse = (text) => JSON.parse(text.slice(text.indexOf("{")));
  const c = parse(course),
    a = parse(asset);
  assert.ok(c.ok && !c.checkoutDirty && c.revision === runtime && c.totalCrests === 11);
  assert.ok(a.ok && a.glbInspection.status === "not_authored_yet");
  assert.deepEqual([...c.findings, ...a.findings], []);
  assert.match(focused, /^# pass 29$/m);
  assert.match(focused, /^# fail 0$/m);
}

export function checkView(frame, profile) {
  const { pose, player, camera, landing, target, contact, hud, lighting } = frame.shared;
  assert.ok(camera.heroVisible && camera.landingVisible && landing, "hero or landing hidden");
  assert.ok(target.visible && contact.visible, "landing outside frame");
  assert.deepEqual(hud.covered, [], "HUD obscures terrace or landing");
  assert.equal(hud.touch, profile.touch, "touch control profile");
  const labels = hud.surfaces.map((s) => s.label);
  for (const key of [
    "Pause",
    ...(profile.touch ? ["Move joystick", "Cam", "Dive", "Crouch", "Jump"] : []),
  ]) {
    assert.ok(labels.includes(key), "missing signed control " + key);
  }
  assert.equal(hud.state.courseId, "meadow");
  assert.equal(hud.state.health, 8);
  assert.deepEqual(frame.shared.crestHud, [], "HUD covers the summit crest");
  assert.equal(camera.fov, 52);
  assert.equal(camera.near, 0.12);
  assert.equal(player.course, "meadow");
  assert.equal(player.mode, "play");
  assert.deepEqual(player.found, []);
  assert.deepEqual(player.durableFound, []);
  assert.equal(player.health, 8);
  assert.equal(frame.shared.save, null, "non-empty save");
  assert.equal(pose.cameraYaw, 0);
  assert.ok(
    player.grounded && player.support === 0 && landing.surfaceY === 0,
    "M00 contact changed",
  );
  assert.deepEqual(landing.point, [0, 0.04, 18], "landing moved");
  assert.deepEqual([player.x, player.y, player.z, pose.yaw, pose.pitch], [0, 0.58, 18, 0, 0.32]);
  assert.deepEqual(
    lighting.map((l) => [l.type, l.intensity]),
    [
      ["HemisphereLight", 1.15],
      ["DirectionalLight", 2.35],
    ],
  );
  if (frame.tick === 0) {
    assert.ok(Math.abs(camera.eyeDist - 5.7) < 1e-8);
    assert.ok(Math.abs(camera.eye.y - (1 + Math.sin(0.32) * 5.7)) < 1e-8);
    assert.ok(Math.abs(camera.eye.z - (18 + Math.cos(0.32) * 5.7)) < 1e-8);
    assert.equal(camera.eye.x, 0);
    assert.ok(Math.abs(target.y - (84.24 * profile.viewport[1]) / 360) < 0.05);
  }
  assert.ok(frame.variants.graybox && frame.variants.A);
  assert.deepEqual(frame.variants.graybox.coin, frame.variants.A.coin, "coin changed");
  assert.ok(Math.abs(frame.variants.A.soleY - landing.surfaceY) < 1e-5, "sole height changed");
  assert.ok(frame.shared.crest.visible || frame.tick === 275, "crest outside frame after settling");
  for (const v of Object.values(frame.variants)) {
    assert.ok(
      v.terrace.samples === 55 && v.terrace.visible > v.terrace.samples / 2,
      "first terrace obscured",
    );
    assert.equal(v.terrace.blockedByHud, 0, "HUD on first terrace");
    assert.ok(v.coinSightline.clearOfBoth > 0, "first gold pickup hidden");
    assert.ok(v.calls > 0 && v.triangles > 0, "empty render");
    assert.ok(v.hero.inside, "Pip off screen");
  }
  assert.equal(frame.roundTrip, true, "restoring the signed materials changed pixels");
}

export function checkReplay(r) {
  assert.equal(r.entryDigest, "5262815b");
  assert.equal(r.firstMeadowTick, 259);
  assert.equal(r.touchdown, 275);
  assert.equal(r.referenceTicks, 649);
  assert.equal(r.checkedStates, r.referenceTicks);
  assert.equal(r.stateHash, r.referenceHash, "replay changed");
  assert.equal(
    r.referenceHash,
    "e7d7db2b387f40cc032266a6764f7d25fabb076acd73a38e411228885ec19872",
    "signed reference changed",
  );
  assert.ok(
    r.final.support === 0 && r.final.grounded && r.final.health === 8 && r.final.mode === "play",
  );
  assert.deepEqual(r.final.found, []);
  assert.deepEqual(r.final.durableFound, []);
}
