import assert from "node:assert/strict";
import { SAVE_WARNINGS, V2_KEY } from "@/game/save-v2";
import { SAVE_KEY } from "@/game/save";
import { PREFS_KEY } from "@/game/prefs";
import { GRAPHICS_KEY } from "@/game/graphics";
import { MIX_KEY } from "@/game/sound-mix";
import { assertLoaded, contract } from "../build-proof.mjs";
import { exercise, reopen, saved } from "./session.mjs";

// exercise() always creates a unique, disposable loopback Chrome profile.
// Refuse to seed if any input is present, even inside that new profile.
export const migration = options => exercise(options, b => {
  const stars = ["keep-roof", "meadow-summit", "clouds-far"];
  const fixtures = {
    [SAVE_KEY]: JSON.stringify({ v: 1, stars: [...stars, stars[0]], muted: true }),
    [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0.4, reducedMotion: true, sensitivity: 1.6 }),
    [MIX_KEY]: JSON.stringify({ v: 1, music: 0.2, effects: 0.9 }),
    [GRAPHICS_KEY]: "{",
  };
  const keys = [...Object.keys(fixtures), V2_KEY];
  const read = () => b.page("("+JSON.stringify(keys)+").map(k => localStorage.getItem(k))");
  assert.deepEqual(read(), keys.map(() => null));
  assert.equal(b.page("Object.entries("+JSON.stringify(fixtures)+").every(([k,v])=>localStorage.setItem(k,v)===undefined)"), true);
  b.close();
  b.launch();
  const title = b.open();
  assert.equal(title.s.mode, "title");
  assert.deepEqual(title.s.found, [...stars].sort());
  assert.match(title.text, /Continue/);
  assert.deepEqual(read(), [...Object.values(fixtures), null]);
  b.call("frame", 0);
  b.call("frame", 1);
  b.call("art");
  assertLoaded(b.call("read").assets, contract(process.cwd()));
  b.click("settings");
  const warning = SAVE_WARNINGS.graphics;
  b.wait("document.querySelector('[role=status]') && document.body.innerText.includes("+JSON.stringify(warning)+")");
  assert.equal(b.page("Array.from(document.querySelectorAll('[role=status]')).some(el => el.textContent.includes("+JSON.stringify(warning)+") && el.getClientRects().length > 0)"), true);
  b.run("eval", "Array.from(document.querySelectorAll('[role=status]')).find(el => el.textContent.includes("+JSON.stringify(warning)+")).scrollIntoView({block:'center'})");
  b.screen("migration-warning");
  b.click("reduce-motion");
  const after = b.call("settle");
  const record = saved(after, 3);
  assert.equal(record.v, 2);
  assert.equal(record.revision, 1);
  assert.deepEqual(record.stars, stars);
  assert.deepEqual(record.migration.confirmedV1Ids, stars);
  assert.deepEqual(record.legacyAccess, ["clouds", "ember"]);
  assert.deepEqual(record.settings, { muted: true, volume: 0.4, music: 0.2, effects: 0.9,
    sensitivity: 1.6, reducedMotion: false, preset: "balanced" });
  assert.deepEqual(read(), [...Object.values(fixtures), after.raw]);
  b.click("back");
  reopen(b, "migrated", after);
  assert.deepEqual(read(), [...Object.values(fixtures), after.raw]);
  return { name: "migration", originalInputs: "unchanged", storage: "confirmed after full restart" };
});
