import assert from "node:assert/strict";
import { propose } from "./campaign-freeze.mjs";

assert.equal(process.argv.length, 3, "Supply a fresh output directory for review");
await propose(process.argv[2]);
