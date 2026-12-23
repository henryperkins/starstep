import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { Group, Mesh, MeshToonMaterial, type Object3D, ShaderLib, SkinnedMesh, Texture, Vector3, type WebGLRenderer } from "three";
import { people } from "./people.ts";

// The real models, through the real loader. Only the pictures' pixels are stand-ins.
const pictures = { open: 0, made: 0 };
Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => {
  pictures.open++;
  pictures.made++;
  return { width: 4, height: 4, close: () => { pictures.open--; } };
} });

const model = async (file: string) => Uint8Array.from(await readFile(new URL(`./models/${file}.glb`, import.meta.url))).buffer;
/** Loading takes as long as the machine needs, so wait for what it leads to. */
const until = async (done: () => boolean) => { for (let i = 0; i < 1000 && !done(); i++) await new Promise(next => setTimeout(next, 5)); };

function courtyard(t: TestContext, read: (file: string, signal: AbortSignal) => Promise<ArrayBuffer> = model, warm = async (_: unknown) => {}) {
  const root = new Group(), asked: string[] = [], warned = t.mock.method(console, "warn", () => {});
  const cast = people(root, "keep", new Texture(), warm, (file, signal) => { asked.push(file); return read(file, signal); })!;
  t.after(() => cast.dispose());
  const enter = async (time = 0) => {
    cast.sync(true, true, time, 0);
    await until(() => cast.standing("pell") || warned.mock.callCount() > 0);
    cast.sync(true, true, time, 0);
  };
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
  cast.sync(true, false, 0, 0);
  cast.sync(false, true, 0, 0);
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
  assert.equal(named(root, "Ledger").material, desk.material, "parts that share a finish go on sharing it");
  for (const part of [pell, desk]) {
    assert.ok(part.castShadow && part.receiveShadow);
    assert.ok(part.material instanceof MeshToonMaterial && part.material.map && part.material.gradientMap);
  }
});

test("his first frame needs no shader that isn't ready, so play doesn't catch as he appears", async t => {
  let ready = 0;
  const { root, enter } = courtyard(t, model, async person => {
    assert.equal(root.children.length, 0, "ready before he is drawn");
    assert.ok(person instanceof Group && person.getObjectByName("news"), "and his sign with him");
    ready++;
  });
  await enter();
  assert.equal(ready, 1);
  for (const name of ["Pell", "Desk"]) {
    assert.equal((named(root, name).material as MeshToonMaterial).shadowSide, null, "the title links shadows for the usual side alone");
  }
  const { skinIndex, position } = named(root, "Pell").geometry.attributes;
  assert.ok(skinIndex.array instanceof Float32Array && skinIndex.count === position.count);
});

test("his finish adds Pip's soft rim to three's own toon shader", async t => {
  const { root, enter } = courtyard(t);
  await enter();
  const { material } = named(root, "Pell"), shader = { ...ShaderLib.toon };
  assert.ok(material instanceof MeshToonMaterial);
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
  assert.match(shader.fragmentShader, /outgoingLight \+= rim[\s\S]*#include <opaque_fragment>/);
});

test("his idle follows the scene's clock, so the same time gives the same pose and stopped time holds him still", async t => {
  const { cast, root, enter } = courtyard(t);
  await enter();
  const { skeleton } = named(root, "Pell") as SkinnedMesh;
  const pose = (time: number) => { cast.sync(true, true, time, 0); return skeleton.bones.map(bone => bone.quaternion.toArray()); };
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
    cast.sync(true, true, time, 0);
    root.updateMatrixWorld(true);
    for (let i = 0; i < pell.geometry.attributes.position.count; i += 7) {
      far = Math.max(far, pell.getVertexPosition(i, point).distanceTo(center));
    }
  }
  assert.ok(far < radius, `${far} is outside ${radius}`);
  assert.ok(radius < 1, "and no larger than it needs to be");
});

test("a sign floats over him while he has news and can be seen", async t => {
  const { cast, root, enter } = courtyard(t);
  await enter();
  const sign = named(root, "news");
  const seen = () => { let part: Object3D | null = sign; while (part && part.visible) part = part.parent; return !part; };
  assert.equal(seen(), false, "nobody has said so yet");
  cast.news("pell", true); cast.sync(true, true, 0, 0);
  assert.equal(seen(), true);
  assert.equal(sign.castShadow, false);
  cast.sync(false, true, 0, 0);
  assert.equal(seen(), false, "in Before");
  cast.sync(true, true, 0, 0);
  assert.equal(seen(), true);
  cast.news("pell", false); cast.sync(true, true, 0, 0);
  assert.equal(seen(), false, "heard");
});

test("news that comes while he is still loading is over his head when he arrives", async t => {
  const { cast, root } = courtyard(t);
  cast.sync(true, true, 0, 0);
  cast.news("pell", true);
  await until(() => cast.standing("pell"));
  cast.sync(true, true, 0, 0);
  assert.equal(named(root, "news").visible, true);
});

test("his sign faces the camera whichever way he faces, and drifts with the scene's clock", async t => {
  const { cast, root, enter } = courtyard(t);
  await enter();
  const sign = named(root, "news"), at = new Vector3();
  const height = (time: number, yaw = 0) => { cast.sync(true, true, time, yaw); root.updateMatrixWorld(true); return sign.getWorldPosition(at).y; };
  for (const yaw of [0, 0.6, -2.5]) {
    height(0, yaw);
    near(sign.getWorldDirection(new Vector3()).toArray(), [Math.sin(yaw), 0, Math.cos(yaw)], "his sign");
  }
  assert.ok(Math.abs(height(0) - 1.6) < 1e-6, "still, with reduced motion");
  near(at.toArray(), [-10.6, 1.6, 1.6], "over his head");
  const later = height(0.8);
  assert.ok(later !== 1.6 && Math.abs(later - 1.6) <= 0.0501);
  assert.equal(height(0.8), later);
});

test("the Before view hides him and nobody can be spoken to, without loading him twice", async t => {
  const { cast, root, asked, enter } = courtyard(t);
  await enter();
  cast.sync(false, true, 1, 0);
  assert.equal(cast.standing("pell"), false);
  assert.equal(root.children[0].visible, false);
  await enter();
  assert.ok(cast.standing("pell") && root.children[0].visible);
  assert.equal(asked.length, 2);
});

test("switching to Before while he loads keeps him out of sight when he arrives", async t => {
  const { cast, root } = courtyard(t);
  cast.sync(true, true, 0, 0);
  cast.sync(false, true, 0, 0);
  await until(() => root.children.length > 0);
  assert.equal(root.children[0].visible, false);
});

test("if either file fails or his idle is missing he isn't there, and his other pictures are let go", async t => {
  const failures: Record<string, (file: string) => Promise<ArrayBuffer>> = {
    "no model": file => file === "pell" ? Promise.reject(new Error("offline")) : model(file),
    "no desk": file => file === "pell-desk" ? Promise.reject(new Error("offline")) : model(file),
    "no idle": () => model("pell-desk"),
  };
  for (const [failure, read] of Object.entries(failures)) {
    const open = pictures.open;
    const { cast, root, warned, enter } = courtyard(t, read);
    await enter();
    assert.equal(cast.standing("pell"), false, failure);
    assert.equal(root.children.length, 0);
    assert.equal(warned.mock.callCount(), 1);
    assert.equal(pictures.open, open);
    warned.mock.restore();
  }
});

test("if his materials can't be made ready he still comes, and they are made when he is drawn", async t => {
  const { cast, enter } = courtyard(t, model, () => Promise.reject(new Error("graphics lost")));
  await enter();
  assert.ok(cast.standing("pell"));
});

test("leaving while he loads puts nobody in the next land", async t => {
  for (const moment of ["fetch", "warm"]) {
    const open = pictures.open, made = pictures.made;
    let release = () => {}, fetching = 0, warmed = 0;
    const gate = new Promise<void>(done => { release = done; });
    const { cast, root, warned } = courtyard(t,
      async file => { fetching++; if (moment === "fetch") await gate; return model(file); },
      async () => { warmed++; await gate; });
    cast.sync(true, true, 0, 0);
    await until(() => moment === "fetch" ? fetching === 2 : warmed === 1);
    cast.dispose();
    release();
    await until(() => pictures.made > made && pictures.open === open);
    assert.equal(warmed, moment === "fetch" ? 0 : 1, "nobody is made ready for a land Pip has left");
    assert.equal(root.children.length, 0, moment);
    assert.equal(cast.standing("pell"), false);
    assert.ok(pictures.made > made && pictures.open === open, "his pictures are closed");
    assert.equal(warned.mock.callCount(), 0);
    warned.mock.restore();
  }
});

test("leaving cancels what he was still fetching, and that isn't reported as a fault", async t => {
  let cancelled = 0;
  const { cast, warned } = courtyard(t, (_, signal) => new Promise((_, refuse) =>
    signal.addEventListener("abort", () => { cancelled++; refuse(signal.reason); })));
  cast.sync(true, true, 0, 0);
  cast.dispose();
  await new Promise(done => setImmediate(done));
  assert.equal(cancelled, 2);
  assert.equal(warned.mock.callCount(), 0);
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
    if (part.material.map) watch(part.material.map);
    if (part instanceof SkinnedMesh) { part.skeleton.computeBoneTexture(); watch(part.skeleton.boneTexture!); }
  });
  assert.ok(left.size >= 11, "his sign's too");
  cast.dispose();
  assert.equal(left.size, 0);
  assert.equal(pictures.open, open);
  assert.equal(root.children.length, 0);
  assert.equal(cast.standing("pell"), false);
});
