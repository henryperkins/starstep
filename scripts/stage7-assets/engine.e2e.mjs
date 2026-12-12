// Run explicitly with node --test. Requires local Chromium and WebGL 2.
import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { livePath, pins, repo } from "./catalog.mjs";
import { inventoryReport } from "./inventory.mjs";
import { probe } from "./engine.mjs";
import { controls } from "./controls.mjs";

test("the signed checkout still supplies the original inventory lock", () => {
  const report = inventoryReport({
    root: process.env.STARSTEP_GAME,
    reviewPath: join(repo, livePath),
    gate: true,
  });
  assert.ok(report.ok, JSON.stringify(report.findings));
  const lock = report.provenance.find((p) => p.path === "package-lock.json");
  assert.equal(lock.source, "signed_game");
  assert.equal(lock.expectedSha256, pins.gameFiles[lock.path]);
});

test("the isolated renderer rejects the updated tool checkout as a signed source", async () => {
  await assert.rejects(probe({ game: repo }), /requires the signed game sources/);
});

test("isolated signed renderer keeps fallback, contact, clips and ownership correct through repeated imports", async () => {
  const r = await probe({ game: process.env.STARSTEP_GAME, art: process.env.STARSTEP_ART });
  assert.equal(r.ok, true);
  assert.equal(r.productionCertified, false);
  assert.equal(r.poses.length, 2);
  for (const p of r.poses) {
    assert.equal(p.baseline.fov, 52);
    assert.deepEqual(
      p.failedLoads.map((x) => x.reason),
      ["http", "hash", "decode", "clips", "place"],
    );
    assert.ok(
      p.failedLoads.every((x) => x.fallbackVisible && x.after === p.baseline.sha256 && !x.accepted),
    );
    const postAttach = p.failedLoads.find((x) => x.reason === "place");
    assert.match(postAttach.error, /Bad world sole/);
    assert.equal(postAttach.attached, true);
    assert.ok(postAttach.released.exactlyOnce && postAttach.released.skeletons > 0);
    assert.deepEqual(
      (p.cancelledLoads ?? []).map((item) => item.file),
      ["ancestor.glb", "unweighted.glb"],
    );
    for (const load of p.cancelledLoads) {
      assert.equal(load.reason, "cancelled");
      assert.equal(load.attached, false);
      assert.ok(load.fallbackVisible && !load.accepted);
      assert.equal(load.after, p.baseline.sha256);
      assert.ok(load.released.exactlyOnce && load.released.skeletons > 0);
      assert.ok(load.released.closedBitmaps > 0);
      assert.deepEqual(load.resources, p.warm);
    }
    assert.equal(new Set(p.cycles.map((c) => c.file)).size, controls.length);
    assert.ok(p.cycles.length > controls.length);
    for (const c of p.cycles) {
      assert.equal(c.tracks.length, 18);
      assert.ok(c.tracks.every((m) => m.maxVertexDelta > 0 && m.rootError < 1e-6));
      for (const track of c.tracks) {
        assert.ok(Math.abs(track.stoppedSoleY - p.ground) < 1e-5, c.file + " / " + track.name);
      }
      assert.ok(Math.abs(c.worldSoleY - p.ground) < 1e-5);
      assert.equal(c.restored, p.baseline.sha256);
      assert.notEqual(c.imported, p.baseline.sha256);
      assert.ok(c.released.exactlyOnce);
      assert.deepEqual(c.after, p.warm);
    }
    assert.equal(new Set(p.cycles.map((c) => c.form)).size, 2);
    if (process.env.STARSTEP_ART) {
      assert.equal(p.reference.clips, 0);
      assert.equal(p.reference.skins, 0);
      assert.ok(Math.abs(p.reference.worldSoleY - p.ground) < 1e-5);
    }
    assert.deepEqual(p.afterDispose, { geometries: 0, textures: 0 });
  }
});
