import { ART, GAME, PIP, WINDOWS, ORDER, check, summary } from "./protocol.mjs";
import { checkSource, session, baseline, snapshot, trace, clearTrial } from "./scene.mjs";
import { fetchInputs, flush } from "./assets.mjs";
import { hashJson } from "./digest.mjs";

const now = () => performance.now();
const raf = () => new Promise((resolve) => requestAnimationFrame(() => resolve(now())));
function issueGPU(renderer, n) {
  const gl = renderer.getContext(),
    ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const pending = [];
  let invalid = false;
  if (ext) gl.getParameter(ext.GPU_DISJOINT_EXT);
  return {
    begin(i) {
      if (!ext) return;
      const q = gl.createQuery();
      pending.push({ i, q });
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    },
    end() {
      if (ext) gl.endQuery(ext.TIME_ELAPSED_EXT);
    },
    async finish() {
      if (!ext) return { status: "unavailable" };
      const data = new Array(n).fill(null);
      for (let attempt = 0; attempt < 24; attempt++) {
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) invalid = true;
        if (gl.getQueryParameter(pending.at(-1).q, gl.QUERY_RESULT_AVAILABLE)) break;
        await raf();
      }
      for (const { i, q } of pending) {
        if (!invalid && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
          const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
          if (Number.isFinite(ms) && ms > 0) data[i] = ms;
        }
        gl.deleteQuery(q);
      }
      return invalid
        ? { status: "disjoint" }
        : data.every((v) => v !== null)
          ? { status: "available", times: data, summary: summary(data) }
          : { status: "incomplete" };
    },
  };
}

function stable(profile) {
  check(
    !document.hidden &&
      profile.viewport[0] === innerWidth &&
      profile.viewport[1] === innerHeight &&
      profile.dpr === devicePixelRatio,
    "The page was hidden, resized or rotated. Start a fresh run.",
  );
}
async function exercise(lab, window, mode, fit, ref) {
  const { profile, world } = lab;
  const setup = now(),
    job = lab.startTrace(window, fit, mode);
  const setupMs = now() - setup;
  const { start, end } = window,
    sim = job.sim;
  const frames = [],
    cpu = [],
    stepMs = [],
    counts = [],
    states = [],
    transforms = [];
  const timer = issueGPU(world.renderer, end - start + 1);
  const before = world.renderCounts();
  let first, last;
  // Keep JS setup, texture upload, and resource readbacks outside the measured RAF loop.
  try {
    flush(world.renderer);
    let frame = await raf();
    for (let i = start; i <= end; i++) {
      stable(profile);
      const begin = now();
      job.step(i);
      stepMs.push(now() - begin);
      timer.begin(i - start);
      const submit = now();
      world.render(sim);
      cpu.push(now() - submit);
      timer.end();
      const state = trace(sim);
      check(
        ref.states[i - start] === state,
        "Signed replay diverged at " + window.id + " tick " + i,
      );
      const { calls, triangles } = world.renderCounts();
      counts.push([calls, triangles]);
      const sun = world.scene.getObjectByName("sun");
      transforms.push([
        world.camera.matrixWorldInverse.toArray(),
        world.camera.projectionMatrix.toArray(),
        world.hero.matrixWorld.toArray(),
        world.landingAnchor(),
        sun.position.toArray(),
        sun.target.position.toArray(),
      ]);
      states.push(state);
      if (i === start) first = snapshot(world, sim);
      if (i === end) last = snapshot(world, sim);
      const next = await raf();
      frames.push(next - frame);
      frame = next;
    }
    flush(world.renderer);
    const gpu = await timer.finish();
    const stateDigest = await hashJson(states);
    check(stateDigest === ref.digest, "State digest mismatch");
    const summaryMs = summary(frames);
    return {
      window,
      setupMs,
      before,
      after: world.renderCounts(),
      first,
      last,
      stateDigest,
      transformDigest: await hashJson(transforms),
      countsDigest: await hashJson(counts),
      raw: { frameMs: frames, cpuSubmitMs: cpu, stepAndSyncMs: stepMs, counts },
      intervals: summaryMs,
      firstInterval: frames[0],
      afterFirst: summary(frames.slice(1)),
      fps: 1000 / summaryMs.mean,
      cpuSubmit: summary(cpu),
      stepAndSync: summary(stepMs),
      calls: summary(counts.map((c) => c[0])),
      triangles: summary(counts.map((c) => c[1])),
      gpu,
    };
  } finally {
    job.end();
  }
}

export async function measure({
  fit = false,
  device = "",
  smoke = false,
  progress = () => {},
  only,
  nonce,
} = {}) {
  checkSource();
  const windows = WINDOWS.map((w) => (smoke ? { ...w, start: w.end - 4 } : w));
  const order = only ? [only] : smoke ? ["A", "B"] : ORDER;
  const measures = {
    schema: 1,
    game: GAME,
    art: ART,
    pip: PIP,
    device,
    fit,
    smoke,
    order,
    recorded: new Date().toISOString(),
    trials: [],
    boundary:
      "Detached WebGL canvas with signed simulation. No HUD. Cold means new context, fresh asset URLs and first traversal. Warm reuses resources. Browser, driver and OS caches may persist. CPU submission is separate from GPU query time.",
    decision: "Open. Requires review on named physical devices.",
  };
  const refs = {};
  try {
    for (const w of windows) refs[w.id] = await baseline(w);
    clearTrial();
    const matched = {};
    let fixed;
    for (let i = 0; i < order.length; i++) {
      const mode = order[i],
        token = String(nonce || performance.timeOrigin) + "-" + i;
      progress({ order: i, mode, pass: "loading" });
      const begin = now(),
        inputs = await fetchInputs(token);
      const beforeSession = now(),
        lab = await session(inputs);
      const trial = {
        mode,
        cold: inputs.records,
        fetchAndVerifyMs: beforeSession - begin,
        contextDecodeAndUploadMs: now() - beforeSession,
        assetTiming: lab.art.metrics,
        passes: [],
      };
      try {
        if (!fixed) fixed = lab.profile;
        check(
          JSON.stringify(fixed) === JSON.stringify(lab.profile),
          "Profile changed between trials",
        );
        measures.profile = fixed;
        for (const pass of ["cold", "warm"]) {
          const set = { name: pass, windows: [] };
          if (pass === "warm") {
            const at = now();
            trial.warm = (await fetchInputs(token)).records;
            trial.warmFetchAndVerifyMs = now() - at;
          }
          for (const window of windows) {
            progress({ order: i, mode, pass, id: window.id });
            const sample = await exercise(lab, window, mode, fit, refs[window.id]);
            const sig = [sample.stateDigest, sample.transformDigest, sample.countsDigest].join("|");
            if (!matched[window.id]) matched[window.id] = sig;
            check(
              matched[window.id] === sig,
              "Replay, camera, light or draw-count drift " + window.id,
            );
            set.windows.push(sample);
          }
          const frames = set.windows.flatMap((v) => v.raw.frameMs);
          set.intervals = summary(frames);
          set.fps = 1000 / set.intervals.mean;
          set.cpu = summary(set.windows.flatMap((v) => v.raw.cpuSubmitMs));
          trial.passes.push(set);
        }
        trial.loads = lab.loads;
      } finally {
        trial.disposed = lab.dispose();
      }
      measures.trials.push(trial);
    }
    measures.completed = new Date().toISOString();
    measures.software = /swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(
      fixed.gpu,
    );
    return measures;
  } finally {
    clearTrial();
  }
}
