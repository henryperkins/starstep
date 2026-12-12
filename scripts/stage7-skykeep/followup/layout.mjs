import { overlapping, undersized, unionArea } from "../../ui-geometry.mjs";
import assert from "node:assert/strict";

// Inspect the current game HUD in place. The selector labels exist only in the study.
export function arrange({ apply, safeTop = 0 }) {
  for (const e of document.querySelectorAll("[data-sk-part],[data-sk-review]")) {
    delete e.dataset.skPart;
    delete e.dataset.skReview;
    e.style.removeProperty("--trial-safe-top");
  }
  const probe = window.__controlsTest;
  const s = probe.snapshot();
  const location = document.querySelector('[aria-label="Health"]').parentElement;
  const bar = location.parentElement.parentElement;
  // Use the same simulated top inset on both sides of the comparison.
  bar.style.paddingTop = safeTop ? safeTop + "px" : "";
  const score = location.nextElementSibling.firstElementChild;
  const pause = bar.querySelector('[aria-label="Pause"]');
  const warning = bar.children[1];
  if (
    apply &&
    s.course === "keep" &&
    s.mode === "play" &&
    pause &&
    matchMedia("(orientation: portrait)").matches
  ) {
    bar.dataset.skReview = "";
    const hint = document.querySelector(".cue-lane");
    const actions = document.querySelector(".touch-actions");
    if (hint && actions?.getClientRects().length) hint.dataset.skPart = "hint";
    bar.style.setProperty("--trial-safe-top", safeTop + "px");
    for (const [name, e] of Object.entries({ location, score, pause, warning }))
      if (e) e.dataset.skPart = name;
  }
  const rect = (e) => {
    const { x, y, width, height } = e.getBoundingClientRect();
    return { x, y, width, height };
  };
  const visible = (selector) =>
    Array.from(document.querySelectorAll(selector)).filter((el) => el.getClientRects().length);
  const label = (e) => e.getAttribute("aria-label") || e.innerText.replace(/\s+/g, " ");
  const surfaces = visible("[data-hud-surface]").map((el) => ({
    ...rect(el),
    label: label(el),
    overflow: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
  }));
  const controls = visible('button,[aria-label="Move joystick"]').map((el) => {
    const box = rect(el);
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return { ...box, label: label(el), reachable: el.contains(hit) && !el.disabled };
  });
  return {
    width: innerWidth,
    height: innerHeight,
    safeTop,
    applied: bar.hasAttribute("data-sk-review"),
    surfaces,
    controls,
    save: s.saveWarning,
    health: location.querySelector("[role=meter]").getAttribute("aria-valuenow"),
    location: location.textContent,
    score: score.textContent,
    warning: warning?.textContent || null,
    cue: document.querySelector(".cue-lane p")?.textContent ?? null,
    feet: probe.project([0, 0, 16]),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
  };
}

export async function pose() {
  const probe = window.__controlsTest;
  probe.holdFrame(true);
  const { World } = await import("/src/game/render.ts");
  const render = World.prototype.render;
  // Observe a single diagnostic draw to let the detached inlay use this WebGL
  // context. Never add any test code to game sources.
  try {
    World.prototype.render = function (sim) {
      window.__camQa = { world: this, canvas: this.renderer.domElement, sim };
      return render.call(this, sim);
    };
    probe.pose({
      course: "keep",
      pos: { x: 0, y: 0.58, z: 16 },
      support: 0,
      camYaw: 0,
      camPitch: 0.32,
    });
  } finally {
    World.prototype.render = render;
  }
  const { sim } = window.__camQa;
  const { M2_CREST_MANIFEST, RESTORE_FACADE } = await import("/src/game/catalog.ts");
  const { projectRestoreSeals } = await import("/src/game/course-rules.ts");
  const projection = projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound);
  const projected = (id, [x, y, z], half) => {
    const p = probe.project([x, y, z]);
    const corners = [-half, half].flatMap((a) =>
      [-half, half].map((b) => probe.project([x + a, y + b, z])),
    );
    const xs = corners.map((v) => v.x),
      ys = corners.map((v) => v.y);
    return {
      id,
      cx: p.x,
      cy: p.y,
      x: Math.min(...xs),
      y: Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
      visible: corners.every((q) => q.visible),
    };
  };
  const boxes = projection.seals.map((s) =>
    projected(s.id, [s.x, s.y, s.z], RESTORE_FACADE.tileSize[0] / 2),
  );
  boxes.push(projected("beacon", RESTORE_FACADE.beacon, 0.51));
  return {
    projection,
    boxes,
    found: [...sim.found],
    durable: [...sim.durableFound],
    warning: sim.saveWarning,
    stored: JSON.parse(localStorage.getItem("starstep-save-v1") || "null"),
    viewport: [innerWidth, innerHeight],
    support: sim.player.support,
    course: sim.level.id,
  };
}

export function measure(layout, boxes) {
  const centers = [],
    tiles = [];
  let closest = Infinity;
  for (const b of boxes) {
    for (const a of layout.surfaces) {
      if (a.x <= b.cx && b.cx < a.x + a.width && a.y <= b.cy && b.cy < a.y + a.height)
        centers.push(b.id);
      const dx = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width));
      const dy = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height));
      if (dx < 0 && dy < 0) tiles.push(b.id);
      closest = Math.min(closest, Math.hypot(Math.max(0, dx), Math.max(0, dy)));
    }
  }
  const { surfaces, controls, width, height } = layout;
  return {
    centers: [...new Set(centers)],
    tiles: [...new Set(tiles)],
    clearance: Math.round(closest * 100) / 100,
    coverage: Math.round((1000 * unionArea(surfaces)) / (width * height)) / 10,
    overlap: overlapping(surfaces),
    overFeet: surfaces
      .filter(
        (r) =>
          layout.feet.x >= r.x &&
          layout.feet.x <= r.x + r.width &&
          layout.feet.y >= r.y &&
          layout.feet.y <= r.y + r.height,
      )
      .map((r) => r.label),
    undersized: undersized(controls),
    controlOverlap: overlapping(controls),
    clipped: [...surfaces, ...controls]
      .filter(
        (a) =>
          a.overflow ||
          a.x < 0 ||
          a.y < layout.safeTop ||
          a.x + a.width > width + 0.1 ||
          a.y + a.height > height + 0.1 ||
          a.reachable === false,
      )
      .map((a) => a.label),
  };
}

export function validate(pair) {
  const { baseline, proposal, view } = pair;
  const { layout: l, metrics: m } = proposal;
  assert.equal(view.boxes.length, 12);
  assert.ok(view.boxes.every((b) => b.visible));
  assert.equal(l.horizontalOverflow, false);
  for (const field of ["health", "location", "score", "warning", "cue", "save"])
    assert.deepEqual(l[field], baseline.layout[field], field);
  assert.equal(l.applied, l.width <= l.height);
  if (!l.applied) assert.deepEqual(baseline, proposal);
  for (const field of [
    "centers",
    "tiles",
    "overlap",
    "overFeet",
    "clipped",
    "undersized",
    "controlOverlap",
  ])
    assert.deepEqual(m[field], [], field);
  assert.deepEqual(
    l.controls.map((c) => c.label),
    baseline.layout.controls.map((c) => c.label),
  );
  assert.ok(l.controls.some((c) => c.label === "Pause"));
  const fixed = (layout) => layout.controls.filter((c) => c.label !== "Retry save");
  assert.deepEqual(fixed(l), fixed(baseline.layout), "Only Retry may move");
  assert.equal(
    l.controls.some((c) => c.label === "Retry save"),
    !!view.warning,
  );
  assert.equal(l.score.includes("Not saved yet"), !!view.warning);
  assert.ok(l.score.includes(view.found.length + "/11"));
  if (view.warning) assert.ok(l.warning.includes(view.warning));
}
