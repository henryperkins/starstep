import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { assertLoaded, contract } from "../build-proof.mjs";
import { projectRoot } from "../with-app-env.mjs";

const source = readFileSync(new URL("./recorder.js", import.meta.url), "utf8");
const expected = contract(projectRoot());

test("device recorder waits for illustrated Skykeep without shifting cold timing", () => {
  const dataset = { campaign: JSON.stringify(expected.identity), pipDigest: expected.hero.sha256,
    pipModel: "production", saveVersion: "2", skykeep: "loading" };
  const state = { mode: "title", course: "keep", grounded: true };
  const uploads = [];
  let step, time = 10;
  const window = {
    __starstepHarnessConfig: { buildDigest: "a".repeat(64) },
    __controlsTest: { snapshot: () => state },
  };
  runInNewContext(source, {
    window, location: { search: "", pathname: "/" }, screen: {}, devicePixelRatio: 1, innerHeight: 800,
    innerWidth: 1280, performance: { now: () => time, getEntriesByType: () => [] },
    navigator: {}, crypto: { randomUUID: () => "synthetic-session" }, URLSearchParams,
    document: { visibilityState: "visible", addEventListener() {}, querySelector: () => ({ dataset }),
      querySelectorAll: () => [{ textContent: "Start", offsetParent: {} }] },
    requestAnimationFrame: handler => { step = handler; }, setInterval() {}, addEventListener() {},
    fetch: async (path, init) => { uploads.push(JSON.parse(init.body)); },
  });
  const recorder = window.__starstepHarness;
  step(time);
  state.mode = "play";
  step(time = 20);
  assert.equal(recorder.payload().cold.playAt, 20);
  recorder.upload(false);
  assert.equal(uploads.length, 0);
  dataset.skykeep = "illustrated";
  for (; time < 50; time++) step(time);
  recorder.upload(false);
  assert.equal(uploads.length, 1);
  assertLoaded(uploads[0].assets, expected);
  assert.equal(uploads[0].buildDigest, window.__starstepHarnessConfig.buildDigest);
  assert.equal(uploads[0].cold.titleAt, 10);
  assert.equal(uploads[0].cold.playAt, 20);
});
