import assert from "node:assert/strict";
import { test } from "node:test";
import { audioDebug, installAudio } from "@/game/audio";
import { courseFixture } from "@/game/m2-test-fixture";

/** Stands in for the browser's sound device, which a call or another app can interrupt at any time. */
class Device extends EventTarget {
  state = "suspended";
  currentTime = 0;
  destination = {};
  createGain() {
    return { connect() {}, disconnect() {}, gain: { value: 1, setTargetAtTime() {} } };
  }
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
    return Promise.resolve();
  }
  resume() { return this.become("running"); }
  close() { return this.become("closed"); }
}

// Input on the open card never retries sound by itself, and controller presses are not page
// input at all. The button has to restart it.
for (const choice of ["continueFromCrest", "returnFromCrest"] as const) {
  test(`${choice} restarts sound that was interrupted behind the crest card`, (t) => {
    const devices: Device[] = [];
    Object.assign(window, { AudioContext: class extends Device { constructor() { super(); devices.push(this); } } });
    // Music alone. Effects would need a whole synthesizer from the stand-in.
    const stop = installAudio({ load: () => ({ mix: { music: 1, effects: 0 }, warning: null }), save: () => null });
    const { sim, input, tick } = courseFixture("meadow", { x: 0, y: 4.45, z: -17.2 });
    t.after(() => { input.dispose(); stop(); Reflect.deleteProperty(window, "AudioContext"); });
    tick();
    assert.equal(sim.mode, "crest");
    assert.equal(audioDebug().state, "running");

    void devices[0].become("suspended");
    assert.equal(audioDebug().state, "suspended");
    assert.ok(sim[choice]());

    assert.equal(sim.mode, "play");
    assert.equal(audioDebug().state, "running");
  });
}
