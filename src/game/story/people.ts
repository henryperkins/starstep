import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Inlay } from "@/game/art/inlay";
import type { CourseId } from "@/game/levels";
import { NAMES, PLACES, type Place, type Who } from "@/game/story/script";
import { readModel, type ModelFile } from "@/game/story/shelf";

/** A person comes first, then what they keep beside them, placed from their feet. */
type Part = { file: ModelFile; clip?: string; at?: readonly [number, number]; turn?: number; hide?: readonly string[] };
const PARTS: Record<Who, readonly Part[]> = {
  pell: [
    { file: "pell", clip: "idle" },
    { file: "pell-desk", at: [0.4, 0.62], turn: -0.38, hide: ["PipPrint"] },
  ],
  quince: [{ file: "quince", clip: "edge" }],
  handsel: [
    { file: "handsel-winter", clip: "idle" },
    { file: "handsel-bag", at: [-0.56, 0.16], turn: 0.18, hide: ["Strap"] },
  ],
  gran: [
    { file: "gran", clip: "peel" },
    { file: "gran-orchard" },
  ],
  burr: [{ file: "burr", clip: "salute" }],
};

type Person = { root: T.Group; sign: T.Mesh; pose(time: number): void; dispose(): void };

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

async function build({ who, at, toward }: Place, ramp: T.Texture, read: (file: ModelFile) => Promise<ArrayBuffer>): Promise<Person> {
  const owned = new Set<{ dispose(): void }>(), root = new T.Group(), mixers: T.AnimationMixer[] = [];
  const dispose = () => {
    root.removeFromParent();
    for (const item of owned) {
      if (item instanceof T.Texture) (item.image as ImageBitmap | undefined)?.close?.();
      item.dispose();
    }
    owned.clear();
  };
  // Wait for every part, so one that fails can't leave another behind.
  const parts = await Promise.allSettled(PARTS[who].map(async part => {
    const { scene, animations } = await new GLTFLoader().parseAsync(await read(part.file), "");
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
      mesh.visible = !part.hide?.includes(mesh.name);
      // The file's own bound holds every movement. Using it saves measuring the skin.
      if (mesh instanceof T.SkinnedMesh) mesh.boundingSphere = mesh.geometry.boundingSphere;
    });
    if (part.clip) {
      const clip = animations.find(({ name }) => name === part.clip), mixer = new T.AnimationMixer(scene);
      if (!clip) throw new Error(`${part.file} has no ${part.clip}`);
      mixer.clipAction(clip).play();
      mixers.push(mixer);
    }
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
  return { root, sign, pose: time => { for (const mixer of mixers) mixer.setTime(time); }, dispose };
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
  const here = new Map<Who, Person>(), news = new Set<Who>();
  let shown = false, asked = false;

  async function stand(place: Place) {
    try {
      const person = await build(place, ramp, file => read(file, signal));
      if (!signal.aborted) await warm(person.root).catch(() => { /* They compile when first drawn. */ });
      if (signal.aborted) return person.dispose();
      person.root.visible = shown;
      land.add(person.root);
      here.set(place.who, person);
    } catch (error) {
      if (!signal.aborted) console.warn(`[STARSTEP] ${NAMES[place.who].full} couldn't be loaded, so isn't here.`, error);
    }
  }

  return {
    standing: (who: Who) => shown && here.has(who),
    /** Whether they have something new to say, which puts a sign over them. */
    news(who: Who, on: boolean) {
      if (on) news.add(who);
      else news.delete(who);
    },
    /** `time` is the scene's own clock. It stops for a pause and stays at 0 with reduced motion. Signs face `yaw`, the way the picture was taken from. */
    sync(on: boolean, playing: boolean, time: number, yaw: number) {
      shown = on;
      if (on && playing && !asked) {
        asked = true;
        for (const place of places) void stand(place);
      }
      for (const [who, { root, sign, pose }] of here) {
        root.visible = on;
        sign.visible = news.has(who);
        sign.position.y = 1.6 + 0.05 * Math.sin(time * 1.8);
        sign.rotation.y = yaw - root.rotation.y;
        if (on) pose(time);
      }
    },
    dispose() {
      leaving.abort();
      for (const person of here.values()) person.dispose();
      here.clear();
    },
  };
}
