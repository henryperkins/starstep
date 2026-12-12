import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { measure } from "./layout.mjs";
import { read, previous } from "./common.mjs";
import { signed, profiles } from "../checks.mjs";
const report = read(join(previous, "followup/measurements.json"));
test("HUD rejection includes clipped edges even when the center is clear", () => {
  const surface = { x: 90, y: 62, width: 16, height: 22, label: "Location" };
  const tile = { x: 104, y: 58, width: 22, height: 24, cx: 115, cy: 70, id: "keep-roof" };
  const layout = {
    width: 390,
    height: 844,
    surfaces: [surface],
    controls: [],
    feet: { x: 195, y: 558 },
  };
  const hit = measure(layout, [tile]);
  assert.deepEqual(hit.tiles, ["keep-roof"]);
  assert.deepEqual(hit.centers, []);
  surface.width = 9;
  assert.equal(measure(layout, [tile]).clearance, 5);
});
test("contact obstruction and undersized Retry stay separate from seal coverage", () => {
  const box = { x: 10, y: 350, width: 85, height: 43, label: "Retry save" };
  const result = measure(
    { width: 320, height: 568, surfaces: [box], controls: [box], feet: { x: 60, y: 375 } },
    [],
  );
  assert.deepEqual(result.overFeet, ["Retry save"]);
  assert.deepEqual(result.undersized, [0]);
  assert.deepEqual(result.tiles, []);
});
test("the reviewed portrait sizes clear the wall and preserve the save controls", () => {
  assert.equal(report.signed, signed);
  assert.equal(Object.keys(report.views).length, 12);
  assert.deepEqual(report.views.denied.centers, [6, 0]);
  assert.deepEqual(report.views.denied.intersections, [8, 0]);
  assert.deepEqual(report.views["320x568"].footBlocked, [true, false]);
  for (const v of Object.values(report.views)) {
    assert.equal(v.intersections[1], 0);
    assert.ok(v.clearance > 0);
    if (v.retry) assert.ok(v.retry.every((n) => n >= 44));
  }
  assert.deepEqual(Object.keys(report.touch), ["320", "390"]);
});
test("brass changes more of each saved tile than the earlier inlay on the same sample", () => {
  const prior = read(join(previous, "gray-comparison.json"));
  for (const profile of Object.keys(profiles)) {
    const v = report.gray[profile];
    assert.equal(v.prior, prior[profile].study.pendingToSaved);
    assert.equal(v.sample, prior[profile].study.samplePixels);
    assert.ok(v.revised > v.prior && v.revised <= v.sample);
    for (const phase of ["empty", "pending"]) {
      const file = "finish/" + profile + "/" + phase;
      assert.equal(report.files[file + "-first.png"], report.files[file + "-brass.png"]);
    }
  }
});
