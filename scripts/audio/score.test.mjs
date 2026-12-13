import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the two landings and fountain fit beside the Skykeep score in 120 kB", () => {
  const bytes = (name) => readFileSync(new URL(`../../src/game/music/${name}.mp3`, import.meta.url)).length;
  assert.ok(bytes("foley") >= 5.424 * 4000);
  assert.ok(bytes("skykeep") + bytes("foley") <= 120_000);
});

for (const [name, seconds] of [["skykeep", 19.2], ["meadow", 17.28]]) {
  test(`${name} ships a full guarded loop within the 100 kB area budget`, () => {
    const data = readFileSync(new URL(`../../src/game/music/${name}.mp3`, import.meta.url));
    assert.ok(data.length <= 100_000);
    // 40 kb/s mono, with 120 ms of wraparound at each edge, plus MP3 metadata.
    const expected = (seconds + 0.24) * 5000;
    assert.ok(data.length >= expected && data.length < expected + 1500);
    assert.ok(data.includes(Buffer.from("Info")), "keep gapless metadata");
  });
}
