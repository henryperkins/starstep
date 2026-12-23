import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build, type Rollup } from "vite";

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

/** The story files that a build with this entry would publish. */
async function published(entry: string) {
  const { output } = await build({
    configFile: false, logLevel: "silent", resolve: { alias: { "@": path("../..") } },
    define: { "import.meta.env.VITE_STARSTEP_ENTRY": JSON.stringify(entry) },
    build: { write: false, rolldownOptions: { input: path("./shelf.ts"), preserveEntrySignatures: "strict" } },
  }) as Rollup.RollupOutput;
  return output.map(file => file.fileName).filter(name => /\.(glb|mp3)$/.test(name));
}

test("the models and recordings go into the local 16-crest game, and into no other build", async () => {
  assert.equal((await published("integrated")).length, 12);
  for (const entry of ["m2", "review"]) assert.deepEqual(await published(entry), [], entry);
});
