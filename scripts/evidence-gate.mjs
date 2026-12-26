import assert from "node:assert/strict";
const routes = ["mixed", "no-reds", "no-mastery", "completionist"];
export const browserCases = ["dev", "integrated"].flatMap(mode =>
  ["desktop", "touch", "migration", "last-isle", "context-loss", "crown-interruption", "interruption", "rollback", "written", "lost", ...routes].map(id => mode + "/" + id));
export function requirePasses(checks, names) {
  assert.deepEqual(checks.map(c => c.name).sort(), [...names].sort(), "Missing, extra or duplicate checks");
  const problems = checks.filter(c => c.status !== "pass").map(c => c.name + " " + c.status);
  assert.deepEqual(problems, [], "Required checks failed or incomplete: " + problems.join(", "));
}
export function testCounts(text, groups) {
  const totals = (name) => {
    const rows = Array.from(text.matchAll(new RegExp("^# " + name + " (\\d+)\\r?$", "gm")), match => Number(match[1]));
    assert.equal(rows.length, groups, "Incomplete TAP summaries for " + name);
    return rows;
  };
  const tests = totals("tests");
  assert.ok(tests.every(n => n > 0));
  assert.deepEqual(totals("pass"), tests);
  for (const name of ["fail", "cancelled", "skipped", "todo"]) assert.ok(totals(name).every(n => n === 0), name);
  return tests;
}

// Keep named journey, asset, migration and integrity cases in addition to totals.
export const requiredTests = ["a superseded Last Isle reread", "focus before immediate reload", "terminal storage replacement",
  "commit and delivery order are distinct", "readback ambiguity, actual reopen and interruption",
  "ordinary course checks use all illustrated areas", "legal orders win the M3 campaign",
  ...routes.map(name => name + " via legal inputs, postgame and actual reload"),
  "reject changed input, fingerprints", "rereading an absent V2",
  "clouds-far · focus success batched", "crown-finale · mute success after denial",
  "a browser departure asks for confirmation", "an older acknowledgement cannot undo newer seals",
  "Twin Chimneys needs the clean long jump", "integrated climbing is confined",
  "a Keep solid edited inside an assembled M3 context", "additional live shader programs fail",
  "device recorder waits for illustrated Skykeep", "live evidence requires course order", "D18 legacy signs and journal",
  ...["meadow · threshold", "clouds · threshold", "clouds · meadow-summit", "ember · threshold",
    "ember · clouds-far", "crown · threshold", "crown · meadow-summit", "crown · clouds-far",
    "crown · ember-vault"].map(name => "entry and 8+8 seals · " + name),
  "concurrent first migrations serialize", "a legacy record damaged between reads",
  "a valid V2 stays authoritative", "unreadable V1 during migration",
  "only the served graph can prove a build", "retire placeholders on successful install", "only the already compiled fallback program"];

export function verifyTests(log) {
  const counts = testCounts(log, 3);
  const passed = log.split(/\r?\n/).filter(line => /^ok \d+ - /.test(line));
  for (const name of requiredTests) assert.ok(passed.some(line => line.includes(name)), "Missing test: " + name);
  return counts;
}
