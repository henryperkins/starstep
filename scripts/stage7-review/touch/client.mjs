import { load, start } from "./engine.mjs";
import { pins, keys } from "./session.mjs";
export { start };

const get = (id) => document.getElementById(id);
const sheet = get("sheet"),
  stage = get("stage"),
  review = get("review");
const buttons = [get("watch"), get("playLive")];
const status = (s, error = false) => {
  get("status").textContent = s;
  get("status").toggleAttribute("data-error", error);
};
function menu() {
  stage.inert = true;
  sheet.hidden = false;
  sheet.scrollTop = 0;
  sheet.querySelector("h1").focus({ preventScroll: true });
}
let current;
function setup() {
  current = null;
  review.hidden = true;
  get("setup").hidden = false;
  buttons.forEach((b) => (b.disabled = false));
  menu();
  status(
    innerWidth +
      " × " +
      innerHeight +
      " · " +
      (innerWidth > innerHeight ? "Landscape" : "Portrait") +
      " · Practice only",
  );
}
const frame = () => new Promise(requestAnimationFrame);
const clock = () => new Date().toISOString();
async function attempt(live) {
  const mode = document.querySelector("input[name=look]:checked").value;
  const slow = !live && get("slow").checked;
  const viewport = [innerWidth, innerHeight];
  buttons.forEach((b) => (b.disabled = true));
  status("Loading the approach…");
  const recorded = clock();
  let cancelReason,
    session,
    firstPress = null;
  function cancel() {
    cancelReason = "Attempt ended. Start again when ready.";
  }
  function resize() {
    if (innerWidth !== viewport[0] || innerHeight !== viewport[1])
      cancelReason = "The viewport changed. Repeat in one orientation.";
  }
  function visibility() {
    if (document.hidden) cancelReason = "The tab was hidden. Please repeat.";
  }
  function onKey() {
    cancelReason = "Keyboard input detected. Repeat using the on-screen controls.";
  }
  function onPointer(e) {
    if (!live || firstPress || e.target.closest("button")?.textContent?.trim() !== "Jump") return;
    firstPress = { kind: e.pointerType, trusted: e.isTrusted };
  }
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", onKey);
  stage.addEventListener("pointerdown", onPointer, true);
  document.addEventListener("visibilitychange", visibility);
  try {
    session = await start({ live, mode, cancel });
    const ready = performance.now();
    if (cancelReason) throw Error(cancelReason);
    stage.inert = !live;
    sheet.hidden = true;
    if (live) {
      while (!session.ready && !cancelReason) {
        if (performance.now() - ready > 30000)
          cancelReason = "No jump in 30 seconds. Tap Jump to start the next attempt.";
        await frame();
      }
    }
    if (cancelReason) throw Error(cancelReason);
    const first = performance.now(),
      stepMs = (slow ? 5000 : 1000) / 60;
    let nextDue = first + (live ? 0 : 550);
    const rendered = [];
    while (session.tick < keys.length) {
      const now = await frame();
      if (cancelReason) throw Error(cancelReason);
      if (now < nextDue) continue;
      let count = 0;
      do {
        session.next();
        nextDue += stepMs;
        // Retain each critical frame even if a slow device falls behind.
        if (session.tick >= 609 && session.tick <= 614) break;
        count++;
      } while (nextDue <= now && count < 3 && session.tick < keys.length);
      session.draw();
      rendered.push({ tick: session.tick, ms: now - first });
    }
    const result = session.finish();
    const contacts = result.frames.filter(({ tick, state }, i) => {
      if (tick <= 586 || !state.grounded) return false;
      const prev = result.frames[i - 1].state;
      return !prev.grounded || prev.support !== state.support;
    });
    current = {
      schema: "starstep/timber-touch/1",
      runtime: pins.runtime,
      art: pins.study,
      routeSha256: pins.routeSha256,
      assets: pins.assets,
      recorded,
      completed: clock(),
      mode,
      source: live ? "live jump after scripted approach" : "scripted touch replay",
      firstPress,
      slow,
      rendered,
      ...result,
    };
    const names = { 15: "grass apron", 19: "launch deck", 20: "far deck" };
    const trace = contacts.map(
      ({ state, tick }) =>
        (names[state.support] ?? "support " + state.support) + " at tick " + tick,
    );
    status(
      (live ? "Jump attempt" : "Scripted replay") +
        " · " +
        (mode === "A" ? "Toon A" : "Graybox") +
        " · " +
        viewport.join(" × "),
    );
    get("outcome").textContent =
      (contacts.length
        ? "Pip touched the " + trace.join(", then the ") + ". "
        : "No touchdown in this attempt. ") +
      result.last.health +
      " health. " +
      (result.last.found.length ? "A crest was earned." : "No crest earned.");
    for (const k of ["ring", "feet", "note"]) review.elements.namedItem(k).value = "";
    get("setup").hidden = true;
    review.hidden = false;
    menu();
  } catch (e) {
    setup();
    status(e.message, true);
  } finally {
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", onKey);
    stage.removeEventListener("pointerdown", onPointer, true);
    document.removeEventListener("visibilitychange", visibility);
    session?.dispose();
  }
}

function download(event) {
  event.preventDefault();
  if (!current) return;
  const observation = Object.fromEntries(new FormData(review));
  observation.model = observation.model.trim();
  if (!observation.model) {
    status("Enter the phone model, OS and browser.", true);
    return;
  }
  const { viewport } = current.profile;
  const tag = viewport[0] > viewport[1] ? "landscape" : "portrait";
  const file =
    [
      "Timber",
      tag,
      current.mode,
      current.source.startsWith("live") ? "attempt" : "replay",
      current.completed.replace(/[^0-9]/g, ""),
    ].join("-") + ".json";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ ...current, observation }, null, 2)], { type: "application/json" }),
  );
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  status("Download requested. Keep the JSON file with your device results.");
  sheet.scrollTop = 0;
}

if (new URLSearchParams(location.search).has("inspect")) {
  sheet.hidden = true;
  stage.inert = true;
} else {
  stage.inert = true;
  get("again").onclick = setup;
  get("watch").onclick = () => attempt(false);
  get("playLive").onclick = () => attempt(true);
  review.onsubmit = download;
  window.addEventListener("resize", () => {
    if (!sheet.hidden && review.hidden && !buttons[0].disabled) setup();
  });
  load()
    .then(setup)
    .catch((e) => status(e.message, true));
}
