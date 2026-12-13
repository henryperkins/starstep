import assert from "node:assert/strict";
import { test } from "node:test";
import { bindGame, requestCameraMode, requestStart, requestUiCapture, type GameApi } from "@/game/bridge";

function stubGame() {
  const calls: string[] = [];
  const record = (name: string) => () => { calls.push(name); };
  const api: GameApi = {
    start: record("start"), resume: record("resume"), pause: record("pause"), restart: record("restart"),
    hub: record("hub"), toggleMute: record("toggleMute"), retrySave: record("retrySave"),
    continueFromCrest: record("continueFromCrest"), returnFromCrest: record("returnFromCrest"),
    confirmPending: record("confirmPending"), cancelConfirm: record("cancelConfirm"),
    updatePrefs: record("updatePrefs"), setUiCapture: (on) => { calls.push(`capture:${on}`); },
    setCameraMode: (mode) => { calls.push(mode); },
  };
  return { api, calls };
}

test("queued start runs once on bind", (t) => {
  t.after(() => bindGame(null));
  bindGame(null);
  requestStart();
  requestStart();
  requestStart();
  const game = stubGame();
  bindGame(game.api);
  assert.deepEqual(game.calls, ["start"]);
  bindGame(null);
  bindGame(game.api);
  assert.deepEqual(game.calls, ["start"], "a rebind does not replay a consumed start");
});

test("requestUiCapture forwards to the bound game", (t) => {
  t.after(() => bindGame(null));
  const game = stubGame();
  bindGame(game.api);
  requestUiCapture(true);
  requestUiCapture(false);
  assert.deepEqual(game.calls, ["capture:true", "capture:false"]);
  bindGame(null);
  assert.doesNotThrow(() => requestUiCapture(true));
});

test("camera selection reaches only the active game", (t) => {
  t.after(() => bindGame(null));
  const game = stubGame();
  bindGame(null);
  requestCameraMode("free");
  bindGame(game.api);
  requestCameraMode("smart");
  requestCameraMode("free");
  assert.deepEqual(game.calls, ["smart", "free"]);
});
