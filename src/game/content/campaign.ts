import { M2_CREST_MANIFEST, RESTORE_FACADE } from "@/game/catalog";
import { M3_FACADE } from "@/game/content/keep-m3";
import { COURSE_ORDER, LEVELS } from "@/game/levels";
import type { CampaignDef, ObjectiveDef } from "@/game/progression";

type M2CrestId = (typeof M2_CREST_MANIFEST)[number];

/** The signed graybox freeze whose definition `m2Campaign` reproduces. */
const SIGNED_M2_FREEZE = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";

const m2Kinds = {
  "keep-roof": "hub", "keep-courtyard": "hub", "keep-lookout": "hub",
  "meadow-summit": "route", "meadow-secret": "exploration", "meadow-reds": "reds", "meadow-mastery": "mastery",
  "clouds-far": "route", "clouds-reds": "reds",
  "ember-vault": "route", "ember-reds": "reds",
} satisfies Record<M2CrestId, ObjectiveDef["kind"]>;

/** Names and courses come from the executable star definitions. */
function m2Objective(id: M2CrestId): ObjectiveDef {
  for (const course of COURSE_ORDER) {
    const star = LEVELS[course].stars.find((candidate) => candidate.id === id);
    if (star) return { id, name: star.name, course, kind: m2Kinds[id] };
  }
  throw new Error(`M2 crest ${id} has no executable star`);
}

/** The signed M2 game: 11 crests in manifest order behind its 0/1/3 doors. */
export const m2Campaign: CampaignDef = {
  id: "m2",
  revision: `m2-signed-${SIGNED_M2_FREEZE}`,
  order: COURSE_ORDER,
  objectives: M2_CREST_MANIFEST.map((id) => m2Objective(id)),
  gates: LEVELS.keep.doors.map(({ course, need }) => ({ destination: course, count: need, requires: [] })),
  facade: RESTORE_FACADE,
};

/** The proposed 16-crest campaign (spec §11 order). Victory takes 13; collection ends at 16. */
export const m3Campaign: CampaignDef = {
  id: "m3-16",
  revision: "m3-16-proposal-2026-12-16",
  order: ["keep", "meadow", "clouds", "ember", "crown"],
  objectives: [
    { id: "keep-roof", name: "Over the Gate", course: "keep", kind: "hub" },
    { id: "keep-courtyard", name: "The Courtyard Trail", course: "keep", kind: "hub" },
    { id: "keep-lookout", name: "Lookout Lesson", course: "keep", kind: "hub" },
    { id: "meadow-summit", name: "Top of the Rise", course: "meadow", kind: "route" },
    { id: "meadow-secret", name: "Behind the Hedge", course: "meadow", kind: "exploration" },
    { id: "meadow-reds", name: "Meadow Reds", course: "meadow", kind: "reds" },
    { id: "meadow-mastery", name: "Timber Trail", course: "meadow", kind: "mastery" },
    { id: "clouds-far", name: "Last Isle", course: "clouds", kind: "route" },
    { id: "clouds-secret", name: "Hidden Nimbus", course: "clouds", kind: "exploration" },
    { id: "clouds-reds", name: "Isle Reds", course: "clouds", kind: "reds" },
    { id: "clouds-mastery", name: "Across the Wind", course: "clouds", kind: "mastery" },
    { id: "ember-vault", name: "The Vault", course: "ember", kind: "route" },
    { id: "ember-secret", name: "Cinder Alcove", course: "ember", kind: "exploration" },
    { id: "ember-reds", name: "Ember Reds", course: "ember", kind: "reds" },
    { id: "ember-mastery", name: "The Twin Chimneys", course: "ember", kind: "mastery" },
    { id: "crown-finale", name: "Skykeep Restored", course: "crown", kind: "finale" },
  ],
  gates: [
    { destination: "meadow", count: 0, requires: [] },
    { destination: "clouds", count: 3, requires: ["meadow-summit"] },
    { destination: "ember", count: 6, requires: ["clouds-far"] },
    { destination: "crown", count: 12, requires: ["meadow-summit", "clouds-far", "ember-vault"] },
  ],
  finale: "crown-finale",
  facade: M3_FACADE,
};
