import assert from "node:assert/strict";
import { test } from "node:test";
import { flipProduction, isWorldArt, productionDefaults, refinements, selected, treatments, useProduction, worldArt, type Treatment } from "./production.ts";

import { gateDirection } from "./lessons.ts";

test("The gate banners use a landmark in place of a gate count, keeping all turn cues", () => {
  for (const a of [0, 45, 315]) {
    assert.match(gateDirection(a, true), /leaf gate on the far left/);
    assert.match(gateDirection(a, false), /three gates/);
  }
  for (const a of [90, 135, 180, 225, 270]) assert.equal(gateDirection(a, true), gateDirection(a));
});

const names = Object.keys(treatments) as Treatment[];

test("M3 production defaults to all changes, while interaction comparisons keep the earlier art", () => {
  for (const name of names) {
    assert.ok(selected(productionDefaults(""), name));
    assert.ok(!selected(productionDefaults("?p5=before"), name));
    assert.ok(!selected(productionDefaults("?compare=interaction"), name));
  }
  assert.equal(productionDefaults("?p5=__proto__").focus, "all");
  assert.equal(productionDefaults("").warm, false);
  assert.equal(productionDefaults("?compare=quick").warm, true);
});

test("Each Before and After pair isolates exactly one change and a round trip keeps its selection", () => {
  const old = useProduction.getState();
  try {
    for (const focus of names) {
      const a = productionDefaults("?p5=" + focus + "&view=before&compare=quick");
      useProduction.setState(a, true);
      flipProduction();
      const b = useProduction.getState();
      assert.deepEqual(names.filter(k => selected(a, k) !== selected(b, k)), [focus]);
      assert.ok(selected(b, focus) && !selected(a, focus));
      if (focus === "greeting") assert.ok(selected(a, "courier") && selected(b, "courier"));
      flipProduction();
      assert.deepEqual(useProduction.getState(), a);
    }
  } finally {
    useProduction.setState(old, true);
  }
});

test("Clarity switches keep the full illustrated reference on both sides and stay out of old studies", () => {
  const all = productionDefaults("?p5=clarity");
  const old = productionDefaults("?p5=clarity&view=before");
  assert.equal(all.focus, "clarity");
  assert.deepEqual(names.filter(k => selected(all, k) !== selected(old, k)), Object.keys(refinements));
  for (const name of names.filter(k => !isWorldArt(k))) {
    const treatment = productionDefaults("?p5=" + name);
    for (const k of names) {
      if (isWorldArt(k)) {
        assert.equal(selected(treatment, k), false);
      } else if (Object.hasOwn(refinements, k)) {
        assert.equal(selected(treatment, k), k === name);
      } else if (Object.hasOwn(refinements, name)) {
        assert.ok(selected(treatment, k) && selected({ ...treatment, after: false }, k));
      }
      assert.equal(selected({ ...treatment, previous: true }, k), false);
    }
  }
});

test("The kingdom series keeps all 48 inherited treatments in both views, with only the selected art added", () => {
  assert.equal(names.filter(k => !isWorldArt(k)).length, 48);
  for (const focus of ["kingdom", ...Object.keys(worldArt).filter(k => !["breeze", "living", "story"].includes(k))]) {
    const after = productionDefaults("?p5=" + focus + "&compare=quick");
    const before = { ...after, after: false };
    assert.equal(after.focus, focus);
    for (const k of names) {
      assert.equal(selected(before, k), !isWorldArt(k));
      assert.equal(selected(after, k), !isWorldArt(k) || focus === "kingdom" || focus === k);
      assert.equal(selected({ ...after, previous: true }, k), false);
    }
  }
});

test("The breeze moves through the finished world, so Before is that same world with only the breeze missing", () => {
  const after = productionDefaults("?p5=breeze&compare=quick");
  const before = productionDefaults("?p5=breeze&view=before&compare=quick");
  const everything = productionDefaults("");
  assert.equal(after.focus, "breeze");
  for (const k of names) {
    assert.equal(selected(after, k), selected(everything, k), k);
    assert.equal(selected(before, k), k !== "breeze", k);
    assert.equal(selected({ ...after, previous: true }, k), false);
  }
  // Another artwork's study still leaves the breeze out of both views.
  const study = productionDefaults("?p5=village");
  assert.ok(!selected(study, "breeze") && !selected({ ...study, after: false }, "breeze"));
});

test("Living scenery compares today's breeze with only its own additions missing", () => {
  const after = productionDefaults("?p5=living&compare=quick");
  const before = productionDefaults("?p5=living&view=before&compare=quick");
  assert.equal(after.focus, "living");
  for (const k of names) {
    assert.ok(selected(after, k), k);
    assert.equal(selected(before, k), k !== "living", k);
  }
  const study = productionDefaults("?p5=village");
  assert.ok(!selected(study, "living") && !selected({ ...study, after: false }, "living"));
});

test("The story leaves the finished world alone, so Before is that same world with nobody in it", () => {
  const after = productionDefaults("?p5=story&compare=quick");
  const before = productionDefaults("?p5=story&view=before&compare=quick");
  assert.equal(after.focus, "story");
  for (const k of names) {
    assert.ok(selected(after, k), k);
    assert.equal(selected(before, k), k !== "story", k);
  }
  // The air's own comparisons keep people on both sides. Another artwork's study has nobody in it.
  assert.ok(selected(productionDefaults("?p5=breeze&view=before"), "story"));
  const study = productionDefaults("?p5=village");
  assert.ok(!selected(study, "story") && !selected({ ...study, after: false }, "story"));
});
