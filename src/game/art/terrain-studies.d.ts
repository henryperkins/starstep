// Browser-only painter and mesh generators used by the Stage 7 captures.
// The resource query keeps the historical JS studies outside the app TS graph.
declare module "*meadow-pass/materials.mjs?terrain" {
  export const revised: Record<
    "limestone" | "meadow" | "timber" | "grain",
    () => HTMLCanvasElement
  >;
  export function coinFace(): HTMLCanvasElement;
}

declare module "*moss-study/atlas.mjs?terrain" {
  export function paint(): HTMLCanvasElement;
}

declare module "*moss-study/landscape.mjs?terrain" {
  export function bank(): HTMLCanvasElement;
  export function sod(): HTMLCanvasElement;
}

declare module "*moss-study/carvings.mjs?terrain" {
  export function models(material: import("three").Material): import("three").Mesh[];
}
