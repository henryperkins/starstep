import { alphaRoute } from "@/game/alpha-route";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import type { FacadeLayout } from "@/game/catalog";
import { m2Context } from "@/game/content/m2-context";
import { CHECKPOINT_FEET_TOLERANCE } from "@/game/course-rules";
import type { Replay } from "@/game/diagnostics";
import { emberRoute } from "@/game/ember-route";
import type { Level, Prop } from "@/game/levels";
import * as m2Routes from "@/game/m2-routes";
import { meadowRoute } from "@/game/meadow-route";
import { levelFor, type CampaignContext } from "@/game/progression";
import { replayDigest } from "@/game/replay-recording";
import { ringRoute } from "@/game/ring-route";
import { roofRoute } from "@/game/roof-route";
import { CONTACT_TUNE, HAZARD_TUNE, MOVEMENT_RULES, TUNE } from "@/game/sim";

type Vec3 = [number, number, number];
type LandmarkKind = "arch" | "fountain" | "tower" | "post" | "halo";
type FrozenCourse = Pick<Level, "spawn" | "killY" | "lava" | "enemies" | "doors" | "checkpoints"> & {
  id: Level["id"];
  longJump: NonNullable<Level["longJump"]> | null;
  wallPracticeSupports: NonNullable<Level["wallPracticeSupports"]> | null;
  solids: { index: number; min: Vec3; max: Vec3; move: NonNullable<Level["solids"][number]["move"]> | null }[];
  coins: { id: string; x: number; y: number; z: number; red: boolean }[];
  stars: { id: string; x: number; y: number; z: number; reds: number | null; requiresMastery: boolean; requiredSupportIndex: number | null }[];
  returnPortal: NonNullable<Level["returnPortal"]> | null;
  cues: { id: string; x: number; z: number; r: number }[];
  markers: Extract<Prop, { k: "marker" }>[];
  landmarks: { k: LandmarkKind; x: number; y: number; z: number }[];
};

export type GrayboxFreeze = {
  version: 2;
  camera: typeof CAMERA_LENS & typeof CHASE_CAMERA;
  movement: typeof TUNE;
  movementRules: typeof MOVEMENT_RULES;
  contacts: typeof CONTACT_TUNE;
  hazards: typeof HAZARD_TUNE;
  checkpointFeetTolerance: number;
  courses: FrozenCourse[];
  restoration: FacadeLayout;
  crestManifest: string[];
  legalReplays: (Pick<Replay, "manifestVersion" | "startSave" | "expected"> & {
    name: string; ticks: number; digest: string; seed: number | null;
  })[];
};

/** A campaign context and its legal routes, in the order the freeze records them. */
export type FreezeBinding = { context: CampaignContext; routes: readonly (readonly [string, Replay])[] };

/**
 * Test-only: the signed M2 game. The five authored legacy routes come first, then the
 * M2 route module's exports in namespace order. Never append an M3 route here or to
 * those six modules.
 */
export const signedM2: FreezeBinding = {
  context: m2Context,
  routes: [
    ["alphaRoute", alphaRoute], ["roofRoute", roofRoute], ["meadowRoute", meadowRoute],
    ["ringRoute", ringRoute], ["emberRoute", emberRoute], ...Object.entries(m2Routes),
  ],
};

/** Ordered geometry, anchors, camera and legal-route identity for the Stage 6 graybox freeze. */
export function freezeManifest({ context, routes }: FreezeBinding): GrayboxFreeze {
  const manifest: GrayboxFreeze = {
    version: 2,
    camera: { ...CAMERA_LENS, ...CHASE_CAMERA },
    movement: TUNE,
    movementRules: MOVEMENT_RULES,
    contacts: CONTACT_TUNE,
    hazards: HAZARD_TUNE,
    checkpointFeetTolerance: CHECKPOINT_FEET_TOLERANCE,
    courses: context.boundOrder.map((id) => {
      const level = levelFor(context, id);
      return {
        id,
        spawn: level.spawn,
        killY: level.killY,
        lava: level.lava,
        longJump: level.longJump ?? null,
        wallPracticeSupports: level.wallPracticeSupports ?? null,
        solids: level.solids.map(({ min, max, move }, index) => ({ index, min, max, move: move ?? null })),
        coins: level.coins.map(({ id, x, y, z, red }) => ({ id, x, y, z, red: red ?? false })),
        stars: level.stars.map(({ id, x, y, z, reds, requiresMastery, requiredSupportIndex }) =>
          ({ id, x, y, z, reds: reds ?? null, requiresMastery: requiresMastery ?? false, requiredSupportIndex: requiredSupportIndex ?? null })),
        enemies: level.enemies,
        doors: level.doors,
        checkpoints: level.checkpoints,
        returnPortal: level.returnPortal ?? null,
        cues: (level.cues ?? []).map(({ id: cue, x, z, r }) => ({ id: cue, x, z, r })),
        markers: level.props.filter((prop) => prop.k === "marker")
          .map(({ k, kind, x, y, z }) => ({ k, kind, x, y, z })),
        landmarks: level.props
          .filter((prop) => prop.k === "arch" || prop.k === "fountain" || prop.k === "tower" || prop.k === "post" || prop.k === "halo")
          .map(({ k, x, y, z }) => ({ k, x, y, z })),
      };
    }),
    restoration: context.campaign.facade,
    crestManifest: context.campaign.objectives.map(({ id }) => id),
    legalReplays: routes.map(([name, route]) => ({
      name, ticks: route.tickInputs.length, digest: replayDigest(route.tickInputs),
      manifestVersion: route.manifestVersion, seed: route.seed ?? null, startSave: route.startSave, expected: route.expected,
    })),
  };
  // Normalize to the exact JSON shape that is committed and compared.
  return JSON.parse(JSON.stringify(manifest)) as GrayboxFreeze;
}
