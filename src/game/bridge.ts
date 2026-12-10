export type GameApi = {
  start: () => void;
  resume: () => void;
  pause: () => void;
  restart: () => void;
  hub: () => void;
  toggleMute: () => void;
  retrySave: () => void;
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
