// Chromium and Node use different implementations of trigonometric functions.
// The signed and adapted browser traces MUST be byte-identical. Only the extra
// cross-engine comparison permits roundoff in the computed patrol coordinates or yaw.
import assert from "node:assert/strict";
export function compareTraces(native, browser) {
  assert.equal(native.length, browser.length, "Different number of game ticks");
  const fields = {};
  let max = 0,
    ticks = 0;
  for (let index = 0; index < native.length; index++) {
    if (native[index] === browser[index]) continue;
    ticks++;
    const a = JSON.parse(native[index]),
      b = JSON.parse(browser[index]);
    function cmp(x, y, path) {
      if (x === y) return;
      if (x && y && typeof x === "object" && typeof y === "object") {
        assert.deepEqual(Object.keys(x), Object.keys(y), path);
        for (const k of Object.keys(x)) cmp(x[k], y[k], path + "." + k);
        return;
      }
      const delta = Math.abs(x - y);
      assert.ok(
        typeof x === "number" &&
          typeof y === "number" &&
          delta <= 2e-15 &&
          /^(?:\.enemies\.[0-3]\.[345]|\.player\.yaw)$/.test(path),
        "Replay divergence at tick " + (index + 1) + " " + path + " " + x + " / " + y,
      );
      const field = (fields[path] ??= { count: 0, firstTick: index + 1, max: 0 });
      field.count++;
      field.max = Math.max(field.max, delta);
      max = Math.max(max, delta);
    }
    cmp(a, b, "");
  }
  return { compared: native.length, ticks, max, fields };
}
