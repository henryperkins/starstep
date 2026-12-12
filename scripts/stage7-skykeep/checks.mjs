import assert from "node:assert/strict";

export const signed = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export const pipSha = "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81";
export const freezeSha = "7e2a8e7300d42bd709ac1f6d880debfcf3a3b969608959cabf751ec378f61704";
export const profiles = { desktop: [1920, 1080], portrait: [390, 844], landscape: [844, 390] };
const a = "keep-courtyard",
  b = "keep-lookout";
export const states = {
  empty: { found: [], durable: [], beacon: "inactive" },
  pending: { found: [a], durable: [], beacon: "pending" },
  saved: { found: [a], durable: [a], beacon: "lit" },
  denied: { found: [a, b], durable: [a], beacon: "lit" },
};
export function checkProgress(key, data) {
  const expected = states[key];
  assert.deepEqual(data.found, expected.found, key + " session");
  assert.deepEqual(data.durable, expected.durable, key + " durable");
  assert.deepEqual([...(data.stored?.stars ?? [])].sort(), expected.durable, key + " storage");
  assert.equal(!!data.warning, data.durable.length < data.found.length, key + " warning");
}
export function checkScene(d, first, ids) {
  checkProgress(d.key, d);
  assert.equal(d.replay.mode, "play");
  assert.equal(d.replay.course, "keep");
  assert.equal(d.replay.grounded, true);
  assert.deepEqual(d.replay.position, [0, 0.58, 16]);
  assert.deepEqual(d.render.heroScale, [1, 1, 1]);
  assert.equal(d.render.fov, 52);
  assert.equal(d.render.pitch, 0.32);
  assert.equal(d.render.yaw, 0);
  assert.deepEqual(d.render, first.render, "Camera, light or pose mismatch");
  assert.deepEqual(
    d.seals.map((x) => x.id),
    ids,
  );
  assert.equal(d.seals.length, 11);
  assert.equal(d.beacon.expected, states[d.key].beacon);
  assert.equal(d.beacon.finish, d.beacon.expected);
  assert.deepEqual(d.beacon.position, [0, 6.3, -11.88]);
  assert.deepEqual(d.beacon.center, first.beacon.center);
  assert.equal(d.journal.length, 11);
  for (const [i, s] of d.seals.entries()) {
    const state = d.durable.includes(s.id)
      ? "lit"
      : d.found.includes(s.id)
        ? "pending"
        : "inactive";
    assert.equal(s.state, state);
    assert.equal(s.face, state === "lit" ? "lit" : "inactive");
    assert.equal(s.outline, state === "pending");
    assert.equal(
      d.journal.find((r) => r.id === s.id).status,
      { lit: "saved", pending: "pending", inactive: "not-earned" }[state],
    );
    assert.deepEqual(s.anchor, s.position);
    assert.deepEqual(s.center, first.seals[i].center);
    const [x, y, z] = s.position;
    assert.ok(
      Math.abs(x - (i < 6 ? i - 2.5 : i - 8) * 1.15) < 1e-6 &&
        y === (i < 6 ? 5 : 3.9) &&
        z === -11.88,
    );
  }
  assert.deepEqual(
    d.gates.map((g) => g.need),
    [0, 1, 3],
  );
  for (const g of d.gates) assert.equal(g.locked, d.found.length < g.need);
}
export function verifyHud(d, h) {
  checkProgress(d.key, h);
  assert.equal(h.warning, d.warning);
  assert.equal(h.touch, d.mobile);
  assert.deepEqual(h.position, [0, 0.58, 16]);
  for (const r of d.journal) {
    const row = h.journal.find((x) => x.id === r.id);
    const label = {
      saved: "Saved",
      pending: "Earned this session - not saved",
      "not-earned": "Not earned",
    }[r.status];
    assert.ok(row?.text.includes(r.name) && row.text.includes("· " + label), JSON.stringify(row));
  }
  let drift = 0;
  for (const [i, [x, y]] of [d.beacon.center, d.seals[1].center, d.seals[2].center].entries()) {
    const p = h.points[i];
    drift = Math.max(drift, Math.hypot(x - p.x, y - p.y));
  }
  assert.ok(drift < 0.1, "HUD camera drift " + drift);
  const covered = [];
  for (const obj of [...d.seals, { id: "beacon", center: d.beacon.center }]) {
    const [x, y] = obj.center;
    for (const { rect: r, text } of h.surfaces) {
      if (r.left <= x && x <= r.right && r.top <= y && y <= r.bottom)
        covered.push({ id: obj.id, surface: text.split("\n")[0] });
    }
  }
  return { maxDriftPx: drift, covered };
}
