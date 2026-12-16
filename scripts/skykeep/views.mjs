// Capture the same 20 camera plates as the Skykeep Blender authoring kit.
// The dev server must serve this checkout. Outputs are local QA evidence.
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { waitForHero } from "../stage7-assets/hero-profile.mjs";
import { mountCameraFixture } from "../alpha-camera-check.mjs";
import { claimOutput, identity, verifyServer, reviewOrigin, browserOptions } from "./review.mjs";
const root = resolve(import.meta.dirname, "../..") + "/";
const args = process.argv.slice(2);
assert(
  !args.length || (args.length === 2 && args[0] === "--out" && args[1]),
  "usage: views.mjs [--out DIR]",
);
const dir = args.length ? claimOutput(args[1]) + "/" : root + "artifacts/game-qa/skykeep/";
mkdirSync(dir, { recursive: true });
assert(!existsSync(dir + "skykeep.json"), "Choose a new output directory");
claimOutput(dir + "screenshots");
const errors = [];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const manifest = readFileSync(root + "scripts/stage7-assets/playable-art.json");

const result = { ...identity(), art: sha(manifest), views: [] };
const ids = readFileSync(
  root + "docs/preproduction/blueprints-v0.3/data/skykeep-solids.csv",
  "utf8",
)
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row) => row.split(",")[0]);
const browser = await chromium.launch(browserOptions);
try {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [844, 390],
    [1920, 1080],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("fallback courtyard")) errors.push(m.text());
    });
    await mountCameraFixture(page, reviewOrigin);
    if (!result.served) result.served = await verifyServer(page);
    await waitForHero(page);

    await page.waitForSelector("canvas[data-skykeep=illustrated]", { timeout: 12000 });
    const data = await page.evaluate(
      async ({ width: w, height: h, ids }) => {
        const { world, sim, canvas, resize, runReplay, pose } = window.__camQa;
        const { m2Entry } = await import("/src/game/m2-routes.ts");
        resize(w, h);
        const solids = sim.solids.map(({ min, max, mat }, i) => ({ id: ids[i], min, max, mat }));
        const anchors = sim.level.doors.map((d, i) => ({
          id: "G" + (i + 1) + " " + d.course,
          xyz: [d.x, d.y, d.z],
        }));
        anchors.push(...sim.level.stars.map((s) => ({ id: s.id, xyz: [s.x, s.y, s.z] })));
        const gate = world.scene.getObjectByName("gate-meadow");
        const lawn = world.scene.getObjectByName("terrain-courtyard");
        const { position, uv } = lawn.geometry.attributes;
        const xDensity =
          (lawn.material.map.image.width *
            Math.hypot(uv.getX(1) - uv.getX(0), uv.getY(1) - uv.getY(0))) /
          (position.getX(1) - position.getX(0));
        if (xDensity < 180) throw Error("Lawn texture density dropped");
        const frames = [];
        function capture(name, state) {
          world.render(state);
          if (
            canvas.dataset.skykeep !== "illustrated" ||
            world.scene.getObjectByName("basin-fallback").visible ||
            !world.scene.getObjectByName("BasinStone")?.visible
          )
            throw Error("Missing carving at " + name);
          const cam = world.camera;
          const project = (v) => {
            const a = v.clone().project(cam);
            return [((a.x + 1) * w) / 2, ((1 - a.y) * h) / 2];
          };
          const unit = (x, y, z) => cam.position.clone().set(x, y, z);
          const u = project(unit(1, 0, 16))[0] - project(unit(0, 0, 16))[0];
          const coords = [];
          const vertices = gate.geometry.attributes.position;
          for (let i = 0; i < vertices.count; i++)
            coords.push(
              project(
                unit(0, 0, 0).fromBufferAttribute(vertices, i).applyMatrix4(gate.matrixWorld),
              )[0],
            );
          const points = [
            ...anchors.map((a) => a.xyz),
            [0, 1, 10],
            [1.7, 1, 11.7],
            [-1.7, 1, 8.3],
            [0, 0, 16],
            [-3, 0, 12],
            world.hero.position.toArray(),
          ];
          frames.push({
            name,
            w,
            h,
            world: cam.matrixWorld.toArray(),
            projection: cam.projectionMatrix.toArray(),
            near: cam.near,
            far: cam.far,
            checks: points.map((xyz) => ({ xyz, xy: project(unit(...xyz)) })),
            meadowSignX: [Math.min(...coords), Math.max(...coords)],
            spawnPx: u,
            hero: world.hero.position.toArray(),
            source: canvas.toDataURL(),
          });
        }
        sim.mode = "title";
        world.sync(sim, 1 / 60);
        capture("Title", sim);
        pose({ course: "keep", mode: "play", pos: { x: 0, y: 0.58, z: 16 } });
        world.sync(sim, 0.4);
        capture("Arrival", sim);
        const end = runReplay(m2Entry, (state, tick, s) => {
          if (state.course !== "keep") return;
          world.sync(s, 1 / 60);
          if (tick === 55 || tick === 90 || tick === 237) capture("T" + tick, s);
        });
        if (end.course !== "meadow") throw Error("Route failed");
        return { solids, anchors, xDensity, frames };
      },
      { width, height, ids },
    );
    result.solids ??= data.solids;
    result.anchors ??= data.anchors;
    result.texelsPerUnit ??= data.xDensity;
    assert.deepEqual(result.solids, data.solids);
    for (const { source, ...frame } of data.frames) {
      frame.file = frame.name + "-" + width + "x" + height + ".png";
      const bytes = Buffer.from(source.split(",")[1], "base64");
      frame.sha256 = sha(bytes);
      writeFileSync(dir + "screenshots/" + frame.file, bytes, { flag: "wx" });
      if (frame.name === "Arrival")
        console.log(
          frame.file,
          "gate X",
          frame.meadowSignX.map(Math.round),
          "display px/unit",
          frame.spawnPx.toFixed(2),
          "texels/unit",
          data.xDensity,
        );
      result.views.push(frame);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  assert.equal(result.views.length, 20);
  assert.equal(result.solids.length, 15);
  assert.equal(result.expected, identity().observed);
  writeFileSync(dir + "skykeep.json", JSON.stringify(result, null, 2), { flag: "wx" });
} finally {
  await browser.close();
}
