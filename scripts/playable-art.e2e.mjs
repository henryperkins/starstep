// Run against the dev server, e.g. node scripts/playable-art.e2e.mjs <origin> <capture-directory>
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { mountCameraFixture } from "./alpha-camera-check.mjs";

const [origin = "http://127.0.0.1:8080", dir = "screenshots/playable-art"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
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
  await page.waitForSelector('canvas[data-pip-model="craft"]');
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
      const face = facade.children[0];
      const pending = facade.getObjectByName("pending-" + face.name);
      const inactive = face.material;
      const retained = countDisposals(inactive.map);
      sim.found.add(face.name);
      world.sync(sim, 0);
      check(pending.visible && face.material === inactive, "pending seal misrepresented");
      sim.durableFound.add(face.name);
      world.sync(sim, 0);
      check(!pending.visible && face.material !== inactive, "durable seal missing");
      sim.durableFound.clear();
      sim.found.clear();
      for (const dir of [-1, 1]) {
        await load("keep");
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
      for (let pass = 0; pass < 3; pass++) {
        for (const course of ["clouds", "ember", "keep", "meadow"]) {
          await load(course);
          world.render(sim);
          const frame = world.renderCounts();
          const previous = counts[course];
          if (pass > 1) {
            // First loop warms the course material cache.
            check(
              frame.geometries === previous.geometries && frame.textures === previous.textures,
              "unstable resource count in " + course + JSON.stringify({ previous, frame }),
            );
          }
          counts[course] = frame;
        }
      }
      check(atlasDisposed() === 1 && geoDisposed() === 1, "critter resources");
      check(!retained() && !pipDisposed(), "shared texture released early");
      world.dispose();
      world.dispose();
      check(retained() === 1 && pipDisposed() === 1, "shared texture disposal");
      return { shots, counts };
    } finally {
      input.dispose();
    }
  });
  for (const [name, data] of Object.entries(results.shots)) {
    writeFileSync(join(dir, name + ".png"), Buffer.from(data.split(",")[1], "base64"));
  }
  await page.evaluate(() => window.__camQa.dispose());

  const basinPath = /\/assets\/basin\.glb$/;
  // The level root is reused. Hold a real response through a course switch,
  // then release it and ensure only the next Skykeep visit mounts a spring.
  const pending = Promise.withResolvers();
  const release = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  await page.route(
    basinPath,
    async (route) => {
      const response = await route.fetch();
      pending.resolve(response.status());
      await release.promise;
      await route.fulfill({ response });
      delivered.resolve();
    },
    { times: 1 },
  );
  await mountCameraFixture(page, origin);
  assert.equal(await pending.promise, 200);
  assert.equal(
    await page.evaluate(() => {
      const { world, sim, canvas } = window.__camQa;
      const started =
        canvas.dataset.skykeep === "loading" &&
        world.scene.getObjectByName("basin-fallback").visible;
      sim.load("meadow", false);
      world.load(sim);
      world.render(sim);
      return started && !canvas.dataset.skykeep;
    }),
    true,
  );
  release.resolve();
  await delivered.promise;
  await page.waitForSelector('canvas[data-pip-model="craft"]');
  assert.equal(
    await page.evaluate(() => {
      const { world, sim, canvas } = window.__camQa;
      const clean = !canvas.dataset.skykeep && !world.scene.getObjectByName("skykeep-spring");
      sim.load("keep", false);
      world.load(sim);
      return clean;
    }),
    true,
  );
  await page.waitForSelector("canvas[data-skykeep=illustrated]");
  assert.equal(
    await page.evaluate(() => {
      const { world, sim } = window.__camQa;
      world.render(sim);
      return world.scene.getObjectsByProperty("name", "BasinStone").length;
    }),
    1,
  );
  await page.evaluate(() => window.__camQa.dispose());

  // Corrupt artwork retains the previous, fully playable support.
  await page.route(basinPath, (route) => route.fulfill({ body: "broken GLB" }));
  await mountCameraFixture(page, origin);
  await page.waitForSelector("canvas[data-skykeep=fallback]");
  assert.equal(
    await page.evaluate(() => {
      const { world, sim } = window.__camQa;
      world.render(sim);
      return (
        world.scene.getObjectByName("basin-fallback").visible &&
        world.scene.getObjectByName("fountain-inlay").visible &&
        !world.scene.getObjectByName("BasinStone")
      );
    }),
    true,
  );
  await page.evaluate(() => window.__camQa.dispose());
  await page.unroute(basinPath);
  assert.equal(warnings.filter((line) => line.includes("Using the fallback courtyard")).length, 1);

  // Corrupt model bytes should leave a visible, controllable fallback.
  await page.route(/pip-craft\.glb$/, (route) => route.fulfill({ body: "invalid GLB" }));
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
  console.log(
    JSON.stringify({
      counts: results.counts,
      captures: Object.keys(results.shots),
      fallback: true,
      leftDuringLoad: true,
    }),
  );
} finally {
  await browser.close();
}
