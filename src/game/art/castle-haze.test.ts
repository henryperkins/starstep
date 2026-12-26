import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { daylight } from "@/game/art/daylight";
import { COURSE_ORDER, LEVELS } from "@/game/levels";
import { originalScenery } from "@/game/scenery";

// With Distant haze off, only Skykeep needs more room for its towers.
const lands = { keep: [32, 120], meadow: [24, 60], clouds: [32, 72], ember: [26, 66], crown: [19, 63] };

test("Only the castle's Skykeep moves its haze back, and either setting applies at once on every preset", () => {
  for (const id of COURSE_ORDER) {
    for (const preset of ["performance", "balanced", "high"] as const) {
      const fog = new T.Fog(0xffffff, 1, 2);
      const sky = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } } });
      const update = daylight(new T.Group(), LEVELS[id], sky, fog, preset);
      const read = (haze: boolean) => {
        update({ ...originalScenery, haze }, 0, true, new T.PerspectiveCamera(), []);
        return [fog.near, fog.far];
      };
      const on = lands[id], off = id === "keep" ? [48, 160] : [28, 78];
      assert.deepEqual([read(true), read(false), read(true)], [on, off, on], `${id} ${preset}`);
    }
  }
});
