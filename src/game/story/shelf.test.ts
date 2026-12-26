import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build, type Rollup } from "vite";

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

/** The story files that the integrated campaign publishes. */
async function published() {
  const { output } = await build({
    configFile: false, logLevel: "silent", resolve: { alias: { "@": path("../..") } },
    build: { write: false, rolldownOptions: { input: path("./shelf.ts"), preserveEntrySignatures: "strict" } },
  }) as Rollup.RollupOutput;
  return output.map(file => file.fileName).filter(name => /\.(glb|mp3)$/.test(name));
}

test("the models and recordings go into the integrated 16-crest game", async () => {
  const files = await published(), of = (kind: string) => files.filter(name => name.endsWith(kind)).length;
  assert.deepEqual([of(".glb"), of(".mp3")], [8, 44]);
});
