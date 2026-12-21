// Page-side helper for scripts/desktop-soak/run.mjs, injected with agent-browser --init-script.
// Inactive outside the soak origin (127.0.0.1:8092).
(() => {
  if (location.hostname !== "127.0.0.1" || location.port !== "8092") return;
  const section = window.__soakSection ?? null;
  const full = !!section?.finish;
  const frames = (callback) => new Promise((resolve, reject) => {
    const start = performance.now();
    const step = (now) => {
      try {
        const result = callback(now, now - start);
        if (result !== undefined) resolve(result);
        else requestAnimationFrame(step);
      } catch (error) {
        reject(error);
      }
    };
    requestAnimationFrame(step);
  });
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const snapshot = () => window.__controlsTest?.snapshot();
  const storage = () => JSON.parse(localStorage.getItem(section ? "starstep-save-v2" : "starstep-save-v1"));
  function savedMute(muted) {
    return frames((_now, elapsed) => {
      const saved = storage();
      if ((section ? saved?.settings.muted : saved?.muted) === muted && snapshot()?.muted === muted) return saved;
      if (elapsed > 5000) throw Error("Mute change was not saved");
    });
  }
  const audio = { contexts: [], states: [], starts: 0 };
  const loops = new Set();
  const decoded = new WeakMap();
  const tracks = new Set(section ? Object.values(section.music).flat() : []);
  if (window.AudioContext) {
    const NativeAudioContext = window.AudioContext;
    if (section) {
      // Match the actual decoded bytes to a running loop. Fetch alone misses
      // a decode error, and the shared foley loop is not a course soundtrack.
      const decode = NativeAudioContext.prototype.decodeAudioData;
      NativeAudioContext.prototype.decodeAudioData = function (bytes, ...args) {
        const hash = crypto.subtle.digest("SHA-256", bytes); // before decode detaches the buffer
        const pending = Reflect.apply(decode, this, [bytes, ...args]);
        Promise.all([pending, hash]).then(([buffer, digest]) => {
          decoded.set(buffer, Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(""));
        }, () => {}); // The original promise still rejects. This buffer can never qualify.
        return pending;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const result = Reflect.apply(start, this, args);
        if (this.loop) {
          loops.add(this);
          this.addEventListener("ended", () => loops.delete(this), { once: true });
        }
        return result;
      };
    }
    window.AudioContext = new Proxy(NativeAudioContext, {
      construct(target, args) {
        const context = Reflect.construct(target, args);
        const note = () => audio.states.push({ at: performance.now(), state: context.state });
        audio.contexts.push(context);
        note();
        context.addEventListener("statechange", note);
        return context;
      },
    });
    const startOscillator = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      const result = Reflect.apply(startOscillator, this, args);
      audio.starts++;
      return result;
    };
  }
  const errors = [];
  const interruptions = [];
  window.addEventListener("error", (event) => {
    errors.push({ message: event.message || "resource load error", localPath: event.target?.src ?? null });
  }, true);
  window.addEventListener("unhandledrejection", (event) => errors.push({ message: String(event.reason) }));
  document.addEventListener("visibilitychange", () => interruptions.push({
    at: performance.now(), visible: document.visibilityState, state: snapshot()?.mode,
  }));

  const held = new Set();
  function keys(...next) {
    const event = (kind, code) => window.dispatchEvent(new KeyboardEvent(kind, { bubbles: true, cancelable: true, code }));
    for (const code of held) if (!next.includes(code)) { event("keyup", code); held.delete(code); }
    for (const code of next) if (!held.has(code)) { event("keydown", code); held.add(code); }
  }
  const button = (label) => [...document.querySelectorAll("button")].find((element) =>
    element.getAttribute("aria-label") === label || element.textContent.trim() === label);
  function click(label) {
    const element = button(label);
    if (!element) throw Error("Missing UI button: " + label + " in " + snapshot()?.mode);
    element.click();
  }
  function settled(mode, course = undefined, grounded = false) {
    return frames((now, elapsed) => {
      const state = snapshot();
      if (state?.mode === mode && (!course || state?.course === course) && (!grounded || state.grounded)) {
        return { at: now, state };
      }
      if (elapsed > 5000) throw Error("Expected " + [mode, course, grounded].join("/") + ", actual " + JSON.stringify(state));
    });
  }
  function audioState() {
    return {
      contexts: audio.contexts.map(({ state, currentTime, sampleRate }) => ({ state, currentTime, sampleRate })),
      starts: audio.starts, stateChanges: audio.states.slice(),
    };
  }
  const hero = section?.hero ?? window.__pipProof?.expected ?? { model: "craft" };
  const expectedKeep = section ? section.skykeep : "illustrated";
  const assets = (canvas) => ({
    pipModel: canvas?.dataset.pipModel ?? null, skykeep: canvas?.dataset.skykeep ?? null,
    ...(section ? { ringArt: canvas?.dataset.ringArt ?? null, emberArt: canvas?.dataset.emberArt ?? null,
      ...(full ? { crownArt: canvas?.dataset.crownArt ?? null } : {}),
      musicSha256: [...loops].filter((source) => source.context.state === "running")
      .map((source) => decoded.get(source.buffer)).filter((id) => tracks.has(id)).sort() } : {}),
    ...(hero.model === "production" ? { pipSha256: window.__pipProof?.observed ?? null }
      : section ? { pipSha256: canvas?.dataset.pipDigest ?? null } : {}),
  });
  const illustrated = section?.identity.treatment === "illustrated";
  const readyAssets = (art, course) => art.pipModel === hero.model && art.pipSha256 === hero.sha256 &&
    art.skykeep === (course === "keep" ? expectedKeep : null) &&
    (!section || (art.ringArt === (illustrated && course === "clouds" ? "illustrated" : null) &&
      art.emberArt === (illustrated && course === "ember" ? "illustrated" : null) &&
      (!full || art.crownArt === (illustrated && course === "crown" ? "illustrated" : null)) &&
      art.musicSha256.join() === (snapshot()?.mode === "title" ? "" : section.music[course].join())));

  // Before the route starts, after remount and on reload, observe the game
  // that actually opened. Never use expected identity as the observation.
  function readyTitle() {
    return frames((_now, elapsed) => {
      const canvas = document.querySelector("canvas");
      const art = assets(canvas);
      if (snapshot()?.mode === "title" && readyAssets(art, "keep")) return renderState();
      if (art.skykeep === "fallback" || elapsed > 15000) throw Error("Title assets did not match: " + JSON.stringify(art));
    });
  }
  async function playSectionRoute() {
    if (!section || storage() !== null) throw Error("Expected a new M3 section origin");
    if (full) {
      const proof = await window.__starstepQA.campaignTour();
      return { ...proof, persisted: storage() };
    }
    const [{ sectionRoute }, { playSection }, { browserReviewDeps }] = await Promise.all([
      import("/src/game/m3-routes.ts"), import("/src/game/m3-route-runner.ts"), import("/src/game/review-boot.ts"),
    ]);
    const route = sectionRoute(section.identity.stage);
    const { snapshot: result, ...proof } = await playSection(route, section.identity.treatment, browserReviewDeps());
    return { ...proof, result, expected: route.expected, persisted: storage() };
  }
  // Store long-running results in this page, independent of the CLI's
  // per-command timeout. Rejections stay visible to the host.
  let running = false, outcome;
  function beginTour(revisit = false) {
    if (!full || running) throw Error("Unexpected full campaign tour request");
    outcome = undefined;
    running = true;
    (revisit ? crownReturn() : playSectionRoute()).then(
      value => { outcome = { value }; },
      error => { outcome = { error: error.stack ?? String(error) }; },
    ).finally(() => { running = false; });
    return true;
  }
  function readTour() {
    if (!outcome || running) throw Error("Campaign tour still running");
    if (outcome.error) throw Error(outcome.error);
    return outcome.value;
  }
  function liveSave() {
    return { ...window.__starstepQA.campaignSave(), persisted: storage() };
  }
  function renderState() {
    const canvas = document.querySelector("canvas");
    const gl = canvas?.getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return { state: snapshot(), assets: assets(canvas), review: JSON.parse(canvas?.dataset.campaign ?? canvas?.dataset.review ?? "null"),
      metrics: window.__starstepRender?.(), timeOrigin: performance.timeOrigin,
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
      viewport: [innerWidth, innerHeight, devicePixelRatio], canvas: canvas && [canvas.width, canvas.height] };
  }
  // Keep transition timing at first ground contact. Inspect the camera and
  // resource counts only after the actual art has been submitted. No trace or
  // resource polling runs during the timed traversal windows.
  async function settledResources(course) {
    const canvas = document.querySelector("canvas");
    const transientMaximums = {};
    let readyFrames = 0;
    let groundedAt;
    await frames((_now, elapsed) => {
      const state = snapshot();
      const art = assets(canvas);
      if (state?.course !== course || state.mode !== "play" || !state.grounded ||
        !canvas.isConnected || [art.skykeep, art.ringArt, art.emberArt, art.crownArt].includes("fallback") || elapsed > 15000) {
        throw Error("Scene failed to settle: " + JSON.stringify({ course, state, art }));
      }
      for (const [name, value] of Object.entries(window.__starstepRender())) {
        transientMaximums[name] = Math.max(value, transientMaximums[name] ?? 0);
      }
      // Spawn impact still shakes the camera on grounded frames. Even
      // the strongest impulse (0.2) drops below 0.01 in 0.50 simulated
      // seconds. Observe all resources in the meantime. Keep the original
      // transition time and require exact equality of the sampled views.
      groundedAt ??= state.tick;
      if (readyAssets(art, course)) {
        if (++readyFrames >= 3 && state.tick - groundedAt >= 0.52) return true;
      } else readyFrames = 0;
    });
    const qa = window.__starstepQA;
    qa.startTrace();
    let trace;
    try {
      await frames(() => true);
    } finally {
      trace = qa.stopTrace();
    }
    const sample = trace.resources[0];
    if (section && trace.content !== section.identity.content) throw Error("Recorded a different course fingerprint");
    if (trace.truncated || !sample?.camera || sample.course !== course || sample.mode !== "play") {
      throw Error("No matching camera and renderer counters for " + course);
    }
    const { eye, look, fov, aspect } = sample.camera;
    return { ...renderState(), metrics: sample.counts, camera: { eye, look, fov, aspect },
      at: performance.now(), groundedAt, transientMaximums };
  }
  async function measureArrival(transition) {
    const course = transition.state.course;
    const ready = await settledResources(course);
    const repeated = await settledResources(course);
    return { ...transition, ready, repeated };
  }
  let titleTiming;
  let startClick;
  let firstGroundedMs;
  const navigation = performance.getEntriesByType("navigation")[0];
  document.addEventListener("click", (event) => {
    if (event.target.closest("button")?.textContent.trim() === "Start" && startClick === undefined) {
      startClick = performance.now();
      frames((now, elapsed) => {
        if (snapshot()?.mode === "play" && snapshot()?.course === "keep" && snapshot().grounded) {
          firstGroundedMs = now;
          performance.mark("soak-first-playable-hub");
          return true;
        }
        if (elapsed > 10000) return false;
      });
    }
  }, true);
  frames((now, elapsed) => {
    if (snapshot()?.mode === "title" && button("Start")?.getBoundingClientRect().width > 0) {
      titleTiming = now;
      performance.mark("soak-title-interactive");
      return true;
    }
    if (elapsed > 60000) return false;
  });

  async function gate(course) {
    const target = section ? section.gates[course] : {
      meadow: { x: -8, lane: -8, z: -9.2 }, clouds: { x: 0, lane: 4, z: -9.2 }, ember: { x: 8, lane: 8, z: -9.2 },
    }[course];
    if (!target) throw Error("Unbound destination: " + course);
    const { x: destination, lane: approachLane, z: gateZ } = target;
    const from = snapshot();
    if (from.course !== "keep" || Math.abs(from.x) > 1 || Math.abs(from.z - 16) > 1) {
      throw Error("Gate travel requires the normal hub spawn: " + JSON.stringify(from));
    }
    try {
      await frames((_now, elapsed) => {
        const { x } = snapshot();
        if (Math.abs(x - approachLane) <= .48) return true;
        if (elapsed > 2400) throw Error("Gate lane unreachable");
        keys(x < approachLane ? "KeyD" : "KeyA");
      });
      await frames((_now, elapsed) => {
        const { x, z } = snapshot();
        if (z <= gateZ + (course === "crown" ? 1.3 : .4)) return true;
        if (elapsed > 7000) throw Error("Gate corridor unreachable: " + JSON.stringify({ x, z, course }));
        keys("KeyW", ...(x - approachLane > .65 ? ["KeyA"] : approachLane - x > .65 ? ["KeyD"] : []));
      });
      if (approachLane !== destination) await frames((_now, elapsed) => {
        const { x } = snapshot();
        if (Math.abs(x - destination) <= .7) return true;
        if (elapsed > 2400) throw Error("Gate approach unreachable");
        keys(x < destination ? "KeyD" : "KeyA");
      });
      const beforeInteract = snapshot();
      if (Math.hypot(beforeInteract.x - destination, beforeInteract.z - gateZ) >= 1.75) {
        throw Error("Missed gate trigger: " + JSON.stringify(beforeInteract));
      }
      const prompt = [...document.querySelectorAll("p")].find((p) => p.textContent.startsWith("G ·"))?.textContent ?? null;
      const requestedAt = performance.now();
      performance.mark("soak-gate-" + course);
      keys("KeyG");
      const arrive = await settled("play", course, true);
      performance.mark("soak-course-" + course);
      return measureArrival({ requestedAt, prompt, from, beforeInteract, elapsedMs: arrive.at - requestedAt, ...renderState() });
    } finally {
      keys();
    }
  }

  let sample;
  let last;
  const capture = (now) => {
    if (sample) {
      if (last !== undefined && document.visibilityState === "visible") sample.timestamps.push(now);
      else if (last === undefined) sample.initial = now;
      last = now;
    }
    requestAnimationFrame(capture);
  };
  requestAnimationFrame(capture);

  // Browser key listeners receive ordinary key codes. Waypoints are bounded
  // relative to each course's starting platform, then short jumps vary the load.
  async function traverse(seconds) {
    const from = snapshot();
    const bounds = section ? section.bounds[from.course] : {
      keep: { x: 3, front: 13, back: 18 },
      meadow: { x: 3.8, front: 5.5, back: 18 },
      clouds: { x: 2.4, front: -3, back: 3 },
      ember: { x: 1.8, front: -2, back: 2 },
    }[from.course];
    const waypoints = [[bounds.x, bounds.front], [-bounds.x, bounds.front],
      [-bounds.x, bounds.back], [bounds.x, bounds.back]];
    let next = 0;
    let distance = 0;
    let previous = from;
    let jumps = 0;
    let lastJump = -4000;
    sample = { timestamps: [], course: from.course, requestedSeconds: seconds };
    last = undefined;
    try {
      await frames((now, elapsed) => {
        if (elapsed >= seconds * 1000) return true;
        const current = snapshot();
        if (current?.mode !== "play" || current.course !== from.course) {
          throw Error("Gameplay stopped during traversal: " + JSON.stringify(current));
        }
        distance += Math.hypot(previous.x - current.x, previous.z - current.z);
        previous = current;
        let [x, z] = waypoints[next];
        if (Math.hypot(x - current.x, z - current.z) < 1.0) {
          next = (next + 1) % waypoints.length;
          [x, z] = waypoints[next];
        }
        if (current.grounded && elapsed - lastJump > 3200) {
          lastJump = elapsed;
          jumps++;
        }
        keys(...(Math.abs(x - current.x) > .42 ? [x > current.x ? "KeyD" : "KeyA"] : []),
          ...(Math.abs(z - current.z) > .42 ? [z > current.z ? "KeyS" : "KeyW"] : []),
          ...(elapsed - lastJump < 160 ? ["Space"] : []));
      });
      return { ...sample, measuredMs: performance.now() - sample.initial, from, end: snapshot(), distance, jumps };
    } finally {
      keys();
      sample = undefined;
    }
  }
  function cold() {
    const timing = navigation?.toJSON();
    return { titleMs: titleTiming, clickMs: startClick, firstGroundedMs, navigation: timing,
      resources: performance.getEntriesByType("resource").map(({ name, transferSize, duration, initiatorType }) => ({
        path: new URL(name).pathname, transferSize, duration, initiatorType,
      })) };
  }
  async function crownReturn() {
    await restart();
    await settledResources("crown");
    const before = performance.now();
    const tour = await window.__starstepQA.campaignTour(true);
    const arrive = await settled("play", "keep", true);
    return measureArrival({ requestedAt: before, elapsedMs: arrive.at - before,
      crown: { gates: tour.gates, portals: tour.portals, checkpoints: tour.checkpoints,
        awards: tour.awards, ticks: tour.ticks, traceDigest: tour.traceDigest },
      ...renderState() });
  }
  async function returnHub() {
    click("Pause");
    await settled("pause");
    const before = performance.now();
    const returnButton = document.querySelector('[data-pause-action="hub"]');
    if (!returnButton) throw Error("Missing Return to hub");
    returnButton.click();
    const arrive = await settled("play", "keep", true);
    return measureArrival({ requestedAt: before, elapsedMs: arrive.at - before, ...renderState() });
  }
  async function remount() {
    const router = window.__TSR_ROUTER__;
    if (!router) throw Error("Missing client router");
    const canvas = document.querySelector("canvas");
    await router.navigate({ to: "/__starstep-soak-offscreen" });
    await frames((_now, elapsed) => {
      if (!canvas.isConnected && !window.__controlsTest && !window.__starstepRender) return true;
      if (elapsed > 5000) throw Error("Canvas or diagnostic remained mounted");
    });
    // The router JSON-quotes numeric strings. Numeric flags preserve
    // the literal ?diag=1&campaignTour=1 consumed by the local QA surface.
    await router.navigate({ to: "/", search: { diag: 1, ...(full ? { campaignTour: 1 } : {}) } });
    await settled("title");
    const restored = snapshot();
    if (document.querySelector("canvas") === canvas) throw Error("Canvas was not replaced");
    return { restored, metrics: window.__starstepRender?.(), timeOrigin: performance.timeOrigin };
  }
  async function contextInterruption() {
    const gl = document.querySelector("canvas")?.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!extension) return { supported: false };
    keys("KeyW");
    extension.loseContext();
    await settled("pause");
    const lost = await frames((_now, elapsed) => {
      const text = document.querySelector("[role=alert]")?.textContent;
      if (text || elapsed > 2000) return text ?? "";
    });
    if (!lost?.includes("Waiting for graphics recovery")) throw Error("Context lost without recovery UI");
    await wait(500);
    extension.restoreContext();
    await frames((_now, elapsed) => {
      if (!gl.isContextLost() && !document.querySelector("[role=alert]")) return true;
      if (elapsed > 6000) throw Error("Context restore did not clear the error");
    });
    keys();
    if (snapshot()?.mode !== "pause") throw Error("Graphics restore should require intentional resume");
    click("Resume");
    await settled("play");
    const initial = snapshot();
    keys("KeyW");
    try {
      await frames((_now, elapsed) => {
        if (snapshot().z < initial.z - .45) return true;
        if (elapsed > 1800) throw Error("Movement absent after graphics restore");
      });
    } finally {
      keys();
    }
    return { supported: true, lost, pausedUntilResume: true, movementAfterResume: true };
  }
  async function restart() {
    click("Pause");
    await settled("pause");
    click("Restart course");
    await settled("play", snapshot().course, true);
  }
  window.__desktopSoak = {
    beginTour, readTour, tourReady: () => !!outcome && !running, liveSave,
    snapshot, storage, savedMute, readyTitle, playSectionRoute, audioState, interruptions, errors, renderState, cold, settled, settledResources, gate, traverse,
    returnHub, remount, contextInterruption, restart, click, keys, wait,
  };
})();
