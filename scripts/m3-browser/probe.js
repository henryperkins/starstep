/* global fixedFrames */
// Injected by agent-browser only into the test origin. Time the existing game
// loop, leave all other animation frames (React, layout, gamepads) alone.
// No imports, player setters, debug keys or direct game commands.
const snap = () => window.__controlsTest?.snapshot();
const canvas = () => document.querySelector("canvas[data-pip-model]");
const action = id => document.querySelector('[data-pause-action="' + id + '"]:not(:disabled)');
performance.setResourceTimingBufferSize(3000);
const key = "starstep-save-v2";
const faults = [], errors = [], events = [], history = [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
let loop, queued, realtime = false, now = 0, frameCount = 0;
if (fixedFrames) {
  const schedule = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => {
    // Game installs its read-only snapshot surface immediately before
    // registering the first frame. Keep only that self-scheduling callback.
    if (!loop && window.__controlsTest) loop = callback;
    if (callback !== loop || realtime) return schedule(callback);
    queued = true;
    return -1;
  };
}
// Hand the game back to native rAF for traversal timing. The deterministic
// setup stops here. This document cannot switch back to scripted frames.
function releaseClock() {
  if (!fixedFrames || !queued || realtime) throw Error("No controlled game loop");
  keys([]);
  realtime = true;
  queued = false;
  requestAnimationFrame(loop);
}
function frame(ticks = 1) {
  if (!queued || !fixedFrames) throw Error("Game did not schedule a frame");
  queued = false;
  // Each frame runs at most three fixed ticks. A small margin avoids
  // losing the first tick to rounding. Never accrue a full extra tick.
  now += ticks * (1000 / 60 + .00001);
  frameCount++;
  window.studyMeter?.start();
  loop(now);
  window.studyMeter?.finish();
  if (!queued) throw Error("Game loop stopped");
}
window.addEventListener("error", e => errors.push(e.message || e.target?.src || "resource error"), true);
window.addEventListener("unhandledrejection", e => errors.push(String(e.reason)));
for (const name of ["focus", "blur", "pageshow", "visibilitychange"]) {
  (name === "visibilitychange" ? document : window).addEventListener(name, () => {
    events.push({ name, visible: document.visibilityState, at: performance.now(), mode: snap()?.mode });
  });
}
const held = new Set();
function keys(next) {
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  for (const code of held) if (!next.includes(code)) { send("keyup", code); held.delete(code); }
  for (const code of next) if (!held.has(code)) { send("keydown", code); held.add(code); }
}
function read() {
  const data = canvas()?.dataset;
  return {
    s: snap(), raw: localStorage.getItem(key), text: document.body.innerText,
    focus: document.activeElement?.dataset.pauseAction || document.activeElement?.tagName,
    dialog: document.querySelector('[role="dialog"]')?.getAttribute("aria-labelledby"),
    still: document.querySelector("[data-ending]")?.dataset.still,
    actions: [...document.querySelectorAll("[data-pause-action]:not(:disabled)")].map(b => b.dataset.pauseAction),
    assets: data ? { ...data } : {}, frameCount, elapsed: now,
    viewport: [innerWidth, innerHeight, devicePixelRatio], overflow: document.documentElement.scrollWidth - innerWidth,
  };
}
function deny(id, kind = "denied") {
  if (faults.some(f => !f.denied)) throw Error("Previous fault did not fire");
  const issue = { id, kind, denied: false };
  faults.push(issue);
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, value) {
    if (this !== localStorage || k !== key || !JSON.parse(value).stars.includes(id)) return write.call(this, k, value);
    Object.assign(issue, { denied: true, before: this.getItem(k), submitted: value, at: performance.now() });
    Storage.prototype.setItem = write;
    if (kind === "denied") throw new DOMException("Controlled crest write denial", "QuotaExceededError");
    const read = Storage.prototype.getItem;
    if (kind === "written") write.call(this, k, value);
    else if (kind !== "lost") throw Error("Unknown storage test");
    issue.after = read.call(this, k);
    Storage.prototype.getItem = function (name) {
      if (this !== localStorage || name !== key) return read.call(this, name);
      Storage.prototype.getItem = read;
      issue.failedRead = true;
      throw new DOMException("Controlled readback interruption", "SecurityError");
    };
  };
}
async function button(id) {
  await wait(0);
  const element = action(id);
  if (!element || !element.getClientRects().length) throw Error("Missing " + id + " in " + JSON.stringify(read()));
  element.click();
  await wait(0);
  // A course letter can sit between a crest decision and its requested
  // transition. Finish it through the visible Continue button.
  if (id !== "letter-done") await readLetter();
}
async function readLetter() {
  if (action("letter-done")) {
    history.push({ letter: true, ...read() });
    await wait(1100); // Respect the game’s one-second accidental-tap guard.
    await button("letter-done");
    if (action("letter-done")) throw Error("Letter did not close after Continue");
  }
}
async function art() {
  const data = canvas()?.dataset;
  if (!data?.campaign || JSON.parse(data.campaign).treatment !== "illustrated") return;
  const name = ({ keep: "skykeep", clouds: "ringArt", ember: "emberArt", crown: "crownArt" })[snap().course];
  if (!name) return;
  const deadline = performance.now() + 15000;
  while (data[name] !== "illustrated") {
    if (data[name] === "fallback" || performance.now() > deadline) throw Error(name + ": " + data[name]);
    await nextPaint();
    frame(0);
  }
}
async function settle() {
  // Cross a real lock boundary before the next game tick. Never infer
  // durability from the passage of time alone.
  await navigator.locks.request(key, () => {});
  await wait(0);
  frame();
  await nextPaint();
  return read();
}
async function ending(kind) {
  const times = [];
  let before = performance.now(), first, last;
  for (let n = 0; n < 90 && !action("skip-reveal") && !action("victory-continue"); n++) {
    frame();
    await nextPaint();
  }
  const arrived = read();
  if (kind === "skip") await button("skip-reveal");
  if (kind === "watch") {
    // Use native animation cadence and wall time for the reveal itself.
    first = before = performance.now();
    while (action("skip-reveal") && performance.now() - first < 4500) {
      await nextPaint();
      const stamp = performance.now();
      times.push(stamp - before);
      frame((stamp - before) * 60 / 1000);
      before = stamp;
      await wait(0);
    }
    last = performance.now();
  }
  await nextPaint();
  return { kind, arrived, result: read(), times, duration: times.length ? last - first : null };
}
async function run(groups) {
  let ticks = 0;
  for (const [length, codes, command] of groups) {
    // Menu returns can change the area during the click, before the
    // first simulation tick. Capture them at the button boundary.
    const prior = command ? { course: snap().course, start: performance.now() } : undefined;
    if (command) await button(command);
    keys(codes);
    for (let i = 0; i < length;) {
      const before = snap();
      const from = !i && prior ? prior.course : before.course;
      const started = !i && prior ? prior.start : performance.now();
      const n = Math.min(3, length - i);
      frame(n);
      ticks += n;
      i += n;
      const after = snap();
      const change = from !== after.course || before.mode !== after.mode ||
        before.checkpointRank !== after.checkpointRank || before.health !== after.health || before.reds !== after.reds;
      if (change) {
        await wait(0);
        if (from !== after.course) await art();
        const entry = from !== after.course ? { from, to: after.course,
          start: started, ready: performance.now() } : undefined;
        history.push({ ticks, codes, entry, ...read() });
      }
      if (after.mode === "crest" && before.mode !== "crest") {
        // A command on the very next tick still needs the actual asynchronous
        // write to have reached the menu. Physics is paused on the card.
        await wait(0);
        for (let j = 0; j < 100 && !snap().saveWarning && snap().durableFound.length < after.found.length; j++) {
          await wait(5);
          frame();
        }
        await wait(0);
        if (!snap().saveWarning && snap().durableFound.length < after.found.length) throw Error("Award timeout");
        history.push({ ticks, award: true, ...read() });
      }
      if (frameCount % 20 === 0) await wait(0);
    }
  }
  await nextPaint();
  return read();
}
function report() {
  const gl = canvas()?.getContext("webgl2");
  const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
  return {
    origin: location.origin, ua: navigator.userAgent, fixedFrames, frameCount,
    renderer: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
    errors, faults, events, history, last: read(),
    resources: performance.getEntriesByType("resource").map(r => [r.name, r.responseStatus, r.transferSize]),
  };
}
window.study = {
  ready: () => !!(snap() && (!fixedFrames || queued) && action("start") && canvas()?.dataset.pipModel === "production"),
  read, report, run, keys, frame, releaseClock, deny, button, readLetter, art, settle, ending,
  guard: () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
};
