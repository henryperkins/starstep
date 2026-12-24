import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Inlay } from "@/game/art/inlay";
import type { CourseId } from "@/game/levels";
import type { Sim } from "@/game/sim";
import { NAMES, PLACES, TALKS, type Place, type Who } from "@/game/story/script";
import { readModel, type ModelFile } from "@/game/story/shelf";
import { nextTalk } from "@/game/story/talk-rule";

/** A person comes first, then what they keep beside them, placed from their feet. */
type Part = {
  file: ModelFile; at?: readonly [number, number]; turn?: number;
  /** How they move, and how they move with Pip near. */
  clip?: string; near?: string;
  /** Parts nobody sees, or nobody sees until they've heard this talk, in the land where it's had. */
  hide?: Readonly<Record<string, string | null>>;
};
const PARTS: Record<Who, readonly Part[]> = {
  pell: [
    { file: "pell", clip: "idle" },
    { file: "pell-desk", at: [0.4, 0.62], turn: -0.38, hide: { PipPrint: null } },
  ],
  quince: [{ file: "quince", clip: "edge" }],
  handsel: [
    { file: "handsel-winter", clip: "idle" },
    { file: "handsel-bag", at: [-0.56, 0.16], turn: 0.18, hide: { Strap: "handsel/meadow-rise" } },
  ],
  gran: [
    { file: "gran", clip: "peel", near: "look_up" },
    { file: "gran-orchard" },
  ],
  burr: [{ file: "burr", clip: "salute" }],
};

/** Units along the ground, and the seconds it takes to change from one movement to the other. */
const near = { within: 5, fade: 0.35 };
/** From the top of somebody's head to the middle of their sign. */
const float = 0.629;

/** What the scene needs to know about the game. */
type Subject = Pick<Sim, "mode" | "found" | "reducedMotion"> & { player: Pick<Sim["player"], "pos"> };
type Person = {
  root: T.Group; sign: T.Mesh; tall: number;
  /** Parts that come into sight, each with the talk that brings it. */
  later: (readonly [T.Object3D, string])[];
  pose(time: number, sim: Subject): void;
  dispose(): void;
};

/**
 * The speech bubble from the Talk button, over somebody with something new to say.
 * An envelope would suit Pell, but the crates behind him have those painted on.
 */
function newsSign() {
  const b = new Inlay();
  /** Half its width and height, the radius of its corners, and its tail's half width and tip. */
  const bubble = (w: number, h: number, r: number, tail: number, tip: number, z: number, hex: number) => {
    b.rect(0, 0, 2 * w, 2 * (h - r), z, hex);
    b.rect(0, 0, 2 * (w - r), 2 * h, z, hex);
    for (const [x, y, quarter] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
      b.rim(x * (w - r), y * (h - r), 0, r, z, hex, 6, quarter * Math.PI / 2, Math.PI / 2);
    }
    b.tri([-tail, 0.03 - h, z], [0, tip, z], [tail, 0.03 - h, z], hex);
  };
  bubble(0.36, 0.25, 0.15, 0.13, -0.44, 0, 0x1f3342);
  bubble(0.315, 0.205, 0.12, 0.085, -0.355, 0.006, 0xfff5cc);
  for (const x of [-0.16, 0, 0.16]) b.rim(x, 0, 0, 0.055, 0.012, 0x197d76, 14);
  const sign = b.mesh("news");
  sign.visible = false;
  return sign;
}

/**
 * The course's own light bands, with the soft rim that the finished Pip has.
 * Shadows stay on the usual side. The title has linked those shaders already,
 * and any others would stop play for a moment when somebody first appears.
 */
function paint(map: T.Texture | null, ramp: T.Texture) {
  const material = new T.MeshToonMaterial({ map, vertexColors: true, gradientMap: ramp });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", /* glsl */ `
      vec3 sight = normalize(vViewPosition);
      float rim = 1.0 - smoothstep(.085, .49, abs(dot(normal, sight)));
      float sunny = smoothstep(-.45, .67, normal.y - .36 * normal.x);
      vec3 silk = mix(vec3(.143, .269, .36), vec3(.93, .684, .351), sunny);
      outgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(.392, .371, .387));
      outgoingLight += rim * (.117 + .124 * sunny) * silk;
      outgoingLight += diffuseColor.rgb * (.037 + .078 * sunny);
      #include <opaque_fragment>`);
  };
  return material;
}

/** Plays `clip`, or as much of `other` as it's told. Joints that `other` leaves alone go on with `clip`. */
function movement(scene: T.Object3D, clip: T.AnimationClip, other?: T.AnimationClip) {
  const mixer = new T.AnimationMixer(scene), taken = new Set(other?.tracks.map(({ name }) => name));
  const [own, shared] = [false, true].map(share => mixer.clipAction(
    new T.AnimationClip(clip.name, clip.duration, clip.tracks.filter(({ name }) => taken.has(name) === share))).play());
  const over = other && mixer.clipAction(other).play();
  own.setEffectiveWeight(1);
  return (time: number, amount: number) => {
    shared.setEffectiveWeight(1 - amount);
    over?.setEffectiveWeight(amount);
    mixer.setTime(time);
  };
}

async function build({ who, land, at, toward }: Place, ramp: T.Texture, files: readonly ArrayBuffer[]): Promise<Person> {
  const owned = new Set<{ dispose(): void }>(), root = new T.Group(), moves: ReturnType<typeof movement>[] = [];
  const later: Person["later"] = [];
  let tall = 0;
  const dispose = () => {
    root.removeFromParent();
    for (const item of owned) {
      if (item instanceof T.Texture) (item.image as ImageBitmap | undefined)?.close?.();
      item.dispose();
    }
    owned.clear();
  };
  // Wait for every part, so one that fails can't leave another behind.
  const parts = await Promise.allSettled(PARTS[who].map(async (part, i) => {
    const { scene, animations } = await new GLTFLoader().parseAsync(files[i], "");
    const painted = new Map<T.Material, T.Material>();
    scene.traverse(mesh => {
      if (!(mesh instanceof T.Mesh)) return;
      const plain = mesh.material as T.MeshStandardMaterial;
      const finish = painted.get(plain) ?? paint(plain.map, ramp);
      painted.set(plain, finish);
      for (const item of [mesh.geometry, finish, plain.map, mesh instanceof T.SkinnedMesh ? mesh.skeleton : null]) {
        if (item) owned.add(item);
      }
      // The files number joints in bytes. Windows builds another shader to read those, on the first draw.
      const joints = mesh.geometry.getAttribute("skinIndex");
      if (joints) mesh.geometry.setAttribute("skinIndex", new T.Float32BufferAttribute(joints.array, 4));
      mesh.material = finish;
      mesh.castShadow = mesh.receiveShadow = true;
      const until = part.hide?.[mesh.name];
      mesh.visible = until === undefined;
      if (until && TALKS.some(talk => talk.id === until && talk.land === land)) later.push([mesh, until]);
      // The file's own bounds hold every movement. Using them saves measuring the skin.
      if (mesh instanceof T.SkinnedMesh) {
        mesh.boundingSphere = mesh.geometry.boundingSphere;
        tall = mesh.geometry.boundingBox?.max.y ?? 1;
      }
    });
    const find = (name: string) => {
      const clip = animations.find(clip => clip.name === name);
      if (!clip) throw new Error(`${part.file} has no ${name}`);
      return clip;
    };
    if (part.clip) moves.push(movement(scene, find(part.clip), part.near ? find(part.near) : undefined));
    const [x, z] = part.at ?? [0, 0];
    scene.position.set(x, 0, z);
    scene.rotation.y = part.turn ?? 0;
    root.add(scene);
  }));
  const failed = parts.find(part => part.status === "rejected");
  if (failed) {
    dispose();
    throw failed.reason;
  }
  const [x, y, z] = at;
  root.name = who;
  root.position.set(x, y, z);
  root.rotation.y = Math.atan2(toward[0] - x, toward[1] - z);
  const sign = newsSign();
  owned.add(sign.geometry);
  owned.add(sign.material as T.Material);
  root.add(sign);
  let close = 0, last: number | undefined;
  const pose: Person["pose"] = (time, { reducedMotion, player: { pos } }) => {
    // With no time passing there's nothing to fade, so with reduced motion they change at once.
    const passed = last === undefined || reducedMotion ? Infinity : Math.max(0, time - last);
    last = time;
    const here = Math.hypot(pos.x - x, pos.z - z) < near.within;
    close = T.MathUtils.clamp(close + (here ? passed : -passed) / near.fade, 0, 1);
    for (const move of moves) move(time, T.MathUtils.smoothstep(close, 0, 1));
  };
  return { root, sign, tall, later, pose, dispose };
}

/** Everybody who stands in this land, or undefined if nobody does. They aren't solid. */
export function people(
  land: T.Group, id: CourseId, ramp: T.Texture,
  /** Gets a person's materials ready before they are first drawn, so play doesn't catch. */
  warm: (person: T.Object3D) => Promise<unknown>,
  read: (file: ModelFile, signal: AbortSignal) => Promise<ArrayBuffer> = readModel,
) {
  const places = PLACES.filter(place => place.land === id);
  if (!places.length) return undefined;
  const leaving = new AbortController(), { signal } = leaving;
  const here = new Map<Who, Person>(), news = new Set<Who>(), frames: (() => void)[] = [];
  let shown = false, asked = false, heard: ReadonlySet<string> = new Set(), line = Promise.resolve();
  /** What the scene last asked for. Nobody is stood up before it has. */
  let now!: { sim: Subject; time: number; yaw: number };
  /** The next frame, or a moment later while a course introduction draws the scene without asking for anything new. */
  const frame = () => new Promise<void>(next => { frames.push(next); setTimeout(next, 100); });
  const settle = (who: Who, { root, sign, tall, later, pose }: Person) => {
    root.visible = shown;
    sign.visible = news.has(who);
    sign.position.y = tall + float + 0.05 * Math.sin(now.time * 1.8);
    sign.rotation.y = now.yaw - root.rotation.y;
    for (const [part, talk] of later) part.visible = heard.has(talk);
    if (shown) pose(now.time, now.sim);
  };

  async function stand(place: Place) {
    let done = () => {};
    try {
      const files = await Promise.all(PARTS[place.who].map(part => read(part.file, signal)));
      // Whoever's files come first is put together first, and drawn, before the next is begun.
      // Three at once would hold up a slow phone for several frames in a row.
      const turn = line;
      line = new Promise(next => { done = next; });
      await turn;
      if (signal.aborted) return;
      const person = await build(place, ramp, files);
      if (!signal.aborted) await warm(person.root).catch(() => { /* They compile when first drawn. */ });
      if (signal.aborted) return person.dispose();
      settle(place.who, person);
      land.add(person.root);
      here.set(place.who, person);
      await frame(); await frame();
    } catch (error) {
      if (!signal.aborted) console.warn(`[STARSTEP] ${NAMES[place.who].full} couldn't be loaded, so isn't here.`, error);
    } finally {
      done();
    }
  }

  return {
    standing: (who: Who) => shown && here.has(who),
    /** Whether they have something new to say, which puts a sign over them. */
    news(who: Who, on: boolean) {
      if (on) news.add(who);
      else news.delete(who);
    },
    /** Every talk Pip has heard to the end. */
    heard(talks: ReadonlySet<string>) { heard = talks; },
    /** `time` is the scene's own clock. It stops for a pause and stays at 0 with reduced motion. Signs face `yaw`, the way the picture was taken from. */
    sync(on: boolean, sim: Subject, time: number, yaw: number) {
      shown = on;
      now = { sim, time, yaw };
      if (on && sim.mode !== "title" && !asked) {
        asked = true;
        // Somebody who would have nothing to say here has gone, with everything they carry.
        for (const place of places) if (nextTalk(TALKS, place.who, id, sim.found, new Set())) void stand(place);
      }
      for (const [who, person] of here) settle(who, person);
      for (const next of frames.splice(0)) next();
    },
    dispose() {
      leaving.abort();
      for (const next of frames.splice(0)) next();
      for (const person of here.values()) person.dispose();
      here.clear();
    },
  };
}
