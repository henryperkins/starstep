import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { Group, Mesh, MeshToonMaterial, type Object3D, ShaderLib, SkinnedMesh, Texture, Vector3, type WebGLRenderer } from "three";
import { people } from "./people.ts";
import type { Who } from "./script.ts";

// The real models, through the real loader. Only the pictures' pixels are stand-ins.
const pictures = { open: 0, made: 0 };
Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => {
  pictures.open++;
  pictures.made++;
  return { width: 4, height: 4, close: () => { pictures.open--; } };
} });

type Land = "keep" | "meadow";
/** The design's table of who stands where. `body` is their name in the model, and `lasts` is how long their movement is. */
const CAST: { who: Who; land: Land; at: number[]; toward: number[]; files: string[]; body: string; lasts: number }[] = [
  { who: "pell", land: "keep", at: [-10.6, 0, 1.6], toward: [-4, 12], files: ["pell", "pell-desk"], body: "Pell", lasts: 7 },
  { who: "quince", land: "keep", at: [5.8, 0, 8.4], toward: [1, 16], files: ["quince"], body: "Quince", lasts: 6 },
  { who: "handsel", land: "keep", at: [12, 0, -3.2], toward: [6, 6], files: ["handsel-winter", "handsel-bag"], body: "Handsel", lasts: 8 },
  { who: "gran", land: "meadow", at: [4.6, 0, 15.2], toward: [0, 18], files: ["gran", "gran-orchard"], body: "Gran_Russet", lasts: 4.8 },
  { who: "handsel", land: "meadow", at: [-3.2, 0, 17.4], toward: [0, 18], files: ["handsel-winter", "handsel-bag"], body: "Handsel", lasts: 8 },
  { who: "burr", land: "meadow", at: [-4.7, 1.05, -4.7], toward: [-2, 6], files: ["burr"], body: "Burr", lasts: 5 },
];
const lands: Land[] = ["keep", "meadow"];
const living = (land: Land) => CAST.filter(person => person.land === land);

const model = async (file: string) => Uint8Array.from(await readFile(new URL(`./models/${file}.glb`, import.meta.url))).buffer;
/** Loading takes as long as the machine needs, so wait for what it leads to. */
const until = async (done: () => boolean) => { for (let i = 0; i < 1000 && !done(); i++) await new Promise(next => setTimeout(next, 5)); };

type Moment = { on?: boolean; playing?: boolean; time?: number; yaw?: number };
function visit(t: TestContext, land: Land, { read = model, warm = async () => {} }: {
  read?: (file: string, signal: AbortSignal) => Promise<ArrayBuffer>; warm?: (person: Object3D) => Promise<unknown>;
} = {}) {
  const root = new Group(), asked: string[] = [], warned = t.mock.method(console, "warn", () => {});
  const cast = people(root, land, new Texture(), warm, (file, signal) => { asked.push(file); return read(file, signal); })!;
  t.after(() => cast.dispose());
  const look = ({ on = true, playing = true, time = 0, yaw = 0 }: Moment = {}) => { cast.sync(on, playing, time, yaw); root.updateMatrixWorld(true); };
  /** Waits until everybody has come, or couldn't. */
  const enter = async (moment: Moment = {}) => {
    look(moment);
    await until(() => living(land).filter(({ who }) => cast.standing(who)).length + warned.mock.callCount() >= living(land).length);
    look(moment);
  };
  const part = (who: Who, name: string) => {
    const mesh = root.getObjectByName(who)?.getObjectByName(name);
    assert.ok(mesh instanceof Mesh, `${who} has no ${name}`);
    return mesh;
  };
  const seen = (mesh: Object3D) => { let item: Object3D | null = mesh; while (item && item.visible) item = item.parent; return !item; };
  return { root, cast, asked, warned, look, enter, part, seen };
}
/** The same check for everybody, in the land where they stand. */
const everybody = (name: string, check: (v: ReturnType<typeof visit>, person: (typeof CAST)[number], t: TestContext) => void | Promise<void>) =>
  test(name, async t => {
    for (const land of lands) {
      const v = visit(t, land);
      await v.enter();
      for (const person of living(land)) await t.test(`${person.who}, in ${land}`, t => check(v, person, t));
      v.warned.mock.restore();
    }
  });
const near = (got: number[], want: number[], what?: string) =>
  got.forEach((value, i) => assert.ok(Math.abs(value - want[i]) < 1e-4, `${what ?? "value"} ${got} is not ${want}`));

test("nothing loads on the title, in the Before view, or in a land with nobody in it", t => {
  for (const land of lands) {
    const { look, asked, root, warned } = visit(t, land);
    look({ playing: false });
    look({ on: false });
    assert.deepEqual(asked, []);
    assert.equal(root.children.length, 0);
    warned.mock.restore();
  }
  assert.equal(people(new Group(), "clouds", new Texture(), async () => {}), undefined);
});

test("each land loads the people who live there, once", async t => {
  for (const land of lands) {
    const { root, asked, enter, warned } = visit(t, land);
    await enter(); await enter();
    assert.deepEqual(asked.sort(), living(land).flatMap(({ files }) => files).sort(), land);
    assert.deepEqual(root.children.map(({ name }) => name).sort(), living(land).map(({ who }) => who).sort());
    assert.equal(warned.mock.callCount(), 0);
    warned.mock.restore();
  }
});

everybody("they stand where the design puts them, looking the way it says, and nothing about them is turned down", ({ cast, part }, { who, at, toward, body }) => {
  assert.ok(cast.standing(who));
  const mesh = part(who, body);
  near(mesh.getWorldPosition(new Vector3()).toArray(), at, who);
  near(mesh.getWorldDirection(new Vector3()).toArray(), new Vector3(toward[0] - at[0], 0, toward[1] - at[2]).normalize().toArray(), who + "'s face");
  mesh.parent!.parent!.traverse(item => {
    if (!(item instanceof Mesh) || item.name === "news") return;
    assert.ok(item.castShadow && item.receiveShadow, item.name);
    assert.ok(item.material instanceof MeshToonMaterial && item.material.map && item.material.gradientMap, item.name);
  });
});

test("what they keep beside them is placed from their feet", async t => {
  // The kit's own numbers for each.
  const beside: [Land, Who, string, number, number, number][] = [
    ["keep", "pell", "Desk", 0.4, 0.62, -0.38], ["keep", "handsel", "Bag", -0.56, 0.16, 0.18],
    ["meadow", "handsel", "Bag", -0.56, 0.16, 0.18], ["meadow", "gran", "Basket", 0, 0, 0],
  ];
  for (const land of lands) {
    const { enter, part, warned } = visit(t, land);
    await enter();
    for (const [where, who, name, x, z, turned] of beside) {
      if (where !== land) continue;
      const { at, toward } = living(land).find(person => person.who === who)!, turn = Math.atan2(toward[0] - at[0], toward[1] - at[2]);
      const item = part(who, name).parent!, cos = Math.cos(turn), sin = Math.sin(turn);
      near(item.getWorldPosition(new Vector3()).toArray(), [at[0] + x * cos + z * sin, at[1], at[2] - x * sin + z * cos], name);
      near(item.getWorldDirection(new Vector3()).toArray(), [Math.sin(turn + turned), 0, Math.cos(turn + turned)], name + "'s front");
    }
    warned.mock.restore();
  }
});

test("nobody has stamped Pell's ledger yet, and parts that share a finish go on sharing it", async t => {
  const { part, enter } = visit(t, "keep");
  await enter();
  assert.equal(part("pell", "PipPrint").visible, false);
  assert.ok(part("pell", "Ledger").visible && part("pell", "Desk").visible);
  assert.equal(part("pell", "Ledger").material, part("pell", "Desk").material);
});

test("nobody's first frame needs a shader that isn't ready, so play doesn't catch as they appear", async t => {
  for (const land of lands) {
    const ready: string[] = [];
    const { root, enter, part, warned } = visit(t, land, { warm: async person => {
      assert.equal(person.parent, null, "ready before they are drawn");
      assert.ok(person.getObjectByName("news"), "and their sign with them");
      ready.push(person.name);
    } });
    await enter();
    assert.deepEqual(ready.sort(), living(land).map(({ who }) => who).sort());
    root.traverse(item => {
      if (item instanceof Mesh && item.name !== "news") assert.equal(item.material.shadowSide, null, "the title links shadows for the usual side alone");
    });
    for (const { who, body } of living(land)) {
      const { skinIndex, position } = part(who, body).geometry.attributes;
      assert.ok(skinIndex.array instanceof Float32Array && skinIndex.count === position.count, who);
    }
    warned.mock.restore();
  }
});

everybody("their finish adds Pip's soft rim to three's own toon shader", ({ part }, { who, body }) => {
  const { material } = part(who, body), shader = { ...ShaderLib.toon };
  assert.ok(material instanceof MeshToonMaterial);
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
  assert.match(shader.fragmentShader, /outgoingLight \+= rim[\s\S]*#include <opaque_fragment>/);
});

everybody("their movement follows the scene's clock, so the same time gives the same pose and stopped time holds them still", ({ look, part }, { who, body }) => {
  const { skeleton } = part(who, body) as SkinnedMesh;
  const pose = (time: number) => { look({ time }); return skeleton.bones.map(bone => bone.quaternion.toArray()); };
  const first = pose(0), later = pose(3.1);
  assert.notDeepEqual(first, later);
  assert.deepEqual(pose(0), first);
  assert.deepEqual(pose(0), first);
  assert.deepEqual(pose(3.1), later);
});

everybody("their outline for culling holds every part of them through the whole movement", ({ look, part }, { who, body, lasts }) => {
  const mesh = part(who, body) as SkinnedMesh, point = new Vector3(), { center, radius } = mesh.boundingSphere!;
  assert.ok(mesh.frustumCulled);
  let far = 0;
  for (let time = 0; time < lasts; time += 0.5) {
    look({ time });
    for (let i = 0; i < mesh.geometry.attributes.position.count; i += 7) {
      far = Math.max(far, mesh.getVertexPosition(i, point).distanceTo(center));
    }
  }
  assert.ok(far < radius, `${far} is outside ${radius}`);
  assert.ok(radius < 1.3 * far, `and ${radius} is little larger than ${far} needs`);
});

everybody("a sign floats over them, and nobody else, while they have news and can be seen", ({ cast, look, part, seen }, { who, land }) => {
  const over = () => living(land).filter(person => seen(part(person.who, "news"))).map(person => person.who);
  look();
  assert.deepEqual(over(), [], "nobody has said so yet");
  cast.news(who, true); look();
  assert.deepEqual(over(), [who]);
  assert.equal(part(who, "news").castShadow, false);
  look({ on: false });
  assert.deepEqual(over(), [], "in Before");
  look();
  assert.deepEqual(over(), [who]);
  cast.news(who, false); look();
  assert.deepEqual(over(), [], "heard");
});

test("news that comes while somebody is still loading is over their head when they arrive", async t => {
  const { cast, look, enter, part } = visit(t, "keep");
  look();
  cast.news("quince", true);
  await enter();
  assert.equal(part("quince", "news").visible, true);
  assert.equal(part("pell", "news").visible, false);
});

everybody("their sign faces the camera whichever way they face, and drifts with the scene's clock", ({ look, part }, { who, at }) => {
  const sign = part(who, "news"), spot = new Vector3();
  const height = (time: number, yaw = 0) => { look({ time, yaw }); return sign.getWorldPosition(spot).y; };
  for (const yaw of [0, 0.6, -2.5]) {
    height(0, yaw);
    near(sign.getWorldDirection(new Vector3()).toArray(), [Math.sin(yaw), 0, Math.cos(yaw)], "the sign");
  }
  const still = height(0);
  near([spot.x, spot.z], [at[0], at[2]], "over their head");
  const later = height(0.8);
  assert.ok(later !== still && Math.abs(later - still) <= 0.0501);
  assert.equal(height(0.8), later);
});

test("the Before view hides everybody and nobody can be spoken to, without loading them twice", async t => {
  for (const land of lands) {
    const { cast, root, asked, look, enter, warned } = visit(t, land), here = living(land);
    await enter();
    look({ on: false, time: 1 });
    assert.ok(here.every(({ who }) => !cast.standing(who)) && root.children.every(({ visible }) => !visible));
    await enter();
    assert.ok(here.every(({ who }) => cast.standing(who)) && root.children.every(({ visible }) => visible));
    assert.equal(asked.length, here.flatMap(({ files }) => files).length);
    warned.mock.restore();
  }
});

test("switching to Before while they load keeps them out of sight when they arrive", async t => {
  const { root, look } = visit(t, "keep");
  look();
  look({ on: false });
  await until(() => root.children.length === 3);
  assert.deepEqual(root.children.map(({ visible }) => visible), [false, false, false]);
});

test("if somebody's file fails or their movement is missing they aren't there, their other pictures are let go, and everybody else comes", async t => {
  const offline = (lost: string) => (file: string) => file === lost ? Promise.reject(new Error("offline")) : model(file);
  const failures: [string, Land, Who, (file: string) => Promise<ArrayBuffer>][] = [
    ...CAST.flatMap(({ land, who, files }) => files.map(file => [`no ${file} in ${land}`, land, who, offline(file)] as [string, Land, Who, typeof model])),
    ["no idle", "keep", "pell", file => model(file === "pell" ? "pell-desk" : file)],
  ];
  for (const [failure, land, missing, read] of failures) {
    const open = pictures.open;
    const { cast, root, warned, enter } = visit(t, land, { read });
    await enter();
    const others = living(land).map(({ who }) => who).filter(who => who !== missing);
    assert.equal(cast.standing(missing), false, failure);
    assert.ok(others.every(who => cast.standing(who)), failure);
    assert.equal(root.children.length, others.length);
    assert.equal(warned.mock.callCount(), 1);
    cast.dispose();
    assert.equal(pictures.open, open, failure);
    warned.mock.restore();
  }
});

test("if materials can't be made ready everybody still comes, and they are made when drawn", async t => {
  const { cast, enter } = visit(t, "meadow", { warm: () => Promise.reject(new Error("graphics lost")) });
  await enter();
  assert.ok(living("meadow").every(({ who }) => cast.standing(who)));
});

test("leaving while they load puts nobody in the next land", async t => {
  for (const moment of ["fetch", "warm"]) {
    const open = pictures.open, made = pictures.made;
    let release = () => {}, fetching = 0, warmed = 0;
    const gate = new Promise<void>(done => { release = done; });
    const { cast, root, warned, look } = visit(t, "keep", {
      read: async file => { fetching++; if (moment === "fetch") await gate; return model(file); },
      warm: async () => { warmed++; await gate; },
    });
    look();
    await until(() => moment === "fetch" ? fetching === 5 : warmed > 0);
    const before = warmed;
    cast.dispose();
    release();
    await until(() => pictures.made > made && pictures.open === open);
    assert.equal(warmed, before, "nobody is made ready for a land Pip has left");
    assert.equal(root.children.length, 0, moment);
    assert.equal(cast.standing("pell"), false);
    assert.ok(pictures.made > made && pictures.open === open, "their pictures are closed");
    assert.equal(warned.mock.callCount(), 0);
    warned.mock.restore();
  }
});

test("leaving cancels what they were still fetching, and that isn't reported as a fault", async t => {
  let cancelled = 0;
  const { cast, warned, look } = visit(t, "keep", { read: (_, signal) => new Promise((_, refuse) =>
    signal.addEventListener("abort", () => { cancelled++; refuse(signal.reason); })) });
  look();
  cast.dispose();
  await new Promise(done => setImmediate(done));
  assert.equal(cancelled, 5);
  assert.equal(warned.mock.callCount(), 0);
});

test("leaving the land gives back everything they used", async t => {
  for (const land of lands) {
    const open = pictures.open, { cast, root, enter, warned } = visit(t, land);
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
    // A body, a finish, a picture, a skeleton, and a sign and its finish, for each of three people.
    assert.ok(left.size >= 18, `${left.size} in ${land}`);
    cast.dispose();
    assert.equal(left.size, 0, land);
    assert.equal(pictures.open, open);
    assert.equal(root.children.length, 0);
    assert.ok(living(land).every(({ who }) => !cast.standing(who)));
    warned.mock.restore();
  }
});
