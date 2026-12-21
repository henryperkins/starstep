import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LEGACY_M1_CREST_IDS, M2_CREST_MANIFEST } from "@/game/catalog";
import { m3Campaign } from "@/game/content/campaign";
import { campaignTrips, sectionTicks } from "@/game/m3-routes";
import { SAVE_KEY } from "@/game/save";
import { RAW_RECORD_KEYS, V2_KEY, rawRecords, validateV2 } from "@/game/save-v2";
import { browser } from "./driver.mjs";
import { checkDiagnostics, drive, enter, pause } from "./session.mjs";

const initial = ["keep-roof", "keep-lookout"];
const third = "keep-courtyard", extra = "clouds-secret";
const { before: early, after: late } = campaignTrips("mixed");
// This V1 preference selects Free Camera. No Smart Follow turn after
// running west, so stand still for the matching reorientation interval.
function play(id) {
  const frames = [...early, ...late].find(t => t.id === id).frames.map(f =>
    f.keys.includes("KeyE") ? { keys: [] } : f);
  if (id !== "ember-secret") return frames;
  // On Free Camera the east lane stays aligned with Ember. Brake in that
  // lane, then walk straight north instead of counter-steering Smart Follow.
  const gate = frames.findIndex(f => f.keys.includes("KeyG"));
  assert.ok(gate > 0);
  return [...sectionTicks([50], [106, "KeyW", "KeyD"], [18], [154, "KeyW"]), ...frames.slice(gate)];
}
const settings = { muted: false, volume: .4, music: .2, effects: .9, sensitivity: 1.6, reducedMotion: true, preset: "high" };
const path = client => "/?client=" + client;
const ops = b => b.page("window.d12.records");
const snapshot = (b, build) => {
  const bytes = b.page("Object.fromEntries(" + JSON.stringify(RAW_RECORD_KEYS) + ".map(k=>[k,window.d12.read(k)]))");
  return rawRecords(() => ({ getItem: k => bytes[k] }), build);
};
const record = ids => JSON.stringify({ v: 1, stars: ids, muted: false });
function originals(ids) {
  return {
    [SAVE_KEY]: record(ids),
    "starstep-prefs-v1": JSON.stringify({ v: 1, volume: .4, reducedMotion: true, sensitivity: 1.6 }),
    "starstep-prefs-v1-mix": JSON.stringify({ v: 1, music: .2, effects: .9 }),
    "starstep-graphics-v1": JSON.stringify({ v: 1, preset: "high" }),
    [V2_KEY]: null,
  };
}

function seed(b, origin, records) {
  b.run("open", origin + "/fixture");
  assert.ok(Object.values(snapshot(b, "fresh").records).every(v => v === null));
  b.page("for(const [k,v] of Object.entries(" + JSON.stringify(records) + ")) if(v!==null) localStorage.setItem(k,v);true");
  assert.deepEqual(snapshot(b, "copy").records, records);
}

function backup(b, name, build) {
  const value = snapshot(b, build);
  b.evidence(name, value);
  return value;
}

function entry(b, client, suffix = "") {
  const page = b.open(path(client) + suffix);
  assert.equal(page.assets.pipModel, client === "integrated" && process.env.STARSTEP_D18_STUDY !== "1" ? "production" : "craft");
  assert.equal(page.s.mode, "title");
  if (client === "m2") {
    assert.match(page.text, /of 11 crests saved/);
    assert.equal(page.assets.campaign, undefined);
  } else {
    const identity = JSON.parse(page.assets.campaign);
    assert.equal(identity.campaign, "m3-16");
    assert.equal(identity.stage, client);
    assert.equal(identity.treatment, "illustrated");
  }
  b.call("frame", 0);
  b.call("art");
  return page;
}

function validate(bytes, legacy, earned = [], muted = false) {
  const data = JSON.parse(bytes);
  const validation = validateV2(data, m3Campaign);
  assert.equal(validation.ok, true, JSON.stringify(validation));
  assert.deepEqual(data.settings, { ...settings, muted });
  assert.deepEqual(data.migration, { confirmedV1Ids: legacy, watchV1: legacy.length < 11 });
  assert.deepEqual([...data.stars].sort(), [...legacy, ...earned].sort());
  assert.equal(data.completed, false);
  assert.deepEqual(data.legacyAccess, legacy.length >= 3 ? ["clouds", "ember"] : ["clouds"]);
  return data;
}

function assertReader(operations) {
  const writes = operations.filter(e => e.kind === "write" && RAW_RECORD_KEYS.includes(e.k));
  assert.ok(writes.every(e => e.k === V2_KEY), "M3 wrote to a V1 key");
  for (const op of writes) {
    const next = operations.slice(operations.indexOf(op) + 1).find(e => e.k === V2_KEY && e.kind === "read");
    assert.equal(next?.value, op.value, "V2 write missing exact readback");
    const data = JSON.parse(op.value);
    assert.equal(data.revision, (op.prior ? JSON.parse(op.prior).revision : 0) + 1);
    assert.equal(validateV2(data, m3Campaign).ok, true);
  }
  return writes;
}

function audit(b, name) {
  const result = { ...b.diagnostics(), records: ops(b) };
  b.evidence(name, result);
  checkDiagnostics(result);
  return result.records;
}

function v1Award(b, transient) {
  if (transient) b.page("window.d12.shorten=" + JSON.stringify(record(initial)));
  enter(b);
  const result = drive(b, play(third).slice(0, -1));
  b.screen("m2-card");
  assert.equal(result.s.mode, "crest");
  const previous = record(initial), written = record([...initial, third]);
  const events = audit(b, "writer");
  const at = events.findIndex(e => e.kind === "write" && e.k === SAVE_KEY);
  assert.ok(at >= 0);
  assert.equal(events[at].prior, previous);
  assert.equal(events[at].value, written);
  const readback = events.slice(at + 1).find(e => e.kind === "read" && e.k === SAVE_KEY);
  assert.equal(readback.value, transient ? previous : written);
  assert.ok(!events.some(e => e.kind === "write" && e.k === V2_KEY));
  assert.match(result.text, transient ? /Not saved yet/ : /3 of 11 crests · Saved/);
  return readback;
}

function explore(b, id) {
  enter(b);
  const trip = play(id);
  const confirm = trip.findIndex(f => f.command === "confirm");
  assert.ok(confirm > 0);
  const award = drive(b, trip.slice(0, confirm - 1));
  assert.equal(award.s.course, id.split("-")[0]);
  assert.equal(award.s.mode, "crest");
  assert.ok(award.s.durableFound.includes(id));
  assert.equal(trip[confirm - 1].command, "return");
  const leaving = drive(b, [trip[confirm - 1]]);
  if (!leaving.s.pendingConfirm) assert.equal(leaving.s.course, "keep");
  const end = drive(b, trip.slice(confirm + (leaving.s.pendingConfirm ? 0 : 1)));
  assert.equal(end.s.course, "keep");
  assert.equal(end.s.mode, "play");
  assert.ok(end.s.durableFound.includes(id));
  return end;
}

function idle(b) {
  // A focus signal can queue a second reconciliation after the first.
  b.call("settle");
  return b.call("settle");
}

function issueDuplicate(b, value) {
  b.page("window.dispatchEvent(new StorageEvent('storage',{key:'starstep-save-v1',newValue:" +
    JSON.stringify(value) + ",storageArea:localStorage}))");
}

export const cases = ["migration", "after-readback", "background", "closed", "denied", "transient", "eight", "eleven"];
export function mixedCase(options, name, revisions) {
  assert.ok(cases.includes(name));
  const b = browser({ ...options, extra: readFileSync(new URL("./legacy-probe.js", import.meta.url), "utf8") });
  try {
    b.launch();
    const ids = name === "eight" ? [...LEGACY_M1_CREST_IDS] : name === "eleven" ? [...M2_CREST_MANIFEST] : initial;
    seed(b, options.origin, originals(ids));
    const before = backup(b, "before", revisions.m2);
    const old = entry(b, "m2");
    assert.deepEqual(old.s.found, [...ids].sort());
    assert.deepEqual(snapshot(b, revisions.m2), before);
    b.evidence("m2-title", old);
    if (ids.length > 2) return stagedUpgrade(b, options, ids, before, revisions);
    return race(b, name, revisions, options.origin);
  } catch (error) {
    try {
      b.screen("failure");
      b.evidence("failure", { ...b.diagnostics(), records: ops(b) });
    } catch { /* The original assertion has priority. */ }
    throw error;
  } finally { b.close(); }
}

function race(b, name, revisions, origin) {
  const migration = name === "migration";
  const transient = name === "transient";
  const holdAfter = ["after-readback", "background", "transient"].includes(name);
  b.run("tab", "new", "about:blank");
  const start = entry(b, "integrated", migration ? "&pause=before" : "");
  assert.deepEqual(start.s.found, [...initial].sort());
  b.evidence("m3-title", start);
  if (migration) {
    b.wait("window.d12.held === 'before'");
    assert.ok(ops(b).some(e => e.kind === "read" && e.value === record(initial)));
    assert.equal(start.raw, null);
  } else {
    const award = explore(b, extra);
    validate(award.raw, initial, [extra]);
    pause(b);
    if (holdAfter) b.page("window.d12.pause='after'");
    b.click("mute");
    if (holdAfter) b.wait("window.d12.held === 'after'");
    else idle(b);
    validate(snapshot(b, revisions.m3).records[V2_KEY], initial, [extra], true);
    if (name === "denied") b.page("window.d12.deny=true");
    if (name === "closed") {
      assertReader(audit(b, "closed"));
      b.run("tab", "t1");
      // A closing target can drop its final response. Check the surviving
      // targets independently before sending any further game input.
      let transport = null;
      try { b.run("tab", "close", "t2"); }
      catch (error) {
        if (!String(error).includes("outcome_unknown")) throw error;
        transport = error.message;
      }
      const inventory = b.run("tab", "list");
      b.evidence("surviving-tabs", { inventory, transport });
      assert.equal(inventory.tabs.length, 1);
      assert.equal(inventory.tabs[0].url, origin + path("m2"));
    }
  }
  b.run("tab", "t1");
  const writer = v1Award(b, transient);
  if (name === "background") {
    b.run("tab", "new", "about:blank");
    // Both pages are now hidden. Use the same-origin fixture to release
    // the Web Lock without restoring focus to either game.
    b.run("open", origin + "/fixture");
    b.page("window.d12.announce('release');true");
    b.wait("JSON.parse(window.d12.read('starstep-save-v2')).migration.confirmedV1Ids.length===3");
  }
  if (name === "closed") {
    b.run("tab", "new", "about:blank");
    entry(b, "integrated");
  } else b.run("tab", "t2");
  if (migration || holdAfter) {
    if (name !== "background") b.page("window.d12.release();true");
    const phases = ops(b);
    const held = phases.find(e => e.kind === "held"), released = phases.find(e => e.kind === "released");
    assert.equal(held.source, record(initial));
    assert.ok(held.wall < writer.wall && writer.wall < released.wall);
    if (migration) assert.equal(held.current, null);
    else {
      const prior = phases.slice(0, phases.indexOf(held));
      assert.equal(prior.findLast(e => e.kind === "read" && e.k === V2_KEY).value, held.current);
      assert.equal(prior.findLast(e => e.kind === "write" && e.k === V2_KEY).value, held.current);
    }
    if (name === "background") {
      assert.equal(released.visibility, "hidden");
      assert.ok(phases.some(e => e.kind === "write" && e.wall > released.wall && e.visibility === "hidden"));
    }
  }
  let reconciled = idle(b);
  if (migration) {
    validate(reconciled.raw, [...initial, third]);
    explore(b, extra);
    pause(b);
    b.click("mute");
    reconciled = idle(b);
  } else if (name === "denied") {
    validate(reconciled.raw, initial, [extra], true);
    assert.ok(reconciled.s.saveWarning && reconciled.actions.includes("retry-save"));
    assert.ok(ops(b).some(e => e.kind === "denied"));
    b.screen("denied");
    b.page("window.d12.deny=false");
    b.click("retry-save");
    reconciled = idle(b);
  }
  const legacy = transient ? initial : [...initial, third];
  validate(reconciled.raw, legacy, [extra], true);
  assert.equal(reconciled.s.saveWarning, null);
  assert.deepEqual(reconciled.s.durableFound, [...legacy, extra].sort());
  // Both a duplicate and a delayed out-of-date event must be harmless.
  for (const value of [record([...initial, third]), record([...initial, third]), record(initial)]) issueDuplicate(b, value);
  assert.equal(idle(b).raw, reconciled.raw);
  const records = audit(b, "convergence");
  if (name !== "closed") assert.ok(records.some(e => e.kind === "storage" && e.real && e.value === record([...initial, third])));
  const writes = assertReader(records);
  assert.ok(writes.length);
  if (transient) assert.ok(writes.every(e => !JSON.parse(e.value).stars.includes(third)));
  const after = backup(b, "after", revisions.m3);
  assert.equal(after.records[SAVE_KEY], record(legacy));
  b.run("tab", "t1");
  // Model a shorter, valid legacy record from an older backup on the copy.
  b.page("localStorage.setItem('starstep-save-v1'," + JSON.stringify(record(initial.slice(0, 1))) + ");true");
  b.run("tab", name === "closed" ? "t3" : "t2");
  assert.equal(idle(b).raw, reconciled.raw);
  const later = audit(b, "shorter");
  assert.equal(assertReader(later).length, writes.length);
  b.close();
  b.launch();
  entry(b, "integrated");
  const reopened = idle(b);
  assert.equal(reopened.raw, reconciled.raw);
  assert.deepEqual(reopened.s.durableFound, [...legacy, extra].sort());
  assert.equal(assertReader(audit(b, "reload")).length, 0);
  return { name, writer, reopened, confirmed: legacy, writes: writes.length };
}

function stagedUpgrade(b, options, ids, before, revisions) {
  audit(b, "old");
  const ring = entry(b, "ring");
  assert.deepEqual(ring.s.found, [...ids].sort());
  const first = explore(b, extra);
  validate(first.raw, ids, [extra]);
  assertReader(audit(b, "ring"));
  const ember = entry(b, "ember");
  assert.equal(ember.raw, first.raw);
  const second = explore(b, "ember-secret");
  assert.equal(second.s.course, "keep");
  validate(second.raw, ids, [extra, "ember-secret"]);
  assertReader(audit(b, "ember"));
  const integrated = entry(b, "integrated");
  assert.equal(integrated.raw, second.raw);
  assert.deepEqual(integrated.s.found, [...ids, extra, "ember-secret"].sort());
  const final = idle(b);
  assert.equal(final.raw, second.raw);
  const after = backup(b, "after", revisions.m3);
  assert.deepEqual(after.records, { ...before.records, [V2_KEY]: second.raw });
  const observed = audit(b, "integrated");
  assert.equal(assertReader(observed).length, 0);
  if (ids.length === 11) assert.ok(!observed.some(e => e.kind === "read" && RAW_RECORD_KEYS.slice(0, 4).includes(e.k)));
  // Offline rollback rehearsal. Only restore exact exports to separate new
  // profiles. Never send a V2-bearing copy to an old writer.
  b.close();
  const profiles = new Set([b.profile]);
  for (const [id, kind] of [["before", "m2"], ["after", "integrated"]]) {
    const copy = JSON.parse(readFileSync(join(options.out, id + ".json"), "utf8"));
    assert.deepEqual(copy, id === "before" ? before : after);
    const out = join(options.out, "restore-" + id);
    mkdirSync(out);
    const restored = browser({ ...options, out, extra: readFileSync(new URL("./legacy-probe.js", import.meta.url), "utf8") });
    assert.ok(!profiles.has(restored.profile));
    profiles.add(restored.profile);
    try {
      restored.launch();
      seed(restored, options.origin, copy.records);
      const title = entry(restored, kind);
      assert.deepEqual(snapshot(restored, copy.build), copy);
      assert.deepEqual(title.s.found, id === "before" ? [...ids].sort() : integrated.s.found);
      const ops = audit(restored, "audit");
      assert.equal(ops.filter(e => e.kind === "write").length, 0);
      restored.evidence("restored", { profile: restored.profile, kind, title, copy });
    } finally { restored.close(); }
  }
  return { name: ids.length === 8 ? "eight" : "eleven", ids, first: first.raw, second: second.raw, integrated };
}
