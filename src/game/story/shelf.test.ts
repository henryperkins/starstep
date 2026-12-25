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
  return output.map(file => file.fileName).filter(name => /\.(glb|mp3|webp)$/.test(name));
}

test("the models, recordings and paintings go into the local 16-crest game, and into no other build", async () => {
  const files = await published("integrated"), of = (kind: string) => files.filter(name => name.endsWith(kind)).length;
  assert.deepEqual([of(".glb"), of(".mp3"), of(".webp")], [8, 44, 3]);
  for (const entry of ["m2", "review"]) assert.deepEqual(await published(entry), [], entry);
});
