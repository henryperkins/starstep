// Run explicitly with node --test. Requires local Chromium and WebGL 2.
import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { contract } from "../build-proof.mjs";
import { probe } from "./engine.mjs";
import { controls } from "./controls.mjs";

const repo = resolve(import.meta.dirname, "../..");

test("alternate checkout arguments cannot select a different game or hero", async () => {
  await assert.rejects(probe({ game: repo }), /Only this integrated/);
  await assert.rejects(probe({ art: repo }), /Only this integrated/);
});

test("integrated renderer restores production Pip, contact, clips and ownership through repeated imports", async () => {
  const expected = contract(repo);
  const r = await probe();
  assert.deepEqual(r.identity, expected.identity);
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
    assert.equal(p.baseline.heroDigest, expected.hero.sha256);
    assert.deepEqual(p.afterDispose, { geometries: 0, textures: 0 });
  }
});
