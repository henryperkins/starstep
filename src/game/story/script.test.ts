import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { TALKS, bubbles } from "./script.ts";

const voices = new URL("./voices/", import.meta.url);
/** Every word and its recording, as they were delivered together. */
const recorded: Record<string, string> = {
  "pell/start": "e8ed16613d6a935f",
  "pell/first-crest": "668843d1f45edea8",
  "quince/start": "68f1d902a6b6e951",
  "handsel/skykeep": "c8ff9ef11438966a",
  "gran/start": "a516710cabb88c16",
  "gran/rise-crate": "3f3625d8b289119d",
  "gran/rise-plate": "1a3305df9b3733d4",
  "handsel/meadow-rise": "da0104fb0a86c95b",
  "burr/start": "593aaa0dd727726e",
  "burr/top-of-the-rise": "77854c0a44adc981",
};

test("the words still match their recordings, so changing one means recording it again", async () => {
  for (const talk of TALKS) {
    const sum = createHash("sha256");
    for (const { text, audio } of bubbles(talk)) sum.update(text).update(await readFile(new URL(audio, voices)));
    assert.equal(sum.digest("hex").slice(0, 16), recorded[talk.id], talk.id);
  }
  assert.deepEqual(TALKS.map(talk => talk.id), Object.keys(recorded));
});

test("every recording belongs to a line", async () => {
  const files = (await readdir(voices, { recursive: true })).filter(file => file.endsWith(".mp3")).map(file => file.replaceAll("\\", "/"));
  assert.deepEqual(files.sort(), TALKS.flatMap(bubbles).map(line => line.audio).sort());
});
