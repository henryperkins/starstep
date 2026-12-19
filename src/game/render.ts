import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView } from "@/game/camera-visibility";
import { CameraCover } from "@/game/camera-cover";
import { landscape } from "@/game/art/horizon";
import { daylight } from "@/game/art/daylight";
import { windField } from "@/game/art/wind";
import { wildlife } from "@/game/art/wildlife";
import { springLight, springRadius } from "@/game/art/spring-light";
import { terrainTracks, debris } from "@/game/art/tracks";
import { animateBurst, burst, type Particle } from "@/game/art/surface-bursts";
import { pickupGlints } from "@/game/art/glints";
import { heat, lavaFragment } from "@/game/art/heat";
import { latticeGeometry } from "@/game/art/climb-lattice";
import { mountCourseIllustration, type CourseArtBinding } from "@/game/art/course-illustration";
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
import { disposeOwned, type Disposable } from "@/game/resources";
import { projectRestoreSeals } from "@/game/course-rules";
import { mountPip } from "./art/pip";
import { addSkykeep } from "./art/skykeep";
import { meadowGrass } from "./art/skykeep-opening";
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

const originalRamp = [62, 62, 108, 148, 196, 228, 255, 255];
const detailedRamp = [34, 34, 42, 54, 67, 84, 104, 126, 150, 174, 196, 214, 230, 244, 252, 255];
function gradient(detailed: boolean) {
  const stops = detailed ? detailedRamp : originalRamp;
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

function starGeometry() {
  const outer = 0.48;
  const inner = 0.2;
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const depth = 0.16;
  const positions: number[] = [];
  const push = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };
  for (let i = 0; i < 10; i++) {
    const n = (i + 1) % 10;
    push(0, 0, depth / 2, pts[i][0], pts[i][1], depth / 2, pts[n][0], pts[n][1], depth / 2);
    push(0, 0, -depth / 2, pts[n][0], pts[n][1], -depth / 2, pts[i][0], pts[i][1], -depth / 2);
    push(pts[i][0], pts[i][1], depth / 2, pts[i][0], pts[i][1], -depth / 2, pts[n][0], pts[n][1], -depth / 2);
    push(pts[i][0], pts[i][1], depth / 2, pts[n][0], pts[n][1], -depth / 2, pts[n][0], pts[n][1], depth / 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

type Mover = { index: number; top: THREE.Mesh; side: THREE.Mesh; baseTop: THREE.Vector3; baseSide: THREE.Vector3 };

export type RenderCounts = {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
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
  random?: () => number;
  particleLimit?: number;
  art?: "stage7" | "graybox";
  studyPip?: boolean;
  stableBuffer?: boolean;
  requested?: Preset;
  artKits?: Readonly<Partial<Record<CourseId, CourseArtBinding>>>;
  onArtStatus?: (course: "clouds" | "ember", status: "loading" | "illustrated" | "fallback" | null) => void;
};

export class World {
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
  private readonly artEnabled: boolean;
  private readonly pip?: ReturnType<typeof mountPip>;
  private readonly skykeepFinishes = new Map<string, THREE.Material>();
  private skykeep?: ReturnType<typeof addSkykeep>;
  private readonly artKits: WorldOptions["artKits"];
  private readonly onArtStatus: WorldOptions["onArtStatus"];
  private activeCourseArt?: "clouds" | "ember";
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
  private restoration: {
    tiles: { face: THREE.Mesh; outline: THREE.Mesh }[];
    beacon: THREE.Mesh;
    finishes: Record<"inactive" | "pending" | "lit", THREE.MeshToonMaterial>;
  } | null = null;
  private enemyRoots: THREE.Group[] = [];
  private movers: Mover[] = [];
  private camPos = new THREE.Vector3(0, 4, 12);
  private particles: Particle[] = [];
  private skyMat: THREE.ShaderMaterial;
  private horizon?: THREE.Mesh;
  private daylight?: ReturnType<typeof daylight>;
  private wind?: ReturnType<typeof windField>;
  private visitors?: ReturnType<typeof wildlife>;
  private spring?: ReturnType<typeof springLight>;
  private tracks?: ReturnType<typeof terrainTracks>;
  private glints?: ReturnType<typeof pickupGlints>;
  private shimmer?: ReturnType<typeof heat>;
  private lavaMat: THREE.ShaderMaterial | null = null;
  private forgePaint?: string;
  private lavaCenterZ = 0;
  private blob: THREE.Mesh;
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
  private readonly cover = new CameraCover();
  private lastLook = new THREE.Vector3(0, 2.2, 2);
  private lastLandingY: number | null = null;
  private readonly shakeRandom: () => number;
  private readonly presentation = new PresentationClock();
  private effectEpoch = -1;
  private reframe = true;

  constructor(canvas: HTMLCanvasElement, options?: WorldOptions) {
    // Three's object IDs and the audio buffers also consume Math.random.
    // Keep shake repeatable even when a decorative pool changes size.
    this.shakeRandom = options?.random ?? seedStream(0x5348414b);
    this.artEnabled = (options?.art ?? new URLSearchParams(window.location.search).get("art")) !== "graybox";
    this.artKits = options?.artKits;
    this.onArtStatus = options?.onArtStatus;
    this.requested = options?.requested ?? "balanced";
    const mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: smoothing(this.requested, mobile), alpha: false, powerPreference: "high-performance" });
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

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color("#79c6ef") },
        bottom: { value: new THREE.Color("#e7f4c8") },
        painted: { value: false },
        sunlight: { value: high ? new THREE.Vector3().copy(sunOffset) : new THREE.Vector3(0.62, 0.48, 0.28) },
        uTime: { value: 0 },
      },
      vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bottom; uniform vec3 sunlight; uniform float uTime;
        uniform bool painted;
        void main(){
          vec3 n = normalize(vP);
          float h = n.y * 0.5 + 0.5;
          float gradient = painted ? smoothstep(.29,.74,h) : smoothstep(.02,.78,h);
          vec3 col = mix(bottom, top, gradient);
          vec3 sunDir = normalize(sunlight);
          float glow = pow(max(dot(n, sunDir), 0.0), 7.0);
          float sun = pow(max(dot(n, sunDir), 0.0), 220.0);
          col += vec3(1.0, 0.9, 0.65) * glow * 0.42;
          col = mix(col, vec3(1.0, 0.98, 0.9), sun);
          if (painted) {
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
            return;
          }
          float wisps = sin(n.x * 9.0 + uTime * 0.04) * sin(n.z * 7.0 + n.y * 3.0 + uTime * 0.03);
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

    this.buildHero();
    this.hero.add(this.fallbackHero);
    canvas.dataset.pipModel = "procedural";
    if (this.artEnabled || options?.studyPip) {
      const craft = new THREE.Group();
      this.hero.add(craft);
      this.pip = mountPip(craft, this.grad, (digest) => {
        this.fallbackHero.visible = false;
        canvas.dataset.pipModel = "craft";
        if (digest) canvas.dataset.pipDigest = digest;
      });
    }
    this.scene.add(this.hero);

    // One texture and one draw. The left tile is the soft contact shadow.
    // The right adds a two-tone ring, readable on both timber and grass.
    const blobTex = document.createElement("canvas");
    blobTex.width = 128;
    blobTex.height = 64;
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
    }
    const blobMap = new THREE.CanvasTexture(blobTex);
    blobMap.repeat.x = 0.5;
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
    this.disposeLevel();
    const level = sim.level;
    const kit = this.artEnabled ? this.artKits?.[level.id] : undefined;
    const fallback = kit ? new THREE.Group() : null;
    const solidsRoot = fallback ?? this.levelRoot;
    if (fallback) this.levelRoot.add(fallback);
    this.presentation.enter(level.id);
    this.reframe = true;
    this.effectEpoch = -1;
    (this.skyMat.uniforms.top.value as THREE.Color).set(level.skyTop);
    (this.skyMat.uniforms.bottom.value as THREE.Color).set(level.skyBottom);
    this.scene.fog = new THREE.Fog(level.fog, 28, 78);
    if (this.artEnabled) this.daylight = daylight(this.levelRoot, level, this.skyMat, this.scene.fog, this.plan.effective);
    if (this.artEnabled && (level.id === "keep" || level.id === "meadow")) {
      this.wind = windField(this.levelRoot, level, this.plan.effective);
    }

    const buckets = new Map<string, THREE.BufferGeometry[]>();
    const push = (key: string, geo: THREE.BufferGeometry) => {
      const list = buckets.get(key) ?? [];
      list.push(geo);
      buckets.set(key, list);
    };

    const critter = this.artEnabled
      ? addTerrain(this.levelRoot, sim, this.grad,
        this.firstFrame && sim.mode === "title" ? this.initialPaint : undefined,
        level.id === "meadow" ? meadowGrass(this.grad) : undefined)
      : null;
    sim.solids.forEach((s, index) => {
      if (this.artEnabled && !s.move && (level.id === "keep" || level.id === "meadow")) return;
      const sx = s.max[0] - s.min[0];
      const sy = s.max[1] - s.min[1];
      const sz = s.max[2] - s.min[2];
      const cx = (s.min[0] + s.max[0]) / 2;
      const cz = (s.min[2] + s.max[2]) / 2;
      const brass = this.artEnabled && level.id === "clouds";
      const pal = brass ? { top: "#e2efff", side: PAL[s.mat].side }
        : this.artEnabled && s.mat === "brick" ? { top: "#d6dfe4", side: "#594653" } : PAL[s.mat];
      const topH = Math.min(0.22, sy * 0.5);
      const bodyH = Math.max(0.05, sy - topH);
      if (s.move) {
        const side = new THREE.Mesh(tileBox(sx, bodyH, sz), this.toon(pal.side));
        const top = new THREE.Mesh(tileBox(sx * 1.02, topH, sz * 1.02, brass), this.toon(pal.top));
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
      const cap = tileBox(sx * 1.012, topH, sz * 1.012, brass);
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

    for (const prop of level.props) {
      if (this.artEnabled) {
        if (prop.k === "tree" || prop.k === "bush") continue;
        if (level.id === "keep" && ["arch", "fountain", "tower", "post", "marker"].includes(prop.k)) continue;
      }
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
        // Echo the floor diamond on the recommended first and second contacts.
        // These guides use the inner faces of the real paired solids.
        prop.walls.forEach((index, i) => {
          const wall = level.solids[index], side = i ? -1 : 1;
          const x = i ? wall.min[0] : wall.max[0];
          const y = prop.y + (i ? 4.45 : 1.95);
          const target = (inner: number, outer: number, inset: number) =>
            new THREE.RingGeometry(inner, outer, 4).rotateY(side * Math.PI / 2).translate(x + side * inset, y, prop.z);
          const faces = kit?.status === "emberArt" ? fallback : null;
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
      if (this.artEnabled) {
        this.skykeep = addSkykeep(
          this.levelRoot, sim, this.grad, this.skykeepFinishes, this.plan.filtering, this.renderer.domElement,
          (parts) => this.cover.add(...parts),
          () => shadeSurfaces(this.levelRoot, level, this.plan),
        );
      } else this.addRestoration(sim);
      this.levelRoot.getObjectByName("crest-restoration")?.traverse((part) => this.cover.add(part));
      this.levelRoot.getObjectByName("roof-timber")?.traverse((part) => this.cover.add(part));
      this.levelRoot.getObjectByName("basin-fallback")?.traverse((part) => this.cover.add(part));
    }
    // Bind the meadow contact map before camera-cover materials are cloned.
    shadeSurfaces(this.levelRoot, level, this.plan);
    if (this.artEnabled) {
      // A fast orbit can put a stair lip in front of Pip before the boom
      // clears it. Include the illustrated terrain as well as the box meshes.
      this.cover.add(...this.levelRoot.children.filter(({ name }) =>
        name.startsWith("orchard-") || name === "skykeep-arches" || name.startsWith("gate-") ||
        name.startsWith("garden-ivy") || name === "garden-inlay" || name === "garden-coping" ||
        name.startsWith("fountain-") || (name.startsWith("terrain-") && name !== "terrain-courtyard"),
      ));
    }
    if (this.artEnabled || sim.context.treatment) {
      this.courseMarks = addCourseMarks(this.levelRoot, sim, this.grad, this.artEnabled);
    }
    if (this.artEnabled && level.id === "meadow") this.timberGuide = addTimberGuide(this.levelRoot);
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
      this.artEnabled ? coinPaint(this.grad) : this.toon("#f0b429", "#c98410"));
    this.reds = this.coinsMesh(sim.coins.length, redCoinGeometry(),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    if (this.artEnabled) this.coins.geometry.rotateY(Math.PI / 2);
    this.levelRoot.add(this.coins, this.reds);

    const crest = this.artEnabled ? compassCrest(this.grad) : null;
    const starGeo = crest?.geometry ?? starGeometry();
    const starMat = crest?.material ?? this.toon("#ffd15c", "#f0b429");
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

    if (kit && fallback) this.loadCourseArt(sim, kit, fallback);
  }

  private loadCourseArt(sim: Sim, kit: CourseArtBinding, fallback: THREE.Group) {
    const { dataset } = this.renderer.domElement;
    const level = sim.level;
    const course: "clouds" | "ember" = kit.status === "emberArt" ? "ember" : "clouds";
    this.activeCourseArt = course;
    dataset[kit.status] = "loading";
    this.onArtStatus?.(course, "loading");
    this.courseArt = mountCourseIllustration(kit, level, this.grad, art => {
      if (art.lavaPaint && !this.lavaMat) throw new Error("Illustration needs the course's existing lava surface");
      art.sync(sim, this.presentation.time, !sim.reducedMotion && useScenery.getState().wind);
      this.cover.add(...art.supports);
      this.levelRoot.add(art.root);
      this.disposeTree(fallback);
      fallback.removeFromParent();
      this.movers = [];
      if (art.lavaPaint && this.lavaMat) {
        this.forgePaint = art.lavaPaint;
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
      if (kind === "stripe" && this.artEnabled) this.cover.add(mark);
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
      const scale = this.artEnabled && prop.x === 0 && prop.z === 16.2 ? 0.58 / 0.96 : 1;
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
      const lava = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), this.lavaMat);
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(0, 0.08, this.lavaCenterZ);
      this.levelRoot.add(lava);
    }
  }

  private addRestoration(sim: Sim) {
    const [width, height] = sim.context.campaign.facade.tileSize;
    const geometry = new THREE.BoxGeometry(width, height, 0.055);
    const outlineGeometry = new THREE.BoxGeometry(width + 0.11, height + 0.11, 0.025);
    const finishes = {
      inactive: this.toon("#6f675e"),
      pending: this.toon("#ffd890", "#b66d12"),
      lit: this.toon("#e9b94f", "#9d6a1e"),
    };
    const projection = projectRestoreSeals(sim.manifest, sim.found, sim.durableFound, sim.context.campaign.facade);
    const root = new THREE.Group();
    root.name = "crest-restoration";
    const tiles = projection.seals.map(({ id, x, y, z }) => {
      const face = new THREE.Mesh(geometry, finishes.inactive);
      const outline = new THREE.Mesh(outlineGeometry, finishes.pending);
      face.name = id;
      outline.name = `pending-${id}`;
      face.position.set(x, y, z);
      outline.position.set(x, y, z - 0.035);
      root.add(outline, face);
      return { face, outline };
    });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.49), finishes.inactive);
    beacon.name = "restoration-beacon";
    beacon.position.set(...sim.context.campaign.facade.beacon);
    root.add(beacon);
    this.levelRoot.add(root);
    this.restoration = { tiles, beacon, finishes };
    this.syncRestoration(sim);
  }

  private syncRestoration(sim: Sim) {
    if (!this.restoration) return;
    const { tiles, beacon, finishes } = this.restoration;
    const projection = projectRestoreSeals(sim.manifest, sim.found, sim.durableFound, sim.context.campaign.facade);
    for (const [i, seal] of projection.seals.entries()) {
      tiles[i].face.material = seal.state === "lit" ? finishes.lit : finishes.inactive;
      tiles[i].outline.visible = seal.state === "pending";
    }
    beacon.material = finishes[projection.beacon];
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
    if (this.plan.stabilize) placeShadow(target, focus, this.plan.shadowSize);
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
    this.presentation.step(sim, elapsed);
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
    if (p.action === "pound" && !p.grounded) {
      sy = 0.7;
      this.hero.scale.set(1.2, sy, 1.2);
    } else if (sq > 0) {
      sy = 1 - sq * 0.36;
      this.hero.scale.set(1 + sq * 0.28, sy, 1 + sq * 0.28);
    } else this.hero.scale.set(1, 1, 1);
    this.hero.position.set(p.pos.x, p.pos.y + bob - TUNE.halfY * (1 - sy), p.pos.z);
    this.hero.rotation.set(0, p.yaw + Math.PI, 0, this.fallbackHero.visible ? "XYZ" : "YXZ");
    if (p.action === "dive" || p.action === "long" || p.action === "slide") this.hero.rotation.x = 1.15;
    else if (p.action === "back") this.hero.rotation.x = -p.actionT * 9;
    else if (p.action === "triple") this.hero.rotation.y += p.actionT * 12;
    else if (p.action === "pound") this.hero.rotation.x = 0;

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
    // The earned-crest salute has its own brief animation over the held scenery.
    const gust = this.wind && useScenery.getState().wind && !sim.reducedMotion
      ? breezeAt(this.hero.position.x, this.hero.position.z, time) : 0;
    this.pip?.sync(sim, sim.mode === "crest" ? Math.min(elapsed, 0.05) : dt, time, gust);

    const blobMat = this.blob.material as THREE.MeshBasicMaterial;
    blobMat.map!.offset.x = p.grounded ? 0 : 0.5;
    if (sim.mode === "title") {
      this.blob.visible = false;
      if (this.pip) {
        // Title staging is entirely outside the simulation and chase camera.
        this.hero.position.set(8.85, TUNE.halfY, 20.3);
        this.hero.rotation.set(0, -0.24, 0);
      }
      this.lastLandingY = null;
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

    for (const m of this.movers) {
      const s = sim.solids[m.index];
      m.side.position.set(m.baseSide.x + s.ox, m.baseSide.y + s.oy, m.baseSide.z + s.oz);
      m.top.position.set(m.baseTop.x + s.ox, m.baseTop.y + s.oy, m.baseTop.z + s.oz);
    }
    this.courseArt?.sync(sim, time, !sim.reducedMotion && useScenery.getState().wind);

    this.poseCoins(this.coins, sim, false);
    this.poseCoins(this.reds, sim, true);
    this.syncRestoration(sim);
    this.skykeep?.sync(sim, time);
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
        !(s.reds && !active) && !(sim.level.id === "meadow" && s.got);
      if (!active) return;
      mesh.position.y = s.y + (sim.reducedMotion ? 0 : Math.sin(time * 2 + i) * 0.12);
      mesh.rotation.y = sim.reducedMotion ? sim.camYaw : time * 1.4;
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
    this.skyMat.uniforms.uTime.value = time;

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

  private poseCoins(mesh: THREE.InstancedMesh | null, sim: Sim, red: boolean) {
    if (!mesh) return;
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
        if (red) this.dummy.rotation.set(-0.12, sim.camYaw + (still ? 0 : 0.28 * Math.sin(this.presentation.time * 2 + i)), 0, "YXZ");
        else this.dummy.rotation.set(Math.PI / 2, still ? sim.camYaw : this.presentation.time * 2.4 + i, 0, this.artEnabled || still ? "YXZ" : "XYZ");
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

  get sceneryTime() {
    return this.presentation.time;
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
    for (const fx of sim.fx) {
      if ("relative" in fx) {
        if (!moving) continue;
        const wet = overWater(fx, water);
        if (this.artEnabled && (wet ? spring : terrain)) {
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
      } else if (this.artEnabled && glints && (fx.kind === "star" || fx.kind === "coin")) {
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

  private frameCamera(sim: Sim, dt: number) {
    if (sim.mode === "title" && this.camera.fov !== CAMERA_LENS.fov) {
      this.camera.fov = CAMERA_LENS.fov;
      this.camera.updateProjectionMatrix();
    }
    if (sim.mode === "title" && this.pip) {
      const w = this.renderer.domElement.clientWidth || 1;
      const h = this.renderer.domElement.clientHeight || 1;
      const narrow = w < 1024 && w <= h;
      const distance = narrow ? Math.max(3.3, 1.34 / this.camera.aspect) : 2.5;
      this.lastLook.copy(this.hero.position);
      this.camera.position.set(this.lastLook.x + distance * Math.sin(0.14), 0.83, this.lastLook.z + distance * Math.cos(0.14));
      this.camera.lookAt(this.lastLook);
      const x = narrow ? 0 : -Math.min(w * 0.25, 294);
      const y = narrow ? h * (h < 650 ? 0.26 : 0.21) : 0;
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
    const offset = this.presentation.running && sim.shake > 0.01
      ? { x: (this.shakeRandom() - 0.5) * sim.shake, y: (this.shakeRandom() - 0.5) * sim.shake, z: 0 }
      : { x: 0, y: 0, z: 0 };
    const frame = this.chase.frame(sim, visualSolidBoxes(sim.solids), this.cameraFrustum(), offset, dt);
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

  render(sim: Sim, camera = this.camera) {
    const options = useScenery.getState();
    const showHills = this.artEnabled && options.horizon;
    this.skyMat.uniforms.painted.value = showHills;
    if (showHills && !this.horizon) {
      this.horizon = landscape(sim.level.id, this.plan.effective === "high");
      this.levelRoot.add(this.horizon);
    }
    if (this.horizon) this.horizon.visible = showHills;
    const { projectionMatrix, projectionMatrixInverse } = camera;
    try {
      // Swap maps before cover variants borrow them for this frame.
      if (!this.firstFrame && this.initialPaint.finish.length) {
        for (const brush of this.initialPaint.finish) brush();
        this.initialPaint.finish.length = 0;
      }
      this.skykeep?.faceCamera(camera.position.z);
      const catchPoint = this.timberGuide && this.lastLandingY !== null && onTimberCatch(this.blob.position)
        ? this.blob.position : undefined;
      this.cover.update(camera, sim.mode === "title" || camera !== this.camera ? null : sim.player.pos, catchPoint);
      this.daylight?.(options, this.presentation.time, sim.reducedMotion, camera, this.starMeshes);
      const { time } = this.presentation;
      this.wind?.show(options, time, sim.reducedMotion);
      const animals = options.wildlife && !sim.reducedMotion;
      const leaves = options.wind && !sim.reducedMotion;
      if (this.wind && (animals || leaves)) {
        this.visitors ??= wildlife(this.levelRoot, sim.level, this.plan.effective);
      }
      const court = this.skykeep?.restored();
      this.visitors?.(time, animals, leaves, court && court.count >= 2 ? court.beds : 0,
        sim.player.pos, camera.position);
      if (this.skykeep && (options.spring || options.reflections)) {
        this.spring ??= springLight(this.levelRoot, this.plan.effective);
      }
      this.spring?.show(time, springRadius(this.renderer.domElement.dataset.skykeep), options.spring,
        options.reflections, sim.reducedMotion);
      this.tracks?.show(time);
      this.glints?.show(sim.player.pos, camera, time, sim.reducedMotion);
      const hot = this.artEnabled && this.lavaMat && this.plan.effective === "high" && options.heat && !sim.reducedMotion &&
        this.renderer.domElement.dataset.emberArt !== "loading";
      if (hot) this.shimmer ??= heat(this.levelRoot, sim.level, this.forgePaint, this.lavaCenterZ);
      this.shimmer?.(time, !!hot);
      // Issue the shader links as a batch before the first draw waits on
      // uniforms. Include the actual cover variants used in this frame.
      if (this.firstFrame) {
        this.renderer.compile(this.scene, camera);
        this.renderer.getContext().flush();
        for (const paint of this.initialPaint.base) paint();
        this.initialPaint.base.length = 0;
        this.firstFrame = false;
      }
      if (this.surface?.turned) {
        const { rotation, projection, inverse } = this.surface;
        camera.projectionMatrix = projection.multiplyMatrices(rotation, projectionMatrix);
        camera.projectionMatrixInverse = inverse.copy(projection).invert();
      }
      this.renderer.render(this.scene, camera);
    } finally {
      camera.projectionMatrix = projectionMatrix;
      camera.projectionMatrixInverse = projectionMatrixInverse;
      this.cover.restore();
    }
  }

  /** Last submitted frame. Three resets these counters on the next render. */
  renderCounts(): RenderCounts {
    const { render, memory } = this.renderer.info;
    return {
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
    };
  }

  private sharedResources() {
    const retained = new Set<Disposable>([this.grad, ...this.mats.values(), ...this.paintCache.values()]);
    for (const mat of this.skykeepFinishes.values()) {
      retained.add(mat);
      if ("map" in mat && mat.map instanceof THREE.Texture) retained.add(mat.map);
    }
    return retained;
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
    this.daylight = undefined;
    this.wind = undefined;
    this.visitors = undefined;
    this.spring = undefined;
    this.tracks = undefined;
    this.glints = undefined;
    this.shimmer = undefined;
    this.horizon = undefined;
    this.initialPaint.base.length = this.initialPaint.finish.length = 0;
    this.cover.clear();
    this.skykeep?.dispose();
    this.courseArt?.dispose();
    this.courseArt = undefined;
    if (this.activeCourseArt) {
      this.onArtStatus?.(this.activeCourseArt, null);
      this.activeCourseArt = undefined;
    }
    delete this.renderer.domElement.dataset.ringArt;
    delete this.renderer.domElement.dataset.emberArt;
    this.disposeTree(this.levelRoot);
    if (this.skykeep && !this.disposed) {
      // Keep the painted canvases for a fast return but let the driver
      // reclaim the gate and garden textures during the course.
      const maps = new Set<THREE.Texture>();
      for (const finish of this.skykeepFinishes.values()) {
        if ("map" in finish && finish.map instanceof THREE.Texture) maps.add(finish.map);
      }
      for (const map of maps) map.dispose();
    }
    this.lavaMat = null;
    this.forgePaint = undefined;
    this.lavaCenterZ = 0;
    this.levelRoot.clear();
    this.movers = [];
    this.starMeshes = [];
    this.starRings = [];
    this.returnPortal = null;
    this.restoration = null;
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
    this.pip?.dispose();
    this.disposeLevel();
    this.disposeTree(this.scene);
    disposeOwned(this.sharedResources());
    this.skykeepFinishes.clear();
    this.mats.clear();
    this.paintCache.clear();
    this.hero.clear();
    this.parts = {};
    this.particles = [];
    this.scene.clear();
    // React can immediately mount a new renderer on the same canvas. Restore
    // pixel-store defaults before Three initializes its 3D placeholder textures.
    if (this.surface) this.renderer.domElement.style.transform = this.surface.transform;
    this.renderer.resetState();
    this.renderer.dispose();
  }
}
