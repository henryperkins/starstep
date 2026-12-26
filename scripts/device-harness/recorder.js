// Read-only STARSTEP session recorder, injected by scripts/device-harness/server.mjs (and by
// budget.mjs through an init script). It records cold-start timing, per-course frame intervals in
// play mode, progression, input modality, gamepad identity, orientation and visibility, reading the
// production `window.__controlsTest.snapshot()` only. It never sends input or changes game state,
// and records no tester identity. Uploads go to /__starstep-harness/report every 15 s and on hide.
(() => {
  if (window.__starstepHarness) return;
  const config = window.__starstepHarnessConfig || {};
  const BIN_MS = 0.25; // Must match server.mjs.
  const BINS = 1000; // 0-250 ms; larger intervals land in the overflow bin.
  const MAX_TIMELINE = 2000;
  const MAX_LIST = 300;
  const now = () => performance.now();
  const newId = () => (crypto.randomUUID ? crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12));
  const label = new URLSearchParams(location.search).get("device");
  const record = {
    version: 1,
    session: newId(),
    label: label ? label.slice(0, 80) : null,
    timeOrigin: performance.timeOrigin,
    meta: {
      ua: navigator.userAgent,
      platform: (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || null,
      screen: { w: screen.width, h: screen.height },
      dpr: devicePixelRatio,
      cores: navigator.hardwareConcurrency || null,
      memoryGb: navigator.deviceMemory || null,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      path: location.pathname + location.search,
      gpu: null,
    },
    cold: {
      navigation: null, titleModeAt: null, titleAt: null, firstInputAt: null, firstInputType: null,
      startClickAt: null, playAt: null, resourcesAtTitle: null, resourcesAtPlay: null,
    },
    frames: {},
    found: [],
    timeline: [],
    courseEntries: [],
    inputs: {},
    gamepads: [],
    viewports: [],
    visibility: [],
    dropped: 0,
  };
  const push = (list, entry, max = MAX_LIST) => {
    if (list.length < max) list.push(entry);
    else record.dropped++;
  };

  const resources = (withPaths) => {
    const entries = performance.getEntriesByType("resource").filter((e) => e.name.indexOf("/__starstep-harness/") < 0);
    const nav = performance.getEntriesByType("navigation")[0];
    const sum = (key) => entries.reduce((total, e) => total + (e[key] || 0), 0) + ((nav && nav[key]) || 0);
    const out = { count: entries.length, transfer: sum("transferSize"), encoded: sum("encodedBodySize"), decoded: sum("decodedBodySize") };
    if (withPaths) {
      const paths = entries.map((e) => {
        try { return new URL(e.name).pathname; } catch { return e.name; }
      });
      out.paths = Array.from(new Set(paths)).slice(0, MAX_LIST);
    }
    return out;
  };
  const navigationTiming = () => {
    const n = performance.getEntriesByType("navigation")[0];
    if (!n) return null;
    const keys = ["responseStart", "domInteractive", "domContentLoadedEventEnd", "loadEventEnd", "transferSize", "encodedBodySize", "decodedBodySize"];
    const out = {};
    for (const key of keys) out[key] = n[key] == null ? null : n[key];
    return out;
  };
  const titleActions = new Set(["Start", "Continue", "Play this session"]);
  const isStart = (element) => {
    const button = element && element.closest && element.closest("button");
    return Boolean(button && titleActions.has(button.textContent.trim()));
  };
  const startVisible = () => Array.prototype.some.call(document.querySelectorAll("button"),
    (b) => titleActions.has(b.textContent.trim()) && b.offsetParent !== null && !b.disabled);

  const onInput = (kind) => (event) => {
    if (!event.isTrusted) return;
    const type = kind === "pointer" ? "pointer-" + (event.pointerType || "unknown") : kind;
    record.inputs[type] = (record.inputs[type] || 0) + 1;
    if (record.cold.titleAt != null && record.cold.firstInputAt == null) {
      record.cold.firstInputAt = now();
      record.cold.firstInputType = type;
    }
  };
  addEventListener("pointerdown", onInput("pointer"), { capture: true, passive: true });
  addEventListener("keydown", onInput("key"), { capture: true, passive: true });
  addEventListener("touchstart", onInput("touch"), { capture: true, passive: true });
  addEventListener("click", (event) => {
    if (record.cold.playAt == null && record.cold.titleAt != null && isStart(event.target)) record.cold.startClickAt = now();
  }, { capture: true, passive: true });
  const padEvent = (type) => (event) => push(record.gamepads,
    { t: now(), type, id: String(event.gamepad.id).slice(0, 120), mapping: event.gamepad.mapping || "" });
  addEventListener("gamepadconnected", padEvent("connected"));
  addEventListener("gamepaddisconnected", padEvent("disconnected"));
  let lastViewport = "";
  const viewport = () => {
    const orientation = (screen.orientation && screen.orientation.type) || (innerWidth > innerHeight ? "landscape" : "portrait");
    const key = innerWidth + "x" + innerHeight + ":" + orientation;
    if (key === lastViewport) return;
    lastViewport = key;
    push(record.viewports, { t: now(), w: innerWidth, h: innerHeight, orientation });
  };
  addEventListener("resize", viewport, { passive: true });
  viewport();

  let visible = document.visibilityState === "visible";
  let lastFrame = null;
  let frame = 0;
  let state = { mode: null, course: null };
  let previousKey = "";
  let previousCourse = null;
  let gpuRead = false;

  function readGpu() {
    // Only after the game has created its WebGL context (title is up), so this cannot create one.
    gpuRead = true;
    try {
      const canvas = document.querySelector("canvas");
      const gl = canvas && (canvas.getContext("webgl2") || canvas.getContext("webgl"));
      if (!gl) return;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      record.meta.gpu = {
        vendor: gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR),
        renderer: gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        version: gl.getParameter(gl.VERSION),
      };
    } catch {
      record.meta.gpu = null;
    }
  }

  function poll() {
    let snap = null;
    try {
      snap = window.__controlsTest && window.__controlsTest.snapshot();
    } catch {
      snap = null;
    }
    if (!snap) return;
    const canvas = document.querySelector("canvas[data-pip-model][data-save-version]");
    if (canvas && !record.assets) {
      const { campaign, skykeep, pipDigest, pipModel, saveVersion } = canvas.dataset;
      // The actor can finish loading several frames before the courtyard.
      // Preserve independent cold timings while waiting for a settled identity.
      if (campaign && skykeep === "illustrated" && pipDigest && pipModel === "production" && saveVersion) {
        record.assets = { campaign, skykeep, pipDigest, pipModel, saveVersion };
        record.buildDigest = config.buildDigest;
      }
    }
    state = snap;
    const t = now();
    const cold = record.cold;
    if (snap.mode === "title" && cold.titleModeAt == null) cold.titleModeAt = t;
    if (cold.titleAt == null && snap.mode === "title" && startVisible()) {
      cold.titleAt = t;
      cold.navigation = navigationTiming();
      cold.resourcesAtTitle = resources(false);
    }
    if (cold.titleAt != null && !gpuRead) readGpu();
    if (cold.playAt == null && cold.titleAt != null && snap.mode === "play" && snap.grounded) {
      cold.playAt = t;
      cold.resourcesAtPlay = resources(true);
    }
    const found = snap.found || [];
    if (found.length !== record.found.length) record.found = found.slice(0, 32);
    const warning = snap.saveWarning ? String(snap.saveWarning).slice(0, 80) : null;
    const key = [snap.mode, snap.course, found.length, snap.health, warning].join("|");
    if (key !== previousKey) {
      previousKey = key;
      push(record.timeline, [Math.round(t), snap.mode, snap.course, found.length, snap.health, warning], MAX_TIMELINE);
    }
    if (snap.course !== previousCourse) {
      previousCourse = snap.course;
      const r = resources(false);
      push(record.courseEntries, { t: Math.round(t), course: snap.course, resources: r.count, transfer: r.transfer });
    }
    try {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      if (pads.some((p) => p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.3))) {
        record.inputs.gamepad = (record.inputs.gamepad || 0) + 1;
      }
    } catch { /* Gamepads need a secure context. */ }
  }

  function step(time) {
    requestAnimationFrame(step);
    try {
      frame++;
      if (record.cold.playAt == null || frame % 15 === 0) poll();
      if (visible && lastFrame != null && state.mode === "play") {
        const interval = time - lastFrame;
        const bucket = record.frames[state.course] || (record.frames[state.course] = { n: 0, sum: 0, max: 0, over50: 0, over100: 0, bins: {} });
        bucket.n++;
        bucket.sum += interval;
        if (interval > bucket.max) bucket.max = interval;
        if (interval > 50) bucket.over50++;
        if (interval > 100) bucket.over100++;
        const index = Math.min(BINS, Math.floor(interval / BIN_MS));
        bucket.bins[index] = (bucket.bins[index] || 0) + 1;
      }
      lastFrame = visible ? time : null;
    } catch { /* Never interfere with the game. */ }
  }
  requestAnimationFrame(step);

  const payload = () => Object.assign({}, record, { sentAt: Date.now() });
  function upload(final) {
    if (config.upload === false || !record.assets) return;
    try {
      const body = JSON.stringify(Object.assign(payload(), { final: Boolean(final) }));
      const url = "/__starstep-harness/report";
      if (final && body.length < 60000 && navigator.sendBeacon
        && navigator.sendBeacon(url, new Blob([body], { type: "application/json" }))) return;
      fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: body.length < 60000 })
        .catch(() => {});
    } catch { /* Best effort. */ }
  }
  document.addEventListener("visibilitychange", () => {
    visible = document.visibilityState === "visible";
    lastFrame = null;
    push(record.visibility, { t: Math.round(now()), state: document.visibilityState });
    if (!visible) upload(true);
  });
  addEventListener("pagehide", () => upload(true));
  setInterval(() => {
    if (visible) upload(false);
  }, 15000);

  window.__starstepHarness = { payload, upload };
})();
