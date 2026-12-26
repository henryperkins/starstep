import assert from "node:assert/strict";
import { test } from "node:test";
import { getVolume, isMuted, setMuted, setVolume } from "@/game/audio";
import { DEFAULT_PREFS, PREFS_KEY, LegacyPrefsReader } from "@/game/prefs";
import { SAVE_KEY } from "@/game/save";

function fixture() {
  const memory = new Map([[SAVE_KEY, "unrelated"]]);
  const repository = new LegacyPrefsReader(() => ({
    getItem: key => memory.get(key) ?? null, setItem: assert.fail,
  }));
  return { repository, memory };
}

test("legacy preferences import with clamps without touching the save key", () => {
  const { repository, memory } = fixture();
  assert.deepEqual(repository.load(), { prefs: DEFAULT_PREFS, status: "empty", warning: null });
  const next = { ...DEFAULT_PREFS, volume: -0.5, sensitivity: 3, reducedMotion: true };
  memory.set(PREFS_KEY, JSON.stringify(next));
  assert.deepEqual(repository.load().prefs, { v: 1, volume: 0, reducedMotion: true, sensitivity: 2 });
  memory.set(PREFS_KEY, JSON.stringify({ ...next, volume: 2, sensitivity: 0.1 }));
  assert.deepEqual(repository.load().prefs, { v: 1, volume: 1, reducedMotion: true, sensitivity: 0.4 });
  assert.equal(memory.get(SAVE_KEY), "unrelated");
});

test("damaged and future settings are not overwritten", () => {
  const { repository, memory } = fixture();
  for (const [status, raw] of [
    ["corrupt", "{broken"],
    ["corrupt", '{"v":1,"volume":"0","reducedMotion":true,"sensitivity":1}'],
    ["corrupt", '{"v":1,"volume":1e999,"reducedMotion":true,"sensitivity":1}'],
    ["unsupported", '{"v":2,"volume":0,"reducedMotion":true,"sensitivity":1}'],
  ]) {
    memory.set(PREFS_KEY, raw);
    const loaded = repository.load();
    assert.equal(loaded.status, status);
    assert.ok(loaded.warning);
    assert.deepEqual(loaded.prefs, DEFAULT_PREFS);
    assert.equal(memory.get(PREFS_KEY), raw);
  }
});

test("volume clamping and the independent mute switch do not override each other", () => {
  setMuted(true);
  try {
    setVolume(0.5);
    assert.equal(getVolume(), 0.5);
    assert.equal(isMuted(), true);
    setVolume(2);
    assert.equal(getVolume(), 1);
    setVolume(-1);
    assert.equal(getVolume(), 0);
    setMuted(false);
    assert.equal(getVolume(), 0);
    assert.equal(isMuted(), false);
  } finally {
    setVolume(1);
    setMuted(false);
  }
});
