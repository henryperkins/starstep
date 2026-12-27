import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView } from "@/game/camera-visibility";
import { CourseFraming } from "@/game/course-framing";
import { ImpactSample, RouteView } from "@/game/route-view";
import { receivingPatch } from "@/game/landing-cue";
import { changed } from "@/game/comparison";
import { CameraCover } from "@/game/camera-cover";
import { timberLip } from "@/game/art/palm";
import { produced } from "@/game/production";
import { mint, sprigs } from "@/game/art/medallions";
import { accents } from "@/game/art/accents";
import { people } from "@/game/story/people";
import type { Place, Who } from "@/game/story/script";
import { TalkView } from "@/game/story/talk-view";
import { crestCatch } from "@/game/art/crest-catch";
import { coronation } from "@/game/art/crown-finish";
import { forgeFinish, molten } from "@/game/art/forge-finish";
import { isleFinish } from "@/game/art/isle-finish";
import { courtFinish } from "@/game/art/skykeep-finish";
import { townWorks } from "@/game/art/gatehouse";
import { fields } from "@/game/art/fields";
import { terraces } from "@/game/art/terraces";
import { waymarks } from "@/game/art/waymarks";
import { titleGarden } from "@/game/art/title-garden";
import { skyline, wisps, wispTime } from "@/game/art/skyline";
import { bands, courseLight } from "@/game/art/course-light";
import { landscape } from "@/game/art/horizon";
import { castleHaze, daylight } from "@/game/art/daylight";
import { windField } from "@/game/art/wind";
import { wildlife } from "@/game/art/wildlife";
import { springLight, springRadius } from "@/game/art/spring-light";
import { terrainTracks, debris } from "@/game/art/tracks";
import { animateBurst, burst, retireCrests, type Particle } from "@/game/art/surface-bursts";
import { pickupGlints } from "@/game/art/glints";
import { airborne } from "@/game/art/airborne";
import { heat, lavaFragment } from "@/game/art/heat";
import { latticeGeometry } from "@/game/art/climb-lattice";
import { mountCourseIllustration, type CourseArtBinding } from "@/game/art/course-illustration";
import type { ArtFallbackCourse, ArtStatus } from "@/game/hud-model";
import { overWater } from "@/game/contact";
import { useScenery } from "@/game/scenery";
import { breezeAt, density, PresentationClock, seedStream } from "@/game/presentation";
import type { CourseId, Mat, Prop } from "@/game/levels";
import { TUNE, type Sim } from "@/game/sim";
import {
  landingSurface,
  nearRectFromCorners,
  visualSolidBoxes,
  type CameraFrustum,
  type NearRect,
  type Vec3,
} from "@/game/view-clip";
import { HeldPrograms } from "@/game/held-programs";
import { disposeOwned, type Disposable } from "@/game/resources";
import { mountPip } from "./art/pip";
import { tailor } from "./art/tailor";
import { addCrownGate, addSkykeep } from "./art/skykeep";
import { castleSupport } from "./content/castle";
import type { SchoolView } from "./courier-school";
import { takeBrushes } from "./art/brushes";
import { approachAgain, approachSkykeep, courierMap, finishLawn, meadowGrass } from "./art/skykeep-opening";
import { valleySky } from "./art/valley-sky";
import { forgetPaintings } from "./art/skykeep-paint";
import { addTerrain, type FirstPaint } from "./art/terrain";
import { addTimberGuide, onTimberCatch } from "./art/timber-guide";
import { shadeSurfaces } from "./art/surface-shading";
import { contextViewport, placeShadow, resizeGraphics, resolveGraphics, shadowSpan, smoothing, sunOffset, type GraphicsDevice, type GraphicsPlan, type Preset } from "./graphics";
import { addCourseMarks, coinPaint, compassCrest, redCoinGeometry } from "./art/collectibles";

const PAL: Record<Mat, { top: string; side: string }> = {
  grass: { top: "#6fbf4a", side: "#8d5a32" },
  stone: { top: "#d9d2c3", side: "#b7ad9c" },
  wood: { top: "#e0a15a", side: "#8d5a30" },
  cloud: { top: "#f7fbff", side: "#d5deee" },
  brick: { top: "#c46a4a", side: "#8d4038" },
  crate: { top: "#e8b15a", side: "#a56b32" },
  sand: { top: "#efd09a", side: "#c49255" },
  roof: { top: "#d1544a", side: "#8d3430" },
};

function gradient(detailed: boolean) {
  const stops = bands(detailed, false);
  const data = new Uint8Array(stops);
  const tex = new THREE.DataTexture(data, stops.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const PAINT: Record<string, string> = {
  "#d6dfe4": "slate",
  "#594653": "basalt",
  "#e2efff": "enamel",
  "#6fbf4a": "grass",
  "#8d5a32": "dirt",
  "#d9d2c3": "stone",
  "#b7ad9c": "stone",
  "#e0a15a": "plank",
  "#8d5a30": "bark",
  "#7a4e2d": "bark",
  "#f7fbff": "cloud",
  "#d5deee": "cloudside",
  "#c46a4a": "brick",
  "#8d4038": "brick",
  "#e8b15a": "crate",
  "#a56b32": "crate",
  "#efd09a": "sand",
  "#c49255": "sand",
  "#d1544a": "roof",
  "#8d3430": "roof",
  "#cfc6b6": "stone",
  "#3f9a45": "leaf",
  "#2f7d38": "leaf",
  "#3c8f42": "leaf",
};

function paintTex(kind: string, paintCache: Map<string, THREE.CanvasTexture>) {
  const hit = paintCache.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  const rnd = (n: number) => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  if (kind === "grass") {
    g.fillStyle = "#5eae3e";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      const x = rnd(i + 1) * 128;
      const y = rnd(i + 9) * 128;
      g.strokeStyle = rnd(i + 3) > 0.5 ? "#3e8a2c" : "#8ed25e";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd(i + 4) - 0.5) * 6, y - 7 - rnd(i) * 6);
      g.stroke();
    }
  } else if (kind === "dirt") {
    g.fillStyle = "#8a542e";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rnd(i) > 0.5 ? "#6d3f22" : "#a86b3c";
      g.beginPath();
      g.ellipse(rnd(i + 2) * 128, rnd(i + 5) * 128, 3 + rnd(i + 7) * 8, 2 + rnd(i + 8) * 4, rnd(i) * 3, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === "stone") {
    g.fillStyle = "#d4cdc0";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#b3a894";
    g.lineWidth = 3;
    g.strokeRect(2, 2, 60, 60);
    g.strokeRect(66, 2, 60, 60);
    g.strokeRect(2, 66, 60, 60);
    g.strokeRect(66, 66, 60, 60);
  } else if (kind === "plank") {
    g.fillStyle = "#d39245";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#b87432";
    for (let y = 0; y < 128; y += 18) g.fillRect(0, y, 128, 2);
  } else if (kind === "bark") {
    g.fillStyle = "#7a4b28";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#5c351c";
    g.lineWidth = 2;
    for (let x = 8; x < 128; x += 14) {
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 4, 40, x - 4, 80, x + 2, 128);
      g.stroke();
    }
  } else if (kind === "slate" || kind === "basalt") {
    // The pale, chisel-cut treads stay cool against the dusk and molten floor.
    const slate = kind === "slate";
    const size = slate ? 64 : 32;
    g.fillStyle = slate ? "#87919d" : "#382f43";
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += size) {
      for (let x = (y / size) % 2 ? -32 : 0; x < 128; x += 64) {
        const key = y + ((x + 128) % 128);
        const bevel = g.createLinearGradient(0, y, 0, y + size);
        bevel.addColorStop(0, slate ? "#fcf7dc" : "#d69b75");
        bevel.addColorStop(0.08, slate ? "#e7e8db" : "#865861");
        bevel.addColorStop(0.86, slate ? (rnd(key) > 0.5 ? "#c2d0dc" : "#becacd") : "#594653");
        bevel.addColorStop(1, slate ? "#91a6b3" : "#423343");
        g.fillStyle = bevel;
        g.beginPath();
        g.roundRect(x + 0.8, y + 0.8, 62.4, size - 1.6, 2 + rnd(key) * 3);
        g.fill();
        for (let j = 0; j < 16; j++) {
          g.fillStyle = j % 3 ? "#fff3cb30" : "#29233f1c";
          g.fillRect(x + 5 + rnd(key + j + 1) * 48, y + 4 + rnd(key - j - 7) * (size - 9), 1 + j % 6, 1.4);
        }
      }
    }
  } else if (kind === "enamel") {
    // Interleaved wind curls in low relief. Repeat across both edges.
    g.fillStyle = "#e5f1fc";
    g.fillRect(0, 0, 128, 128);
    const curl = new Path2D("M-6 39 C22 43 51 16 68 27 C84 37 59 47 57 36 M14 49 Q38 48 53 39");
    for (const [x, y] of [[0, 0], [128, 0], [-64, 64], [64, 64]]) {
      g.setTransform(1, 0, 0, 1, x, y);
      g.lineCap = "round";
      g.strokeStyle = "#bfd9ed";
      g.lineWidth = 4;
      g.stroke(curl);
      g.translate(0, 2);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 3.5;
      g.stroke(curl);
    }
    g.resetTransform();
  } else if (kind === "brick") {
    g.fillStyle = "#a84d38";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#c46a4a";
    const bh = 20;
    const bw = 40;
    for (let row = 0; row < 7; row++) {
      const off = row % 2 ? -bw / 2 : 0;
      for (let col = -1; col < 4; col++) g.fillRect(off + col * (bw + 4) + 2, row * (bh + 4) + 2, bw, bh);
    }
  } else if (kind === "crate") {
    g.fillStyle = "#e2a84c";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#8d5a30";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 116, 116);
    g.beginPath();
    g.moveTo(10, 10);
    g.lineTo(118, 118);
    g.moveTo(118, 10);
    g.lineTo(10, 118);
    g.stroke();
  } else if (kind === "sand") {
    g.fillStyle = "#efd09a";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = rnd(i) > 0.5 ? "#e2b56a" : "#f7e2b8";
      g.fillRect(rnd(i + 3) * 128, rnd(i + 6) * 128, 2, 2);
    }
  } else if (kind === "roof") {
    g.fillStyle = "#c4473e";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#d86a58";
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 4; col++) {
        g.beginPath();
        g.ellipse(col * 34 + (row % 2) * 16 + 16, row * 26 + 14, 16, 10, 0, Math.PI, 0);
        g.fill();
      }
    }
  } else if (kind === "cloud") {
    g.fillStyle = "#f7fbff";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = rnd(i) > 0.45 ? "#ffffff" : "#e7f0fc";
      g.beginPath();
      g.ellipse(rnd(i + 2) * 128, rnd(i + 5) * 128, 16 + rnd(i + 7) * 24, 8 + rnd(i + 8) * 12, rnd(i) * 2, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === "cloudside") {
    const belly = g.createLinearGradient(0, 0, 0, 128);
    belly.addColorStop(0, "#f4f8ff");
    belly.addColorStop(0.45, "#e4ecf8");
    belly.addColorStop(1, "#c3d0e6");
    g.fillStyle = belly;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.ellipse(rnd(i + 2) * 128, 18 + rnd(i + 4) * 36, 28, 12, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === "leaf") {
    g.fillStyle = "#348a3c";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 36; i++) {
      g.fillStyle = rnd(i) > 0.45 ? "#2a7032" : "#63b85a";
      g.beginPath();
      g.ellipse(rnd(i + 2) * 128, rnd(i + 4) * 128, 6, 3, rnd(i) * 3, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    return null;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  paintCache.set(kind, tex);
  return tex;
}

function tileBox(w: number, h: number, d: number, brass = false) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  if (brass) {
    // Keep the moving and fixed rims in the cap's own draw and bounds.
    const tint = new THREE.Color(), colors = [];
    for (let i = 0; i < uv.count; i++) {
      tint.setHex(geo.attributes.normal.getY(i) ? 0xffffff : uv.getY(i) ? 0xffdc72 : 0x9e501b);
      colors.push(tint.r, tint.g, tint.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  }
  const faces: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const uScale = Math.max(0.25, faces[f][0] / 1.35);
    const vScale = Math.max(0.25, faces[f][1] / 1.35);
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * uScale, uv.getY(idx) * vScale);
    }
  }
  return geo;
}

type Mover = { index: number; top: THREE.Mesh; side: THREE.Mesh; baseTop: THREE.Vector3; baseSide: THREE.Vector3 };

export type RenderCounts = {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  /** Absent in older recorded diagnostics. */
  programs?: number;
};

export type CameraDebugState = {
  eye: Vec3;
  base: Vec3;
  look: Vec3;
  lookNdc: Vec3;
  eyeDist: number;
  aspect: number;
  near: number;
  fov: number;
  nearCorners: [Vec3, Vec3, Vec3, Vec3];
  nearRect: NearRect;
  heroVisible: boolean;
  landingVisible: boolean;
  landingY: number | null;
};

export type WorldOptions = {
  school?: SchoolView;
  random?: () => number;
  particleLimit?: number;
  stableBuffer?: boolean;
  requested?: Preset;
  artKits?: Readonly<Partial<Record<CourseId, CourseArtBinding>>>;
  /** The first course frame has been submitted, including a frame behind the title. */
  onReady?: () => void;
  onArtStatus?: (course: ArtFallbackCourse, status: ArtStatus) => void;
};

// The colour pass can link in a batch. Three creates its plain,
// textured and instanced depth variants only at the first shadow draw.
// Include the skinned Pip variant once the light and camera exist, in
// the shadow pass's linear colour space. Draw nothing to this target.
function faceVariant(geometry: THREE.BufferGeometry) {
  // The expression mesh has four position channels. A shared stand-in
  // selects the same GLSL variant without a second rig or texture upload.
  const face = geometry.clone();
  face.morphAttributes.position = Array(4).fill(face.attributes.position);
  return face;
}

function linkTitleShadows(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, map: THREE.Texture) {
  const target = new THREE.WebGLRenderTarget(1, 1);
  const previous = renderer.getRenderTarget();
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(1, 1);
  const face = faceVariant(geometry);
  const plain = new THREE.MeshDepthMaterial({ side: THREE.BackSide });
  const textured = new THREE.MeshDepthMaterial({ side: THREE.BackSide, map });
  const instanced = new THREE.InstancedMesh(geometry, textured, 1);
  const leaves = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const foliage = new THREE.InstancedMesh(geometry, leaves, 1);
  if (produced("garden")) group.add(foliage);
  group.add(new THREE.Mesh(geometry, plain), new THREE.Mesh(geometry, textured), instanced, new THREE.SkinnedMesh(geometry, textured));
  group.add(new THREE.SkinnedMesh(face, textured));
  const release = () => {
    plain.dispose();
    textured.dispose();
    leaves.dispose();
  };
  try {
    renderer.setRenderTarget(target);
    renderer.compile(group, camera, scene);
    renderer.getContext().flush();
    return release;
  } catch (error) {
    release();
    throw error;
  } finally {
    renderer.setRenderTarget(previous);
    target.dispose();
    instanced.dispose();
    foliage.dispose();
    face.dispose();
    geometry.dispose();
  }
}

// Start both courier programs as soon as the first garden frame is in
// the buffer. The driver can link them while we build the court and decode
// the atlas. Only the material needs to stay alive until Pip takes over.
function linkCourier(
  renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene, gradientMap: THREE.Texture,
) {
  const skin = new THREE.MeshToonMaterial({ gradientMap, map: gradientMap });
  tailor(skin);
  const body = new THREE.PlaneGeometry();
  const smile = faceVariant(body);
  const group = new THREE.Group();
  try {
    group.add(new THREE.SkinnedMesh(body, skin), new THREE.SkinnedMesh(smile, skin));
    renderer.compile(group, camera, scene);
    renderer.getContext().flush();
    return skin;
  } catch (error) {
    skin.dispose();
    throw error;
  } finally {
    smile.dispose();
    body.dispose();
  }
}

// Link the painted spring and lawn together. The textures and
// geometry here only choose shader variants. No dummy mesh is rendered.
function linkIllustration(
  renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene,
  lawns: THREE.MeshToonMaterial[], gradientMap: THREE.Texture,
) {
  const group = new THREE.Group();
  const face = new THREE.PlaneGeometry();
  const paving = new THREE.MeshToonMaterial({ gradientMap, vertexColors: true, side: THREE.DoubleSide });
  const metal = new THREE.MeshToonMaterial({ gradientMap, vertexColors: true });
  const basin = new THREE.Mesh(face, metal);
  const cover = new CameraCover();
  const foam = new THREE.MeshBasicMaterial({ map: gradientMap, transparent: true });
  const reflection = new THREE.Mesh(face, foam);
  const gate = new THREE.MeshToonMaterial({ gradientMap, map: gradientMap, vertexColors: true });
  const release = () => {
    cover.clear();
    for (const material of [paving, metal, foam, gate]) material.dispose();
  };
  try {
    cover.add(basin, reflection);
    cover.update(camera, null);
    group.add(basin, ...lawns.map(lawn => new THREE.Mesh(face, lawn)), new THREE.Mesh(face, paving),
      reflection, new THREE.Mesh(face, gate));
    renderer.compile(group, camera, scene);
    return release;
  } catch (error) {
    release();
    throw error;
  } finally {
    face.dispose();
  }
}

export class World {
  private releaseShadows?: () => void;
  private titleCourier?: THREE.MeshToonMaterial;
  private titleGrass?: THREE.MeshToonMaterial[];
  private releaseIllustration?: () => void;
  private readonly earlyTitle: boolean;
  private garden?: ReturnType<typeof titleGarden>;
  private readonly greetingTop = new THREE.Color(0x498ad8);
  private readonly greetingBottom = new THREE.Color(0xffedb9);
  private openingPending = false;
  private cancelApproach?: () => void;
  private stopBrushes?: () => void;
  private linkedCourt = false;
  private titleMaps?: THREE.Texture[];
  private readonly stagedPrints = new Set<THREE.Texture>();
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private readonly grad: THREE.DataTexture;
  private paintCache = new Map<string, THREE.CanvasTexture>();
  private disposed = false;
  private firstFrame = true;
  private readonly initialPaint: FirstPaint = { base: [], finish: [] };
  private mats = new Map<string, THREE.MeshToonMaterial>();
  private levelRoot = new THREE.Group();
  private hero = new THREE.Group();
  private readonly fallbackHero = new THREE.Group();
  private readonly pip?: ReturnType<typeof mountPip>;
  private readonly courtTiles = new Map<string, THREE.Texture>();
  private readonly skykeepFinishes = new Map<string, THREE.Material>();
  private readonly held = new HeldPrograms();
  private skykeep?: ReturnType<typeof addSkykeep>;
  private readonly school?: SchoolView;
  private crownGate?: ReturnType<typeof addCrownGate>;
  private readonly artKits: WorldOptions["artKits"];
  private readonly onReady: WorldOptions["onReady"];
  private readonly onArtStatus: WorldOptions["onArtStatus"];
  private activeCourseArt?: ArtFallbackCourse;
  private courseArt?: ReturnType<typeof mountCourseIllustration>;
  private courseMarks?: ReturnType<typeof addCourseMarks>;
  private timberGuide?: ReturnType<typeof addTimberGuide>;
  private parts: Record<string, THREE.Object3D> = {};
  private coins: THREE.InstancedMesh | null = null;
  private reds: THREE.InstancedMesh | null = null;
  private dummy = new THREE.Object3D();
  private starMeshes: THREE.Mesh[] = [];
  private starRings: THREE.Mesh[] = [];
  private returnPortal: THREE.Group | null = null;
  private enemyRoots: THREE.Group[] = [];
  private medals?: ReturnType<typeof mint>;
  private foliage?: ReturnType<typeof sprigs>;
  private markers?: ReturnType<typeof waymarks>;
  private readonly furnace = { value: false };
  private readonly moltenPool = { value: false };
  private crownFinish?: ReturnType<typeof coronation>;
  private forgeFinish?: ReturnType<typeof forgeFinish>;
  private isleFinish?: ReturnType<typeof isleFinish>;
  private courtFinish?: ReturnType<typeof courtFinish>;
  private townWorks?: ReturnType<typeof townWorks>;
  private fields?: ReturnType<typeof fields>;
  private meadow?: ReturnType<typeof terraces>;
  private movers: Mover[] = [];
  private camPos = new THREE.Vector3(0, 4, 12);
  private particles: Particle[] = [];
  private skyMat: THREE.ShaderMaterial;
  private horizon?: THREE.Mesh;
  private panorama?: ReturnType<typeof skyline>;
  private valley?: ReturnType<typeof courierMap>;
  private readonly grade: ReturnType<typeof courseLight>;
  private daylight?: ReturnType<typeof daylight>;
  private wind?: ReturnType<typeof windField>;
  private visitors?: ReturnType<typeof wildlife>;
  private flecks?: ReturnType<typeof airborne>;
  private spring?: ReturnType<typeof springLight>;
  private tracks?: ReturnType<typeof terrainTracks>;
  private accents?: ReturnType<typeof accents>;
  private people?: ReturnType<typeof people>;
  private catcher?: ReturnType<typeof crestCatch>;
  private glints?: ReturnType<typeof pickupGlints>;
  private shimmer?: ReturnType<typeof heat>;
  private lavaMat: THREE.ShaderMaterial | null = null;
  private forgePaint?: string;
  private lavaCenterZ = 0;
  private blob: THREE.Mesh;
  private approachTime = -Infinity;
  private squash = 0;
  private wasGrounded = false;
  private readonly sun: THREE.DirectionalLight;
  private readonly device: GraphicsDevice;
  private readonly requested: Preset;
  private plan: GraphicsPlan;
  private readonly surface?: {
    landscape: boolean;
    transform: string;
    turned: boolean;
    rotation: THREE.Matrix4;
    projection: THREE.Matrix4;
    inverse: THREE.Matrix4;
  };
  private readonly chase = new ChaseView();
  private readonly framing = new CourseFraming();
  private readonly routeView = new RouteView();
  private readonly talkView = new TalkView();
  private readonly impact = new ImpactSample();
  private readonly cover = new CameraCover();
  private readonly lip = new THREE.Vector4();
  private lastLook = new THREE.Vector3(0, 2.2, 2);
  private lastLandingY: number | null = null;
  private readonly shakeRandom: () => number;
  private readonly presentation = new PresentationClock();
  private windy = false;
  private effectEpoch = -1;
  private reframe = true;

  constructor(canvas: HTMLCanvasElement, options?: WorldOptions) {
    // Three's object IDs and the audio buffers also consume Math.random.
    // Keep shake repeatable even when a decorative pool changes size.
    this.shakeRandom = options?.random ?? seedStream(0x5348414b);
    this.earlyTitle = new URLSearchParams(window.location.search).get("p4-load") !== "before";
    this.artKits = options?.artKits;
    this.school = options?.school;
    this.onReady = options?.onReady;
    this.onArtStatus = options?.onArtStatus;
    this.requested = options?.requested ?? "balanced";
    const mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: smoothing(this.requested, mobile), alpha: false, powerPreference: "high-performance" });
    canvas.addEventListener("webglcontextlost", this.forgetPictures);
    const gl = this.renderer.getContext();
    const maxBuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    this.device = {
      mobile, dpr: window.devicePixelRatio || 1,
      maxAnisotropy: this.renderer.capabilities.getMaxAnisotropy(),
      maxTextureSize: Math.min(this.renderer.capabilities.maxTextureSize, maxBuffer),
      maxWidth: Math.min(maxBuffer, maxWidth), maxHeight: Math.min(maxBuffer, maxHeight),
    };
    const width = canvas.clientWidth || window.innerWidth || 1;
    const height = canvas.clientHeight || window.innerHeight || 1;
    this.plan = resolveGraphics(this.requested, this.device, width, height);
    this.renderer.setDrawingBufferSize(width, height, this.plan.ratio);
    const high = this.plan.effective === "high";
    this.grad = gradient(high);
    if (options?.stableBuffer) {
      this.surface = {
        landscape: width > height,
        transform: canvas.style.transform,
        turned: false,
        rotation: new THREE.Matrix4().makeRotationZ(Math.PI / 2),
        projection: new THREE.Matrix4(),
        inverse: new THREE.Matrix4(),
      };
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(CAMERA_LENS.fov, 1, CAMERA_LENS.near, CAMERA_LENS.far);
    this.scene.add(this.levelRoot);

    const fill = high
      ? new THREE.HemisphereLight(0xb3d7ff, 0xad8691, 0.86)
      : new THREE.HemisphereLight(0xd7f0ff, 0x8d6a42, 1.15);
    this.scene.add(fill);
    const sun = new THREE.DirectionalLight(high ? 0xfff1d1 : 0xfff6e4, high ? 3.04 : 2.35);
    this.sun = sun;
    sun.name = "sun";
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.plan.shadowSize);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -shadowSpan / 2;
    sun.shadow.camera.right = shadowSpan / 2;
    sun.shadow.camera.top = shadowSpan / 2;
    sun.shadow.camera.bottom = -shadowSpan / 2;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);
    this.grade = courseLight(fill, sun, this.grad, high);
    if (this.earlyTitle) this.releaseShadows = linkTitleShadows(this.renderer, this.scene, this.camera, this.grad);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color("#79c6ef") },
        bottom: { value: new THREE.Color("#e7f4c8") },
        painted: { value: false },
        overValley: { value: false },
        valleyInk: { value: null },
        distant: { value: false },
        mist: { value: new THREE.Color() },
        sunlight: { value: high ? new THREE.Vector3().copy(sunOffset) : new THREE.Vector3(0.62, 0.48, 0.28) },
        uTime: { value: 0 },
      },
      vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bottom; uniform vec3 sunlight; uniform float uTime;
        uniform bool painted, distant;
        uniform vec3 mist;
        ${valleySky}
        void main(){
          vec3 n = normalize(vP);
          float h = n.y * 0.5 + 0.5;
          float gradient = painted ? smoothstep(.29,.74,h) : smoothstep(.02,.78,h);
          vec3 col = mix(bottom, top, gradient);
          if (distant) {
            col = mix(mist, col, smoothstep(-.51, .05, n.y));
          }
          vec3 sunDir = normalize(sunlight);
          float glow = pow(max(dot(n, sunDir), 0.0), 7.0);
          float sun = pow(max(dot(n, sunDir), 0.0), 220.0);
          col += vec3(1.0, 0.9, 0.65) * glow * 0.42;
          col = mix(col, vec3(1.0, 0.98, 0.9), sun);
          if (painted) {
            if (overValley) col = overTheHills(col, glow);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
            return;
          }
          float wisps = ${wisps};
          float band = smoothstep(0.38, 0.62, h) * (1.0 - smoothstep(0.62, 0.96, h));
          float cool = smoothstep(0.35, 0.7, top.b);
          col = mix(col, vec3(1.0, 0.99, 0.97), smoothstep(0.2, 0.72, wisps) * band * 0.62 * cool);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 28, 16), this.skyMat);
    sky.frustumCulled = false;
    // Opaque terrain fills most of the viewport. Let its depth reject sky
    // fragments before running the sky shader.
    sky.renderOrder = 100;
    this.scene.add(sky);

    // The title keeps the actor hidden until the chosen model is ready.
    // Only make the spare geometry if we can actually see it.
    if (!this.earlyTitle || !produced("garden")) this.buildHero();
    this.hero.add(this.fallbackHero);
    canvas.dataset.pipModel = "procedural";
    const actor = new THREE.Group();
    this.hero.add(actor);
    this.pip = mountPip(actor, this.grad, (version, digest) => {
      this.fallbackHero.visible = version === "procedural";
      canvas.dataset.pipModel = version;
      if (digest) canvas.dataset.pipDigest = digest;
      else delete canvas.dataset.pipDigest;
    });
    this.scene.add(this.hero);

    // One texture and one draw. The left tile is the soft contact shadow.
    // The right adds a two-tone ring, readable on both timber and grass.
    const blobTex = document.createElement("canvas");
    blobTex.width = 128;
    blobTex.height = 128;
    const bg = blobTex.getContext("2d");
    if (bg) {
      const grd = bg.createRadialGradient(32, 32, 2, 32, 32, 30);
      grd.addColorStop(0, "rgba(26,39,68,0.48)");
      grd.addColorStop(0.68, "rgba(26,39,68,0.26)");
      grd.addColorStop(1, "rgba(26,39,68,0)");
      bg.fillStyle = grd;
      bg.fillRect(0, 0, 64, 64);
      bg.strokeStyle = "rgba(26,39,68,0.42)";
      bg.lineWidth = 2.5;
      bg.beginPath();
      bg.arc(32, 32, 24, 0, Math.PI * 2);
      bg.stroke();
      bg.drawImage(blobTex, 0, 0, 64, 64, 64, 0, 64, 64);
      bg.beginPath();
      bg.arc(96, 32, 24, 0, Math.PI * 2);
      bg.strokeStyle = "rgba(3, 14, 25, .96)";
      bg.lineWidth = 8;
      bg.stroke();
      bg.strokeStyle = "#fff5c8";
      bg.lineWidth = 3.5;
      bg.stroke();
      // The second row shares both footprint and UV scale with the archive.
      // A soft core pins both soles to the ground. Four short ink marks on
      // the bright ring distinguish the prediction from a fixed target.
      for (const cx of [32, 96]) {
        const soft = bg.createRadialGradient(cx, 96, 1, cx, 96, 31);
        soft.addColorStop(0, "rgba(4,9,25,.78)");
        soft.addColorStop(0.43, "rgba(6,12,36,.57)");
        soft.addColorStop(0.74, "rgba(10,20,48,.23)");
        soft.addColorStop(1, "rgba(12,24,49,0)");
        bg.fillStyle = soft;
        bg.fillRect(cx - 32, 64, 64, 64);
        bg.beginPath();
        bg.arc(cx, 96, 24, 0, Math.PI * 2);
        bg.strokeStyle = cx === 32 ? "rgba(7,15,31,.60)" : "#030813";
        bg.lineWidth = cx === 32 ? 2.4 : 10;
        bg.stroke();
        if (cx === 32) continue;
        bg.strokeStyle = "#fffbd9";
        bg.lineWidth = 4.5;
        bg.stroke();
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2;
          bg.beginPath();
          bg.arc(cx, 96, 24, a - 0.054, a + 0.054);
          bg.strokeStyle = "#051427";
          bg.lineWidth = 6;
          bg.stroke();
        }
      }
    }
    const blobMap = new THREE.CanvasTexture(blobTex);
    blobMap.repeat.set(0.5, 0.5);
    this.blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 16),
      new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.scene.add(this.blob);

    const pgeo = new THREE.SphereGeometry(0.08, 6, 5);
    const limit = Math.min(options?.particleLimit ?? Infinity, density[this.plan.effective].particles);
    for (let i = 0; i < limit; i++) {
      const mesh = new THREE.Mesh(
        pgeo,
        new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 1, depthWrite: false }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, life: 0, vel: new THREE.Vector3(), dust: false, span: 0.45 });
    }
    this.resize();
  }

  private toon(hex: string, emissive?: string) {
    const key = hex + (emissive ?? "");
    let m = this.mats.get(key);
    if (!m) {
      const kind = emissive ? undefined : PAINT[hex.toLowerCase()];
      const map = kind ? paintTex(kind, this.paintCache) : null;
      m = new THREE.MeshToonMaterial({
        color: map ? "#ffffff" : hex,
        vertexColors: kind === "enamel",
        map: map ?? null,
        gradientMap: this.grad,
        emissive: emissive ?? "#000000",
        emissiveIntensity: emissive ? 0.45 : 0,
      });
      this.mats.set(key, m);
    }
    return m;
  }

  private buildHero() {
    const g = this.fallbackHero;
    const fur = "#f6d2b4";
    const cream = "#fff4e8";
    const sweater = "#2a6d84";
    const beanie = "#e15a45";
    const gold = "#e2a31b";
    const ink = new THREE.MeshBasicMaterial({ color: "#1a2744", side: THREE.BackSide });
    const put = (geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, parent: THREE.Object3D = g) => {
      const mesh = new THREE.Mesh(geo, this.toon(color));
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const outline = (mesh: THREE.Mesh, s = 1.04) => {
      const shell = new THREE.Mesh(mesh.geometry, ink);
      shell.position.copy(mesh.position);
      shell.rotation.copy(mesh.rotation);
      shell.scale.copy(mesh.scale).multiplyScalar(s);
      mesh.parent?.add(shell);
    };

    const body = put(new THREE.SphereGeometry(0.2, 22, 16), sweater, 0, -0.08, 0);
    body.scale.set(1.25, 0.85, 1.05);
    body.castShadow = true;
    outline(body);
    const belly = put(new THREE.SphereGeometry(0.11, 12, 10), cream, 0, -0.08, 0.12);
    belly.scale.set(1, 0.7, 0.42);

    const head = put(new THREE.SphereGeometry(0.34, 26, 18), fur, 0, 0.32, 0.02);
    head.castShadow = true;
    outline(head, 1.03);
    const muzzle = put(new THREE.SphereGeometry(0.13, 14, 12), cream, 0, 0.22, 0.24);
    muzzle.scale.set(1.1, 0.68, 0.55);
    const nose = put(new THREE.SphereGeometry(0.04, 8, 6), beanie, 0, 0.26, 0.32);
    nose.scale.set(1.2, 0.72, 0.7);
    put(new THREE.BoxGeometry(0.08, 0.012, 0.01), "#1a2744", 0, 0.2, 0.32);

    const eyeGeo = new THREE.SphereGeometry(0.078, 14, 10);
    const pupilGeo = new THREE.SphereGeometry(0.042, 10, 8);
    const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    for (const side of [-1, 1]) {
      const eye = put(eyeGeo, "#fffaf6", 0.12 * side, 0.36, 0.26);
      eye.scale.set(0.9, 1.12, 0.38);
      const pupil = put(pupilGeo, "#1a2744", 0.01 * side, -0.012, 0.045, eye);
      pupil.scale.set(0.85, 1.15, 0.45);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), glintMat);
      glint.position.set(0.02, 0.022, 0.05);
      eye.add(glint);
      this.parts[side < 0 ? "eyeL" : "eyeR"] = eye;
      const blush = put(new THREE.SphereGeometry(0.048, 8, 6), "#f3a394", 0.22 * side, 0.24, 0.2);
      blush.scale.set(1.15, 0.5, 0.35);
    }

    const earGeo = new THREE.ConeGeometry(0.12, 0.32, 4);
    const innerGeo = new THREE.ConeGeometry(0.06, 0.18, 4);
    for (const side of [-1, 1]) {
      const ear = put(earGeo, fur, 0.22 * side, 0.64, -0.02);
      ear.rotation.z = -0.5 * side;
      outline(ear, 1.05);
      const inner = put(innerGeo, "#f0a090", 0.21 * side, 0.62, 0.02);
      inner.rotation.z = -0.5 * side;
    }

    const cap = put(new THREE.SphereGeometry(0.28, 18, 14), beanie, 0, 0.52, -0.03);
    cap.scale.set(1.02, 0.46, 1);
    outline(cap, 1.035);
    const brim = put(new THREE.TorusGeometry(0.3, 0.032, 8, 22), cream, 0, 0.44, 0);
    brim.rotation.x = Math.PI / 2;
    const pom = put(new THREE.SphereGeometry(0.075, 10, 8), gold, 0, 0.72, -0.02);
    outline(pom, 1.08);

    const wrap = put(new THREE.TorusGeometry(0.17, 0.042, 6, 16), gold, 0, 0.08, 0);
    wrap.rotation.x = Math.PI / 2;
    const scarf = new THREE.Group();
    scarf.position.set(0.14, 0.1, 0.18);
    put(new THREE.BoxGeometry(0.1, 0.36, 0.04), gold, 0, -0.18, 0, scarf);
    put(new THREE.BoxGeometry(0.1, 0.055, 0.042), cream, 0, -0.37, 0, scarf);
    g.add(scarf);
    this.parts.scarf = scarf;
    const scarfBack = new THREE.Group();
    scarfBack.position.set(0, 0.1, -0.1);
    const leftTail = put(new THREE.BoxGeometry(0.09, 0.32, 0.035), gold, -0.11, -0.1, -0.08, scarfBack);
    leftTail.rotation.z = 0.3;
    const rightTail = put(new THREE.BoxGeometry(0.09, 0.3, 0.035), gold, 0.11, -0.08, -0.06, scarfBack);
    rightTail.rotation.z = -0.22;
    g.add(scarfBack);
    this.parts.scarfBack = scarfBack;

    const tail = new THREE.Group();
    tail.position.set(0, -0.12, -0.14);
    const bands = [
      { y: 0.05, z: -0.1, r: 0.1, c: sweater },
      { y: 0.16, z: -0.22, r: 0.08, c: cream },
      { y: 0.26, z: -0.32, r: 0.065, c: sweater },
      { y: 0.34, z: -0.4, r: 0.05, c: gold },
    ];
    for (const band of bands) put(new THREE.SphereGeometry(band.r, 12, 8), band.c, 0, band.y, band.z, tail);
    g.add(tail);
    this.parts.tail = tail;

    const legGeo = new THREE.CapsuleGeometry(0.07, 0.06, 3, 8);
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0.12 * side, -0.16, 0);
      put(legGeo, sweater, 0, -0.08, 0, pivot).castShadow = true;
      const boot = put(new THREE.BoxGeometry(0.16, 0.11, 0.22), "#2c241c", 0, -0.24, 0.04, pivot);
      boot.castShadow = true;
      outline(boot, 1.05);
      put(new THREE.BoxGeometry(0.17, 0.03, 0.23), cream, 0, -0.18, 0.04, pivot);
      g.add(pivot);
      this.parts[side < 0 ? "legL" : "legR"] = pivot;
    }

    const armGeo = new THREE.CapsuleGeometry(0.05, 0.05, 3, 8);
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0.24 * side, -0.02, 0.02);
      put(armGeo, sweater, 0, -0.08, 0, pivot);
      const paw = put(new THREE.SphereGeometry(0.058, 10, 8), fur, 0, -0.16, 0.02, pivot);
      paw.scale.set(1, 0.8, 0.85);
      g.add(pivot);
      this.parts[side < 0 ? "armL" : "armR"] = pivot;
    }
  }

  load(sim: Sim) {
    // Retain the greeting until the real court has submitted a frame. On a
    // parallel driver, link the garden before constructing that court. The
    // first WebGL draw would otherwise wait for the same programs, idle.
    if (this.earlyTitle && this.firstFrame && sim.mode === "title" &&
        sim.level.id === "keep" && !this.garden && produced("garden")) {
      this.openingPending = true;
      this.scene.fog = new THREE.Fog(sim.level.fog, 28, 78);
      this.stopBrushes = takeBrushes(this.grad);
      this.cancelApproach = approachSkykeep(this.grad);
      this.renderer.domElement.dataset.skykeep = "loading";
      this.reframe = true;
      this.garden = titleGarden(this.grad, this.plan.effective === "performance");
      this.scene.add(this.garden.root);
      if (!this.renderer.extensions.has("KHR_parallel_shader_compile")) return;
      this.renderer.compile(this.scene, this.camera);
      this.renderer.getContext().flush();
    }
    this.openingPending = false;
    if (sim.level.id !== "keep") this.cancelApproach?.();
    this.disposeLevel();
    const level = sim.level;
    if (level.id !== "keep") this.cancelApproach = approachAgain(this.grad);
    // World-owned finishes stay resident between visits. Upload any cold
    // or changed maps before building the court, ahead of its first draw.
    if (level.id === "keep") for (const map of this.finishMaps()) this.renderer.initTexture(map);
    const kit = this.artKits?.[level.id];
    const fallback = kit ? new THREE.Group() : null;
    const solidsRoot = fallback ?? this.levelRoot;
    if (fallback) this.levelRoot.add(fallback);
    this.presentation.enter(level.id);
    this.reframe = true;
    this.effectEpoch = -1;
    (this.skyMat.uniforms.top.value as THREE.Color).set(level.skyTop);
    (this.skyMat.uniforms.bottom.value as THREE.Color).set(level.skyBottom);
    const [near, far] = level.castle ? castleHaze(useScenery.getState().haze) : [28, 78];
    this.scene.fog = new THREE.Fog(level.fog, near, far);
    // Keep the alternate title and the garden on the same paint path.
    const arriving = this.firstFrame && (sim.mode === "title" || !!this.garden);
    if (this.earlyTitle && arriving && level.id === "keep") {
      // Compile the illustrated lawn while its images are in flight. A
      // placeholder texture selects the right flags and never gets drawn.
      const grass = () => new THREE.MeshToonMaterial({ map: this.grad, gradientMap: this.grad, vertexColors: true });
      const lawn = grass(), turf = level.castle ? grass() : undefined;
      finishLawn(this.grad, lawn, turf);
      this.titleGrass = turf ? [lawn, turf] : [lawn];
    }
    this.daylight = daylight(this.levelRoot, level, this.skyMat, this.scene.fog, this.plan.effective);
    if ((level.id === "keep" || level.id === "meadow")) {
      this.wind = windField(this.levelRoot, level, this.plan.effective);
    }

    const buckets = new Map<string, THREE.BufferGeometry[]>();
    const push = (key: string, geo: THREE.BufferGeometry) => {
      const list = buckets.get(key) ?? [];
      list.push(geo);
      buckets.set(key, list);
    };

    const critter = addTerrain(this.levelRoot, sim, this.grad,
        arriving ? this.initialPaint : undefined,
        level.id === "meadow" ? meadowGrass(this.grad) : undefined);
    sim.solids.forEach((s, index) => {
      if (!s.move && (level.id === "keep" || level.id === "meadow")) return;
      if (level.id === "keep" && level.castle && index === castleSupport(86)) return; // mountSchool draws the ferry
      const sx = s.max[0] - s.min[0];
      const sy = s.max[1] - s.min[1];
      const sz = s.max[2] - s.min[2];
      const cx = (s.min[0] + s.max[0]) / 2;
      const cz = (s.min[2] + s.max[2]) / 2;
      const brass = level.id === "clouds";
      const pal = brass ? { top: "#e2efff", side: PAL[s.mat].side }
        : s.mat === "brick" ? { top: "#d6dfe4", side: "#594653" } : PAL[s.mat];
      const topH = Math.min(0.22, sy * 0.5);
      const bodyH = Math.max(0.05, sy - topH);
      if (s.move) {
        const side = new THREE.Mesh(tileBox(sx, bodyH, sz), this.toon(pal.side));
        const edge = level.id === "crown" ? 1 : 1.02;
        const top = new THREE.Mesh(tileBox(sx * edge, topH, sz * edge, brass), this.toon(pal.top));
        side.castShadow = true;
        side.receiveShadow = true;
        top.receiveShadow = true;
        side.position.set(cx, s.min[1] + bodyH / 2, cz);
        top.position.set(cx, s.max[1] - topH / 2, cz);
        solidsRoot.add(side, top);
        if (!fallback) this.cover.add(side, top);
        this.movers.push({ index, top, side, baseTop: top.position.clone(), baseSide: side.position.clone() });
        return;
      }
      const body = tileBox(sx, bodyH, sz);
      body.translate(cx, s.min[1] + bodyH / 2, cz);
      const edge = level.id === "crown" ? 1 : 1.012;
      const cap = tileBox(sx * edge, topH, sz * edge, brass);
      cap.translate(cx, s.max[1] - topH / 2, cz);
      push(pal.side, body);
      push(pal.top, cap);
    });

    const flush = (solid: boolean) => {
      for (const [color, geos] of buckets) {
        const merged = mergeGeometries(geos, false);
        geos.forEach((geo) => geo.dispose());
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, this.toon(color));
        mesh.castShadow = mesh.receiveShadow = solid;
        (solid ? solidsRoot : this.levelRoot).add(mesh);
        if (solid && !fallback) this.cover.add(mesh);
      }
      buckets.clear();
    };
    const lattice = latticeGeometry(sim.solids);
    if (lattice) {
      const mesh = new THREE.Mesh(lattice, this.toon("#f3d27a"));
      mesh.name = "climb-lattice";
      mesh.castShadow = mesh.receiveShadow = true;
      this.levelRoot.add(mesh);
      if (!fallback) this.cover.add(mesh);
    }
    flush(true);

    // Overlap courtyard links with the four tablets and their stonework.
    // Flush all base paint before drawing the first courtyard frame.
    const brushes = this.earlyTitle && arriving && level.id === "keep"
      ? this.initialPaint.base : undefined;
    const crownDoor = level.doors.find(door => door.course === "crown");
    if (crownDoor) this.crownGate = addCrownGate(this.levelRoot, sim, crownDoor, this.grad, brushes);
    for (const prop of level.props) {
      if (crownDoor && ((prop.k === "marker" && prop.kind === "crown") ||
        (prop.k === "arch" && prop.x === crownDoor.x && prop.z === crownDoor.z))) continue;
      if (prop.k === "tree" || prop.k === "bush") continue;
      if (level.id === "keep" && ["arch", "fountain", "tower", "post", "marker"].includes(prop.k)) continue;
      if (prop.k === "wisp") {
        const { x, y, z, s = 1 } = prop;
        push("#fffdf8", new THREE.SphereGeometry(0.55 * s, 8, 6)
          .scale(1.2, 0.55, 1).translate(x, y + 0.22 * s, z));
        push("#e7eef8", new THREE.SphereGeometry(0.36 * s, 8, 6)
          .scale(1, 0.6, 1).translate(x + 0.4 * s, y + 0.12 * s, z + 0.08 * s));
        push("#fffdf8", new THREE.SphereGeometry(0.3 * s, 7, 5)
          .scale(1, 0.58, 1).translate(x - 0.34 * s, y + 0.1 * s, z - 0.06 * s));
      } else if (prop.k === "halo") {
        push("#e7c56a", new THREE.TorusGeometry(prop.r, 0.07, 6, 28)
          .rotateX(Math.PI / 2).translate(prop.x, prop.y + 0.05, prop.z));
      } else if (prop.k === "marker" && prop.kind === "jump-cue") {
        // Dashed gold for a held jump, distinct from the continuous long-jump line.
        for (const dx of [-1.3, -0.65, 0, 0.65, 1.3]) {
          push("#543329", new THREE.BoxGeometry(0.56, 0.018, 0.32).translate(prop.x + dx, prop.y, prop.z));
          push("#ffdd62", new THREE.BoxGeometry(0.44, 0.019, 0.19).translate(prop.x + dx, prop.y + 0.003, prop.z));
        }
      } else if (prop.k === "marker" && prop.kind === "wall-cue" && prop.walls) {
        this.addProp(prop);
        // Echo the floor diamond at each recommended contact, alternating
        // between the inner faces of the real paired solids.
        const walls = prop.walls;
        (prop.contactHeights ?? [1.95, 4.45]).forEach((height, i) => {
          const wall = level.solids[walls[i % 2]], side = i % 2 ? -1 : 1;
          const x = side < 0 ? wall.min[0] : wall.max[0];
          const y = prop.y + height;
          const target = (inner: number, outer: number, inset: number) =>
            new THREE.RingGeometry(inner, outer, 4).rotateY(side * Math.PI / 2).translate(x + side * inset, y, prop.z);
          const faces = kit?.status === "emberArt" || kit?.status === "crownArt" ? fallback : null;
          if (faces) {
            for (const [ink, geometry] of [
              ["#543329", target(0.20, 0.76, 0.012)], ["#ffef9c", target(0.31, 0.64, 0.02)],
            ] as const) faces.add(new THREE.Mesh(geometry, this.toon(ink)));
          } else {
            push("#543329", target(0.20, 0.76, 0.012));
            push("#ffef9c", target(0.31, 0.64, 0.02));
          }
        });
      } else if ((level.id === "clouds" || level.id === "ember") && prop.k === "marker" && prop.kind === "stripe" && sim.context.treatment) {
        // Keep the edge readable under the runner's feet and against the white cloud tops.
        push("#184574", new THREE.BoxGeometry(3.2, 0.018, 0.27).translate(prop.x, prop.y, prop.z));
        push("#66edda", new THREE.BoxGeometry(2.95, 0.019, 0.09).translate(prop.x, prop.y + 0.003, prop.z));
      } else this.addProp(prop);
    }
    // Three batches of decoration for all islands, with no extra shadow pass.
    flush(false);
    if (level.id === "keep") {
      if (level.castle) this.valley ??= courierMap(this.grad, "valley");
      this.skykeep = addSkykeep(
        this.levelRoot, sim, this.grad, this.skykeepFinishes, this.plan.filtering, this.renderer.domElement,
        (parts) => this.cover.add(...parts),
        (retired, ...grounds) => {
          shadeSurfaces(this.levelRoot, level, this.plan);
          this.retireOpening(retired, ...grounds);
        },
        brushes, this.school,
      );
      this.cancelApproach = undefined;
      this.levelRoot.getObjectByName("crest-restoration")?.traverse((part) => this.cover.add(part));
      this.levelRoot.getObjectByName("roof-timber")?.traverse((part) => this.cover.add(part));
      this.levelRoot.getObjectByName("basin-fallback")?.traverse((part) => this.cover.add(part));
    }
    // Bind the meadow contact map before camera-cover materials are cloned.
    shadeSurfaces(this.levelRoot, level, this.plan);
    // A fast orbit can put a stair lip in front of Pip before the boom
    // clears it. Include the illustrated terrain as well as the box meshes.
    this.cover.add(...this.levelRoot.children.filter(({ name }) =>
      name.startsWith("orchard-") || name === "skykeep-arches" || name.startsWith("gate-") ||
      name.startsWith("garden-ivy") || name === "garden-inlay" || name === "garden-coping" ||
      name.startsWith("fountain-") ||
      (name.startsWith("terrain-") && name !== "terrain-courtyard" && name !== "terrain-turf"),
    ));
    this.courseMarks = addCourseMarks(this.levelRoot, sim, this.grad);
    if (level.id === "meadow") this.timberGuide = addTimberGuide(this.levelRoot);
    if (level.returnPortal) {
      const portal = new THREE.Group();
      portal.name = "return-portal";
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 28), this.toon("#fff0a0", "#e0aa36"));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(...level.returnPortal.base);
      ring.position.y += 0.065;
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), this.toon("#60d7cb", "#238c89"));
      beacon.position.set(...level.returnPortal.anchor);
      portal.add(ring, beacon);
      portal.visible = sim.found.has(level.returnPortal.requiredCrest);
      this.levelRoot.add(portal);
      this.returnPortal = portal;
    }

    const coinGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.07, 12);
    this.coins = this.coinsMesh(sim.coins.length, coinGeo,
      coinPaint(this.grad));
    this.reds = this.coinsMesh(sim.coins.length, redCoinGeometry(),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.coins.geometry.rotateY(Math.PI / 2);
    this.levelRoot.add(this.coins, this.reds);

    const { geometry: starGeo, material: starMat } = compassCrest(this.grad);
    sim.stars.forEach((s) => {
      const mesh = new THREE.Mesh(starGeo, starMat);
      mesh.castShadow = true;
      mesh.position.set(s.x, s.y, s.z);
      this.levelRoot.add(mesh);
      this.starMeshes.push(mesh);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 6, 14), this.toon("#e2a31b"));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(s.x, s.y - 0.7, s.z);
      this.levelRoot.add(ring);
      this.starRings.push(ring);
    });

    for (const e of sim.enemies) {
      const root = new THREE.Group();
      if (critter) {
        const body = critter.clone();
        body.castShadow = body.receiveShadow = true;
        root.add(body);
        root.position.set(e.x, e.y, e.z);
        this.levelRoot.add(root);
        this.enemyRoots.push(root);
        continue;
      }
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), this.toon("#6f8f3c"));
      body.castShadow = true;
      body.scale.set(1, 0.86, 1);
      const tum = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.toon("#d5e29a"));
      tum.position.set(0, -0.06, 0.18);
      const eyeG = new THREE.SphereGeometry(0.07, 8, 6);
      const pupG = new THREE.SphereGeometry(0.035, 6, 5);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeG, this.toon("#f7f4ee"));
        eye.position.set(0.12 * side, 0.1, 0.28);
        const pup = new THREE.Mesh(pupG, this.toon("#1a2744"));
        pup.position.set(0.12 * side, 0.09, 0.34);
        root.add(eye, pup);
      }
      for (const side of [-1, 1]) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), this.toon("#3d3428"));
        f.position.set(0.16 * side, -0.28, 0.05);
        root.add(f);
      }
      root.add(body, tum);
      root.position.set(e.x, e.y, e.z);
      this.levelRoot.add(root);
      this.enemyRoots.push(root);
    }

    if (level.id === "meadow") {
      this.meadow = terraces(this.levelRoot, level, this.grad, this.plan.effective === "performance",
        mesh => this.cover.add(mesh));
      this.fields = fields(this.levelRoot, level, this.plan.effective === "performance", mesh => this.cover.add(mesh));
    }
    if (level.id === "keep") {
      this.courtFinish = courtFinish(this.levelRoot, sim, this.grad, (...parts) => this.cover.add(...parts));
      this.townWorks = townWorks(this.levelRoot, level, (...parts) => this.cover.add(...parts));
    }
    this.accents = accents(this.levelRoot, this.plan.effective);
    this.people = people(this.levelRoot, level.id, this.grad, person => this.link(person));
    this.medals = mint(this.coins, this.reds, this.starRings);
    this.foliage = sprigs(this.enemyRoots, this.grad);
    this.markers = waymarks(this.levelRoot, sim, this.returnPortal, mesh => this.cover.add(mesh));
    if (kit && fallback) this.loadCourseArt(sim, kit, fallback);
  }

  private loadCourseArt(sim: Sim, kit: CourseArtBinding, fallback: THREE.Group) {
    const { dataset } = this.renderer.domElement;
    const level = sim.level;
    const course = level.id;
    if (course === "keep" || course === "meadow") throw new Error("Unexpected course illustration for " + course);
    this.activeCourseArt = course;
    dataset[kit.status] = "loading";
    this.onArtStatus?.(course, "loading");
    this.courseArt = mountCourseIllustration(kit, level, this.grad, art => {
      if (art.lavaPaint && !this.lavaMat) throw new Error("Illustration needs the course's existing lava surface");
      art.sync(sim, this.presentation.time, !sim.reducedMotion && useScenery.getState().wind);
      if (course === "clouds") {
        this.isleFinish = isleFinish(this.levelRoot, level, this.grad, art.supports,
          (...parts) => this.cover.add(...parts), undefined, this.plan.effective === "performance");
      }
      if (course === "ember") {
        this.forgeFinish = forgeFinish(this.levelRoot, level, this.grad, art.supports,
          (...parts) => this.cover.add(...parts), undefined, this.plan.effective === "performance");
      }
      const finale = sim.context.campaign.finale;
      if (course === "crown" && finale) {
        this.crownFinish = coronation(this.levelRoot, level, this.grad, art.root, art.supports,
          (...parts) => this.cover.add(...parts), finale, this.plan.effective === "performance");
      }
      this.cover.add(...art.supports);
      this.levelRoot.add(art.root);
      this.disposeTree(fallback);
      fallback.removeFromParent();
      this.movers = [];
      if (art.lavaPaint && this.lavaMat) {
        this.forgePaint = this.forgeFinish ? molten(art.lavaPaint) : art.lavaPaint;
        this.lavaMat.fragmentShader = lavaFragment(this.forgePaint);
        this.lavaMat.needsUpdate = true;
      }
      dataset[kit.status] = "illustrated";
      this.onArtStatus?.(course, "illustrated");
    }, error => {
      this.cover.add(...fallback.children);
      dataset[kit.status] = "fallback";
      this.onArtStatus?.(course, "fallback");
      console.error(`${level.name} illustration failed to load`, error);
    });
  }

  private coinsMesh(count: number, geo: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, count));
    mesh.count = count;
    mesh.castShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  }

  private addProp(prop: Prop) {
    if (prop.k === "marker") {
      const { kind, x, y, z } = prop;
      let geo: THREE.BufferGeometry;
      if (kind === "direction") {
        const arrow = new THREE.Shape().moveTo(-0.58, 0.42).lineTo(0.05, 0.3).lineTo(-0.09, 0.12)
          .lineTo(0.5, -0.32).lineTo(0.29, -0.54).lineTo(-0.27, -0.1).lineTo(-0.43, -0.31).closePath();
        geo = new THREE.ShapeGeometry(arrow);
        geo.rotateX(-Math.PI / 2);
      } else if (kind === "wall-cue") {
        geo = new THREE.RingGeometry(0.52, 0.66, 4).rotateX(-Math.PI / 2);
      } else {
        geo = new THREE.BoxGeometry(1.7, 0.018, 0.12);
      }
      const mark = new THREE.Mesh(geo, this.toon(kind === "direction" ? "#f7e8bc" : "#fff2a0"));
      mark.name = `practice-marker-${kind}`;
      mark.position.set(x, y, z);
      this.levelRoot.add(mark);
      if (kind === "stripe") this.cover.add(mark);
    } else if (prop.k === "tree") {
      const s = prop.s ?? 1;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.18 * s, 0.72 * s, 6), this.toon("#7a4e2d"));
      trunk.position.set(prop.x, prop.y + 0.32 * s, prop.z);
      trunk.castShadow = true;
      const low = new THREE.Mesh(new THREE.ConeGeometry(0.78 * s, 0.72 * s, 8), this.toon("#3f9a45"));
      low.position.set(prop.x, prop.y + 0.78 * s, prop.z);
      low.castShadow = true;
      const mid = new THREE.Mesh(new THREE.ConeGeometry(0.58 * s, 0.62 * s, 8), this.toon("#2f7d38"));
      mid.position.set(prop.x, prop.y + 1.18 * s, prop.z);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.36 * s, 0.5 * s, 7), this.toon("#3f9a45"));
      tip.position.set(prop.x, prop.y + 1.52 * s, prop.z);
      this.levelRoot.add(trunk, low, mid, tip);
      this.cover.add(trunk, low, mid, tip);
    } else if (prop.k === "bush") {
      const s = prop.s ?? 1;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.38 * s, 8, 6), this.toon("#3c8f42"));
      b.position.set(prop.x, prop.y + 0.28 * s, prop.z);
      b.scale.y = 0.7;
      b.castShadow = true;
      this.levelRoot.add(b);
      this.cover.add(b);
    } else if (prop.k === "rock") {
      const s = prop.s ?? 0.5;
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), this.toon("#b7ad9c"));
      r.position.set(prop.x, prop.y + s * 0.6, prop.z);
      r.castShadow = true;
      this.levelRoot.add(r);
    } else if (prop.k === "arch") {
      const wood = this.toon("#8d5a30");
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.5, 0.28), wood);
      const postR = postL.clone();
      postL.position.set(prop.x - 1.15, prop.y + 1.25, prop.z);
      postR.position.set(prop.x + 1.15, prop.y + 1.25, prop.z);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 0.36), wood);
      lintel.position.set(prop.x, prop.y + 2.55, prop.z);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 0.08), this.toon(prop.tint));
      banner.position.set(prop.x, prop.y + 2.05, prop.z + 0.1);
      const sign = this.sign(prop.label, prop.tint);
      sign.position.set(prop.x, prop.y + 3.05, prop.z);
      this.levelRoot.add(postL, postR, lintel, banner, sign);
      this.cover.add(postL, postR, lintel, banner, sign);
    } else if (prop.k === "fountain") {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.28, 16), this.toon("#d9d2c3"));
      rim.position.set(prop.x, prop.y + 0.05, prop.z);
      const waterMat = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uTime: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader: `varying vec2 vUv; uniform float uTime;
          void main(){
            float r = distance(vUv, vec2(0.5));
            float ring = sin(r * 48.0 - uTime * 3.0) * 0.5 + 0.5;
            vec3 col = mix(vec3(0.29,0.62,0.82), vec3(0.78,0.93,1.0), ring * smoothstep(0.48, 0.05, r));
            gl_FragColor = vec4(col, 0.92);
          }`,
      });
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.22, 20), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(prop.x, prop.y + 0.2, prop.z);
      water.name = "water";
      water.userData.mat = waterMat;
      this.levelRoot.add(rim, water);
    } else if (prop.k === "tower") {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(prop.r, prop.r * 1.04, prop.h, 12), this.toon("#cfc6b6"));
      stone.position.set(prop.x, prop.y + prop.h / 2, prop.z);
      stone.castShadow = true;
      stone.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(prop.r * 1.25, 2.1, 12), this.toon("#d1544a"));
      cap.position.set(prop.x, prop.y + prop.h + 0.9, prop.z);
      cap.castShadow = true;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), this.toon("#f4efe4"));
      pole.position.set(prop.x, prop.y + prop.h + 2.4, prop.z);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 0.04), this.toon("#e15a45"));
      flag.position.set(0.35, 0.4, 0);
      flag.name = "flag";
      pole.add(flag);
      this.levelRoot.add(stone, cap, pole);
    } else if (prop.k === "post") {
      const scale = prop.x === 0 && prop.z === 16.2 ? 0.58 / 0.96 : 1;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9 * scale, 6), this.toon("#8d5a30"));
      p.position.set(prop.x, prop.y + 0.45 * scale, prop.z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08 * scale, 0.55), this.toon("#e0a15a"));
      cap.position.set(prop.x, prop.y + 0.92 * scale, prop.z);
      this.levelRoot.add(p, cap);
      this.cover.add(p, cap);
    } else if (prop.k === "lava") {
      this.lavaCenterZ = prop.centerZ ?? 0;
      this.lavaMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader: lavaFragment(),
      });
      this.lavaMat.uniforms.furnace = this.furnace;
      this.lavaMat.uniforms.magma = this.moltenPool;
      const lava = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), this.lavaMat);
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(0, 0.08, this.lavaCenterZ);
      this.levelRoot.add(lava);
    }
  }

  private sign(label: string, tint: string) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const g = c.getContext("2d");
    if (!g) return new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.08), this.toon("#f4efe4"));
    g.fillStyle = "#f4efe4";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = tint;
    g.fillRect(0, 0, 256, 10);
    g.fillStyle = "#1a2744";
    g.font = "700 48px Outfit, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 128, 54);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.08), new THREE.MeshBasicMaterial({ map: tex }));
  }

  private followSun(sim: Sim) {
    const focus = sim.mode === "title" && this.pip ? this.hero.position : sim.player.pos;
    const target = this.sun.target.position;
    if (this.plan.stabilize || (produced("lighting"))) placeShadow(target, focus, this.plan.shadowSize);
    else target.set(focus.x, 0, focus.z);
    this.sun.position.copy(target).add(sunOffset);
    this.sun.target.updateMatrixWorld();
  }

  graphicsInfo() {
    const gl = this.renderer.getContext();
    return {
      requested: this.requested, ...this.plan, device: this.device, ratio: this.renderer.getPixelRatio(),
      rampEntries: this.grad.image.width,
      smoothing: gl.getContextAttributes()?.antialias ?? false,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      viewport: contextViewport(gl),
      stableBuffer: Boolean(this.surface),
      shadowCenter: this.sun.target.position.toArray(),
    };
  }

  resize() {
    this.reframe = true;
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || window.innerWidth || 1;
    const h = canvas.clientHeight || window.innerHeight || 1;
    if (this.surface) {
      // Keep the original pixels. Swap the axes in clip space and undo the
      // turn in CSS, so the canvas still covers the exact touch rectangle.
      const turned = this.surface.landscape !== (w > h);
      this.surface.turned = turned;
      canvas.style.transform = turned
        ? `rotate(90deg) scale(${h / w}, ${w / h})`
        : this.surface.transform;
    } else {
      // Keep the chosen materials and context for the whole run. Only the
      // number of pixels changes when resizing or moving between monitors.
      this.device.dpr = window.devicePixelRatio || 1;
      this.plan = resizeGraphics(this.plan, this.device, w, h);
      const { ratio } = this.plan;
      if (ratio !== this.renderer.getPixelRatio() || canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
        this.renderer.setDrawingBufferSize(w, h, ratio);
      }
    }
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  sync(sim: Sim, elapsed: number) {
    if (this.openingPending && (sim.mode !== "title" || this.garden?.shown || !produced("garden")))
      this.load(sim);
    if (this.garden && sim.mode !== "title") {
      this.garden.dispose();
      this.garden = undefined;
    }
    this.windy = useScenery.getState().wind && !sim.reducedMotion;
    this.presentation.step(sim, elapsed, this.windy);
    const { dt, running } = this.presentation;
    const time = sim.reducedMotion ? 0 : this.presentation.time;
    if (this.effectEpoch !== sim.effectEpoch) {
      this.effectEpoch = sim.effectEpoch;
      this.squash = 0;
      this.wasGrounded = false;
      this.clearParticles();
      this.spring?.clear();
      this.tracks?.clear();
      this.glints?.clear();
      this.wind?.advance(0, true);
    }
    const p = sim.player;
    const moving = Math.hypot(p.vel.x, p.vel.z);
    const airborne = !p.grounded;
    if (p.grounded && !this.wasGrounded) this.squash = 1;
    this.wasGrounded = p.grounded;
    this.squash = Math.max(0, this.squash - dt * 7);

    let bob = 0;
    if (this.fallbackHero.visible && p.grounded && moving > 0.4) bob = Math.abs(Math.sin(p.runPhase)) * 0.05;
    const sq = this.squash;
    let sy = 1;
    const courier = this.pip?.production;
    if (courier) {
      // The exported rig owns compression, dives and spins beneath its fixed root.
      this.hero.scale.set(1, 1, 1);
    } else if (p.action === "pound" && !p.grounded) {
      sy = 0.7;
      this.hero.scale.set(1.2, sy, 1.2);
    } else if (sq > 0) {
      sy = 1 - sq * 0.36;
      this.hero.scale.set(1 + sq * 0.28, sy, 1 + sq * 0.28);
    } else this.hero.scale.set(1, 1, 1);
    this.hero.position.set(p.pos.x, p.pos.y + bob - TUNE.halfY * (1 - sy), p.pos.z);
    this.hero.rotation.set(0, p.yaw + Math.PI, 0, this.fallbackHero.visible ? "XYZ" : "YXZ");
    if (!courier) {
      if (p.action === "dive" || p.action === "long" || p.action === "slide") this.hero.rotation.x = 1.15;
      else if (p.action === "back") this.hero.rotation.x = -p.actionT * 9;
      else if (p.action === "triple") this.hero.rotation.y += p.actionT * 12;
      else if (p.action === "pound") this.hero.rotation.x = 0;
    }

    if (this.fallbackHero.visible && !(sim.mode === "title" && this.pip?.pending)) {
      if (!this.fallbackHero.children.length) this.buildHero();
      const swing = p.grounded && moving > 0.5 ? Math.sin(p.runPhase) * 0.8 : airborne ? -0.5 : 0;
      (this.parts.legL as THREE.Group).rotation.x = swing;
      (this.parts.legR as THREE.Group).rotation.x = -swing;
      (this.parts.armL as THREE.Group).rotation.x = -swing * 0.75;
      (this.parts.armR as THREE.Group).rotation.x = swing * 0.75;
      if (p.action === "pound") {
        (this.parts.armL as THREE.Group).rotation.z = 1.1;
        (this.parts.armR as THREE.Group).rotation.z = -1.1;
      } else {
        (this.parts.armL as THREE.Group).rotation.z = 0.15;
        (this.parts.armR as THREE.Group).rotation.z = -0.15;
      }
      this.parts.scarf.rotation.x = Math.sin(time * 6) * 0.25 - 0.15;
      this.parts.scarfBack.rotation.y = Math.sin(time * 4) * 0.08;
      this.parts.tail.rotation.y = Math.sin(time * 5 + (p.grounded ? p.runPhase : 0)) * 0.45;
      const blink = Math.sin(time * 0.65) > 0.97;
      this.parts.eyeL.scale.y = blink ? 0.15 : 1.12;
      this.parts.eyeR.scale.y = blink ? 0.15 : 1.12;
    }
    // The earned-crest salute has its own brief animation over the held scenery.
    const gust = this.wind && this.windy
      ? breezeAt(this.hero.position.x, this.hero.position.z, this.air()) : 0;
    const reward = sim.mode === "crest" ? Math.min(elapsed, 0.05) : dt;
    this.pip?.sync(sim, reward, time, gust, sim.mode === "title" && this.titleStacked());
    // The earned crest hops into Pip's left paw on the salute's own clock.
    const celebrate = produced("salute");
    if (celebrate && sim.mode === "crest") this.catcher ??= crestCatch(this.levelRoot);
    this.catcher?.observe(sim, reward, celebrate,
      this.starMeshes[sim.stars.findIndex(s => s.id === sim.crestId)], this.pip?.paw, produced("turn"));

    const pose = this.pip?.pose;
    if (pose && this.renderer.domElement.dataset.pipPose !== pose) this.renderer.domElement.dataset.pipPose = pose;
    const blobMat = this.blob.material as THREE.MeshBasicMaterial;
    blobMat.map!.offset.x = p.grounded ? 0 : 0.5;
    blobMat.map!.offset.y = produced("grounding") ? 0 : 0.5;
    if (sim.mode === "title") {
      this.blob.visible = false;
      if (this.pip) {
        // Title staging is entirely outside the simulation and chase camera.
        this.hero.position.set(8.85, TUNE.halfY, 20.3);
        this.hero.rotation.set(0, -0.24, 0);
      }
      this.lastLandingY = null;
      if (this.openingPending) {
        this.hero.visible = !this.pip?.pending;
        this.frameCamera(sim, 0);
        this.followSun(sim);
        return;
      }
    } else if (p.grounded) {
      const groundY = p.pos.y - TUNE.halfY;
      this.blob.visible = true;
      this.lastLandingY = groundY;
      this.blob.position.set(p.pos.x, groundY + 0.04, p.pos.z);
      this.blob.scale.setScalar(1);
      blobMat.opacity = 1;
    } else {
      const hit = landingSurface(p.pos, TUNE.halfY, sim.colliders);
      if (hit) {
        this.blob.visible = true;
        this.lastLandingY = hit.y;
        this.blob.position.set(p.pos.x, hit.y + 0.04, p.pos.z);
        this.blob.scale.setScalar(Math.max(0.45, Math.min(1, 1 - hit.drop * 0.065)));
        blobMat.opacity = Math.max(0.45, Math.min(0.95, 0.95 - hit.drop * 0.045));
        if (this.timberGuide && onTimberCatch(this.blob.position)) {
          this.blob.scale.setScalar(1);
          blobMat.opacity = 1;
        }
      } else {
        this.blob.visible = false;
        this.lastLandingY = null;
      }
    }

    if (sim.mode !== "title") {
      const patch = receivingPatch(sim);
      const grass = sim.level.id === "meadow" && this.blob.visible && onTimberCatch(this.blob.position);
      if (sim.snapCam) this.approachTime = -Infinity;
      if (!p.grounded) this.approachTime = patch || grass ? sim.time : -Infinity;
      if (changed("disc") && (grass || patch) && sim.time >= this.approachTime && sim.time - this.approachTime <= 0.12) {
        // Reuse the airborne half of the contact texture through touchdown.
        if (patch) {
          this.blob.visible = true;
          this.lastLandingY = patch.y;
          this.blob.position.set(patch.x, patch.y + 0.04, patch.z);
        } else if (grass && this.lastLandingY !== null) {
          // The flat catch lawn needs very little clearance. At the normal
          // shadow height the ring cuts through a planted sole in Free.
          this.blob.position.y = this.lastLandingY + 0.008;
        }
        blobMat.map!.offset.x = 0.5;
        this.blob.scale.setScalar(1);
        blobMat.opacity = 1;
      }
    } else this.approachTime = -Infinity;

    for (const m of this.movers) {
      const s = sim.solids[m.index];
      m.side.position.set(m.baseSide.x + s.ox, m.baseSide.y + s.oy, m.baseSide.z + s.oz);
      m.top.position.set(m.baseTop.x + s.ox, m.baseTop.y + s.oy, m.baseTop.z + s.oz);
    }
    this.pose(sim);

    this.accents?.observe(sim, dt, elapsed, this.poolRadius);
    const radius = this.contacts(sim, dt);
    for (const part of this.particles) {
      if (dt === 0 || part.life <= 0) continue;
      part.life -= dt;
      part.mesh.position.addScaledVector(part.vel, dt);
      const mat = part.mesh.material as THREE.MeshBasicMaterial;
      if (part.reaction) {
        animateBurst(part, part.reaction, dt, radius);
      } else if (part.dust) {
        part.vel.y -= 1.4 * dt;
        part.vel.x *= Math.max(0, 1 - 3 * dt);
        part.vel.z *= Math.max(0, 1 - 3 * dt);
        const k = part.span > 0 ? Math.max(0, part.life / part.span) : 0;
        part.mesh.scale.setScalar(0.45 + (1 - k) * 2.1);
        mat.opacity = k;
      } else {
        part.vel.y -= 8 * dt;
        part.mesh.scale.setScalar(1);
        mat.opacity = Math.max(0, part.life * 2);
      }
      part.mesh.visible = part.life > 0;
    }

    if (running || this.reframe || sim.snapCam) this.frameCamera(sim, dt);
    this.reframe = false;
    this.timberGuide?.(sim, this.camera, this.renderer.domElement.clientHeight);
    // A hit still has a cue on the fallback model. Never blink Pip out of
    // play, including during loading, camera compression or invulnerability.
    this.fallbackHero.scale.setScalar(p.invuln > 0 && !sim.reducedMotion ? 1 + 0.035 * Math.sin(sim.time * 20) : 1);
    this.hero.visible = !(sim.mode === "title" && this.pip?.pending);
    this.followSun(sim);
  }

  /** One frame behind an ending. The scenery carries on from where play left
   * it, while Pip, the camera, bursts and the simulation hold still. The
   * earlier view holds the scenery too. */
  linger(sim: Sim, elapsed: number) {
    this.windy = useScenery.getState().wind && !sim.reducedMotion;
    this.presentation.step(sim, this.living === undefined ? 0 : elapsed, this.windy);
    this.pose(sim);
  }

  // Place everything that follows the presentation clock. The same clock and
  // simulation always give the same scene.
  private pose(sim: Sim) {
    const time = sim.reducedMotion ? 0 : this.presentation.time;
    // Ring's low banks slide to and fro here. Alive, they roll where they lie.
    this.courseArt?.sync(sim, this.breeze ?? time,
      this.living === undefined && (this.windy || this.breeze !== undefined));

    this.people?.sync(produced("story"), sim, time, Math.atan2(this.camPos.x - this.lastLook.x, this.camPos.z - this.lastLook.z));
    const stamped = !!this.medals && produced("rewards");
    this.medals?.show(stamped, produced("minting"));
    this.meadow?.show(produced("terraces"), produced("timber"), produced("orchard"),
      produced("joinery"), produced("fruit"), produced("hedge"));
    this.markers?.(produced("markers"), sim, time, produced("wayposts"), produced("dial"));
    this.poseCoins(this.coins, sim, false, stamped);
    this.poseCoins(this.reds, sim, true);
    this.skykeep?.sync(sim, time, this.breeze);
    this.crownGate?.(sim);
    this.courseMarks?.(sim.checkpointRank);
    if (this.returnPortal && sim.level.returnPortal) {
      this.returnPortal.visible = sim.found.has(sim.level.returnPortal.requiredCrest);
    }
    sim.stars.forEach((s, i) => {
      const mesh = this.starMeshes[i];
      if (!mesh) return;
      const revealed = !s.requiresMastery || sim.qualifiedFor(s.id) || s.got;
      const active = revealed && !s.got && (s.reds === 0 || sim.reds >= s.reds);
      mesh.visible = active;
      // The dormant red-coin plinths sit at the spawn in all three courses.
      // Hide their hoops until the reward is there so Pip's head stays clear.
      this.starRings[i].visible = revealed && !(this.skykeep && sim.found.has(s.id)) &&
        !(s.reds && !active) && !((stamped || sim.level.id === "meadow") && s.got);
      if (!active) return;
      mesh.position.y = s.y + (sim.reducedMotion ? 0 : Math.sin(time * 2 + i) * 0.12);
      // A reward can glint without turning edge-on during a jump.
      mesh.rotation.y = sim.reducedMotion ? sim.camYaw :
        stamped ? sim.camYaw + 0.51 * Math.sin(time * 1.7 + i) : time * 1.4;
    });
    sim.enemies.forEach((e, i) => {
      const root = this.enemyRoots[i];
      if (!root) return;
      root.position.set(e.x, e.y, e.z);
      root.visible = e.deadT < 0.8;
      const weights = (root.children[0] as THREE.Mesh).morphTargetInfluences;
      if (weights) {
        const step = e.alive ? Math.sin(sim.time * 7 + i) : 0;
        weights[0] = Math.max(0, -step);
        weights[1] = Math.max(0, step);
      }
      const k = e.alive ? 1 : Math.max(0.01, 1 - e.deadT * 2);
      root.scale.set(k, e.alive ? 1 : k * 0.4, k);
      if (e.alive) root.rotation.y = Math.sin(sim.time * e.speed) * 0.4;
    });
    this.foliage?.(produced("critters"), sim, time, produced("moss"));

    this.levelRoot.traverse((obj) => {
      if (obj.name === "water") {
        const base = obj.userData.base as number | undefined;
        if (base === undefined) obj.userData.base = obj.position.y;
        obj.position.y = (obj.userData.base as number) + Math.sin(time * 2) * 0.03;
        const mat = obj.userData.mat as THREE.ShaderMaterial | undefined;
        if (mat) mat.uniforms.uTime.value = time;
      }
      if (obj.name === "flag") obj.rotation.y = Math.sin(time * 2) * 0.4;
    });
    if (this.lavaMat) this.lavaMat.uniforms.uTime.value = time;
    this.skyMat.uniforms.uTime.value = wispTime(time, this.breeze);
  }

  private poseCoins(mesh: THREE.InstancedMesh | null, sim: Sim, red: boolean, stamped = false) {
    if (!mesh) return;
    const milled = !!this.medals && produced("minting");
    let i = 0;
    for (const c of sim.coins) {
      if (Boolean(c.red) !== red) continue;
      if (c.got) {
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.set(0, 0, 0);
      } else {
        const still = sim.reducedMotion;
        this.dummy.position.set(c.x, c.y + (still ? 0 : Math.sin(this.presentation.time * 3 + i) * 0.1), c.z);
        this.dummy.scale.set(1, 1, 1);
        if (stamped) this.dummy.rotation.set(Math.PI / 2,
          sim.camYaw + (still ? 0 : (milled ? 0.42 : 0.68) * Math.sin(this.presentation.time * 2.5 + i)), 0, "YXZ");
        else if (red) this.dummy.rotation.set(-0.12, sim.camYaw + (still ? 0 : 0.28 * Math.sin(this.presentation.time * 2 + i)), 0, "YXZ");
        else this.dummy.rotation.set(Math.PI / 2, still ? sim.camYaw : this.presentation.time * 2.4 + i, 0, "YXZ");
      }
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
      i++;
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
  }

  private clearParticles() {
    for (const part of this.particles) {
      part.life = 0;
      part.mesh.visible = false;
    }
  }

  // One reading for everything the wind moves. It holds its place while the
  // wind is off. The earlier view has none, and resets each shape instead.
  private get breeze() {
    return produced("breeze") ? this.presentation.air : undefined;
  }

  // Everything added on top of the breeze. It has no motion of its own to
  // fall back on, so it needs the breeze's clock.
  private get living() {
    return produced("living") ? this.breeze : undefined;
  }

  private air() {
    return this.breeze ?? (this.windy ? this.presentation.time : 0);
  }

  // The sound of a gust arrives with the gust. With the wind off the course
  // still breathes, since reduced motion is not a request for silence.
  get sceneryTime() {
    return (this.windy ? this.breeze : undefined) ?? this.presentation.time;
  }

  /** Whether somebody from the story can be seen, and so spoken to. */
  standing(who: Who) {
    return this.people?.standing(who) ?? false;
  }

  /** Whether somebody from the story has something new to say. */
  news(who: Who, on: boolean) {
    this.people?.news(who, on);
  }

  /** Every talk Pip has heard to the end. Some change what can be seen. */
  heard(talks: ReadonlySet<string>) {
    this.people?.heard(talks);
  }

  /** Pip says no to somebody from the story. */
  shakeHead() {
    this.pip?.shake();
  }

  /** Shows Pip and somebody in the story side by side. Null goes back to the usual view. */
  face(at: Place["at"] | null) {
    this.talkView?.face(at);
  }

  /** The player has put the camera back behind Pip, so the picture goes there too. */
  resetCamera() {
    this.talkView?.reset();
  }

  get poolRadius() {
    return this.skykeep ? springRadius(this.renderer.domElement.dataset.skykeep) : 0;
  }

  private contacts(sim: Sim, dt: number) {
    const { spring, terrain, glints } = useScenery.getState();
    const water = this.poolRadius;
    const moving = !sim.reducedMotion;
    const { time, random } = this.presentation;
    const preset = this.plan.effective;
    this.wind?.advance(dt, !moving || !terrain);
    if (!moving) this.clearParticles();
    if (!moving || !terrain) this.tracks?.clear();
    if (!glints) this.glints?.clear();
    // Switching to After under an open card catches a crest whose sparkle or
    // burst is already on screen. Take that back and leave every other effect.
    if (this.catcher?.crest) {
      this.glints?.retireCrests();
      retireCrests(this.particles);
    }
    for (const fx of sim.fx) {
      if ("relative" in fx) {
        if (!moving) continue;
        const wet = overWater(fx, water);
        if ((wet ? spring : terrain)) {
          if (wet) {
            this.spring ??= springLight(this.levelRoot, preset);
            this.spring.add(fx, water, time);
          } else if (fx.surface === "grass") {
            this.wind?.disturb(fx.x, fx.y, fx.z, fx.kind === "impact" ? 1 : 0.52);
          } else if (fx.surface === "wood" || fx.surface === "crate" || fx.surface === "sand") {
            this.tracks ??= terrainTracks(this.levelRoot, preset);
            this.tracks.add(fx, sim, time);
          }
          const kind = debris(fx, wet);
          if (kind) burst(this.particles, kind, fx, random);
          continue;
        }
        if (fx.kind === "footstep" || wet) continue;
      } else if (this.catcher?.claims(fx)) {
        continue;
      } else if (glints && (fx.kind === "star" || fx.kind === "coin")) {
        this.glints ??= pickupGlints(this.levelRoot, preset);
        this.glints.add(fx, fx.kind === "star", time);
        continue;
      }
      if (moving) this.spawnFx(fx.kind, fx.x, fx.y, fx.z);
    }
    sim.fx.length = 0;
    return water;
  }

  private spawnFx(kind: string, x: number, y: number, z: number) {
    const dust = kind === "departure" || kind === "impact";
    const color = kind === "stomp" ? 0x6f8f3c : kind === "star" ? 0xffd15c : kind === "coin" ? 0xf0b429 : 0xf4efe4;
    let n = 0;
    const cap = kind === "star" ? 8 : dust ? 8 : 4;
    for (const part of this.particles) {
      if (part.life > 0) continue;
      part.reaction = undefined;
      part.crest = kind === "star";
      part.mesh.rotation.set(0, 0, 0);
      const mat = part.mesh.material as THREE.MeshBasicMaterial;
      if (dust) {
        const ang = this.presentation.random() * Math.PI * 2;
        const spd = 1.1 + this.presentation.random() * 2.4;
        part.dust = true;
        part.life = 0.28 + this.presentation.random() * 0.14;
        part.span = part.life;
        part.mesh.position.set(x + Math.cos(ang) * 0.12, y + 0.04, z + Math.sin(ang) * 0.12);
        part.vel.set(Math.cos(ang) * spd, 0.25 + this.presentation.random() * 0.85, Math.sin(ang) * spd);
        part.mesh.scale.setScalar(0.45);
        mat.color.setHex(this.presentation.random() > 0.45 ? 0xe6d3b0 : 0xb08958);
      } else {
        part.dust = false;
        part.life = 0.45;
        part.span = 0.45;
        part.mesh.position.set(x, y, z);
        part.mesh.scale.setScalar(1);
        part.vel.set((this.presentation.random() - 0.5) * 3, 2 + this.presentation.random() * 3, (this.presentation.random() - 0.5) * 3);
        mat.color.setHex(color);
      }
      mat.opacity = 1;
      part.mesh.visible = true;
      n++;
      if (n >= cap) break;
    }
  }

  private cameraFrustum(): CameraFrustum {
    return {
      fovDeg: CAMERA_LENS.fov,
      aspect: this.camera.aspect,
      near: this.camera.near,
      pad: CHASE_CAMERA.nearPlanePad,
    };
  }

  private titleStacked() {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    return w < 1024 && w <= h;
  }

  private frameCamera(sim: Sim, dt: number) {
    if (sim.mode === "title" && this.camera.fov !== CAMERA_LENS.fov) {
      this.camera.fov = CAMERA_LENS.fov;
      this.camera.updateProjectionMatrix();
    }
    if (sim.mode === "title" && this.pip) {
      const w = this.renderer.domElement.clientWidth || 1;
      const h = this.renderer.domElement.clientHeight || 1;
      const narrow = this.titleStacked();
      // Match both M3 title views, including the tallest pose and cap.
      // Wide portrait tablets share the side-by-side menu with desktops.
      const aspect = this.camera.aspect;
      const distance = narrow
        ? Math.max(h < 650 ? 3.78 : 3.48, 1.34 / aspect)
        : 2.5 / Math.min(1, aspect);
      this.lastLook.copy(this.hero.position);
      this.camera.position.set(this.lastLook.x + distance * Math.sin(0.14), 0.83, this.lastLook.z + distance * Math.cos(0.14));
      this.camera.lookAt(this.lastLook);
      const x = narrow ? 0 : -Math.min(w * 0.25, 294);
      const topOffset = 0.225;
      const y = narrow ? h * (h < 650 ? topOffset : 0.21) : 0;
      const view = this.camera.view;
      if (!view?.enabled || view.fullWidth !== w || view.fullHeight !== h || view.offsetX !== x || view.offsetY !== y) {
        this.camera.setViewOffset(w, h, x, y, w, h);
      }
      return;
    }
    if (this.camera.view?.enabled) this.camera.clearViewOffset();
    if (sim.mode === "title") {
      const ang = sim.time * 0.15;
      const desired = new THREE.Vector3(Math.sin(ang) * 16, 7.2, Math.cos(ang) * 14 + 2);
      this.camPos.lerp(desired, 1 - Math.exp(-1.5 * dt));
      this.lastLook.set(0, 2.2, 2);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.lastLook);
      return;
    }
    const steady = produced("steady");
    const amplitude = this.presentation.running && !(steady && sim.reducedMotion) ? sim.shake : 0;
    const offset = this.impact.offset(sim.time, amplitude, this.shakeRandom, steady);
    const boxes = visualSolidBoxes(sim.solids);
    const original = this.chase.frame(sim, boxes, this.cameraFrustum(), offset, dt);
    const course = this.framing?.frame(sim, original, boxes, dt, changed, steady) ?? original;
    const routed = this.routeView?.frame(sim, course, boxes, dt, produced) ?? course;
    const frame = this.talkView?.frame(sim, routed, boxes, dt, produced("story")) ?? routed;
    sim.snapCam = false;
    if (this.camera.fov !== frame.lens.fovDeg) {
      this.camera.fov = frame.lens.fovDeg;
      this.camera.updateProjectionMatrix();
    }
    this.lastLook.copy(frame.look);
    this.camPos.set(frame.base.x, frame.base.y, frame.base.z);
    this.camera.position.set(frame.shown.x, frame.shown.y, frame.shown.z);
    this.camera.lookAt(this.lastLook);
  }

  landingAnchor() {
    if (!this.blob.visible || this.lastLandingY === null) return null;
    const { x, y, z } = this.blob.position;
    return { point: [x, y, z] satisfies [number, number, number], surfaceY: this.lastLandingY };
  }

  /** Read-only camera/landing inspection derived directly from Three.js matrices. */
  cameraDebug(): CameraDebugState {
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    const ndc: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    const corners = ndc.map(([x, y]) => {
      const v = new THREE.Vector3(x, y, -1).unproject(this.camera);
      return { x: v.x, y: v.y, z: v.z };
    }) as [Vec3, Vec3, Vec3, Vec3];
    const nearRect = nearRectFromCorners(corners);
    const projectedLook = this.lastLook.clone().project(this.camera);
    return {
      eye: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
      base: { x: this.camPos.x, y: this.camPos.y, z: this.camPos.z },
      look: { x: this.lastLook.x, y: this.lastLook.y, z: this.lastLook.z },
      lookNdc: { x: projectedLook.x, y: projectedLook.y, z: projectedLook.z },
      eyeDist: this.camera.position.distanceTo(this.lastLook),
      aspect: this.camera.aspect,
      near: this.camera.near,
      fov: this.camera.fov,
      nearCorners: corners,
      nearRect,
      heroVisible: this.hero.visible,
      landingVisible: this.blob.visible,
      landingY: this.lastLandingY,
    };
  }

  viewBounds(sim: Sim) {
    const boxes = visualSolidBoxes(sim.solids);
    // The hedge and tablet stand in front of other scenery. They are
    // opaque in temporary views, including right up to the lens.
    this.levelRoot.updateMatrixWorld(true);
    for (const mesh of this.levelRoot.children) {
      if (mesh.name !== "orchard-Hedge" && !mesh.name.startsWith("gate-")) continue;
      const box = new THREE.Box3().setFromObject(mesh);
      if (!box.isEmpty()) boxes.push({
        minX: box.min.x, minY: box.min.y, minZ: box.min.z,
        maxX: box.max.x, maxY: box.max.y, maxZ: box.max.z,
      });
    }
    return boxes;
  }

  capture(sim: Sim, camera: THREE.PerspectiveCamera) {
    // Read the submitted buffer synchronously, before WebGL releases it.
    // Only the game canvas is captured. The HUD and Exit stay in the DOM.
    this.render(sim, camera);
    const scene = this.renderer.domElement;
    let frame = scene;
    if (this.surface?.turned) {
      frame = document.createElement("canvas");
      frame.width = scene.height;
      frame.height = scene.width;
      const context = frame.getContext("2d");
      if (!context) return Promise.resolve(null);
      context.translate(scene.height, 0);
      context.rotate(Math.PI / 2);
      context.drawImage(scene, 0, 0);
    }
    return new Promise<Blob | null>(resolve => frame.toBlob(resolve, "image/png"));
  }

  // Link the shaders of somebody who arrives during play. The browser can do
  // it in the background if it has the extension. Three warns when it hasn't.
  private async link(person: THREE.Object3D) {
    const background = this.renderer.extensions.has("KHR_parallel_shader_compile");
    await this.renderer[background ? "compileAsync" : "compile"](person, this.camera, this.scene);
  }

  // Link the court with its actual daylight, cover and surface finishes.
  // A title-only compile misses those programs, even after a long greeting.
  // Use the back buffer once, before the garden clears it in the same frame.
  // Neither the live camera nor the simulation advances for this draw.
  private prepareCourt(sim: Sim) {
    const { base, finish } = this.initialPaint;
    // Link before the slowest illustration decodes. The placeholder grass
    // already selects the illustrated shader. Work on the painted tablets
    // while the driver links, including on a cold network connection.
    if (!this.linkedCourt) {
      this.drawCourtView(sim);
      return;
    }
    const until = performance.now() + 6;
    // Resolve ready programs before queuing large transfers on the same
    // driver. The basin handoff can remove or reorder the programs between
    // frames. Three caches locations per program, so revisit the live list.
    const programs = this.renderer.extensions.has("KHR_parallel_shader_compile") ? this.renderer.info.programs : null;
    let ready = true;
    if (programs) {
      for (const program of programs) {
        if ("isReady" in program && typeof program.isReady === "function" && !program.isReady()) {
          ready = false;
          continue;
        }
        program.getUniforms();
        if (performance.now() >= until) return;
      }
    }
    // The first five exports are independent of the canvas paint queue.
    // Use spare frames to upload them as they arrive. A pending placeholder
    // never enters this set, nor does a map that a late basin will retire.
    let submitted = 0;
    if ((base.length || finish.length) && this.renderer.domElement.dataset.skykeep === "illustrated") {
      const maps = this.finishMaps();
      for (const part of this.levelRoot.children) {
        if ((part.name === "terrain-courtyard" || part.name === "terrain-masonry") &&
            part instanceof THREE.Mesh && part.material.map) maps.add(part.material.map);
      }
      for (const map of maps) {
        if (this.stagedPrints.has(map) || map.version === 0 ||
            ((map.image as { width?: number } | null)?.width ?? 0) <= 1) continue;
        // The tablets use a canvas at its final dimensions even while blank.
        if (!map.name.endsWith("-prints") && !map.name.startsWith("opening-")) continue;
        this.renderer.initTexture(map);
        this.stagedPrints.add(map);
        submitted++;
        break;
      }
    }
    while (base.length || finish.length) {
      (base.length ? base : finish).shift()!();
      if (performance.now() >= until) return;
    }
    if (!this.titleMaps) {
      const maps = this.finishMaps();
      for (const part of this.levelRoot.children) {
        if (part instanceof THREE.Mesh && part.material instanceof THREE.MeshToonMaterial &&
            part.material.map && part.name !== "terrain-sand") maps.add(part.material.map);
      }
      this.titleMaps = [...maps].filter(map => {
        const image = map.image as { width?: number } | null;
        return !this.stagedPrints.has(map) && map.version > 0 && (image?.width ?? 0) > 1;
      });
    }
    // Uploads can return before the GPU does the work. Keep the per-frame
    // cap even when the CPU still has time left in this slice.
    for (let n = submitted; n < 2 && this.titleMaps.length && performance.now() < until; n++) {
      this.renderer.initTexture(this.titleMaps.shift()!);
    }
    if (this.titleMaps.length || performance.now() >= until) return;
    if (!ready) return;
    this.drawCourtView(sim);
  }

  private drawCourtView(sim: Sim) {
    // Look north from behind the spawn. This temporary lens selects the
    // approach's materials without touching chase or camera collision state.
    const lens = this.camera.clone();
    lens.clearViewOffset();
    const { x, y, z } = sim.player.pos;
    lens.position.set(x, y + 2.5, z + 10);
    lens.lookAt(x, y + 1.8, z);
    this.drawCourse(sim, lens, true);
  }

  render(sim: Sim, camera = this.camera) {
    this.grade(sim.level.id, produced("lighting"), produced("grounding"));
    const title = this.earlyTitle && sim.mode === "title" && produced("garden");
    // The greeting and course share a renderer, but have different skies.
    if (title && !this.garden) {
      this.garden = titleGarden(this.grad, this.plan.effective === "performance");
      this.scene.add(this.garden.root);
    }
    if (this.garden) this.garden.root.visible = title;
    if (this.garden && title) {
      if (this.firstFrame && !this.openingPending && this.garden.shown) {
        this.garden.root.visible = false;
        this.prepareCourt(sim);
        this.garden.root.visible = true;
      }
      if (this.scene.fog instanceof THREE.Fog) [this.scene.fog.near, this.scene.fog.far] = [28, 78];
      const { projectionMatrix, projectionMatrixInverse } = camera;
      const top = this.skyMat.uniforms.top.value as THREE.Color;
      const bottom = this.skyMat.uniforms.bottom.value as THREE.Color;
      const canvas = this.renderer.domElement;
      this.garden.update(this.hero.position, canvas.clientWidth, canvas.clientHeight, this.air(), useScenery.getState().horizon,
        this.breeze !== undefined);
      // A comparison swap changes only the scenery. Keep a single live
      // camera, shadow map, hero, input layer and animation clock.
      this.levelRoot.visible = false;
      this.skyMat.uniforms.painted.value = true;
      this.skyMat.uniforms.distant.value = false;
      this.skyMat.uniforms.overValley.value = false;
      this.skyMat.uniforms.valleyInk.value = null;
      this.skyMat.uniforms.top.value = this.greetingTop;
      this.skyMat.uniforms.bottom.value = this.greetingBottom;
      try {
        if (this.surface?.turned) {
          const { rotation, projection, inverse } = this.surface;
          camera.projectionMatrix = projection.multiplyMatrices(rotation, projectionMatrix);
          camera.projectionMatrixInverse = inverse.copy(projection).invert();
        }
        this.renderer.render(this.scene, camera);
        if (this.firstFrame && !this.garden.shown && this.pip?.pending) {
          this.titleCourier = linkCourier(this.renderer, camera, this.scene, this.grad);
        }
        this.garden.shown = true;
      } finally {
        this.levelRoot.visible = true;
        this.skyMat.uniforms.top.value = top;
        this.skyMat.uniforms.bottom.value = bottom;
        camera.projectionMatrix = projectionMatrix;
        camera.projectionMatrixInverse = projectionMatrixInverse;
      }
      return;
    }
    this.drawCourse(sim, camera);
  }

  private drawCourse(sim: Sim, camera: THREE.PerspectiveCamera, opening = false) {
    const options = useScenery.getState();
    const showHills = options.horizon;
    const painted = showHills && produced("distance");
    const valley = painted && sim.level.castle && produced("village") &&
      this.valley && this.valley.image.width > 1 ? this.valley : null;
    this.skyMat.uniforms.overValley.value = !!valley;
    this.skyMat.uniforms.valleyInk.value = valley;
    // A link-only visit does not draw the horizon. Avoid constructing a
    // disposable second mountain range while the distant painting decodes.
    const linkingValley = opening && !this.linkedCourt && this.valley && produced("village");
    const layered = painted && !valley && !linkingValley;
    if (layered && !this.panorama) {
      this.panorama = skyline(sim.level.id, this.plan.effective === "high", this.plan.effective === "performance", sim.level.castle);
      this.levelRoot.add(this.panorama.group);
    }
    if (this.panorama) {
      this.panorama.group.visible = layered;
      this.panorama.local(layered && (sim.level.id === "keep" ? produced("village") :
        sim.level.id === "meadow" ? produced("orchardRows") :
        sim.level.id === "clouds" ? produced("observatory") :
        sim.level.id === "ember" ? produced("badlands") : produced("spireBanks")));
      if (layered) this.panorama.drift(this.air(), produced("quality"), this.breeze !== undefined,
        this.living !== undefined);
    }
    this.skyMat.uniforms.distant.value = painted;
    if (valley) this.skyMat.uniforms.mist.value.set(0x92c4d6);
    else if (layered) this.skyMat.uniforms.mist.value.set(this.panorama!.mist);
    this.skyMat.uniforms.painted.value = showHills;
    if (showHills && !painted && !this.horizon) {
      this.horizon = landscape(sim.level.id, this.plan.effective === "high");
      this.levelRoot.add(this.horizon);
    }
    if (this.horizon) this.horizon.visible = showHills && !painted;
    const { projectionMatrix, projectionMatrixInverse } = camera;
    try {
      // Swap maps before cover variants borrow them for this frame.
      if (!this.firstFrame && this.initialPaint.finish.length) {
        const until = performance.now() + 4;
        const queue = this.initialPaint.finish;
        do { queue.shift()!(); } while (queue.length && (!produced("garden") || performance.now() < until));
      }
      this.skykeep?.faceCamera(camera.position.z, camera);
      // The earlier view tells moving air from a rest pose by null. Held air
      // keeps its reading, except at zero, where the Crown flags hang flat.
      const moving = this.breeze ?? (this.windy ? this.presentation.time : null);
      if (this.forgeFinish) {
        this.furnace.value = produced("lava");
        this.moltenPool.value = produced("magma");
        this.forgeFinish.show(produced("masonry"), produced("kilns"), produced("vault"), painted,
          produced("kilnwork"), this.moltenPool.value, produced("hearth"), produced("badlands"), produced("mill"),
          moving, this.living !== undefined);
      }
      this.isleFinish?.show(produced("cloudstone"), produced("brass"), produced("shuttle"), produced("wisps"),
        this.air(),
        produced("vaults"), produced("gondola"), produced("dial"), produced("vapor"), this.living);
      this.crownFinish?.(produced("royal"), produced("carriages"), produced("sunwing"), produced("pennants"),
        sim.durableFound, this.breeze === 0 ? null : moving, painted, this.windy, this.living);
      this.courtFinish?.(camera.position.z, this.presentation.time, sim.durableFound,
        produced("court"), produced("banners"), produced("restoration"),
        produced("fountain") && this.renderer.domElement.dataset.skykeep === "illustrated",
        options.wind && !sim.reducedMotion, options.spring && !sim.reducedMotion,
        produced("springWater"), produced("westWalk"), this.breeze);
      this.townWorks?.(produced("keepHall"), produced("training"), produced("porticos"), produced("westWalk"));
      const catchPoint = this.timberGuide && this.lastLandingY !== null && onTimberCatch(this.blob.position)
        ? this.blob.position : undefined;
      const followPlayer = opening || (sim.mode !== "title" && camera === this.camera);
      this.cover.update(camera, followPlayer ? sim.player.pos : null,
        catchPoint, produced("gateView"), this.timberGuide && produced("palmRest") ?
          timberLip(this.lip, sim.player, camera.position) : undefined);
      this.fields?.(produced("banks"), produced("fruit"), produced("hedge"));
      const lawns = this.firstFrame ? this.titleGrass : undefined;
      this.daylight?.(options, this.presentation.time, sim.reducedMotion, camera, this.starMeshes, lawns, produced("sward"),
        this.breeze, this.living !== undefined);
      if (lawns && !this.releaseIllustration && this.renderer.domElement.dataset.skykeep !== "illustrated") {
        this.releaseIllustration = linkIllustration(this.renderer, camera, this.scene, lawns, this.grad);
      }
      const { time } = this.presentation;
      this.wind?.show(options, time, sim.reducedMotion, this.breeze, this.living !== undefined);
      this.forgeFinish?.burn(this.living);
      const animals = options.wildlife && !sim.reducedMotion;
      const leaves = options.wind && !sim.reducedMotion;
      if (this.wind && (animals || leaves)) {
        this.visitors ??= wildlife(this.levelRoot, sim.level, this.plan.effective);
      }
      const court = this.skykeep?.restored();
      this.visitors?.(time, animals, leaves, court && court.count >= 2 ? court.beds : 0,
        sim.player.pos, camera.position, this.air());
      const flecks = leaves && this.living !== undefined;
      if (flecks) this.flecks ??= airborne(this.levelRoot, sim.level, this.plan.effective);
      this.flecks?.(this.air(), flecks, sim.player.pos, camera.position);
      if (this.skykeep && (options.spring || options.reflections)) {
        this.spring ??= springLight(this.levelRoot, this.plan.effective);
      }
      this.spring?.show(time, springRadius(this.renderer.domElement.dataset.skykeep), options.spring,
        options.reflections, sim.reducedMotion);
      this.tracks?.show(time);
      this.glints?.show(sim.player.pos, camera, time, sim.reducedMotion);
      this.accents?.show(camera, options, produced);
      const hot = this.lavaMat && this.plan.effective === "high" && options.heat && !sim.reducedMotion &&
        this.renderer.domElement.dataset.emberArt !== "loading";
      if (hot) this.shimmer ??= heat(this.levelRoot, sim.level, this.forgePaint, this.lavaCenterZ, this.furnace, this.moltenPool);
      this.shimmer?.(time, !!hot);
      // Issue the shader links as a batch before the first draw waits on
      // uniforms. Include the actual cover variants used in this frame.
      if (this.firstFrame) {
        if (!opening || !this.linkedCourt) {
          this.renderer.compile(this.scene, camera);
          this.renderer.getContext().flush();
          if (opening) {
            this.linkedCourt = true;
            return;
          }
        }
        for (const paint of this.initialPaint.base) paint();
        this.initialPaint.base.length = 0;
        // Resolve each program's uniform and attribute locations together,
        // before any texture uploads or shadow draws. Resolving one between
        // draws forces the driver to wait for unrelated work in the queue.
        if (!opening && this.earlyTitle && sim.level.id === "keep" && (sim.mode === "title" || lawns)) {
          for (const program of this.renderer.info.programs ?? []) program.getUniforms();
        }
        this.titleMaps = undefined;
        this.stagedPrints.clear();
      }
      if (this.surface?.turned) {
        const { rotation, projection, inverse } = this.surface;
        camera.projectionMatrix = projection.multiplyMatrices(rotation, projectionMatrix);
        camera.projectionMatrixInverse = inverse.copy(projection).invert();
      }
      this.renderer.render(this.scene, camera);
      if (this.firstFrame) {
        this.firstFrame = false;
        this.onReady?.();
      }
      if (this.releaseShadows && !this.pip?.pending && this.renderer.domElement.dataset.skykeep !== "loading") {
        this.releaseTitle();
      }
    } finally {
      camera.projectionMatrix = projectionMatrix;
      camera.projectionMatrixInverse = projectionMatrixInverse;
      this.cover.restore();
    }
  }

  private releaseTitle() {
    this.titleCourier?.dispose();
    this.titleCourier = undefined;
    for (const lawn of this.titleGrass ?? []) lawn.dispose();
    this.titleGrass = undefined;
    this.releaseIllustration?.();
    this.releaseIllustration = undefined;
    this.releaseShadows?.();
    this.releaseShadows = undefined;
  }

  /** Last submitted frame. Three resets these counters on the next render. */
  renderCounts(): RenderCounts {
    const { render, memory } = this.renderer.info;
    return {
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
      programs: this.renderer.info.programs?.length,
    };
  }

  // A graphics card that restarts wipes the canvases it holds.
  private readonly forgetPictures = () => {
    this.titleMaps = undefined;
    this.stagedPrints.clear();
    this.linkedCourt = false;
    forgetPaintings(this.grad);
    this.skyMat.uniforms.valleyInk.value = null;
    this.valley?.dispose();
    this.valley = undefined;
    this.skykeepFinishes.clear();
    this.courtTiles.clear();
  };

  // Only a completed, illustrated Keep lends its terrain maps to the next
  // visit. One slot per floor or wall finish, with the same sampler plan
  // for the life of this World. No interim wash, contact mask or course art.
  private holdCourtTiles() {
    const stale = new Set(this.courtTiles.values());
    this.courtTiles.clear();
    for (const layer of this.levelRoot.children) {
      if (!layer.name.startsWith("terrain-") || !(layer instanceof THREE.Mesh)) continue;
      const { map } = layer.material as THREE.MeshToonMaterial;
      if (!map) continue;
      this.courtTiles.set(layer.name, map);
      stale.delete(map);
    }
    for (const tile of stale) tile.dispose();
  }

  private reuseCourtTiles() {
    if (!this.courtTiles.size) return;
    const replaced = new Set<THREE.Texture>();
    const bind = (layer: THREE.Object3D, role: string) => {
      const prior = this.courtTiles.get(role);
      if (!prior || !(layer instanceof THREE.Mesh)) return;
      const surface = layer.material as THREE.MeshToonMaterial;
      const fresh = surface.map;
      // A lost painting context replaces the source, even at equal dimensions.
      if (fresh && fresh !== prior && fresh.image === prior.image) {
        surface.map = prior;
        replaced.add(fresh);
      }
    };
    for (const layer of this.levelRoot.children) bind(layer, layer.name);
    const path = this.levelRoot.getObjectByName("meadow-paving");
    if (path) bind(path, "terrain-masonry");
    for (const tile of replaced) tile.dispose();
  }

  private finishMaps() {
    const maps = new Set<THREE.Texture>();
    if (this.valley) maps.add(this.valley);
    for (const finish of this.skykeepFinishes.values()) {
      if ("map" in finish && finish.map instanceof THREE.Texture) maps.add(finish.map);
    }
    return maps;
  }

  private sharedResources() {
    const retained = new Set<Disposable>([
      this.grad, ...this.mats.values(), ...this.paintCache.values(), ...this.held.materials(),
      ...this.courtTiles.values(),
    ]);
    for (const mat of this.skykeepFinishes.values()) {
      retained.add(mat);
      if ("map" in mat && mat.map instanceof THREE.Texture) retained.add(mat.map);
    }
    return retained;
  }

  // A ring return may render the temporary basin before its replacement
  // arrives. Release those uploads and camera materials at the handoff,
  // just as for the course art. Failed loads keep the full fallback.
  private retireOpening(layers: readonly THREE.Object3D[], ...grounds: THREE.MeshToonMaterial[]) {
    this.reuseCourtTiles();
    this.held.hold(this.renderer, this.levelRoot);
    // The new lawn shader reuses the same material ID to keep draw order.
    // Release an earlier fallback compile, leaving the new map intact.
    for (const ground of grounds) if (this.renderer.properties.has(ground)) ground.dispose();
    this.cover.remove(layers);
    for (const layer of layers) {
      layer.removeFromParent();
      // The inlay and ripples are the sole users of their painted finishes.
      if (layer instanceof THREE.Mesh) {
        for (const [key, material] of this.skykeepFinishes) {
          if (material === layer.material) this.skykeepFinishes.delete(key);
        }
      }
      this.disposeTree(layer);
    }
  }

  private disposeTree(root: THREE.Object3D) {
    const retained = this.sharedResources();
    const resources: Disposable[] = [];
    root.traverse((object) => {
      if (object instanceof THREE.InstancedMesh) resources.push(object);
      if (object instanceof THREE.DirectionalLight) resources.push(object.shadow);
      if (!(object instanceof THREE.Mesh)) return;
      resources.push(object.geometry);
      const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (retained.has(material)) continue;
        resources.push(material);
        if ("map" in material && material.map instanceof THREE.Texture) resources.push(material.map);
        if (material instanceof THREE.MeshToonMaterial && material.aoMap) resources.push(material.aoMap);
      }
    });
    disposeOwned(resources, retained);
  }

  private disposeLevel() {
    if (this.skykeep && !this.disposed) this.held.hold(this.renderer, this.levelRoot);
    this.daylight = undefined;
    this.wind = undefined;
    this.visitors = undefined;
    this.flecks = undefined;
    this.spring = undefined;
    this.tracks = undefined;
    this.glints = undefined;
    this.accents = undefined;
    this.people?.dispose();
    this.people = undefined;
    this.catcher?.clear();
    this.catcher = undefined;
    this.shimmer = undefined;
    this.meadow?.dispose();
    this.meadow = undefined;
    this.courtFinish = undefined;
    this.townWorks = undefined;
    this.fields = undefined;
    this.isleFinish?.dispose();
    this.isleFinish = undefined;
    this.furnace.value = false;
    this.moltenPool.value = false;
    this.crownFinish = undefined;
    this.forgeFinish?.dispose();
    this.forgeFinish = undefined;
    this.medals?.dispose();
    this.medals = undefined;
    this.foliage = undefined;
    this.markers = undefined;
    this.horizon = undefined;
    this.panorama = undefined;
    this.titleMaps = undefined;
    this.stagedPrints.clear();
    this.initialPaint.base.length = this.initialPaint.finish.length = 0;
    this.cover.clear();
    if (this.skykeep && !this.disposed && this.skykeepFinishes.size && this.renderer.domElement.dataset.skykeep === "illustrated") {
      this.holdCourtTiles();
    }
    this.skykeep?.dispose();
    this.crownGate = undefined;
    this.courseArt?.dispose();
    this.courseArt = undefined;
    if (this.activeCourseArt) {
      this.onArtStatus?.(this.activeCourseArt, null);
      this.activeCourseArt = undefined;
    }
    delete this.renderer.domElement.dataset.ringArt;
    delete this.renderer.domElement.dataset.emberArt;
    delete this.renderer.domElement.dataset.crownArt;
    this.disposeTree(this.levelRoot);
    this.lavaMat = null;
    this.forgePaint = undefined;
    this.lavaCenterZ = 0;
    this.levelRoot.clear();
    this.movers = [];
    this.starMeshes = [];
    this.starRings = [];
    this.returnPortal = null;
    this.skykeep = undefined;
    this.courseMarks = undefined;
    this.timberGuide = undefined;
    this.enemyRoots = [];
    this.coins = null;
    this.reds = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.releaseTitle();
    this.pip?.dispose();
    this.garden?.dispose();
    this.stopBrushes?.();
    this.cancelApproach?.();
    if (this.openingPending) delete this.renderer.domElement.dataset.skykeep;
    this.disposeLevel();
    this.disposeTree(this.scene);
    this.valley?.dispose();
    disposeOwned(this.sharedResources());
    this.skykeepFinishes.clear();
    this.courtTiles.clear();
    this.mats.clear();
    this.paintCache.clear();
    this.hero.clear();
    this.parts = {};
    this.particles = [];
    this.scene.clear();
    this.held.release(this.renderer);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.forgetPictures);
    // React can immediately mount a new renderer on the same canvas. Restore
    // pixel-store defaults before Three initializes its 3D placeholder textures.
    if (this.surface) this.renderer.domElement.style.transform = this.surface.transform;
    this.renderer.resetState();
    this.renderer.dispose();
  }
}
