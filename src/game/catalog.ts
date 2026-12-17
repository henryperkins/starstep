export const LEGACY_M1_CREST_IDS = [
  "keep-roof", "meadow-summit", "meadow-secret", "meadow-reds",
  "clouds-far", "clouds-reds", "ember-vault", "ember-reds",
] as const;

export const M2_CREST_MANIFEST = [
  "keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds",
  "meadow-mastery", "clouds-far", "clouds-reds", "ember-vault", "ember-reds",
] as const;

/** The restoration facade's layout. D16 implements its campaign projection. */
export type FacadeLayout = {
  facadeZ: number;
  beacon: readonly [number, number, number];
  rowY: readonly [number, number];
  spacingX: number;
  tileSize: readonly [number, number];
};

export const RESTORE_FACADE = {
  facadeZ: -11.88,
  beacon: [0, 6.3, -11.88],
  rowY: [5, 3.9],
  spacingX: 1.15,
  tileSize: [0.78, 0.78],
} as const satisfies FacadeLayout;

const m1 = new Set<string>(LEGACY_M1_CREST_IDS);
const m2Only = new Set<string>(M2_CREST_MANIFEST.filter((id) => !m1.has(id)));

export function hasM2OnlyCrests(stars: readonly string[]) {
  return stars.some((id) => m2Only.has(id));
}
