import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { Group, Mesh, MeshToonMaterial, SkinnedMesh, Texture, Vector3 } from "three";
import { people } from "./people.ts";

// The real models, through the real loader. Only the pictures' pixels are stand-ins.
const pictures = { open: 0, made: 0 };
Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => {
  pictures.open++;
  pictures.made++;
  return { width: 4, height: 4, close: () => { pictures.open--; } };
} });

const model = async (file: string) => Uint8Array.from(await readFile(new URL(`./models/${file}.glb`, import.meta.url))).buffer;
const settle = () => new Promise(done => setTimeout(done, 60));

function courtyard(t: TestContext, read: (file: string, signal: AbortSignal) => Promise<ArrayBuffer> = model, warm = async (_: unknown) => {}) {
  const root = new Group(), asked: string[] = [], warned = t.mock.method(console, "warn", () => {});
  const cast = people(root, "keep", new Texture(), warm, (file, signal) => { asked.push(file); return read(file, signal); })!;
  t.after(() => cast.dispose());
  const enter = async (time = 0) => { cast.sync(true, true, time); await settle(); cast.sync(true, true, time); };
  return { root, cast, asked, warned, enter };
}
const named = (root: Group, name: string) => {
  const part = root.getObjectByName(name);
  assert.ok(part instanceof Mesh, name);
  return part;
};
const near = (got: number[], want: number[], what?: string) =>
  got.forEach((value, i) => assert.ok(Math.abs(value - want[i]) < 1e-4, `${what ?? "value"} ${got} is not ${want}`));

test("nothing loads on the title, in the Before view, or in a land with nobody in it", async t => {
  const { cast, asked, root } = courtyard(t);
  cast.sync(true, false, 0);
  cast.sync(false, true, 0);
  await settle();
  assert.deepEqual(asked, []);
  assert.equal(root.children.length, 0);
  assert.equal(people(root, "clouds", new Texture(), async () => {}), undefined);
});

test("Pell stands at his desk by the path, looking toward the way in", async t => {
  const { cast, root, asked, enter } = courtyard(t);
  await enter();
  assert.ok(cast.standing("pell"));
  assert.deepEqual(asked.sort(), ["pell", "pell-desk"]);
  root.updateMatrixWorld(true);
  const pell = named(root, "Pell"), desk = named(root, "Desk");
  near(pell.getWorldPosition(new Vector3()).toArray(), [-10.6, 0, 1.6], "Pell");
  const ahead = new Vector3(6.6, 0, 10.4).normalize();
  near(pell.getWorldDirection(new Vector3()).toArray(), ahead.toArray(), "his face");
  // The kit's own sums for where the desk goes.
  const turn = Math.atan2(6.6, 10.4), cos = Math.cos(turn), sin = Math.sin(turn);
  near(desk.getWorldPosition(new Vector3()).toArray(), [-10.6 + 0.4 * cos + 0.62 * sin, 0, 1.6 - 0.4 * sin + 0.62 * cos], "the desk");
  near(desk.getWorldDirection(new Vector3()).toArray(), [Math.sin(turn - 0.38), 0, Math.cos(turn - 0.38)], "the desk's front");
  assert.equal(named(root, "PipPrint").visible, false, "nobody has stamped the ledger yet");
  assert.ok(named(root, "Ledger").visible && desk.visible);
  for (const part of [pell, desk]) {
    assert.ok(part.castShadow && part.receiveShadow);
    assert.ok(part.material instanceof MeshToonMaterial && part.material.map && part.material.gradientMap);
  }
});

test("his idle follows the scene's clock, so the same time gives the same pose and stopped time holds him still", async t => {
  const { cast, root, enter } = courtyard(t);
  await enter();
  const { skeleton } = named(root, "Pell") as SkinnedMesh;
  const pose = (time: number) => { cast.sync(true, true, time); return skeleton.bones.map(bone => bone.quaternion.toArray()); };
  const first = pose(0), later = pose(3.1);
  assert.notDeepEqual(first, later);
  assert.deepEqual(pose(0), first);
  assert.deepEqual(pose(0), first);
  assert.deepEqual(pose(3.1), later);
});

test("his outline for culling holds every part of him through the whole idle", async t => {
  const { cast, root, enter } = courtyard(t);
  await enter();
  const pell = named(root, "Pell") as SkinnedMesh, point = new Vector3(), { center, radius } = pell.boundingSphere!;
  assert.ok(pell.frustumCulled);
  let far = 0;
  for (let time = 0; time < 7; time += 0.5) {
    cast.sync(true, true, time);
    root.updateMatrixWorld(true);
    for (let i = 0; i < pell.geometry.attributes.position.count; i += 7) {
      far = Math.max(far, pell.getVertexPosition(i, point).distanceTo(center));
    }
  }
  assert.ok(far < radius, `${far} is outside ${radius}`);
  assert.ok(radius < 1.2, "and no larger than it needs to be");
});

test("the Before view hides him and nobody can be spoken to, without loading him twice", async t => {
  const { cast, root, asked, enter } = courtyard(t);
  await enter();
  cast.sync(false, true, 1);
  assert.equal(cast.standing("pell"), false);
  assert.equal(root.children[0].visible, false);
  await enter();
  assert.ok(cast.standing("pell") && root.children[0].visible);
  assert.equal(asked.length, 2);
});

test("if either file fails he isn't there, and his other pictures are let go", async t => {
  for (const missing of ["pell", "pell-desk"]) {
    const open = pictures.open;
    const { cast, root, warned, enter } = courtyard(t, file => file === missing ? Promise.reject(new Error("offline")) : model(file));
    await enter();
    assert.equal(cast.standing("pell"), false, missing);
    assert.equal(root.children.length, 0);
    assert.equal(warned.mock.callCount(), 1);
    assert.equal(pictures.open, open);
    warned.mock.restore();
  }
});

test("leaving while he loads puts nobody in the next land", async t => {
  for (const moment of ["fetch", "warm"]) {
    const open = pictures.open, made = pictures.made;
    let release = () => {};
    const gate = new Promise<void>(done => { release = done; });
    const { cast, root, warned } = courtyard(t, async file => { if (moment === "fetch") await gate; return model(file); }, async () => { if (moment === "warm") await gate; });
    cast.sync(true, true, 0);
    await settle();
    cast.dispose();
    release();
    await settle();
    assert.equal(root.children.length, 0, moment);
    assert.equal(cast.standing("pell"), false);
    assert.ok(pictures.made > made && pictures.open === open, "his pictures are closed");
    assert.equal(warned.mock.callCount(), 0);
    warned.mock.restore();
  }
});

test("leaving the land gives back everything he used", async t => {
  const open = pictures.open, { cast, root, enter } = courtyard(t);
  await enter();
  const left = new Set<unknown>();
  const watch = (item: { addEventListener(type: "dispose", done: () => void): void }) => { left.add(item); item.addEventListener("dispose", () => left.delete(item)); };
  root.traverse(part => {
    if (!(part instanceof Mesh)) return;
    watch(part.geometry);
    watch(part.material);
    watch(part.material.map);
    if (part instanceof SkinnedMesh) { part.skeleton.computeBoneTexture(); watch(part.skeleton.boneTexture!); }
  });
  assert.ok(left.size >= 9);
  cast.dispose();
  assert.equal(left.size, 0);
  assert.equal(pictures.open, open);
  assert.equal(root.children.length, 0);
  assert.equal(cast.standing("pell"), false);
});
