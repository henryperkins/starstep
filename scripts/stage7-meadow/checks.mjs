import assert from "node:assert/strict";
import { hash, freezeHash, runtime, study, toolsBase, pipHash } from "../stage7-arrival/checks.mjs";
import { filmFrame, shots, sizes, variants } from "./routes.mjs";

// Pins from independent input runs. Browser controls use the recorded Chromium build.
export const controls = {
  hedge: [
    1835,
    "5352966f",
    "ccc32abea0b26042f0d2db8358c38c362e514928c56d3dd62cf17ff5be83ceaf",
    "a9c7790199201b5063acf8f1f75b89bb7a6647aaabb4c86574bde1326fa1c708",
    0,
    ["meadow-secret", "meadow-summit"],
  ],
  west: [
    1298,
    "e1308716",
    "6107c46f9031f57d654d5f7345b997be60d9f37cb127f08d77786a7f56ebb46f",
    "0d75a38f3b884fb71028036bb47dd2c2c062448f33943199cd8d3aef7fdf6164",
    4,
    ["meadow-summit"],
  ],
  summit: [
    709,
    "8bb3702f",
    "e6049138b953fd68a1965de4a4f5b0ba02715fa1f408805625021597e218ff60",
    "08dd691107e540b5c229eabeefe8baf0c982fd5eaf850daf4d70886c7a75ccf2",
    3,
    ["meadow-summit"],
  ],
  timber: [
    659,
    "5bcc4087",
    "1aaa05e7dbca74a3073af9d33b810e3516a2aaed342be27117f2cf00cd6a6531",
    "0c802fc093040cb192ce4d8d48888789172ff012b964e169e24a0fb8dc9dc4b1",
    20,
    ["meadow-mastery"],
  ],
  miss: [
    654,
    "cb8c67ac",
    "f6aee90ac26ae9266c1d37f7c66c8fa93e66cf51daa548e5fe526d508ad3f469",
    "649f0598d3accd90fc923f08f5afb9a92119a887ae72fdca517c1b1dda24242b",
    15,
    [],
  ],
  coins: [
    382,
    "49fa6fef",
    "29fdca864e3e9108049b410f26a2fc629baeca7eab3ee17d44e57c62a0bf4e53",
    "7b90d6f9c0d25c26bf9d5f40b7876cead7cd23e5bbf1f9b88df7d1062410a973",
    0,
    [],
  ],
};
const sig = (value) => assert.match(value, /^[0-9a-f]{64}$/);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, "Different values " + a + " and " + b);

export function header(m) {
  assert.equal(m.schema, "starstep/meadow-routes/1");
  assert.deepEqual([m.quick, m.studyOnly, m.clean], [false, true, true]);
  assert.deepEqual(
    [m.runtime, m.artRevision, m.toolsBase, m.freezeHash],
    [runtime, study, toolsBase, freezeHash],
  );
  assert.equal(
    hash(JSON.stringify(m.course)),
    "f821dc5e27493da915778ad5942ea6fbe78c3fab954bff49bf899780a9fb79ed",
    "Meadow solids, pickups or markers changed",
  );
  assert.equal(m.inputHashes["pip-craft/pip-craft.glb"], pipHash);
  assert.equal(
    m.paintHashes.coin,
    "2270446778d9604416a0f32024a547c0b375b1f1f772022feda21bc11fd23e46",
  );
  assert.equal(m.guide.sha256, "a934a83f390e57ddb7b272e065cc6cca79ce050611936121062dc7c6a3f004e2");
  assert.equal(
    m.previousManifest,
    "892b63bd7edf65a3d0ea011487d67c60b293ab4703a35b59c483fdde43c61c08",
  );
  assert.deepEqual(
    m.runs.slice().sort(),
    Object.keys(sizes)
      .flatMap((p) => Object.keys(controls).map((r) => "runs/" + p + "-" + r + ".json"))
      .sort(),
  );
}
export function endpoint(route, summary) {
  const [ticks, digest, , , support, crests] = controls[route];
  const { end } = summary;
  assert.deepEqual(
    [
      summary.ticks,
      summary.digest,
      end.support,
      end.health,
      end.mode,
      end.course,
      end.grounded,
      end.vz,
    ],
    [ticks, digest, support, 8, "play", "meadow", true, 0],
  );
  assert.deepEqual(end.found, crests);
  assert.deepEqual(end.durableFound, crests);
  assert.deepEqual(summary.reloaded, crests);
  assert.deepEqual(summary.save === null ? [] : JSON.parse(summary.save).stars.sort(), crests);
  assert.equal(end.saveWarning, null);
  assert.equal(end.masteryQualified, route === "timber");
  if (route === "timber") near(end.z - 0.32 - 2.9, 1.834500448862524);
  if (route === "miss") near(end.z, 8.221);
  if (route === "coins") assert.equal(end.coins, 2);
}
export function checkProfile(run) {
  const { label, route, settings: p, summary } = run;
  const touch = label !== "desktop",
    width = touch ? 1024 : 2048;
  assert.deepEqual(p.viewport, sizes[label]);
  assert.deepEqual(
    p.buffer,
    p.viewport.map((n) => Math.floor(n * (touch ? 1.35 : 1))),
  );
  assert.deepEqual(
    [
      p.touch,
      p.antialias,
      p.shadows,
      p.dpr,
      p.ratio,
      p.shadowMap,
      p.output,
      p.shadowType,
      p.toneMapping,
      p.three,
    ],
    [touch, !touch, true, touch ? 2 : 1, touch ? 1.35 : 1, [width, width], "srgb", 1, 0, "187"],
  );
  assert.deepEqual(p.ramp, [62, 62, 108, 148, 196, 228, 255, 255]);
  assert.equal(run.terrainHash, "c2932fa96a375ca28fcff9e70e20c544006ad23b1b6193d11ee18a7f5e7163e9");
  assert.equal(
    run.nearChecks,
    controls[route][0] - (["hedge", "west"].includes(route) ? 910 : 258),
  );
  assert.deepEqual(run.errors, []);
  assert.deepEqual(run.disposed, { geometries: 0, textures: 0 });
  assert.equal(run.crossEngine.compared, summary.ticks);
  assert.ok(run.crossEngine.max <= 2e-15);
  assert.equal(run.controlHash, controls[route][3]);
  assert.equal(summary.stateHash, run.controlHash);
  endpoint(route, summary);
  assert.equal(run.bases.length, 3);
  [1.5, 1.3, 0].forEach((d, i) => near(-run.bases[i].centerMargin, d));
  assert.ok(run.bases.slice(0, 2).every((b) => b.east < b.edge));
  const trunk = run.bases[2];
  assert.ok(trunk.anchor.support === 3 && trunk.west < trunk.edge && trunk.east > trunk.edge);
}
export function variant(name, data) {
  near(data.delta.postHeight, ["short", "rim"].includes(name) ? 0.58 : 0.96);
  assert.equal(data.delta.rim, name === "rim");
  assert.equal(data.delta.addedTrees, name === "trees" ? 2 : 0);
  assert.ok(data.calls > 0 && data.triangles > 10376);
}
export function rays(p) {
  assert.equal(p.side, 25);
  for (const field of ["hits", "clear", "pom", "body", "post", "hud", "ring"])
    assert.ok(Number.isInteger(p[field]) && p[field] >= 0, "Invalid coin count " + field);
  assert.ok(p.hits > 0 && p.hits <= 625);
  assert.equal(p.clear + p.pom + p.body + p.post, p.hits);
  assert.ok(p.hud <= p.hits && p.ring <= p.clear);
}
export function checkCoins(run) {
  assert.equal(run.perTick.length, 72);
  for (const [i, row] of run.perTick.entries()) {
    assert.equal(row.tick, 275 + i);
    const { original, short } = row;
    rays(original);
    rays(short);
    assert.equal(original.id, i < 44 ? "m1" : "m2");
    assert.equal(original.id, short.id);
    assert.deepEqual(original.bounds, short.bounds);
    assert.equal(original.hits, short.hits);
    if (i < 44) assert.equal(short.post, 0);
  }
  const { original, short } = run.perTick[30];
  assert.deepEqual(
    [original.hits, original.clear, original.post, original.pom, short.clear, short.pom],
    [486, 352, 115, 19, 467, 19],
  );
}
export function checkPatch(p) {
  assert.equal(p.grid.length, 7);
  const s = p.grid.join("");
  assert.equal(s.length, 77);
  for (const row of p.grid) assert.equal(row.length, 11);
  for (const n of Object.values(p.blocked)) assert.ok(Number.isInteger(n) && n >= 0);
  assert.equal(p.samples, 77);
  const count = (c) => Array.from(s).filter((ch) => ch === c).length;
  assert.equal(p.visible, count("."));
  assert.equal(p.hud, count("H"));
  assert.equal(p.inFrame, 77 - count("-"));
  assert.equal(p.visible + p.hud + Object.values(p.blocked).reduce((a, b) => a + b, 0), p.inFrame);
  assert.ok(p.visible <= p.beforeHud && p.beforeHud <= p.visible + p.hud);
}
export function markerSeries(run) {
  const { route, contactSeries } = run;
  assert.equal(contactSeries.length, route === "timber" ? 20 : route === "miss" ? 30 : 0);
  for (const [i, row] of contactSeries.entries()) {
    assert.equal(row.tick, 585 + i);
    assert.equal(row.pose.health, 8);
    for (const v of [row.native, row.held]) {
      assert.ok(Number.isSafeInteger(v.pixels) && Number.isSafeInteger(v.outsideHud));
      assert.ok(v.pixels >= v.outsideHud && v.outsideHud >= 0);
    }
    assert.ok(
      !row.native.outsideHud || row.held.outsideHud,
      "New loss of the landing marker at " + row.tick,
    );
    const frame = run.frames.find((f) => f.tick === row.tick && f.key);
    if (frame) {
      assert.deepEqual(frame.views.held.disc, row.held);
      assert.deepEqual(frame.native.disc, row.native);
      assert.deepEqual(frame.shared.camera, row.lens);
      assert.deepEqual(frame.shared.player, row.pose);
    }
  }
  if (contactSeries.length) {
    const last = contactSeries.at(-1);
    assert.ok(last.native.outsideHud > 0 && last.held.outsideHud > 0 && last.pose.grounded);
    assert.equal(last.pose.support, route === "timber" ? 20 : 15);
  }
}
export function pose(shared, profile) {
  const { player: s, camera: c, pose: p, lights, hud, landing } = shared;
  assert.ok(c.heroVisible && c.landingVisible && landing, "Pip or landing anchor disabled");
  assert.deepEqual([c.fov, c.near, shared.far], [52, 0.12, 240]);
  near(c.aspect, profile.viewport[0] / profile.viewport[1]);
  near(c.look.x, s.x);
  near(c.look.y, s.y + 0.42);
  near(c.look.z, s.z);
  near(c.eyeDist, Math.hypot(c.eye.x - c.look.x, c.eye.y - c.look.y, c.eye.z - c.look.z));
  near(p.pitch, 0.32);
  near(p.root[12], s.x);
  near(p.root[14], s.z);
  near(landing.point[0], s.x);
  near(landing.point[2], s.z);
  near(landing.point[1], landing.surfaceY + 0.04);
  if (s.grounded) near(landing.surfaceY, s.y - 0.58);
  assert.deepEqual(
    lights.map((o) => [o.type, o.intensity]),
    [
      ["HemisphereLight", 1.15],
      ["DirectionalLight", 2.35],
    ],
  );
  assert.deepEqual(lights[1].target, [s.x, 0, s.z]);
  assert.deepEqual(lights[1].at, [s.x + 16, 26, s.z + 10]);
  assert.deepEqual(lights[1].shadow.size, profile.shadowMap);
  assert.deepEqual(
    [hud.state.mode, hud.state.courseId, hud.state.health, s.health, s.course],
    [s.mode, "meadow", 8, 8, "meadow"],
  );
  assert.equal(hud.touch, profile.touch && s.mode === "play");
  if (s.mode === "play")
    for (const key of [
      "Pause",
      ...(profile.touch ? ["Move joystick", "Jump", "Crouch", "Dive", "Cam"] : []),
    ])
      assert.ok(
        hud.surfaces.some((item) => item.label === key),
        "Missing " + key,
      );
}
export function checkFrames(run, replay, trace, m, checkImage) {
  const { frames, route, label, settings } = run;
  const expectedTicks = [];
  for (let tick = 1; tick <= replay.tickInputs.length; tick++) {
    if (shots[route][tick] || filmFrame(route, label, tick)) expectedTicks.push(tick);
  }
  assert.deepEqual(
    frames.map((f) => f.tick),
    expectedTicks,
    "Missing or extra capture",
  );
  const recorded = new Map(trace.map((item) => [item.tick, item]));
  for (const f of frames) {
    const { key, tick, shared, views } = f;
    const s = shared.player;
    const expectedControl = key && ["timber", "miss"].includes(route);
    assert.equal(!!f.native, expectedControl, "Graybox control coverage");
    assert.deepEqual(f.input, replay.tickInputs[tick - 1]);
    assert.equal(key, !!shots[route][tick]);
    assert.deepEqual(f.film, filmFrame(route, label, tick));
    pose(shared, settings);
    const t = recorded.get(tick);
    for (const field of [
      "x",
      "y",
      "z",
      "vz",
      "support",
      "grounded",
      "health",
      "action",
      "coins",
      "found",
      "mode",
      "course",
    ])
      assert.deepEqual(s[field], t[field]);
    assert.equal(s.masteryQualified, t.mastery);
    assert.deepEqual(s.durableFound, t.durable);
    assert.deepEqual(shared.save ? JSON.parse(shared.save).stars.sort() : [], s.durableFound);
    assert.deepEqual(Object.keys(views), variants[route]);
    for (const [name, v] of Object.entries(views)) {
      variant(name, v);
      if (f.film) sig(v.motionHash);
      if (!key) continue;
      if (f.film)
        assert.equal(v.motionHash, m.outputs[v.hud], "Motion still differs from its HUD source");
      checkImage(v.file, settings.buffer);
      checkImage(v.hud, settings.viewport);
      checkPatch(v.patch);
      if (route === "coins" && tick < 347) rays(v.pickup);
      if (route === "coins" && name === "original" && [275, 305].includes(tick)) {
        assert.equal(v.arrivalControl, m.outputs[v.file]);
        assert.equal(v.arrivalHUD, m.outputs[v.hud]);
      }
    }
    if (!key) continue;
    sig(f.restoredNativeHash);
    assert.equal(f.stateHash, run.summary.frameHashes[tick]);
    if (f.native) {
      assert.equal(f.restoredNativeHash, m.outputs[f.native.file]);
      checkImage(f.native.file, settings.buffer);
      checkImage(f.native.hud, settings.viewport);
      checkPatch(f.native.patch);
    }
    if (["hedge", "west"].includes(route)) {
      assert.ok(views.held.patch.visible > 0, "Hidden path");
      assert.deepEqual(
        views.held.patch.grid,
        views.trees.patch.grid,
        "Tree altered a landing sample",
      );
      assert.ok(!views.trees.patch.blocked.heldTree, "Held tree covers a landing");
      if (route === "west" || tick === 1570)
        assert.ok(
          f.landmarks.roots.slice(0, 2).every((p) => p.point.inFrame),
          "Tree comparison outside the frame",
        );
    }
    if (route === "coins" && tick < 347) {
      const { luma: _a, ...low } = views.short.pickup,
        { luma: _b, ...rim } = views.rim.pickup;
      assert.deepEqual(low, rim, "Paint changed geometric obstruction");
    }
    if (route === "timber") {
      assert.equal(s.masteryQualified, tick >= 604);
      assert.equal(f.landmarks.stars[3].ring, tick >= 604);
      assert.equal(f.landmarks.stars[3].active, tick >= 604 && tick < 606);
      if (tick === 585) assert.equal(s.support, 19);
      if (tick === 586) assert.equal(s.action, "long");
      if (tick === 604) assert.ok(s.grounded && s.support === 20 && views.held.patch.visible > 0);
      if (tick >= 566) assert.ok(views.held.patch.visible > 0, "Upper deck disappeared");
      if (tick === 629) near(s.vz, 0);
    }
    if (route === "miss" && tick >= 614)
      assert.ok(views.held.patch.visible > 0 && s.grounded, "Hidden catch");
    if (route === "miss")
      assert.ok(
        !s.masteryQualified &&
          !s.found.length &&
          !f.landmarks.stars[3].ring &&
          s.support === (tick < 614 ? -1 : 15),
      );
  }
}
