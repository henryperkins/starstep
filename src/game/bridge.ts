import type { PrefsPatch } from "@/game/prefs";
import type { CameraMode } from "@/game/camera-control";
import { useHud } from "@/game/store";

export type GameApi = {
  start: () => void;
  resume: () => void;
  pause: () => void;
  restart: () => void;
  hub: () => void;
  toggleMute: () => void;
  retrySave: () => void;
  continueFromCrest: () => void;
  returnFromCrest: () => void;
  confirmPending: (token: number, choice?: "execute" | "retry-save") => void;
  cancelConfirm: () => void;
  updatePrefs: (patch: PrefsPatch) => void;
  setCameraMode: (mode: CameraMode) => void;
  setUiCapture: (on: boolean) => void;
};

let api: GameApi | null = null;
let queuedStart = false;

export function bindGame(next: GameApi | null) {
  api = next;
  if (next && queuedStart) {
    queuedStart = false;
    next.start();
  }
}

export function requestStart() {
  if (api) api.start();
  else queuedStart = true;
}

export function requestResume() {
  api?.resume();
}

export function requestPause() {
  api?.pause();
}

export function requestRestart() {
  api?.restart();
}

export function requestHub() {
  api?.hub();
}

export function requestMute() {
  api?.toggleMute();
}

export function requestRetrySave() {
  api?.retrySave();
}

export function requestContinueFromCrest() {
  api?.continueFromCrest();
}

export function requestReturnFromCrest() {
  api?.returnFromCrest();
}

export function requestConfirm(token: number, choice?: "execute" | "retry-save") {
  api?.confirmPending(token, choice);
}

export function requestCancelConfirm() {
  api?.cancelConfirm();
}

export function requestUpdatePrefs(patch: PrefsPatch) {
  api?.updatePrefs(patch);
}

export function requestCameraMode(mode: CameraMode) {
  api?.setCameraMode(mode);
}

export function requestUiCapture(on: boolean) {
  api?.setUiCapture(on);
}

export function requestRetryBoot() {
  const { errorKind, bootAttempt } = useHud.getState();
  if (errorKind === "boot") {
    useHud.setState({ ready: false, error: null, errorKind: null, bootAttempt: bootAttempt + 1 });
  }
}
