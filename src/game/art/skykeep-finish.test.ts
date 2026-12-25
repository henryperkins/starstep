import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildM3Keep } from "@/game/content/keep-m3";
import { m3Campaign } from "@/game/content/campaign";
import { LEVELS } from "@/game/levels";
import { withCastle } from "@/game/content/castle";
import { courtFinish, keepCraft } from "@/game/art/skykeep-finish";
import { archSilk, featherLedger } from "@/game/art/court-banner";
import { springFans } from "@/game/art/spring-fans";

const context = buildIntegratedContext();
const level = context.levels.keep!;
const ids = context.campaign.objectives.map(o => o.id);
const { facade } = context.campaign;
const ramp = new T.Texture();

test("One Skykeep feather changes per durable ID, even on equal-count swaps and reload", () => {
  assert.equal(ids.length, 16);
  const wing = featherLedger(ids, facade, ramp);
  const colors = wing.mesh.geometry.attributes.color as T.BufferAttribute;
  const off = Uint8Array.from(colors.array);
  assert.equal(off.length, ids.length * 36);
  let j = 0;
  for (const id of ids) {
    wing.show(new Set([id]));
    const version = colors.version;
    wing.show(new Set([id, "unrelated"]));
    assert.equal(colors.version, version);
    for (let i = 0; i < ids.length; i++) {
      const k = i * 36;
      assert.equal(off.subarray(k, k + 36).some((v, at) => colors.array[k + at] !== v), i === j);
    }
    j++;
  }
  wing.show(new Set(ids));
  const recovered = featherLedger(ids, facade, ramp);
  recovered.show(new Set([...ids].reverse()));
  assert.deepEqual(colors.array, recovered.mesh.geometry.attributes.color.array);
  wing.show(new Set());
  assert.deepEqual(colors.array, off);
  wing.mesh.geometry.computeBoundingBox();
  const box = wing.mesh.geometry.boundingBox!;
  assert.ok(box.min.y > Math.max(...facade.rowY) + facade.tileSize[1] && box.max.y < 7.31);
  assert.ok(box.max.x < 4.85 && box.min.x > -4.85);
});

test("A pending collection cannot light feathers. Each comparison leaves the courtyard, action and save alone", () => {
  const root = new T.Group(), covered: T.Mesh[] = [];
  const durable = new Set<string>();
  const before = JSON.stringify(level);
  const model = { context, level, manifest: ids, found: new Set(ids), durableFound: durable };
  const frame = courtFinish(root, model, ramp, (...mesh) => covered.push(...mesh));
  const wing = root.getObjectByName("ledger-feathers") as T.Mesh;
  const colors = wing.geometry.attributes.color as T.BufferAttribute;
  const saved = Uint8Array.from(colors.array);
  assert.deepEqual(root.children, covered);
  frame(12, 10, durable, true, true, true, true, true, true);
  assert.deepEqual(colors.array, saved);
  assert.ok(covered.every(m => m.visible));
  durable.add(ids[14]);
  frame(-12, 11, durable, false, false, true, false, false, false);
  assert.ok(covered.every(m => !m.visible));
  frame(-9.3, 12, durable, false, false, true, false, false, false);
  assert.deepEqual(covered.filter(m => m.visible), [wing]);
  assert.notDeepEqual(colors.array, saved);
  frame(12, 10, durable, false, false, false, false, true, true);
  assert.ok(covered.every(m => !m.visible));
  assert.equal(durable.size, 1);
  const finale = context.campaign.finale!;
  assert.ok(finale && !durable.has(finale));
  durable.add(finale);
  frame(12, 11, durable, false, false, true, false, false, false);
  assert.ok(!wing.visible);
  durable.delete(finale);
  frame(12, 12, durable, false, false, true, false, false, false);
  assert.ok(wing.visible);
  assert.deepEqual(Array.from(model.found), ids);
  assert.equal(JSON.stringify(level), before);
});

test("Gate fabric clears every tablet through a complete wave and returns to its still pose", () => {
  for (const tailored of [false, true]) compareFabric(tailored);
});

test("Gate fabric fills as a gust reaches its own arch, clears the tablet and opens from the same pose", () => {
  const flags = archSilk(level, ramp);
  const p = flags.mesh.geometry.attributes.position as T.BufferAttribute;
  flags.wave(0, true);
  const still = Float32Array.from(p.array);
  flags.wave(0, true, true);
  assert.deepEqual(p.array, still);
  const door = level.doors.find(d => d.course === "meadow")!;
  const x = door.x - 1.47;
  // How far this one banner travels across the wall, through a full second
  // around a time. Toward the wall it is held back, so depth cannot tell.
  const travel = (middle: number, gusts: boolean) => {
    const low = Float32Array.from(p.array).fill(Infinity), high = low.slice().fill(-Infinity);
    for (let t = middle - 0.5; t <= middle + 0.5; t += 0.05) {
      flags.wave(t, true, gusts);
      for (let i = 0; i < p.count; i++) {
        assert.ok(level.doors.every(d => Math.abs(d.x - p.getX(i)) > 0.955));
        assert.ok(p.getY(i) > 0.8);
        if (Math.abs(still[i * 3] - x) > 0.4) continue;
        [p.getX(i), p.getY(i)].forEach((v, k) => {
          low[i * 3 + k] = Math.min(low[i * 3 + k], v);
          high[i * 3 + k] = Math.max(high[i * 3 + k], v);
        });
      }
    }
    const span = (at: number) => Math.max(0, high[at] - low[at]);
    return Math.max(...Array.from(still, (_, i) => (i % 3 ? 0 : Math.hypot(span(i), span(i + 1)))));
  };
  const crest = (Math.PI / 2 + 0.35 * x + 0.23 * door.z + 4 * Math.PI) / 1.37;
  // Against the constant wave at the same instants, so its own rhythm
  // cannot stand in for the gust.
  const share = (t: number) => travel(t, true) / travel(t, false);
  assert.ok(share(crest) > 1.05, "gust " + share(crest));
  assert.ok(share(crest + Math.PI / 1.37) < 0.65, "lull " + share(crest + Math.PI / 1.37));
  flags.wave(crest, true, true);
  const { version } = p;
  flags.wave(crest, true, true);
  assert.equal(p.version, version);
});

function compareFabric(tailored: boolean) {
  const flags = archSilk(level, ramp);
  const p = flags.mesh.geometry.attributes.position as T.BufferAttribute;
  flags.wave(0, tailored);
  const still = Float32Array.from(p.array);
  let waving = false;
  for (let t = 1; t <= 18; t++) {
    flags.wave(t * 0.18, tailored);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      assert.ok(level.doors.every(d => Math.abs(d.x - x) > 0.955));
      assert.ok(p.getY(i) > 0.8);
      if (Math.abs(p.getZ(i) - still[i * 3 + 2]) > 0.05) waving = true;
    }
  }
  assert.ok(waving);
  flags.wave(0, tailored);
  assert.deepEqual(p.array, still);
  const version = p.version;
  flags.wave(0, tailored);
  assert.equal(p.version, version);
  assert.ok(keepCraft(level, ramp).geometry.index!.count < 10000);
}

test("Gate fabric stays in front of its pier, however a gust lands", () => {
  const flags = archSilk(level, ramp);
  const p = flags.mesh.geometry.attributes.position as T.BufferAttribute;
  // The finished piers: half their span across the door, and how far the
  // face stands out. The Crown's carry an enamel strip and raised gems.
  const piers = [[1.298, 0.15]], royal = [[1.298, 0.122], [1.211, 0.157], [1.198, 0.195]];
  let closest = Infinity;
  for (let t = 1; t < 180; t += 0.1) {
    flags.wave(t, true, true);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const door = level.doors.find(d => Math.abs(d.x - x) < 2.2)!;
      if (y > 2.1) continue;
      for (const [half, face] of door.course === "crown" ? royal : piers) {
        if (Math.abs(door.x - x) > half || (face === 0.195 && (y < 0.94 || y > 1.14))) continue;
        closest = Math.min(closest, p.getZ(i) - door.z - face);
      }
    }
  }
  assert.ok(closest > 0, "closest " + closest);
});

test("The four low streams and spray clear the coin and stay inside the visible fountain", () => {
  for (const dressed of [false, true]) compareSpring(dressed);
});

function compareSpring(dressed: boolean) {
  const f = springFans(dressed);
  const coin = level.coins.find(c => c.id === "k3")!;
  const point = new T.Vector3();
  for (let t = 0; t < 24; t++) {
    f.show(true, true, t * 0.088);
    for (const m of [f.jet, f.spray]) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i).add(m.position);
        assert.ok(Math.hypot(point.x - coin.x, point.z - coin.z) < 1.2);
        assert.ok(point.y > 0.93 && point.y < coin.y - 0.355);
      }
    }
  }
  f.show(true, false, 12);
  assert.ok(f.jet.visible && !f.spray.visible);
  f.show(false, true, 12);
  assert.ok(!f.jet.visible && !f.spray.visible);
}

test("The castle's pieces never get the practice trim", () => {
  const plain = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.equal(plain.solids.length, 17);
  const castle = withCastle(plain);
  assert.equal(castle.solids.length, 79);
  const before = keepCraft(plain, ramp).geometry;
  const after = keepCraft(castle, ramp).geometry;
  assert.deepEqual(Object.keys(before.attributes), Object.keys(after.attributes));
  for (const name of Object.keys(before.attributes)) {
    assert.deepEqual(before.attributes[name].array, after.attributes[name].array);
  }
  const index = before.index, other = after.index;
  assert.ok(index && other);
  assert.ok(index.count > 0);
  assert.deepEqual(index.array, other.array);
});
