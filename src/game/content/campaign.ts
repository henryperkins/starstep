import { M3_FACADE } from "@/game/catalog";
import type { CampaignDef } from "@/game/progression";

/** The integrated 16-crest campaign (spec §11 order). Victory takes 13; collection ends at 16. */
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
