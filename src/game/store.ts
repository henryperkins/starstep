import { create } from "zustand";
import type { InputDevice } from "@/game/input";
import type { CourseId } from "@/game/levels";
import type { PendingConfirm } from "@/game/course-rules";
import { DEFAULT_PREFS, type PrefsV1 } from "@/game/prefs";

export type Mode = "title" | "play" | "pause" | "crest";

type Hud = {
  ready: boolean;
  mode: Mode;
  courseId: CourseId;
  course: string;
  subtitle: string;
  health: number;
  coins: number;
  stars: number;
  found: string[];
  durableFound: string[];
  prefs: PrefsV1;
  prefsWarning: string | null;
  pendingConfirm: PendingConfirm | null;
  practiceCue: string | null;
  checkpointRank: number;
  masteryQualified: boolean;
  reds: number;
  redNeed: number;
  prompt: string | null;
  promptLocked: boolean;
  promptDevice: InputDevice;
  crest: string | null;
  banner: string | null;
  tip: string | null;
  muted: boolean;
  error: string | null;
  saveWarning: string | null;
};

export const useHud = create<Hud>(() => ({
  ready: false,
  mode: "title",
  courseId: "keep",
  course: "Skykeep",
  subtitle: "The courtyard",
  health: 8,
  coins: 0,
  stars: 0,
  found: [],
  durableFound: [],
  prefs: { ...DEFAULT_PREFS },
  prefsWarning: null,
  pendingConfirm: null,
  practiceCue: null,
  checkpointRank: 0,
  masteryQualified: false,
  reds: 0,
  redNeed: 8,
  prompt: null,
  promptLocked: false,
  promptDevice: "key",
  crest: null,
  banner: null,
  tip: null,
  muted: false,
  error: null,
  saveWarning: null,
}));
