import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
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
};

type Person = { root: T.Group; pose(time: number): void; dispose(): void };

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
      // Nobody moves far from the pose they were made in. A fixed bound saves measuring the skin.
      if (mesh instanceof T.SkinnedMesh && mesh.geometry.boundingSphere) {
        mesh.boundingSphere = mesh.geometry.boundingSphere.clone();
        mesh.boundingSphere.radius *= 1.12;
      }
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
  return { root, pose: time => { for (const mixer of mixers) mixer.setTime(time); }, dispose };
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
  const here = new Map<Who, Person>();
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
    /** `time` is the scene's own clock. It stops for a pause and stays at 0 with reduced motion. */
    sync(on: boolean, playing: boolean, time: number) {
      shown = on;
      if (on && playing && !asked) {
        asked = true;
        for (const place of places) void stand(place);
      }
      for (const { root, pose } of here.values()) {
        root.visible = on;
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
