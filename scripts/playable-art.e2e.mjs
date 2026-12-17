// Run against the dev server, e.g. node scripts/playable-art.e2e.mjs <origin> <capture-directory>
import { expectedHero, waitForHero } from "./stage7-assets/hero-profile.mjs";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { claimOutput, openingFiles } from "./skykeep/review.mjs";
import { chromium } from "playwright";
import { mountCameraFixture } from "./alpha-camera-check.mjs";

const [origin = "http://127.0.0.1:8080", dir = "screenshots/playable-art"] = process.argv.slice(2);
if (process.argv[3]) claimOutput(dir);
else mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
const warnings = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
  if (m.type() === "warning") warnings.push(m.text());
});

try {
  await mountCameraFixture(page, origin);
  await waitForHero(page);
  const results = await page.evaluate(async () => {
    const { world, sim, canvas, Input } = window.__camQa;
    const input = new Input();
    const step = (frames, keys = []) => {
      input.setOverride(keys);
      for (let i = 0; i < frames; i++) {
        input.beginFrame();
        sim.step(1 / 60, true, input);
        input.clearEdges();
        world.sync(sim, 1 / 60);
      }
    };
    const check = (condition, detail) => {
      if (!condition) throw new Error(detail);
    };
    const pip = world.scene.getObjectByName("Pip");
    check(
      pip?.isSkinnedMesh &&
        pip.skeleton.bones.length === 27 &&
        pip.skeleton.bones[0].name === "root",
      "Pip rig",
    );
    check(pip.material.map.image.width === 896 && !world.fallbackHero.visible, "Pip atlas");
    const shots = {};
    const capture = (name) => {
      world.render(sim);
      check(world.cameraDebug().heroVisible, "hidden Pip at " + name);
      shots[name] = canvas.toDataURL();
    };
    const load = async (id) => {
      sim.load(id, false);
      sim.mode = "play";
      world.load(sim);
      if (id === "keep") {
        // Render before the download finishes as well as after the swap.
        world.render(sim);
        const deadline = performance.now() + 15000;
        while (canvas.dataset.skykeep === "loading" && performance.now() < deadline) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        check(canvas.dataset.skykeep === "illustrated", "Skykeep asset load");
        for (const name of [
          "BasinStone",
          "BasinEnamel",
          "BasinMetal",
          "garden-ivy",
          "spring-water",
          "meadow-paving",
          "courtyard-plants",
        ]) {
          const part = world.scene.getObjectByName(name);
          check(
            part?.isMesh && part.visible && part.material.isMeshToonMaterial,
            "Missing " + name,
          );
        }
        check(!world.scene.getObjectByName("basin-fallback").visible, "double basin");
        check(
          world.scene.getObjectByName("terrain-courtyard").material.map.image.naturalWidth >= 1024,
          "original grass missing",
        );
      } else
        check(
          !canvas.dataset.skykeep && !world.scene.getObjectByName("BasinStone"),
          "stale environment",
        );
      step(48);
      check(world.scene.getObjectByName("Pip") === pip, "Pip replaced on course switch");
    };
    const countDisposals = (resource) => {
      let n = 0;
      resource.addEventListener("dispose", () => n++);
      return () => n;
    };
    try {
      await load("keep");
      const facade = world.scene.getObjectByName("crest-restoration");
      check(facade?.children.length === 23, "missing restoration facade");
      check(world.scene.getObjectByName("skykeep-arches"), "missing Skykeep arches");
      capture("keep");
      const timber = world.scene.getObjectByName("roof-timber");
      const socket = world.scene.getObjectByName("roof-socket");
      const hoop = world.starRings[sim.stars.findIndex((star) => star.id === "keep-roof")];
      check(timber?.visible && socket?.visible && hoop.visible, "missing initial roof post");
      for (const saved of [false, true]) {
        sim.found.add("keep-roof");
        if (saved) sim.durableFound.add("keep-roof");
        world.sync(sim, 0);
        check(
          !timber.visible && socket.visible && !hoop.visible,
          "raised post or halo after collection",
        );
      }
      sim.found.clear();
      sim.durableFound.clear();
      world.sync(sim, 0);
      check(timber.visible && hoop.visible, "post missing after new game");
      const face = facade.children[0];
      const pending = facade.getObjectByName("pending-" + face.name);
      const inactive = face.material;
      const marker = world.scene.getObjectByName("practice-marker-direction").material;
      // World keeps the painted canvas and material, but evicts the GPU copy
      // on each Skykeep exit. Follow both lifetimes through real draws.
      const gl = world.renderer.getContext();
      const paint = [];
      const watchPaint = (name, material) => {
        const { map } = material;
        const image = map.image;
        const releases = countDisposals(map);
        const finishes = countDisposals(material);
        let handle;
        return (here, exits, closed) => {
          check(!handle || !gl.isTexture(handle), name + " old GPU copy still live");
          check(releases() === exits + Number(closed), name + " texture release count");
          check(finishes() === Number(closed), name + " material lifetime");
          check(material.map === map && map.image === image, name + " replaced canvas");
          // Three r187 removes texture properties on eviction and repopulates
          // them on upload. Check the actual WebGL handle, not just the event.
          const properties = world.renderer.properties;
          handle = properties.has(map) && properties.get(map).__webglTexture;
          const uploaded = !!handle && gl.isTexture(handle);
          check(uploaded === here, name + " GPU residency");
          if (here) check(world.scene.getObjectByName(name)?.material === material, name + " cache");
          return { releases: releases(), finishes: finishes(), uploaded };
        };
      };
      const checkMarker = watchPaint("practice-marker-direction", marker);
      const checkSeal = watchPaint(face.name, inactive);
      let exits = 0;
      const checkPaint = (closed = false) => {
        if (paint.at(-1)?.course === "keep" && !closed) exits++;
        const course = closed ? "disposed" : sim.level.id;
        const here = course === "keep";
        paint.push({
          course, exits,
          marker: checkMarker(here, exits, closed),
          seal: checkSeal(here, exits, closed),
        });
      };
      checkPaint();
      sim.found.add(face.name);
      world.sync(sim, 0);
      check(pending.visible && face.material === inactive, "pending seal misrepresented");
      sim.durableFound.add(face.name);
      world.sync(sim, 0);
      check(!pending.visible && face.material !== inactive, "durable seal missing");
      sim.durableFound.clear();
      sim.found.clear();
      const core = facade.getObjectByName("beacon-core");
      const sockets = facade.children.filter((part) => part.material === inactive || part === face);
      check(sockets.length === 11, "seal manifest");
      for (const socket of sockets) {
        sim.found.clear();
        sim.found.add(socket.name);
        sim.durableFound.clear();
        world.sync(sim, 0);
        check(
          sockets.every((s) => s.material === inactive),
          "unsaved brass fill at " + socket.name,
        );
        check(core?.material.emissive.getHex() === 0, "false beacon light at " + socket.name);
        sim.durableFound.add(socket.name);
        world.sync(sim, 0);
        check(core.material.emissive.getHex() !== 0, "missing durable beacon");
        check(
          sockets.every((s) => (s.material !== inactive) === (s === socket)),
          "wrong durable slot",
        );
      }
      sim.found.clear();
      sim.durableFound.clear();
      for (const dir of [-1, 1]) {
        await load("keep");
        world.render(sim);
        checkPaint();
        const x = sim.player.pos.x,
          z = sim.player.pos.z;
        const thigh = pip.skeleton.getBoneByName("thigh.L");
        const rest = thigh.rotation.x;
        step(20, ["KeyW", dir < 0 ? "KeyA" : "KeyD"]);
        check((sim.player.pos.x - x) * dir > 0.5 && sim.player.pos.z < z, "steering");
        check(pip.userData.pose === "run" && rest !== thigh.rotation.x, "static running pose");
        step(7, ["Space"]);
        check(pip.userData.pose === "jump_air" && !sim.player.grounded, "jump pose");
      }
      capture("keep-jump");
      await load("meadow");
      capture("meadow");
      checkPaint();
      const critters = world.enemyRoots.map((root) => root.getObjectByName("MossCritter"));
      check(critters.length === 4 && critters.every(Boolean), "Meadow patrols");
      const first = critters[0];
      const stepBefore = first.morphTargetInfluences.join();
      step(8);
      check(stepBefore !== first.morphTargetInfluences.join(), "static critter feet");
      const post = world.levelRoot.children.find(
        (mesh) => mesh.geometry?.type === "BoxGeometry" && mesh.position.z === 16.2,
      );
      check(Math.abs(post.position.y + post.geometry.parameters.height / 2 - 0.58) < 1e-6, "post");
      check(
        world.coins.count === 11 && world.reds.count === 8 && world.coins.material.map,
        "coins",
      );
      const red = world.starMeshes[sim.stars.findIndex((star) => star.reds === 8)];
      const mastery = world.starMeshes[sim.stars.findIndex((star) => star.requiresMastery)];
      check(!red.visible && !mastery.visible && !world.returnPortal.visible, "early rewards");
      sim.reds = 8;
      sim.found.add("meadow-summit");
      world.sync(sim, 0);
      check(red.visible && !mastery.visible && world.returnPortal.visible, "earned rewards");
      sim.found.clear();
      const atlasDisposed = countDisposals(first.material.map);
      const geoDisposed = countDisposals(first.geometry);
      const pipDisposed = countDisposals(pip.material.map);
      const counts = {};
      const transitions = [];
      for (let pass = 0; pass < 7; pass++) {
        for (const course of ["clouds", "ember", "keep", "meadow"]) {
          await load(course);
          world.render(sim);
          checkPaint();
          const frame = { ...world.renderCounts(), programs: world.renderer.info.programs.length };
          if (pass >= 2) transitions.push({ course, ...frame });
          const previous = counts[course];
          if (pass > 1) {
            // First loop warms the course material cache.
            check(
              frame.geometries === previous.geometries &&
                frame.textures === previous.textures &&
                frame.programs === previous.programs,
              "unstable resource count in " + course + JSON.stringify({ previous, frame }),
            );
          }
          counts[course] = frame;
        }
      }
      check(atlasDisposed() === 1 && geoDisposed() === 1, "critter resources");
      check(!pipDisposed(), "Pip atlas released early");
      world.dispose();
      world.dispose();
      checkPaint(true);
      check(pipDisposed() === 1, "Pip atlas disposal");
      return { shots, counts, transitions, paint };
    } finally {
      input.dispose();
    }
  });
  for (const [name, data] of Object.entries(results.shots)) {
    writeFileSync(join(dir, name + ".png"), Buffer.from(data.split(",")[1], "base64"));
  }
  await page.evaluate(() => window.__camQa.dispose());

  const remounts = [];
  const motion = [];
  for (let n = 0; n < 5; n++) {
    const system = n === 1,
      game = n === 2;
    await page.emulateMedia({ reducedMotion: system ? "reduce" : "no-preference" });
    await mountCameraFixture(page, origin);
    await waitForHero(page, "illustrated");
    const sample = await page.evaluate((game) => {
      const { world, canvas, sim, pose } = window.__camQa;
      pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 } });
      sim.prefs.reducedMotion = game;
      const read = () => {
        world.sync(sim, 1 / 60);
        world.render(sim);
        return ["skykeep-pennant", "spring-water", "spring-reflection"].map(
          (name) => world.scene.getObjectByName(name).rotation.y,
        );
      };
      const start = read();
      sim.time += 0.7;
      const end = read();
      const counts = { ...world.renderCounts(), programs: world.renderer.info.programs.length };
      const changed = start.map((angle, i) => angle !== end[i]);
      const gl = canvas.getContext("webgl2");
      const error = gl.getError();
      window.__camQa.dispose();
      return { counts, changed, error };
    }, game);
    assert.equal(sample.error, 0);
    assert.deepEqual(sample.changed, [!system && !game, !system && !game, !system && !game]);
    if (n > 0) assert.deepEqual(sample.counts, remounts[0]);
    remounts.push(sample.counts);
    motion.push({ system, game, changed: sample.changed });
  }

  const failureCases = [];
  const files = openingFiles().map((path) => basename(path));
  assert.deepEqual(files, ["basin.glb", "greensward.webp", "stonework.webp"]);
  const until = async (work, asset) => {
    let timer;
    try {
      return await Promise.race([
        work,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error("No response for " + asset)), 30000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
  for (const file of files) {
    // Leave Vite's ?url module import alone, or it blocks the fixture itself.
    const assetPath = (url) =>
      url.pathname.endsWith("/assets/" + file) && !url.searchParams.has("url") && !url.searchParams.has("import");
    // Hold an actual response across a course switch. Only a subsequent
    // visit may install any of these parts in the reused level root.
    const pending = Promise.withResolvers();
    const release = Promise.withResolvers();
    const delivered = Promise.withResolvers();
    await page.route(
      assetPath,
      async (route) => {
        try {
          const response = await route.fetch();
          pending.resolve(response.status());
          await release.promise;
          await route.fulfill({ response });
          delivered.resolve();
        } catch (error) {
          pending.reject(error);
          delivered.reject(error);
        }
      },
      { times: 1 },
    );
    await until(mountCameraFixture(page, origin), file + " fixture");
    assert.equal(await until(pending.promise, file), 200);
    assert.equal(
      await page.evaluate(() => {
        const { world, sim, canvas } = window.__camQa;
        const loading =
          canvas.dataset.skykeep === "loading" &&
          world.scene.getObjectByName("basin-fallback").visible;
        sim.load("meadow", false);
        world.load(sim);
        world.render(sim);
        return loading && !canvas.dataset.skykeep;
      }),
      true,
    );
    release.resolve();
    await until(delivered.promise, file);
    await waitForHero(page);
    const staleKeepRoots = await page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { world, sim, canvas } = window.__camQa;
      if (canvas.dataset.skykeep) throw Error("stale courtyard status on Meadow");
      const stale = [
        "skykeep-spring",
        "BasinStone",
        "terrain-courtyard",
        "crest-restoration",
        "roof-timber",
      ].filter((n) => world.scene.getObjectByName(n));
      sim.load("keep", false);
      world.load(sim);
      return stale.length;
    });
    assert.equal(staleKeepRoots, 0, file);
    await page.waitForSelector("canvas[data-skykeep=illustrated]");
    const liveBasinCount = await page.evaluate(() => {
      const { world, sim } = window.__camQa;
      world.render(sim);
      return world.scene.getObjectsByProperty("name", "BasinStone").length;
    });
    assert.equal(liveBasinCount, 1, file);
    await page.evaluate(() => window.__camQa.dispose());
    await page.unroute(assetPath);

    // A corrupt payload still has a 200 response. The loader must catch a
    // decode/parse failure, preserve the boot support and identify fallback.
    await page.route(assetPath, (route) =>
      route.fulfill({
        body: "broken " + file,
        contentType: file.endsWith(".glb") ? "model/gltf-binary" : "image/webp",
      }),
    );
    await mountCameraFixture(page, origin);
    await page.waitForSelector("canvas[data-skykeep=fallback]");
    const playable = await page.evaluate(() => {
      const { world, sim, pose, Input } = window.__camQa;
      const input = new Input();
      try {
        pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 } });
        input.setOverride(["KeyW"]);
        for (let n = 0; n < 14; n++) {
          input.beginFrame();
          sim.step(1 / 60, true, input);
          input.clearEdges();
        }
        world.sync(sim, 1 / 60);
        world.render(sim);
        return (
          sim.player.pos.z < 15.7 &&
          sim.player.grounded &&
          world.scene.getObjectByName("basin-fallback").visible &&
          world.scene.getObjectByName("fountain-inlay").visible &&
          !world.scene.getObjectByName("BasinStone")
        );
      } finally {
        input.dispose();
      }
    });
    assert.equal(playable, true, file);
    await page.evaluate(() => window.__camQa.dispose());
    await page.unroute(assetPath);
    failureCases.push({ file, staleKeepRoots, liveBasinCount, playable });
  }
  // A real Three.js childadded listener can fail after parenting but before
  // the lawn, water and stone have been handed off to the World.
  await mountCameraFixture(page, origin);
  await waitForHero(page, "illustrated");
  const interrupted = await page.evaluate(async () => {
    const { world, sim, canvas } = window.__camQa;
    const load = course => { sim.load(course, false); world.load(sim); };
    const settle = async () => {
      for (let i = 0; i < 300 && canvas.dataset.skykeep === "loading"; i++)
        await new Promise(requestAnimationFrame);
      return canvas.dataset.skykeep;
    };
    load("meadow");
    const root = world.levelRoot;
    const released = new Map();
    const track = resource => {
      if (!resource || released.has(resource)) return;
      released.set(resource, 0);
      resource.addEventListener("dispose", () => released.set(resource, released.get(resource) + 1));
    };
    const failOnce = ({ child }) => {
      if (!child.getObjectByName("BasinStone")) return;
      root.removeEventListener("childadded", failOnce);
      child.traverse(node => {
        if (!node.isMesh) return;
        track(node.geometry);
        for (const material of [node.material].flat()) {
          track(material);
          track(material.map);
        }
      });
      throw Error("Intentional partial installation");
    };
    root.addEventListener("childadded", failOnce);
    load("keep");
    const failed = await settle();
    world.sync(sim, 1 / 60);
    world.render(sim);
    const visible = !!root.getObjectByName("basin-fallback")?.visible &&
      !root.getObjectByName("BasinStone") && !!root.getObjectByName("fountain-inlay")?.visible;
    load("meadow");
    load("keep");
    const recovered = await settle();
    const result = { failed, visible, recovered, tracked: released.size,
      once: [...released.values()].every(n => n === 1) };
    window.__camQa.dispose();
    return result;
  });
  assert.equal(interrupted.failed, "fallback");
  assert.ok(interrupted.visible && interrupted.tracked > 0 && interrupted.once);
  assert.equal(interrupted.recovered, "illustrated");
  assert.equal(warnings.filter(line => line.includes("Using the fallback courtyard")).length, files.length + 1);
  // Corrupt model bytes should leave a visible, controllable fallback.
  await page.route(url => url.pathname.endsWith(expectedHero().url) && !url.searchParams.has("url"),
    route => route.fulfill({ body: "invalid GLB" }));
  const fallback = page.waitForEvent("console", (m) => m.text().includes("Using the fallback Pip"));
  await Promise.all([mountCameraFixture(page, origin), fallback]);
  assert.equal(
    await page.evaluate(() => {
      const { canvas, pose, world } = window.__camQa;
      pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 } });
      return (
        canvas.dataset.pipModel === "procedural" &&
        world.fallbackHero.visible &&
        world.cameraDebug().heroVisible &&
        !world.scene.getObjectByName("Pip")
      );
    }),
    true,
  );
  await page.evaluate(() => window.__camQa.dispose());
  assert.deepEqual(errors, []);
  assert.equal(warnings.filter((line) => line.includes("Using the fallback Pip")).length, 1);
  const evidence = {
    transitions: results.transitions, paint: results.paint, remounts, motion, failureCases, interrupted, errors,
  };
  writeFileSync(join(dir, "lifecycle.json"), JSON.stringify(evidence, null, 2) + "\n");
  console.log(
    JSON.stringify({
      transitions: results.transitions.length,
      remounts: remounts.length,
      failureCases,
      counts: results.counts,
      captures: Object.keys(results.shots),
      fallback: true,
      leftDuringLoad: true,
    }),
  );
} finally {
  await browser.close();
}
