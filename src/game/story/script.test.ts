import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { TALKS } from "./script.ts";

const voices = new URL("./voices/", import.meta.url);
/** Every word and its recording, as they were delivered together. */
const recorded: Record<string, string> = {
  "pell/start": "e8ed16613d6a935f",
  "pell/first-crest": "668843d1f45edea8",
};

test("the words still match their recordings, so changing one means recording it again", async () => {
  for (const { id, lines, again } of TALKS) {
    const sum = createHash("sha256");
    for (const { text, audio } of [...lines, again]) sum.update(text).update(await readFile(new URL(audio, voices)));
    assert.equal(sum.digest("hex").slice(0, 16), recorded[id], id);
  }
  assert.deepEqual(TALKS.map(talk => talk.id), Object.keys(recorded));
});

test("every recording belongs to a line", async () => {
  const files = (await readdir(voices, { recursive: true })).filter(file => file.endsWith(".mp3")).map(file => file.replaceAll("\\", "/"));
  assert.deepEqual(files.sort(), TALKS.flatMap(talk => [...talk.lines, talk.again]).map(line => line.audio).sort());
});
