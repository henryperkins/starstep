import { test } from "node:test";
import assert from "node:assert/strict";
import { Texture } from "three";
import { paints } from "@/game/art/terrain-paint";
import { formats } from "@/game/art/brush-queue";
import { supplyBrushes, terrainGeometry, terrainPainting } from "@/game/art/terrain";
import { buildM3Keep } from "@/game/content/keep-m3";
import { m3Campaign } from "@/game/content/campaign";
import { LEVELS } from "@/game/levels";
import { withCastle } from "@/game/content/castle";

test("A decoded brush is used once per World. A late or broken image cannot replace a visible surface", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  const recipe = paints.limestone;
  let fallback = 0, copies = 0, fails = false;
  const canvas = () => ({
    width: 0, height: 0,
    getContext() {
      return { drawImage() { if (fails) throw new Error("lost surface"); copies++; } };
    },
  } as unknown as HTMLCanvasElement);
  try {
    Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement: canvas } });
    paints.limestone = () => { fallback++; return canvas(); };
    const a = new Texture(), b = new Texture();
    const image = { complete: true, naturalWidth: 512, naturalHeight: 512 };
    const available = () => new Map([["limestone", image as HTMLImageElement]]);
    const set = available();
    supplyBrushes(a, set);
    const tile = terrainPainting("limestone", a);
    assert.equal(set.size, 0);
    assert.equal(tile.width, 512);
    assert.equal(terrainPainting("limestone", a), tile);
    assert.equal(copies, 1);
    assert.equal(fallback, 0);
    const first = terrainPainting("limestone", b);
    assert.notEqual(first, tile);
    supplyBrushes(b, available());
    assert.equal(terrainPainting("limestone", b), first);
    for (const [loaded, width, lost] of [[false, 512, false], [true, 16, false], [true, 512, true]] as const) {
      const c = new Texture();
      image.complete = loaded;
      image.naturalWidth = width;
      fails = lost;
      supplyBrushes(c, available());
      const current = terrainPainting("limestone", c);
      image.complete = true;
      image.naturalWidth = 512;
      fails = false;
      assert.equal(current, terrainPainting("limestone", c));
    }
    assert.equal(fallback, 4);
    assert.equal(copies, 1);
  } finally {
    paints.limestone = recipe;
    if (original) Object.defineProperty(globalThis, "document", original);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("The title's painter has a sheet for every surface of Skykeep, with the castle in place", () => {
  const keep = withCastle(buildM3Keep(LEVELS.keep, m3Campaign));
  const roles = terrainGeometry("keep", keep.solids, true);
  const names = [...roles.keys()];
  assert.ok(names.includes("sand"), "sand");
  const missing = names.filter(role => !Object.hasOwn(formats, role));
  assert.deepEqual(missing, []);
  for (const geometry of roles.values()) geometry.dispose();
});
