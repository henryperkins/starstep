import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { daylight } from "@/game/art/daylight";
import { m2Context } from "@/game/content/m2-context";
import { buildIntegratedContext, buildReviewContext } from "@/game/content/review-context";
import { levelFor } from "@/game/progression";
import { originalScenery } from "@/game/scenery";

// Each land's own distances with Distant haze on. With it off, every land used 28 to 78.
const lands = { keep: [25, 64], meadow: [24, 60], clouds: [32, 72], ember: [26, 66], crown: [19, 63] };

test("Only the castle's Skykeep moves its haze back, and either setting applies at once on every preset", () => {
  for (const context of [buildIntegratedContext(), buildReviewContext("crown", "illustrated"), m2Context]) {
    for (const id of context.boundOrder) for (const preset of ["performance", "balanced", "high"] as const) {
      const fog = new T.Fog(0xffffff, 1, 2);
      const sky = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } } });
      const update = daylight(new T.Group(), levelFor(context, id), sky, fog, preset);
      const read = (haze: boolean) => {
        update({ ...originalScenery, haze }, 0, true, new T.PerspectiveCamera(), []);
        return [fog.near, fog.far];
      };
      const castle = context.stage === "integrated" && id === "keep";
      const on = castle ? [32, 120] : lands[id], off = castle ? [48, 160] : [28, 78];
      assert.deepEqual([read(true), read(false), read(true)], [on, off, on], `${context.stage} ${id} ${preset}`);
    }
  }
});
