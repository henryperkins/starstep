import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { AnimationMixer, Group, Mesh, MeshToonMaterial, type Object3D, type Quaternion, ShaderLib, SkinnedMesh, Texture, Vector3, type WebGLRenderer } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { people } from "./people.ts";
import type { Who } from "./script.ts";

// The real models, through the real loader. Only the pictures' pixels are stand-ins.
const pictures = { open: 0, made: 0 };
Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => {
  pictures.open++;
  pictures.made++;
  return { width: 4, height: 4, close: () => { pictures.open--; } };
} });

/** The browser's frames. They come when a test draws one. */
const waiting: FrameRequestCallback[] = [];
Object.assign(globalThis, { requestAnimationFrame: (next: FrameRequestCallback) => waiting.push(next) });
const draw = () => { for (const next of waiting.splice(0)) next(0); };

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

type Moment = { on?: boolean; playing?: boolean; time?: number; yaw?: number; found?: string[]; reduced?: boolean; pip?: [number, number] };
function visit(t: TestContext, land: Land, { read = model, warm = async () => {} }: {
  read?: (file: string, signal: AbortSignal) => Promise<ArrayBuffer>; warm?: (person: Object3D) => Promise<unknown>;
} = {}) {
  const root = new Group(), asked: string[] = [], warned = t.mock.method(console, "warn", () => {});
  const cast = people(root, land, new Texture(), warm, (file, signal) => { asked.push(file); return read(file, signal); })!;
  t.after(() => cast.dispose());
  /** One frame. Pip starts far from everybody. */
  const look = ({ on = true, playing = true, time = 0, yaw = 0, found = [], reduced = false, pip: [x, z] = [0, 60] }: Moment = {}) => {
    cast.sync(on, { mode: playing ? "play" : "title", found: new Set(found), reducedMotion: reduced, player: { pos: { x, y: 0.58, z } } }, time, yaw);
    root.updateMatrixWorld(true);
    draw();
  };
  /** Frames go by until this many have come, or couldn't. */
  const enter = async (moment: Moment = {}, many = living(land).length) => {
    await until(() => {
      look(moment);
      return living(land).filter(({ who }) => cast.standing(who)).length + warned.mock.callCount() >= many;
    });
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

test("Handsel has left both lands once the Vault's crest is found, with nothing of Handsel's loaded, and everybody else is there", async t => {
  for (const land of lands) {
    const { cast, asked, root, enter, warned } = visit(t, land), rest = living(land).filter(({ who }) => who !== "handsel");
    await enter({ found: ["keep-roof", "ember-vault"] }, rest.length);
    assert.deepEqual(root.children.map(({ name }) => name).sort(), rest.map(({ who }) => who).sort());
    assert.deepEqual(asked.sort(), rest.flatMap(({ files }) => files).sort());
    assert.equal(cast.standing("handsel"), false);
    warned.mock.restore();
  }
});

test("in Meadow Rise the bag gets its strap with the bubble that mentions it, and keeps it. In Skykeep it never has one", async t => {
  const before = new Set(["handsel/skykeep"]), after = new Set([...before, "handsel/meadow-rise"]);
  for (const land of lands) {
    const { cast, look, enter, part, warned } = visit(t, land);
    cast.heard(before);
    await enter();
    assert.equal(part("handsel", "Bag").visible, true);
    assert.equal(part("handsel", "Strap").visible, false, land);
    cast.heard(after); look();
    assert.equal(part("handsel", "Strap").visible, land === "meadow", land);
    warned.mock.restore();
    // The next time Pip comes, it's there from the start.
    const again = visit(t, land);
    again.cast.heard(after);
    await again.enter();
    assert.equal(again.part("handsel", "Strap").visible, land === "meadow", land);
    again.warned.mock.restore();
  }
});

/** One of the file's own movements, played alone. */
async function plain(file: string, movement: string) {
  const { scene, animations } = await new GLTFLoader().parseAsync(await model(file), ""), mixer = new AnimationMixer(scene);
  mixer.clipAction(animations.find(({ name }) => name === movement)!).play();
  return (time: number, bone: string) => { mixer.setTime(time); return scene.getObjectByName(bone)!.quaternion.clone(); };
}

test("Gran peels until Pip is near, then looks up with her hands still at it, and goes back to it when he leaves", async t => {
  const { look, enter, part } = visit(t, "meadow"), [peel, up] = [await plain("gran", "peel"), await plain("gran", "look_up")];
  const hands = ["handL", "handR"], face = ["head", "earL", "earR"];
  const far: [number, number] = [4.6, 15.2 + 5.2], close: [number, number] = [4.6, 15.2 + 4.8];
  await enter({ pip: far });
  const bone = (name: string) => (part("gran", "Gran_Russet") as SkinnedMesh).skeleton.bones.find(bone => bone.name === name)!.quaternion;
  const like = (got: Quaternion, want: Quaternion, what: string) => assert.ok(got.angleTo(want) < 1e-3, `${what} is ${got.angleTo(want)} away`);
  let time = 1.3;
  look({ pip: far, time });
  for (const name of [...hands, ...face]) like(bone(name), peel(time, name), name + " while she peels");
  // Sixty frames a second, from the moment he comes near.
  let last = bone("head").clone(), between = false;
  for (let i = 0; i < 24; i++) {
    look({ pip: close, time: time += 1 / 60 });
    const down = bone("head").angleTo(peel(time, "head")), left = bone("head").angleTo(up(time, "head"));
    between ||= down > 0.05 && left > 0.05;
    assert.ok(bone("head").angleTo(last) < 0.035, "she doesn't snap");
    last = bone("head").clone();
  }
  assert.ok(between, "she passes through the poses in between");
  for (const name of face) like(bone(name), up(time, name), name + " when she looks up");
  for (const name of hands) like(bone(name), peel(time, name), name + " when she looks up");
  const held = bone("head").toArray();
  look({ pip: far, time }); look({ pip: far, time });
  assert.deepEqual(bone("head").toArray(), held, "stopped time holds her still");
  for (let i = 0; i < 24; i++) look({ pip: far, time: time += 1 / 60 });
  for (const name of [...hands, ...face]) like(bone(name), peel(time, name), name + " once he has gone");
});

test("with reduced motion Gran looks up at once, and if Pip is already near when she arrives she's looking up", async t => {
  const up = await plain("gran", "look_up"), close: [number, number] = [4.6, 18];
  const still = visit(t, "meadow");
  await still.enter({ reduced: true });
  still.look({ reduced: true, pip: close });
  const head = (v: ReturnType<typeof visit>) => (v.part("gran", "Gran_Russet") as SkinnedMesh).skeleton.bones.find(({ name }) => name === "head")!.quaternion;
  assert.ok(head(still).angleTo(up(0, "head")) < 1e-3);
  still.warned.mock.restore();
  const met = visit(t, "meadow");
  await met.enter({ time: 2, pip: close });
  assert.ok(head(met).angleTo(up(2, "head")) < 1e-3);
});

test("everybody's files are asked for together, and they're stood up one in a frame, without waiting for one who never comes", async t => {
  for (const land of lands) for (const { who: lost, files } of living(land)) {
    const { root, asked, look, warned } = visit(t, land, { read: file => files.includes(file) ? new Promise(() => {}) : model(file) });
    look();
    assert.equal(asked.length, living(land).flatMap(person => person.files).length, "all at once");
    let there = 0;
    await until(() => {
      const more = root.children.length - there;
      assert.ok(more <= 1, `${more} in one frame`);
      there += more;
      look();
      return there === living(land).length - 1;
    });
    assert.deepEqual(root.children.map(({ name }) => name).sort(), living(land).map(({ who }) => who).filter(who => who !== lost).sort());
    assert.equal(warned.mock.callCount(), 0);
    warned.mock.restore();
  }
});

test("nobody else is begun until whoever came last has been drawn, however long that takes", async t => {
  const { root, look } = visit(t, "keep");
  look();
  await until(() => root.children.length > 0);
  await new Promise(next => setTimeout(next, 300));
  assert.equal(root.children.length, 1);
});

test("a course introduction draws the scene without asking for anything new, and everybody still comes, posed and with their signs", async t => {
  const moment: Moment = { time: 1.3, yaw: 0.7, pip: [4.6, 18] }, held = visit(t, "meadow"), playing = visit(t, "meadow");
  for (const { cast } of [held, playing]) {
    cast.news("gran", true);
    cast.heard(new Set(["handsel/meadow-rise"]));
  }
  held.look(moment);
  await until(() => { draw(); return held.root.children.length === 3; });
  await playing.enter(moment);
  held.root.updateMatrixWorld(true);
  for (const { who } of living("meadow")) {
    const [got, want] = [held, playing].map(({ root }) => {
      const parts: unknown[] = [];
      root.getObjectByName(who)?.traverse(({ name, visible, matrixWorld }) => parts.push([name, visible, ...matrixWorld.elements]));
      return parts;
    });
    assert.deepEqual(got, want, who);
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

everybody("their sign clears the top of their head by as much as Pell's does, through their whole movement", ({ look, part }, { who, at, body, lasts }) => {
  const mesh = part(who, body) as SkinnedMesh, sign = part(who, "news"), point = new Vector3();
  const tail = Math.min(...Array.from({ length: sign.geometry.attributes.position.count }, (_, i) => sign.geometry.attributes.position.getY(i)));
  for (let time = 0; time < lasts; time += 0.4) {
    look({ time });
    let top = -Infinity;
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) top = Math.max(top, mesh.localToWorld(mesh.getVertexPosition(i, point)).y);
    const gap = sign.getWorldPosition(point).y + tail - top;
    assert.ok(gap > 0.08 && gap < 0.26, `${gap} over their head`);
  }
  look();
  if (who === "pell") assert.ok(Math.abs(sign.getWorldPosition(point).y - at[1] - 1.6) < 0.005, "where Pell's has always been");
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
  await until(() => { look({ on: false }); return root.children.length === 3; });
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
    await new Promise(done => setTimeout(done, 60));
    assert.equal(warmed, before, "nobody is made ready for a land Pip has left");
    assert.equal(root.children.length, 0, moment);
    assert.equal(cast.standing("pell"), false);
    assert.equal(pictures.made > made, moment === "warm");
    assert.equal(pictures.open, open, "their pictures are closed");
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
