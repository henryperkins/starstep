import assert from "node:assert/strict";
import { test } from "node:test";
import { letters } from "@/game/content/story-words";
import { paintings, sceneFor, scenes, told } from "./book.ts";

test("the illustrated letter keeps every word of Pell's letter, and nothing the letter leaves unsaid", () => {
  const scene = sceneFor("meadow-summit");
  assert.ok(scene);
  assert.deepEqual(told(scene), letters["meadow-summit"]);
  const words = scene.pages.map(page => [page.text, page.signed].filter(Boolean).join(" ")).join(" ");
  for (const kept of ["TILL\u00a0…\u00a0MORROW", "The crate was crying.", "laid a place", "Your gran tells it better.", "Pell"]) {
    assert.ok(words.includes(kept), kept);
  }
  for (const hidden of ["Pippin", "Morrow", "baby", "Vesper", "three hundred", "daughter"]) {
    assert.equal(words.includes(hidden), false, hidden);
  }
  assert.equal(scene.pages.at(-1)?.art, "chair");
  assert.equal(sceneFor("keep-roof"), undefined);
});

test("each page names a painting, and the letter ends on the empty chair", () => {
  for (const scene of scenes) {
    assert.ok(scene.pages.length > 1);
    for (const page of scene.pages) assert.ok(paintings[page.art], page.art);
  }
  assert.deepEqual(Object.keys(paintings), ["summit", "crate", "chair"]);
});
