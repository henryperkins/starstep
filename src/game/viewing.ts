import { create } from "zustand";
import type { PhotoMove } from "@/game/photo-camera";

export type EndingView = "reveal" | "victory" | "credits" | "complete";
export type ViewKind = "intro" | "photo" | EndingView;
export type Controls = {
  open: () => void;
  exit: () => void;
  credits: () => void;
  adjust: (action: PhotoMove, x?: number, y?: number) => void;
  save: () => Promise<boolean>;
};

// Mounted with the current game. Never written to a replay or save.
export const useViewing = create<{ mode: ViewKind | null; controls: Controls | null }>(() => ({
  mode: null, controls: null,
}));
