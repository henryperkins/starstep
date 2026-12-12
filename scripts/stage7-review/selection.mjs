// Virtual module for the detached studies. Its imports are pinned in sources.mjs.
// Keep the signed shader. The historical sky tile is checked but never uploaded.
import { prepare as original, requireThat as check } from "./original.mjs";
import { trials } from "./variants.mjs";
import { coinHash, parts } from "./inputs.mjs";
import { sha } from "./digest.mjs";
export { preparePaint, readTerrain, requireThat } from "./original.mjs";

export async function prepare(world, sim, assets) {
  const tiles = { ...assets.tiles };
  delete tiles.sky;
  const shell = world.scene.children.find((o) => o.material === world.skyMat);
  check(shell && shell.material.isShaderMaterial, "Missing signed sky");
  const art = await original(world, sim, { ...assets, tiles });
  const trial = await trials(world, sim, art, parts, sha, coinHash);
  function select(mode) {
    check(mode === "A" || mode === "graybox", "Signed surfaces only");
    const on = mode === "A";
    const delta = trial.select(on ? "rim" : "native");
    check(shell.material === world.skyMat && shell.visible, "Environment changed");
    check(
      delta.rim === on &&
        delta.addedTrees === 0 &&
        Math.abs(delta.postHeight - (on ? 0.58 : 0.96)) < 1e-7,
      "Wrong Meadow choices",
    );
    return delta;
  }
  return {
    ...art,
    select,
    bases: trial.bases,
    dispose() {
      trial.dispose();
      art.dispose();
    },
  };
}
