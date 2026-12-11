import { alphaRoute } from "@/game/alpha-route";
import { CAMERA_LENS } from "@/game/camera-lens";
import { M2_CREST_MANIFEST, RESTORE_FACADE } from "@/game/catalog";
import type { Replay, ReplayV2 } from "@/game/diagnostics";
import { emberRoute } from "@/game/ember-route";
import { COURSE_ORDER, LEVELS, type Prop } from "@/game/levels";
import * as m2Routes from "@/game/m2-routes";
import { meadowRoute } from "@/game/meadow-route";
import { replayDigest } from "@/game/replay-recording";
import { ringRoute } from "@/game/ring-route";
import { roofRoute } from "@/game/roof-route";

/** The Sim's spawn pitch (`placeAt`). The Stage 7 rest-pitch reference must match it. */
export const REST_PITCH = 0.32;

type Vec3 = [number, number, number];
export type GrayboxFreeze = {
  version: 1;
  camera: { fov: number; near: number; far: number; restPitch: number };
  courses: {
    id: string;
    spawn: { x: number; y: number; z: number; yaw: number };
    killY: number;
    solids: { index: number; min: Vec3; max: Vec3; move: { axis: string; amp: number; period: number; phase?: number } | null }[];
    stars: { id: string; x: number; y: number; z: number; reds: number | null; requiredSupportIndex: number | null }[];
    doors: { course: string; x: number; y: number; z: number; need: number; label: string }[];
    checkpoints: { id: string; rank: number; supportIndex: number; x: number; y: number; z: number; yaw: number; r: number }[];
    returnPortal: unknown;
    cues: { id: string; x: number; z: number; r: number }[];
    markers: Extract<Prop, { k: "marker" }>[];
  }[];
  restoration: typeof RESTORE_FACADE;
  crestManifest: string[];
  legalReplays: { name: string; ticks: number; digest: string }[];
};

const legacyRoutes: [string, Replay][] = [
  ["alphaRoute", alphaRoute], ["roofRoute", roofRoute], ["meadowRoute", meadowRoute],
  ["ringRoute", ringRoute], ["emberRoute", emberRoute],
];

/** Ordered geometry, anchors, camera and legal-route identity for the Stage 6 graybox freeze. */
export function freezeManifest(): GrayboxFreeze {
  const m2 = Object.entries(m2Routes as Record<string, ReplayV2>);
  const manifest = {
    version: 1,
    camera: { ...CAMERA_LENS, restPitch: REST_PITCH },
    courses: COURSE_ORDER.map((id) => {
      const level = LEVELS[id];
      return {
        id,
        spawn: level.spawn,
        killY: level.killY,
        solids: level.solids.map(({ min, max, move }, index) => ({ index, min, max, move: move ?? null })),
        stars: level.stars.map(({ id: star, x, y, z, reds, requiredSupportIndex }) =>
          ({ id: star, x, y, z, reds: reds ?? null, requiredSupportIndex: requiredSupportIndex ?? null })),
        doors: level.doors,
        checkpoints: level.checkpoints,
        returnPortal: level.returnPortal ?? null,
        cues: (level.cues ?? []).map(({ id: cue, x, z, r }) => ({ id: cue, x, z, r })),
        markers: level.props.filter((prop): prop is Extract<Prop, { k: "marker" }> => prop.k === "marker"),
      };
    }),
    restoration: RESTORE_FACADE,
    crestManifest: [...M2_CREST_MANIFEST],
    legalReplays: [...legacyRoutes, ...m2].map(([name, route]) =>
      ({ name, ticks: route.tickInputs.length, digest: replayDigest(route.tickInputs) })),
  };
  // Normalize to the exact JSON shape that is committed and compared.
  return JSON.parse(JSON.stringify(manifest)) as GrayboxFreeze;
}
