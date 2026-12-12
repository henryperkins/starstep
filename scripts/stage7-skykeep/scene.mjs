// Runs in the signed camera fixture. No production module is copied or patched.
export async function captureWorld({ key, width, height }) {
  const { runReplay, pose, sim, world, resize, canvas } = window.__camQa;
  const { m2Courtyard, m2Lookout } = await import("/src/game/m2-routes.ts");
  const { M2_CREST_MANIFEST: ids, RESTORE_FACADE } = await import("/src/game/catalog.ts");
  const { projectRestoreSeals } = await import("/src/game/course-rules.ts");
  const { buildJournal } = await import("/src/game/journal.ts");
  const storageKey = "starstep-save-v1";
  const deniedId = { pending: "keep-courtyard", denied: "keep-lookout" }[key];
  const writes = [];
  const events = [];
  const command = (name) => ({ keys: [], command: name });
  const idle = Array.from({ length: 30 }, () => ({ keys: [] }));
  const trail = m2Courtyard.tickInputs;
  const inputs = {
    empty: trail.slice(0, 26),
    pending: [...trail, command("return"), command("confirm"), ...idle],
    saved: [...trail, command("return"), ...idle],
    denied: [
      ...trail,
      command("return"),
      ...m2Lookout.tickInputs.slice(1),
      command("return"),
      command("confirm"),
      ...idle,
    ],
  }[key];
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, value) {
    if (k === storageKey && this === localStorage) {
      const stars = JSON.parse(value).stars;
      const blocked = stars.includes(deniedId);
      writes.push({ stars, blocked });
      if (blocked) throw new DOMException("Study write denial", "QuotaExceededError");
    }
    return setItem.call(this, k, value);
  };
  let actual,
    prior = "";
  try {
    actual = runReplay({ ...m2Courtyard, tickInputs: inputs }, (state, tick) => {
      const tag = [
        state.mode,
        state.pendingConfirm?.kind,
        state.found.length,
        state.durableFound.length,
      ].join("/");
      if (tag !== prior || inputs[tick - 1].command) {
        events.push({
          tick,
          command: inputs[tick - 1].command ?? null,
          mode: state.mode,
          at: [state.x, state.y, state.z],
          confirm: state.pendingConfirm?.kind ?? null,
          found: state.found,
          durable: state.durableFound,
          warning: state.saveWarning,
        });
        prior = tag;
      }
    });
  } finally {
    Storage.prototype.setItem = setItem;
  }
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  // Transfer only the measured progress to a new course projection at fixed idle time.
  // No simulation movement, navigation, or legal replay depends on the QA pose.
  sim.found = new Set(actual.found);
  sim.durableFound = new Set(actual.durableFound);
  sim.saveWarning = actual.saveWarning;
  sim.load("keep", false);
  sim.time = 0;
  sim.player.support = 0;
  world.load(sim);
  resize(width, height);
  const pos = { x: 0, y: 0.58, z: 16 };
  const shot = { course: "keep", pos, camYaw: 0, camPitch: 0.32 };
  pose(shot);
  // Clear the one-off touchdown squash before the matched idle frame.
  for (let i = 0; i < 12; i++) world.sync(sim, 1 / 60);
  const frame = pose(shot);
  const png = canvas.toDataURL("image/png");
  const profile = {
    shadow: world.scene.getObjectByName("sun").shadow.mapSize.toArray(),
    antialias: world.renderer.getContext().getContextAttributes().antialias,
    outputSpace: world.renderer.outputColorSpace,
    toneMapping: world.renderer.toneMapping,
    buffer: [canvas.width, canvas.height],
  };
  const camera = world.camera;
  const debug = world.cameraDebug();
  const project = (obj) => {
    const p = obj.position.clone().project(camera);
    return [((p.x + 1) * width) / 2, ((1 - p.y) * height) / 2];
  };
  const facade = world.scene.getObjectByName("crest-restoration");
  const beacon = facade.getObjectByName("restoration-beacon");
  const projection = projectRestoreSeals(ids, sim.found, sim.durableFound);
  const finishes = world.restoration.finishes;
  const finish = (obj) => Object.keys(finishes).find((k) => finishes[k] === obj.material);
  const seals = projection.seals.map(({ id, state, x, y, z }) => {
    const face = facade.getObjectByName(id);
    const line = facade.getObjectByName("pending-" + id);
    const center = project(face);
    const side = face.position.clone();
    side.x += RESTORE_FACADE.tileSize[0] / 2;
    const px = ((side.project(camera).x + 1) * width) / 2;
    return {
      id,
      state,
      face: finish(face),
      outline: line.visible,
      position: face.position.toArray(),
      anchor: [x, y, z],
      center,
      pixelWidth: (px - center[0]) * 2,
    };
  });
  const gl = world.renderer.getContext();
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const journal = buildJournal({
    courseId: "keep",
    found: actual.found,
    durableFound: actual.durableFound,
    reds: 0,
    redNeed: 8,
  });
  return {
    png,
    data: {
      key,
      profile,
      viewport: [width, height],
      dpr: devicePixelRatio,
      mobile: world.mobile,
      gpu,
      found: actual.found,
      durable: actual.durableFound,
      warning: actual.saveWarning,
      stored,
      replay: {
        ticks: inputs.length,
        course: actual.course,
        mode: actual.mode,
        position: [actual.x, actual.y, actual.z],
        grounded: actual.grounded,
        events,
        writes,
      },
      render: {
        time: sim.time,
        heroScale: world.hero.scale.toArray(),
        pose: pos,
        course: sim.level.id,
        yaw: sim.camYaw,
        pitch: sim.camPitch,
        eye: debug.eye,
        look: debug.look,
        distance: debug.eyeDist,
        fov: camera.fov,
        view: camera.matrixWorldInverse.toArray(),
        projection: camera.projectionMatrix.toArray(),
        lights: world.scene.children
          .filter((o) => o.isLight)
          .map((o) => [o.type, o.color.getHexString(), o.intensity, ...o.position.toArray()]),
      },
      counts: frame.counts,
      seals,
      beacon: {
        expected: projection.beacon,
        finish: finish(beacon),
        center: project(beacon),
        position: beacon.position.toArray(),
      },
      journal: journal.flatMap((c) =>
        c.rows.map((r) => ({ id: r.id, name: r.name, status: r.status })),
      ),
      gates: journal
        .filter((c) => !c.active)
        .map((c) => ({ course: c.courseId, locked: c.locked, need: c.need })),
    },
  };
}
