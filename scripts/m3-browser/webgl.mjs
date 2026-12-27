// Diagnostic pass only. The P04 frame intervals come from separate,
// uninstrumented native-rAF runs. Do not interpret a fixed tick as wall time.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { browser } from "./driver.mjs";
import { sceneBudget } from "../art-contract.mjs";
import { assertTitle, checkDiagnostics, drive, enter } from "./session.mjs";

function meter() {
  const now = () => performance.now();
  const samples = {}, pending = [], uploads = [];
  const tracked = new WeakMap();
  let gl, timer, renderer, active, current, uploadStart, disjoint = false;
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    const result = get.call(this, kind, ...args);
    if (!gl && result && kind === "webgl2") {
      gl = result;
      timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
      if (timer) gl.getParameter(timer.GPU_DISJOINT_EXT);
    }
    return result;
  };
  const proto = WebGL2RenderingContext.prototype;
  for (const op of ["texImage2D", "texSubImage2D", "texStorage2D", "bufferData", "bufferSubData"]) {
    const upload = proto[op];
    proto[op] = function (...args) {
      const start = now(), result = upload.apply(this, args);
      if (this !== gl) return result;
      const row = { op, start, ms: now() - start, area: current ?? "title" };
      if (op === "texStorage2D") {
        const [, levels, format, width, height] = args;
        Object.assign(row, { levels, format, width, height });
      } else if (op.startsWith("buffer")) {
        const data = args[op === "bufferData" ? 1 : 2];
        row.bytes = data?.byteLength ?? data;
      } else {
        const image = args.at(-1);
        if (image?.width && image.height && !tracked.has(image)) {
          tracked.set(image, true);
          row.source = { width: image.width, height: image.height, rgba8: image.width * image.height * 4 };
        }
      }
      uploads.push(row);
      return result;
    };
  }
  for (const op of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
    const draw = proto[op];
    proto[op] = function (...args) {
      if (active && this === gl) {
        active.draws++;
        if (args[0] === gl.TRIANGLES) {
          active.triangles += (op.startsWith("drawArrays") ? args[2] : args[1]) *
            (op.endsWith("Instanced") ? args.at(-1) : 1) / 3;
        }
      }
      return draw.apply(this, args);
    };
  }
  const snap = () => window.__controlsTest.snapshot();
  window.studyMeter = {
    start() {
      uploadStart = uploads.length;
      const s = snap();
      current = s.mode === "title" ? "title" : s.course;
      if (s.mode !== "play" || (samples[current]?.length ?? 0) >= 60) return;
      const query = timer && gl.createQuery();
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      active = { tick: s.tick, draws: 0, triangles: 0, query, start: now() };
    },
    finish() {
      const end = now();
      if (active?.query) gl.endQuery(timer.TIME_ELAPSED_EXT);
      const s = snap();
      const changed = current !== s.course;
      if (changed) {
        current = s.course;
        for (let i = uploadStart; i < uploads.length; i++) uploads[i].area = current;
      }
      if (!active) return;
      const { query, ...row } = active;
      active = undefined;
      if (changed || !row.draws || s.mode !== "play" || s.tick < row.tick) {
        if (query) gl.deleteQuery(query);
        return;
      }
      row.submitMs = end - row.start;
      (samples[current] ??= []).push(row);
      if (query) pending.push({ query, row });
    },
    async result() {
      const deadline = now() + 4000;
      while (pending.length && !gl.getQueryParameter(pending.at(-1).query, gl.QUERY_RESULT_AVAILABLE) && now() < deadline) {
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      if (timer) disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
      for (const { query, row } of pending) {
        if (!disjoint && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
          row.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        }
        gl.deleteQuery(query);
      }
      return { renderer, timer: !!timer, disjoint, samples, uploads };
    },
  };
}

// Drive the real settings UI and read the active value after any reload.
// A device can run a lower preset than the one saved in preferences.
export function activateGraphics(b, requested) {
  const graphics = () => {
    b.click("settings");
    b.click("graphics");
    return b.call("read");
  };
  const effective = view => {
    const match = view.text.match(/Active · (Performance|Balanced|High)/);
    assert.ok(match, "Missing effective graphics preset");
    return match[1].toLowerCase();
  };
  let active = graphics();
  if (effective(active) !== requested) {
    b.click("graphics-" + requested);
    const selected = b.call("settle");
    assert.equal(JSON.parse(selected.raw).settings.preset, requested);
    assert.deepEqual(JSON.parse(selected.raw).stars, []);
    b.run("reload");
    b.wait("window.study?.ready()");
    assertTitle(b.call("read"), selected.raw);
    active = graphics();
  }
  b.evidence("active", active);
  b.click("back");
  b.click("back");
  return { active, effective: effective(active) };
}

export function measureWebGL({ out, origin, inputs, preset }) {
  mkdirSync(out);
  const b = browser({ out, origin, extra: "(" + meter + ")()" });
  try {
    b.launch();
    assertTitle(b.open());
    const { effective } = activateGraphics(b, preset);
    enter(b);
    assert.equal(drive(b, inputs).s.course, "crown");
    const data = b.page("window.studyMeter.result()");
    b.evidence("webgl", data);
    const diagnostics = b.diagnostics();
    checkDiagnostics(diagnostics);
    // The CLI may serialize object keys alphabetically. Check arrival order
    // using the capture times instead of relying on property order.
    const visits = Object.keys(data.samples).sort((a, b) => data.samples[a][0].start - data.samples[b][0].start);
    assert.deepEqual(visits, ["keep", "meadow", "clouds", "ember", "crown"]);
    for (const rows of Object.values(data.samples)) {
      assert.equal(rows.length, 60);
      assert.ok(rows.every(r => r.triangles > 0 && r.draws > 0 && r.submitMs >= 0));
    }
    assert.ok(data.uploads.some(row => row.source?.rgba8 > 0));
    const scenes = {};
    for (const [area, rows] of Object.entries(data.samples)) {
      scenes[area] = sceneBudget(effective, rows);
      for (const warning of scenes[area].warnings) console.warn(area, warning);
    }
    return { requested: preset, effective, renderer: data.renderer, timer: data.timer, disjoint: data.disjoint, scenes,
      scope: "First 60 submitted play callbacks per area during deterministic setup to Crown CP1. Desktop loopback, effective preset read from Graphics. Includes shadows. Source RGBA8 equivalents count each image/canvas once. Excludes audio, mip levels, staging buffers and driver overhead." };
  } finally { b.close(); }
}
