import { create } from "zustand";
import type { Stamp } from "@/game/courier-moves";
import type { InputDevice } from "@/game/input";
import type { CameraMode } from "@/game/camera-control";
import type { CourseId } from "@/game/levels";
import type { CampaignContext, Destination, GateState, LegacyGate } from "@/game/progression";
import type { PendingConfirm } from "@/game/course-rules";
import type { Action } from "@/game/sim";
import { DEFAULT_PREFS, type PrefsV1 } from "@/game/prefs";

export type Mode = "title" | "play" | "pause" | "crest";
export type Announcement = { id: number; text: string };

export type StampNotice = { id: Stamp; text: string; graduated: boolean };

export type Hud = {
  /** Available once the integrated campaign has mounted. */
  review?: {
    context: CampaignContext;
    legacy: ReadonlySet<LegacyGate>;
    gates: ReadonlyMap<Destination, GateState>;
    opened: readonly string[];
  };
  ready: boolean;
  mode: Mode;
  courseId: CourseId;
  course: string;
  subtitle: string;
  health: number;
  grounded: boolean;
  action: Action;
  coins: number;
  stars: number;
  found: string[];
  durableFound: string[];
  prefs: PrefsV1;
  cameraMode: CameraMode;
  prefsWarning: string | null;
  pendingConfirm: PendingConfirm | null;
  practiceCue: string | null;
  hiddenPractice: number;
  stamp: StampNotice | null;
  checkpointRank: number;
  meadowBearing: number | null;
  masteryQualified: boolean;
  reds: number;
  redNeed: number;
  lastMeadowRed: string | null;
  redsRelevant: boolean;
  prompt: string | null;
  gateDetail: string | null;
  promptLocked: boolean;
  promptDevice: InputDevice;
  crest: string | null;
  crestId: string | null;
  crestFoundBefore: number;
  announcement: Announcement | null;
  systemReducedMotion: boolean;
  banner: string | null;
  tip: string | null;
  muted: boolean;
  error: string | null;
  errorKind: "boot" | "graphics" | null;
  bootAttempt: number;
  saveWarning: string | null;
  artFallback: { course: "clouds" | "ember" | "crown"; text: string } | null;
};

export const useHud = create<Hud>(() => ({
  ready: false,
  mode: "title",
  courseId: "keep",
  course: "Skykeep",
  subtitle: "The courtyard",
  health: 8,
  grounded: false,
  action: "idle",
  coins: 0,
  stars: 0,
  found: [],
  durableFound: [],
  prefs: { ...DEFAULT_PREFS },
  cameraMode: "smart",
  prefsWarning: null,
  pendingConfirm: null,
  practiceCue: null,
  hiddenPractice: -1,
  stamp: null,
  checkpointRank: 0,
  meadowBearing: null,
  masteryQualified: false,
  reds: 0,
  redNeed: 8,
  lastMeadowRed: null,
  redsRelevant: false,
  prompt: null,
  gateDetail: null,
  promptLocked: false,
  promptDevice: "key",
  crest: null,
  crestId: null,
  crestFoundBefore: 0,
  announcement: null,
  systemReducedMotion: false,
  banner: null,
  tip: null,
  muted: false,
  error: null,
  errorKind: null,
  bootAttempt: 0,
  saveWarning: null,
  artFallback: null,
}));
