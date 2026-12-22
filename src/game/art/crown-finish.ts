import * as T from "three";
import { CROWN } from "@/game/content/crown";
import type { Level, Solid } from "@/game/levels";
import { Inlay, type Point, turn } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";
import { joinDeck } from "@/game/art/timber-kit";
import { produced } from "@/game/production";
import { belfryCuts, belfryPaint, bellLight } from "@/game/art/steeples";
import { gustField } from "@/game/art/wind";
import { breath } from "@/game/presentation";
import { dawnSea } from "@/game/art/crown-mist";
import { enamel, glazeLight, lightPass, solarHeart } from "@/game/art/beacon";

const plum = 0x522e4c, ink = 0x1e334a, lake = 0x145457, jade = 0x39a28d;
const copper = 0xab5737, gold = 0xf6ad47, silver = 0xffedb7;

// Mirror the Sunwing's three flights on the stair fascias. Each front
// carries one extra cut diamond to mark its place in the chain.
function scallops(b: Inlay, w: number, marks: number) {
  const h = 0.298, gap = 0.28 + marks * 0.139;
  b.rect(0, -h, w, 0.508, 0, ink, lake);
  b.rect(0, -0.057, w, 0.087, 0, copper, silver);
  b.rect(0, -0.559, w, 0.087, 0, plum, gold);
  for (const k of [-1, 1]) {
    const l = (w * 0.5 - gap) * k;
    for (let i = 0; i < 3; i++) {
      const end = w * 0.5 * k - i * 0.204 * k, y = -0.108 - 0.081 * i;
      const start = gap * k + l * (i * 0.035);
      const t = start + (end - start) * 0.73, v = -0.459 + i * 0.097;
      b.quad([start, v - 0.022, 0], [t, v - 0.008, 0], [end, y, 0], [t, v + 0.069, 0],
        i ? copper : jade, i === 2 ? silver : gold);
      b.tri([t, v + 0.069, 0], [end, y, 0], [end, y + 0.02, 0], silver);
    }
    const x = k * (w * 0.5 - 0.108);
    b.rect(x, -0.298, 0.216, 0.508, 0, plum, ink);
    b.jewel(x, -h, 0.102, 0.202, 0, gold, copper);
  }
  for (let j = 0; j < marks; j++) {
    const x = (j - (marks - 1) * 0.5) * 0.343;
    b.jewel(x, -h, 0.166, 0.214, 0, gold, copper);
    b.jewel(x, -h, 0.097, 0.142, 0, silver, gold);
  }
}

// Corner laurel ends before the approach, stonework or brass rails.
// The clock compass, landing cues, kick walls and shuttle arrows stay clear.
function laurel(b: Inlay, s: Solid, mobile: boolean) {
  const [x0,, z0] = s.min, [x1, y, z1] = s.max;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    b.at("top", i > 0 ? x0 : x1, y, j > 0 ? z1 : z0);
    const point = (x: number, v: number): Point => [x * i, v * j, 0];
    if (mobile) {
      b.quad(point(0.245, 0.315), point(0.294, 0.264), point(0.745, 0.267), point(0.603, 0.357), ink);
      b.quad(point(0.245, 0.315), point(0.35, 0.307), point(0.347, 0.569), point(0.245, 0.695), ink);
      b.jewel(0.305 * i, 0.319 * j, 0.096, 0.123, 0, silver, gold);
      continue;
    }
    b.tri(point(0.16, 0.16), point(0.16, 1.207), point(0.71, 0.16), ink, jade, lake);
    b.tri(point(0.16, 0.16), point(0.9, 0.16), point(0.16, 0.703), ink, lake, lake);
    b.quad(point(0.175, 0.215), point(0.736, 0.215), point(0.549, 0.326), point(0.327, 0.359), copper, gold);
    for (let n = 0; n < 3; n++) {
      const v = 0.21 + n * 0.164;
      b.quad(point(0.2, v), point(0.286, v + 0.132), point(0.225 + n * 0.077, v + 0.574),
        point(0.221, v + 0.201), gold, n === 1 ? jade : silver);
    }
    b.jewel(i * 0.238, j * 0.274, 0.075, 0.11, 0, silver, gold);
  }
}

export function heraldry(b: Inlay, index: number, s: Solid) {
  if (index === CROWN.shaft) return;
  laurel(b, s, !!s.move);
  edges(b, s, (face, w, h, side) => {
    if (index === CROWN.left && side === 1 || index === CROWN.right && side === 3) return;
    if (index === CROWN.summit && side === 0) return;
    if (s.move) {
      face.rect(0, -0.363, w - 0.422, 0.239, 0, ink, lake);
      face.rect(0, -0.471, w - 0.422, 0.046, 0, gold, copper);
      for (const k of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = k * (0.263 + j * 0.197);
          for (const t of [-1, 1]) {
            face.quad([x, -0.36, 0], [x - k * 0.109, -0.36 + t * 0.093, 0],
              [x - k * 0.024, -0.36 + t * 0.093, 0], [x + k * 0.103, -0.36, 0], jade, silver);
          }
        }
        face.jewel((w * 0.5 - 0.305) * k, -0.362, 0.113, 0.124, 0, silver, gold);
      }
    } else {
      scallops(face, w, side === 0 && index >= CROWN.step && index <= CROWN.crossing ? index : 1);
      for (const k of [-1, 1]) {
        const x = k * (w * 0.5 - 0.105);
        face.rect(x, -h / 2 - 0.317, 0.202, h - 0.634, 0, 0x593951, 0xcb936f);
        face.rect(x - k * 0.072, -h / 2 - 0.317, 0.039, h - 0.634, 0, copper, silver);
        face.tri([x - 0.1, -0.575, 0], [x, -1.201, 0], [x + 0.1, -0.575, 0], gold, copper, silver);
      }
    }
  });
}

// Inlaid minute strokes on the existing cobalt chapter ring. The clear
// centre and original jewel mounts remain open. See scripts/skykeep/sunwing.py.
export function chapters(summit: Solid) {
  const b = new Inlay(), s = 0.9 * 0.86;
  b.at("front", 0, summit.max[1] - 0.86 + 0.62 * 0.86, summit.min[2] - 5.4);
  for (let i = 0; i < 12; i++) {
    const angle = turn * i / 12;
    for (let j = 1; j < 6; j++) {
      const a = angle + j * turn / 72;
      const prominent = j === 3;
      const r = prominent ? 2.7 : 2.865, half = prominent ? 0.028 : 0.012;
      b.rim(0, 0, r * s, 3.071 * s, 0.336 * s, prominent ? gold : jade, 2, a - half,
        half * 2, 0.336 * s, silver);
    }
  }
  return b.mesh("sunwing-chapters");
}

// Only the red pennants in the source GLB receive weights. Account for
// position quantization and the fact that both large flags fly to the right.
function rigFlags(clock: T.Mesh, towers: T.InstancedMesh) {
  const time = { value: -1 }, breeze = { value: new T.Vector2() };
  const spires = { value: false };
  const illumination = { value: -2 };
  const tint = new T.Color();
  const reds = new Set([0xee6545, 0xff9566, 0xc64038, 0x992e35]);
  const rose = new Set([0x8b354b, 0xe56356]);
  for (const mesh of [clock, towers]) {
    const { position: p, color: c } = mesh.geometry.attributes;
    const weights = new Uint8Array(p.count);
    const large = mesh === clock;
    for (let i = 0; i < p.count; i++) {
      if (!(large ? reds : rose).has(tint.fromBufferAttribute(c, i).getHex())) continue;
      const x = p.getX(i) * (large ? 16.3395 : 19.06);
      const post = large ? Math.sign(x) * 3.97 * 0.9 : 0.04;
      const length = large ? (x < 0 ? 1.24 : 1.39) * 0.9 : 1.6;
      weights[i] = Math.round(255 * T.MathUtils.clamp((x - post - 0.002) / length, 0, 1));
    }
    mesh.geometry.setAttribute("bannerWave", new T.BufferAttribute(weights, 1, true));
  }
  // Both dispatches share the same glaze and the signed enamel clamp.
  belfryCuts(towers.geometry);
  enamel(clock.geometry);
  const glaze = clock.material as T.MeshToonMaterial;
  const paint = glaze.onBeforeCompile;
  glaze.onBeforeCompile = function(shader, renderer) {
    paint.call(this, shader, renderer);
    shader.uniforms.flagTime = time;
    shader.uniforms.breeze = breeze;
    shader.uniforms.spireFinish = spires;
    shader.uniforms.sunPass = illumination;
    shader.fragmentShader = "varying vec3 sunWash;\n" + (shader.fragmentShader || "").replace("#include <opaque_fragment>", `
      ${bellLight}
      #include <opaque_fragment>
    `);
    shader.vertexShader = `
      attribute float bannerWave;
      uniform float flagTime;
      uniform vec2 breeze;
      varying vec3 sunWash;
      #ifdef USE_INSTANCING
        attribute vec4 crownCut;
        attribute vec2 bellInset;
        uniform bool spireFinish;
      #else
        attribute vec2 sunCut;
        uniform float sunPass;
      #endif
    ` + shader.vertexShader
      .replace("#include <color_vertex>", "#include <color_vertex>\n" + glazeLight + belfryPaint)
      .replace("#include <begin_vertex>", `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        if (spireFinish) transformed += crownCut.xyz * (0.001 / 19.06);
      #endif
      if (flagTime >= 0.0 && bannerWave > 0.0) {
        float phase = flagTime * 2.42 - 4.1 * bannerWave;
        #ifdef USE_INSTANCING
          phase += instanceMatrix[3].x * 0.37;
        #else
          phase += 0.6 * sign(position.x);
        #endif
        transformed.z += 0.0095 * bannerWave * sin(phase);
        transformed.y += 0.0045 * bannerWave * sin(phase * 1.51);
      }
      if (breeze.y > 0.0 && bannerWave > 0.0) {
        // Swing on the pole to the wind's own bearing. Hang between gusts,
        // then lift, stretch and ripple as one crosses the towers.
        vec2 lee = vec2(.83, .42);
        #ifdef USE_INSTANCING
          vec3 field = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
          float post = .04 / 19.06;
          lee = normalize(lee * mat2(instanceMatrix[0].xz, instanceMatrix[2].xz));
        #else
          vec3 field = (modelMatrix * vec4(position, 1.)).xyz;
          float post = sign(position.x) * 3.573 / 16.3395;
        #endif
        ${gustField}
        push = max(0., push);
        lee = normalize(mix(vec2(1., 0.), lee, breeze.y));
        float run = position.x - post, slack = breeze.y * (1. - push) * bannerWave;
        float ripple = bannerWave * breeze.y * (.0016 + .0058 * push) * sin(6.4 * bannerWave - 5.6 * breeze.x + field.x * .37 + 60. * position.y);
        run *= 1. + .12 * breeze.y * push - .2 * slack;
        transformed.x = post + run * lee.x - ripple * lee.y;
        transformed.z += run * lee.y + ripple * lee.x;
        transformed.y -= .62 * slack * run;
      }
      `);
  };
  glaze.needsUpdate = true;
  return { time, breeze, spires, illumination };
}

// Leave the original moving arrows, turquoise corners and full
// top unobstructed. Fitted to the lower rail of each 0.72-deep carriage.
export function undercarriage(brush: Inlay, support: Solid) {
  edges(brush, support, (face, width, h, side) => {
    const depth = h - 0.493;
    face.project(([x, y, z]) => [x, -0.475 + y * depth * 2.19, z * 0.47]);
    joinDeck(face, width, h, side, true, side % 2 === 1);
    face.project(p => p);
    for (const s of [-1, 1]) {
      const x = (width * 0.5 - 0.305) * s;
      face.rect(x, -0.532, 0.196, 0.21, 0.009, plum, copper);
      face.rim(x, -0.559, 0, 0.119, 0.015, ink, 10);
      face.rim(x, -0.559, 0.078, 0.105, 0.016, gold, 10, 0, turn, 0.019, copper);
      face.jewel(x, -0.559, 0.055, 0.066, 0.017, silver, jade, 0.008);
    }
  });
}

export function coronation(
  root: T.Group, level: Level, ramp: T.Texture, art: T.Group, supports: readonly T.Mesh[],
  cover: (...meshes: T.Mesh[]) => void, finale: string, low = false,
) {
  const clock = art.getObjectByName("CrownBeacon"), towers = art.getObjectByName("crown-belfries");
  if (!(clock instanceof T.Mesh && towers instanceof T.InstancedMesh && towers.material === clock.material)) {
    throw new Error("Missing Crown skyline");
  }
  const clockwork = rigFlags(clock, towers);
  const backdrop = art.getObjectByName("crown-cloud-bank");
  const mists = backdrop instanceof T.InstancedMesh ? dawnSea(root, backdrop, level, low) : undefined;
  const hall = new Inlay();
  const decks = [CROWN.west, CROWN.east].map(index => {
    const support = supports.find(m => m.name === "crown-shuttle-" + index);
    if (!support) throw new Error("Missing Crown deck " + index);
    const b = new Inlay();
    heraldry(b, index, level.solids[index]);
    const plain = b.indexCount;
    undercarriage(b, level.solids[index]);
    return { support, trim: b.layer("crown-brace-" + index, ramp), plain, full: b.indexCount };
  });
  level.solids.forEach((s, i) => { if (!s.move) heraldry(hall, i, s); });
  const edges = hall.layer("crown-laurel", ramp), dial = chapters(level.solids[CROWN.summit]);
  root.add(edges, dial, ...decks.map(d => d.trim));
  cover(edges, ...decks.map(d => d.trim));
  const arrival = lightPass();
  let heart: ReturnType<typeof solarHeart> | undefined;
  return function show(
    stone: boolean, rails: boolean, sunwing: boolean, wind: boolean,
    durable: ReadonlySet<string>, time: number | null, horizon = true, live = true, air?: number,
  ) {
    // The cloud sea still exists when distant scenery is off. Keep the
    // lighter mesh on Performance, without restoring the optional drift.
    mists?.(produced("spireBanks"), horizon ? time : null, horizon ? air : undefined);
    edges.visible = stone;
    const fitted = produced("bogies");
    for (const { support, trim, plain, full } of decks) {
      trim.visible = rails;
      trim.geometry.setDrawRange(0, fitted ? full : plain);
      if (rails) trim.position.copy(support.position);
    }
    dial.visible = sunwing;
    dial.material.color.setHex(durable.has(finale) ? 0xfffbeb : 0xaa8192);
    const gusty = wind && air !== undefined;
    clockwork.time.value = wind && time !== null && !gusty ? time : -1;
    clockwork.breeze.value.set(gusty ? air : 0, gusty ? breath(air) : 0);
    clockwork.spires.value = produced("bells");
    const saved = durable.has(finale), light = arrival(saved, time, live);
    const shine = sunwing && produced("beacon");
    clockwork.illumination.value = shine ? light : -2;
    if (shine && saved && !heart) {
      heart = solarHeart(level.solids[CROWN.summit]);
      root.add(heart);
    }
    if (heart) {
      heart.visible = shine && saved;
      const flash = Math.sin(light * Math.PI);
      heart.material.color.setRGB(1, 0.96 + flash * 0.19, 0.92 + flash * 0.49);
    }
  };
}
