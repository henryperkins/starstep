import assert from "node:assert/strict";
import { test } from "node:test";
import { createSessionDiagnostics } from "@/game/session-diagnostics";

test("session reports per-course raw p95/p99, discarded time, resource plateau samples and overflow", () => {
  const trace = createSessionDiagnostics(false, 3);
  for (let n = 1; n <= 4; n++) {
    const course = n < 3 ? "keep" : "meadow";
    trace.frame({ tick: n, course, mode: "play", rawMs: n * 10, simulatedTicks: 1, discardedMs: n === 2 ? 5 : 0, simCpuMs: 2, renderCpuMs: 3 },
      () => ({ tick: n, course, mode: "play", counts: { calls: 3, triangles: 9, geometries: 4, textures: 2 } }));
  }
  trace.interrupt("hidden", 3);
  const report = trace.report();
  assert.equal(report.rawFrameMs?.p95, 30);
  assert.equal(report.rawFrameMs?.p99, 30);
  assert.equal(report.discardedSimulationMs, 5);
  assert.equal(report.courses.length, 2);
  assert.equal(report.resources.length, 2);
  assert.equal(report.interruptions.length, 1);
  assert.equal(report.droppedFrames, 1);
  assert.equal(report.truncated, true);
});

test("transition metrics keep completed and superseded first-submission timings distinct", () => {
  const trace = createSessionDiagnostics();
  trace.transitionLoaded({ tick: 3, from: "keep", to: "meadow", reason: "gate", firstVisitThisMount: true, worldLoadMs: 9, startMs: 100 });
  trace.transitionRendered(130);
  trace.transitionLoaded({ tick: 5, from: "meadow", to: "keep", reason: "hub", firstVisitThisMount: false, worldLoadMs: 3, startMs: 150 });
  trace.transitionLoaded({ tick: 6, from: "keep", to: "keep", reason: "restart", firstVisitThisMount: false, worldLoadMs: 2, startMs: 160 });
  const report = trace.report();
  assert.deepEqual(report.transitions.map((t) => [t.firstSubmissionMs, t.superseded]), [[30, false], [null, true], [null, false]]);
});
