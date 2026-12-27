#!/usr/bin/env node
// P04 supplement for one measured, local integrated build. The game runs
// at native cadence during both Timber jumps and all three checkpoint falls.
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, Worker, workerData } from "node:worker_threads";
import { campaignTrips } from "@/game/m3-routes";
import { recordJourney } from "@/game/m3-replay";
import { verifyPreview } from "./build-proof.mjs";
import { serveCandidate } from "./device-harness/server.mjs";
import { courseTransfers, observeLocalResponse, startupTransferBudget } from "./device-harness/transfer-budget.mjs";
import { browser } from "./m3-browser/driver.mjs";
import { activateGraphics, measureWebGL } from "./m3-browser/webgl.mjs";
import { assertTitle, checkDiagnostics, drive, enter, saved } from "./m3-browser/session.mjs";
import { evidenceDirectory, identity, json, versions, write } from "./m3-evidence.mjs";
import { isolated, integratedEnvironment } from "./integrated-build.mjs";

// Use the DevTools socket of this CLI's disposable, blank browser only for
// network/CPU conditioning. All game interaction goes through agent-browser.
async function condition(b, slowdown) {
  const { cdpUrl } = b.run("get", "cdp-url");
  assert.match(cdpUrl, /^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//);
  const wire = new WebSocket(cdpUrl);
  let id = 0;
  async function send(method, params, sessionId) {
    wire.send(JSON.stringify({ id: ++id, method, params, sessionId }));
    for (;;) {
      const [message] = await once(wire, "message", { signal: AbortSignal.timeout(8000) });
      const response = JSON.parse(message.data);
      if (response.id !== id) continue;
      assert.equal(response.error, undefined, JSON.stringify(response.error));
      return response.result;
    }
  }
  try {
    await once(wire, "open", { signal: AbortSignal.timeout(8000) });
    const { targetInfos } = await send("Target.getTargets", {});
    const pages = targetInfos.filter(t => t.type === "page" && t.attached);
    assert.equal(pages.length, 1);
    assert.equal(pages[0].url, "about:blank");
    const { sessionId } = await send("Target.attachToTarget", { targetId: pages[0].targetId, flatten: true });
    const network = { offline: false, latency: 100, downloadThroughput: 1250000, uploadThroughput: 1250000 };
    await send("Network.emulateNetworkConditions", network, sessionId);
    await send("Emulation.setCPUThrottlingRate", { rate: slowdown }, sessionId);
    return { close: () => wire.close(), network, slowdown };
  } catch (error) { wire.close(); throw error; }
}

// Inside the disposable browser only. Release the fixed clock, wait out
// the handover and drive by position or contact on real animation frames.
async function timed(which) {
  const { keys, releaseClock, read } = window.study;
  releaseClock();
  const rows = [], falls = [];
  const paint = () => new Promise(resolve => requestAnimationFrame(resolve));
  for (let i = 0; i < 12; i++) await paint();
  const start = performance.now();
  async function sample() {
    const raf = await paint(), now = performance.now();
    const { tick, grounded, action, support, health, checkpointRank, mode, x, y, z } = window.__controlsTest.snapshot();
    const row = { raf, now, tick, grounded, action, support, health, checkpointRank, mode, x, y, z };
    rows.push(row);
    if (now - start > 16000) throw Error("Timed route did not finish " + JSON.stringify(row));
    return row;
  }
  let row = await sample();
  if (which === "checkpoint") {
    for (const key of ["KeyD", "KeyA", "KeyD"]) {
      const before = row;
      keys([key]);
      while (row.grounded && row.health === before.health) row = await sample();
      const edge = row;
      while (row.health === before.health) row = await sample();
      keys([]);
      const damage = row;
      while (!row.grounded) row = await sample();
      const returned = row;
      while (row.now < returned.now + 900) row = await sample();
      falls.push({ before, edge, damage, returned, stopped: row, elapsed: returned.now - edge.now });
    }
    const before = row;
    keys(["KeyW"]);
    while (row.z > before.z - .2) row = await sample();
    keys([]);
  } else {
    const long = which === "long";
    keys(["KeyA"]);
    while (row.z > (long ? 11.05 : 11.155)) row = await sample();
    keys(long ? ["KeyA", "ShiftLeft", "Space"] : ["KeyA", "Space"]);
    while (row.grounded) row = await sample();
    keys(long ? ["KeyA", "Space"] : []);
    while (!row.grounded && row.action !== "ledge") row = await sample();
    keys([]);
    // At native cadence a one-frame tap can span two simulation steps.
    // If Pip catches the edge, record the hang and deliberately drop onto
    // the same apron. A mantle, mastery deck or undeserved award still fails.
    if (!long && row.action === "ledge") {
      const caught = row.now;
      while (row.now < caught + 250) row = await sample();
      keys(["ShiftLeft"]);
      while (row.action === "ledge") row = await sample();
      keys([]);
      while (!row.grounded) row = await sample();
    }
    // Allow the landing reward and save to reach the actual menu.
    const landing = row.now;
    while (row.now < landing + 550) row = await sample();
  }
  return { rows, falls, end: read() };
}

function validate(which, result) {
  const { rows, falls, end } = result;
  assert.ok(rows.length > 20);
  assert.ok(rows.every((r, i) => !i || r.raf > rows[i - 1].raf));
  assert.ok(rows.at(-1).tick > rows[0].tick);
  if (which === "checkpoint") {
    assert.equal(falls.length, 3);
    for (const { before, edge, returned, stopped } of falls) {
      assert.equal(edge.grounded, false);
      assert.equal(returned.health, before.health - 2);
      for (const row of [before, returned, stopped]) {
        assert.equal(row.support, 3);
        assert.equal(row.checkpointRank, 1);
        assert.equal(row.grounded, true);
      }
    }
    assert.ok(end.s.z < falls.at(-1).stopped.z - .19 && end.s.mode === "play");
    saved(end, 12, "ember-vault");
  } else {
    assert.equal(rows[0].support, 19);
    assert.equal(end.s.course, "meadow");
    const long = which === "long";
    assert.equal(rows.find(r => !r.grounded).action, long ? "long" : "jump");
    assert.equal(end.s.support, long ? 20 : 15);
    assert.equal(end.s.mode, long ? "crest" : "play");
    if (long) saved(end, 1, "meadow-mastery");
    else {
      assert.ok(!rows.some(r => r.action === "mantle" || r.support === 20));
      assert.deepEqual(end.s.found, []);
    }
  }
  const times = rows.slice(1).map((r, i) => r.raf - rows[i].raf).sort((a, b) => a - b);
  return { samples: times.length, fps: 1000 * times.length / (rows.at(-1).raf - rows[0].raf),
    p50: times[Math.ceil(times.length * .5) - 1], p95: times[Math.ceil(times.length * .95) - 1],
    p99: times[Math.ceil(times.length * .99) - 1], max: times.at(-1), over50: times.filter(t => t > 50).length,
    caughtLedge: rows.some(r => r.action === "ledge"), recovery: falls.map(f => f.elapsed) };
}

async function trial({ out, origin, mobile, preset, which, inputs, doors }) {
  mkdirSync(out);
  const b = browser({ origin, out, mobile });
  let settings;
  try {
    b.launch();
    settings = await condition(b, mobile ? 4 : 1);
    assertTitle(b.open());
    const { active, effective } = activateGraphics(b, preset);
    assert.equal(effective, preset, "Native timing trials require the named preset");
    enter(b);
    const setup = drive(b, inputs);
    b.evidence("setup", setup);
    const history = b.page("window.study.report().history.filter(r => r.entry).map(r => r.entry)");
    if (which === "checkpoint") {
      assert.equal(setup.s.course, "crown");
      assert.equal(setup.s.support, 3);
      assert.deepEqual(history.map(e => e.from + ">" + e.to), doors, "Every doorway must match the recorded route");
    } else assert.equal(setup.s.support, 19);
    const result = b.page("(" + timed.toString() + ")('" + which + "')");
    b.evidence("frames", result);
    b.screen("finish");
    const diagnostics = b.diagnostics();
    b.evidence("diagnostics", diagnostics);
    checkDiagnostics(diagnostics);
    const renderer = diagnostics.observed.renderer;
    assert.ok(renderer && !/SwiftShader|llvmpipe|software|Basic Render/i.test(renderer));
    const { resources, epoch, end } = b.page(`({ epoch: performance.timeOrigin, end: performance.now(),
      resources: performance.getEntriesByType("resource").map(r => ({
      url:r.name, at:r.startTime, end:r.responseEnd, status:r.responseStatus, transfer:r.transferSize,
      encoded:r.encodedBodySize, decoded:r.decodedBodySize })) })`);
    // Attribute each network start to the most recent doorway. A zero
    // transfer can be cached or inlined and is never a cold payload claim.
    const transitions = history.map((e, i) => {
      const requests = resources.filter(r => r.at >= e.start && r.at < (history[i + 1]?.start ?? Infinity));
      const transfer = requests.reduce((v, r) => v + r.transfer, 0);
      const external = requests.filter(r => /^https?:/.test(r.url) && new URL(r.url).origin !== origin)
        .map(r => ({ path: r.url, status: r.status, wireBytes: r.transfer }));
      return { ...e, transfer, requests, external, fromMs: epoch + e.start, untilMs: epoch + (history[i + 1]?.start ?? end) };
    });
    b.evidence("resources", { resources, transitions });
    if (which === "checkpoint") {
      for (const [id, pattern] of [["meadow", /\/meadow-.*\.mp3$/], ["clouds", /\/ring-.*\.js$/],
        ["ember", /\/ember-.*\.js$/], ["crown", /\/crown-sunwing-.*\.glb$/]]) {
        const first = transitions.find(e => e.to === id);
        assert.ok(first?.requests.some(r => pattern.test(r.url) && r.status === 200 && r.transfer > 300),
          "Missing a first-visit response for " + id);
      }
    }
    const metrics = validate(which, result);
    return { preset, mobile, which, renderer, viewport: active.viewport, inputs: inputs.length,
      network: settings.network, cpuSlowdown: settings.slowdown, ...metrics,
      transitions: transitions.map(({ requests: _requests, ready, start, ...row }) => ({ ...row, setupMs: ready - start })) };
  } catch (error) {
    try { b.evidence("failure", b.diagnostics()); b.screen("failure"); } catch { /* retain initial error */ }
    throw error;
  } finally {
    settings?.close();
    b.close();
  }
}

async function measure({ out, origin }) {
  const trace = await recordJourney("mixed");
  assert.equal(trace.result, "resolved");
  assert.ok(trace.end.save?.completed && trace.end.save.stars.length === 16);
  assert.deepEqual(trace.end.outstanding, []);
  const ticks = trace.events.filter(e => e.action.type === "tick");
  let edge = ticks.findIndex(e => e.recovery === 1);
  assert.ok(edge > 0);
  while (ticks[edge - 1].action.frame.keys.includes("KeyD")) edge--;
  const checkpoint = ticks.slice(1, edge).map(e => e.action.frame);
  const doors = ticks.slice(1, edge).flatMap(e => e.transition ?? []);
  const timber = campaignTrips("mixed").before.find(leg => leg.id === "meadow-mastery").frames;
  const takeoff = timber.findLastIndex(e => e.keys.includes("ShiftLeft"));
  assert.ok(takeoff > 8);
  const trials = [];
  for (const [preset, mobile] of [["balanced", false], ["performance", false], ["high", false], ["high", true]]) {
    for (const which of ["tap", "long", "checkpoint"]) {
      const name = (mobile ? "iphone-proxy-" : "desktop-") + preset + "-" + which;
      const test = { name, passed: false };
      trials.push(test);
      console.log("Starting", name, new Date().toISOString());
      try {
        test.result = await trial({ origin, out: join(out, name), preset, mobile, which, doors,
          inputs: which === "checkpoint" ? checkpoint : timber.slice(0, takeoff - 8) });
        test.passed = true;
        console.log(name, test.result.p95, test.result.recovery);
      } catch (error) {
        test.error = error.stack;
        console.error(name, test.error);
      }
      write(join(out, "trials.json"), trials);
    }
  }
  // Keep instrumented passes out of the native frame-time trials.
  const diagnostics = {};
  for (const preset of ["performance", "balanced", "high"]) {
    diagnostics[preset] = measureWebGL({ out: join(out, "meters-" + preset), origin, inputs: checkpoint, preset });
  }
  write(join(out, "diagnostics.json"), diagnostics);
}

async function main() {
  const { values } = parseArgs({ options: { budget: { type: "string" } } });
  assert.ok(values.budget, "Pass --budget <completed integrated budget-summary.json>");
  const candidate = isolated(".");
  const budget = json(values.budget);
  assert.equal(budget.profile, "integrated");
  assert.equal(budget.candidate, candidate.sha);
  assert.equal(budget.status, "pass");
  assert.ok(Object.keys(budget.profiles).length > 0);
  for (const profile of Object.values(budget.profiles)) {
    assert.deepEqual(profile.startupBudget, startupTransferBudget(profile.startup?.max));
  }
  const digest = () => verifyPreview(candidate.checkout, undefined, candidate.sha).digest;
  assert.equal(digest(), budget.buildDigest);
  const out = evidenceDirectory(candidate, "traversal");
  const report = { candidate: identity(candidate), buildDigest: budget.buildDigest, budget: values.budget,
    versions: versions(), started: new Date().toISOString(), passed: false,
    scope: "Keyboard input after an unmeasured legal route. Real animation frames. Emulated iPhone uses this desktop GPU. Compare each mode separately." };
  const update = () => write(join(out, "traversal.json"), report);
  update();
  const local = [];
  let server;
  try {
    server = await serveCandidate({ candidate, qaEnv: integratedEnvironment(candidate), out,
      host: "127.0.0.1", port: 8096, previewPort: 8093, inject: false,
      observeResponse: (path, response) => observeLocalResponse(local, path, response) });
    // Keep the proxy available during synchronous CLI operations.
    const worker = new Worker(new URL(import.meta.url), { workerData: { out, origin: server.url } });
    const [code] = await once(worker, "exit");
    write(join(out, "proxy-transfers.json"), local);
    assert.equal(code, 0);
    report.trials = json(join(out, "trials.json"));
    report.diagnostics = json(join(out, "diagnostics.json"));
    assert.equal(report.trials.length, 12);
    assert.deepEqual(report.trials.filter(t => !t.passed).map(t => t.name), []);
    for (const { result } of report.trials) {
      const visited = new Set(["keep"]);
      for (const entry of result.transitions) {
        if (entry.to === "keep") continue;
        entry.measured = courseTransfers(local, entry, !visited.has(entry.to));
        visited.add(entry.to);
      }
    }
    assert.deepEqual(identity(candidate), report.candidate);
    assert.equal(digest(), budget.buildDigest);
    report.passed = true;
  } catch (e) { report.failure = e.stack; throw e; }
  finally {
    report.finished = new Date().toISOString();
    update();
    await server?.stop();
  }
}

if (isMainThread) await main();
else await measure(workerData);
