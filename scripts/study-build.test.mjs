import assert from "node:assert/strict";
import test from "node:test";
import { gameEntry } from "./game-entry.mjs";
import { currentM3, gameOutput } from "./game-build.mjs";

const sha = "7".repeat(40);
const study = { STARSTEP_QA_BUILD: "integrated", STARSTEP_QA_SHA: sha, VITE_STARSTEP_REVISION: sha, VITE_AUTH_ENABLED: "false" };
const options = { command: "build", mode: "production" };

test("the isolated build selects the complete campaign and refuses publishing or mixed entry choices", () => {
  assert.equal(gameEntry(study, options), "integrated");
  assert.equal(gameEntry(study, { ...options, command: "serve", isPreview: true }), "integrated");
  assert.equal(gameEntry({ ...study, STARSTEP_QA_BUILD: "ember", ...currentM3 }, options), "review");
  assert.equal(gameEntry({}, options), "m2");
  assert.deepEqual(currentM3, { VITE_STARSTEP_REVIEW_STAGE: "ember", VITE_STARSTEP_REVIEW_ART: "illustrated" });
  assert.equal(gameEntry({ ...currentM3, STARSTEP_M3_BUILD: "1" }, options), "review");
  for (const patch of [
    { STARSTEP_QA_BUILD: "../x" }, { STARSTEP_QA_SHA: "wrong" }, { VITE_STARSTEP_REVISION: "" },
    { STARSTEP_M3_BUILD: "1" }, { STARSTEP_GAME_ENTRY: "m2" }, { VERCEL: "1" },
    { VERCEL_ENV: "preview" }, { VERCEL_TARGET_ENV: "production" }, { VITE_AUTH_ENABLED: "true" },
    { DATABASE_URL: "forbidden" }, { ...currentM3 }, { STARSTEP_QA_BUILD: "ring", ...currentM3 },
  ]) assert.throws(() => gameEntry({ ...study, ...patch }, options), /isolated/);
  assert.throws(() => gameOutput(".", { ...study, VERCEL: "1" }, "production"), /Refusing/);
});
