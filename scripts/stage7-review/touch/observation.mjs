// Inspect one exported observation. A trustworthy pointer event alone cannot prove human input.
import assert from "node:assert/strict";
import { GAME, ART } from "../../stage7-materials/protocol.mjs";

const triggers = ["Before landing", "Only on contact", "After contact", "Never", "Unsure"];
export const touchSchema = "starstep/timber-touch/1";

export function readObservation(r, build) {
  assert.deepEqual(
    [r.schema, r.runtime, r.art, r.routeSha256],
    [touchSchema, GAME, ART, build.routeSha256],
    "Touch study revision or route changed",
  );
  const pinned = Object.fromEntries(
    Object.entries(build.outputs)
      .filter(([f]) => /^assets\/.*\.(glb|png)$/.test(f))
      .map(([f, h]) => [f.slice(7), h]),
  );
  assert.deepEqual(r.assets, pinned, "Wrong touch assets");
  assert.ok(Date.parse(r.completed) >= Date.parse(r.recorded), "Incomplete touch session");
  assert.ok(["A", "graybox"].includes(r.mode), "Unknown presentation");
  const live = r.source === "live jump after scripted approach";
  assert.ok(live || r.source === "scripted touch replay", "Unknown attempt");
  assert.equal(typeof r.slow, "boolean");
  assert.ok(!live || !r.slow, "Slowed live attempt");
  assert.ok(/^[0-9a-f]{64}$/.test(r.controlHash), "Missing replay control");
  assert.equal(
    r.terrainHash,
    "c2932fa96a375ca28fcff9e70e20c544006ad23b1b6193d11ee18a7f5e7163e9",
    "Wrong terrain",
  );
  assert.deepEqual(r.disposed, { geometries: 0, textures: 0 }, "Incomplete disposal");
  const obs = r.observation;
  assert.ok(
    typeof obs.model === "string" && obs.model.trim() && typeof obs.note === "string",
    "Missing device",
  );
  assert.ok(
    triggers.includes(obs.ring) && ["Yes", "No", "Unsure"].includes(obs.feet),
    "Incomplete observation",
  );
  assert.equal(r.frames.length, 70, "Missing touch frames");
  const shown = new Map();
  let lastTick = 585,
    lastMs = 0;
  for (const { tick, ms } of r.rendered) {
    assert.ok(
      tick > lastTick &&
        tick <= lastTick + 3 &&
        tick <= 654 &&
        Number.isInteger(tick) &&
        Number.isFinite(ms) &&
        ms >= lastMs,
      "Invalid playback",
    );
    shown.set(tick, ms);
    lastTick = tick;
    lastMs = ms;
  }
  assert.equal(lastTick, 654, "Incomplete playback");
  for (let t = 609; t <= 614; t++) assert.ok(shown.has(t), "Missing critical frame " + t);
  const contacts = [];
  for (const [i, f] of r.frames.entries()) {
    const { state, actions, tick } = f;
    assert.equal(tick, i + 585, "Wrong approach");
    assert.ok(
      state.course === "meadow" && state.mode === "play" && Math.abs(state.tick - tick / 60) < 1e-9,
      "Invalid simulation",
    );
    assert.equal(f.prompt, "touch", "Expected touch hint");
    assert.equal(!!f.rendered, tick === 585 || shown.has(tick), "Playback mismatch");
    if (f.rendered)
      assert.ok(
        f.hud.some((z) => z.label === "Jump"),
        "Missing Jump control",
      );
    if (i === 0)
      assert.ok(state.support === 19 && state.grounded && state.health === 8, "Wrong start");
    if (i === 1) assert.equal(actions.jumpPressed, true, "Jump missing");
    if (!live) {
      assert.equal(actions.moveY, tick <= 586 ? 1 : 0, "Scripted movement mismatch");
      assert.equal(actions.jump, tick === 586, "Scripted press mismatch");
      assert.equal(actions.jumpPressed, tick === 586, "Jump edge mismatch");
      assert.equal(actions.jumpReleased, tick === 587, "Release edge mismatch");
      if (tick === 614)
        assert.ok(
          state.grounded &&
            state.support === 15 &&
            state.health === 8 &&
            !state.masteryQualified &&
            !state.found.length,
          "Scripted miss changed",
        );
    }
    const prev = r.frames[i - 1]?.state;
    if (i > 1 && state.grounded && (!prev.grounded || prev.support !== state.support))
      contacts.push({ tick, support: state.support });
  }
  if (!live) assert.equal(r.firstPress, null);
  assert.deepEqual(r.last, r.frames.at(-1).state, "Last frame");
  return {
    mode: r.mode,
    source: r.source,
    slow: r.slow,
    recorded: r.recorded,
    completed: r.completed,
    live,
    trustedTouchEvent: live && r.firstPress?.kind === "touch" && r.firstPress?.trusted === true,
    controls: r.controlHash,
    contacts,
    observation: obs,
    criticalFramesMs: Object.fromEntries([...shown].filter(([t]) => t >= 609 && t <= 614)),
    end: { support: r.last.support, health: r.last.health, crests: r.last.found },
  };
}
