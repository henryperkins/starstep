import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

// Run in the existing disposable development fixture. The camera campaign
// supplies only input. World consumes exactly the same pose as in play.
import { waitForHero } from "./stage7-assets/hero-profile.mjs";
export async function smartFollowCheck(page, dir) {
  await waitForHero(page);
  const runs = [];
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const mode of ["smart", "free"]) {
      if (mode === "smart") {
        await page.evaluate(() => window.__camQa.pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 } }));
        await page.waitForSelector('canvas[data-skykeep="illustrated"]');
      }
      const { shots, ...result } = await page.evaluate(async ({ width, height, mode }) => {
        const { cameraCampaign } = await import("/src/game/camera-campaign.ts");
        const { canvas, world, checkFrame, resize, pose, sim: fixture } = window.__camQa;
        resize(width, height);
        const shots = {};
        const samples = [];
        // Measure the actual silhouette. Toggling Pip against the scene and
        // against sky isolates the pixels lost to foreground meshes. Freeze
        // the shadow map so cast shadows do not count as character pixels.
        const buffer = document.createElement("canvas");
        buffer.width = canvas.width;
        buffer.height = canvas.height;
        const ctx = buffer.getContext("2d", { willReadFrequently: true });
        function sample(sim, name) {
          const file = `follow-${mode}-${width}-${name}.png`;
          const shadow = world.renderer.shadowMap;
          const read = (withCover = true) => {
            if (withCover) world.render(sim);
            else world.renderer.render(world.scene, world.camera);
            ctx.drawImage(canvas, 0, 0);
            return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          };
          if (!world.hero.visible || !world.levelRoot.visible) throw new Error(file + ": hidden scene or Pip");
          const scene = read();
          shots[file] = canvas.toDataURL();
          const auto = shadow.autoUpdate;
          try {
            shadow.autoUpdate = false;
            const contrast = (a, b, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]);
            // Right beside the tunnel wall, the edge of the frame must
            // still look solid. World restores the original materials
            // after each render, so a direct draw gives a reference.
            let sidePixels;
            if (name === "side-wall") {
              const solid = read(false);
              sidePixels = 0;
              for (let y = 0; y < canvas.height; y++) {
                for (let x = Math.ceil(0.75 * canvas.width); x < canvas.width; x++) {
                  if (contrast(scene, solid, 4 * (y * canvas.width + x)) > 12) sidePixels++;
                }
              }
            }
            world.hero.visible = false;
            const background = read();
            world.levelRoot.visible = false;
            const sky = read();
            world.hero.visible = true;
            const pip = read();
            let silhouette = 0, visible = 0;
            for (let i = 0; i < scene.length; i += 4) {
              if (contrast(pip, sky, i) < 24) continue;
              silhouette++;
              if (contrast(scene, background, i) >= 9) visible++;
            }
            samples.push({ file, silhouette, visible, fraction: visible / Math.max(silhouette, 1), sidePixels });
          } finally {
            world.hero.visible = true;
            world.levelRoot.visible = true;
            shadow.autoUpdate = auto;
          }
        }

        if (mode === "smart") {
          for (const [name, x, z, camYaw, camPitch] of [
            ["tree", 10, 16, 0, 0.32],
            ["gate", -8, -10.4, 0, 0.92],
            ["pillar", 1.35, -10.7, 0, 0.32],
            ["wall", 0, -11.67, Math.PI, 0.25],
          ]) {
            pose({ course: "keep", pos: { x, y: 0.58, z }, camYaw, camPitch });
            sample(fixture, name);
          }
          // The initial and final views can both be clear while the boom
          // is rising past an edge during a quick drag. Sample in transit.
          for (const [name, x, z, start] of [
            ["lookout", 12.179, 16, -Math.PI / 2],
            ["spring", 0, 12.022, 0],
          ]) {
            fixture.camManual = 1;
            pose({ course: "keep", pos: { x, y: 0.58, z }, camYaw: start });
            for (let i = 1; i <= 184; i++) {
              const theta = 2 * Math.PI * i / 184;
              fixture.camYaw = start + theta - Math.sin(theta) * 0.47;
              world.sync(fixture, 1 / 60);
              if (i === 84 || i === 94 || i === 102) sample(fixture, name + "-" + i);
            }
            fixture.camManual = 0;
          }
        }

        // Check the complete passage under the Ember lip where the brim can
        // be hidden but the face is clear, including both sides of the kick.
        const captures = mode === "smart"
          ? [120, 1887, 1897, 1901, 1904, 2600, 4000, 4900, 5050, 5051, 5052, 5053,
            5064, 5065, 5066, 5067, 5068, 5069, 5348, 5800]
          : [120, 1901, 5067, 5068, 5800];
        const courses = new Set();
        let current, play = 0, roof = 0, minDistance = Infinity, failures = 0;
        const examples = [];
        const recording = cameraCampaign(mode, (sim, tick) => {
          if (current !== sim.level.id) {
            current = sim.level.id;
            courses.add(current);
            world.load(sim);
          }
          world.sync(sim, 1 / 60);
          if (sim.mode !== "play") return;
          play++;
          if (tick >= 1884 && tick <= 1909) roof++;
          const frame = checkFrame(world, sim);
          minDistance = Math.min(minDistance, frame.dbg.eyeDist);
          if (!frame.heroInView || !frame.lookInFrustum || frame.eyeInside || frame.rectHits) {
            failures++;
            if (examples.length < 5) examples.push({ tick, current, ...frame });
          }
          if (captures.includes(tick)) sample(sim, current + "-" + tick);
        });
        if (mode === "smart" && width === 1280) {
          fixture.camManual = 1;
          pose({ course: "ember", pos: { x: 0.55, y: 3.78, z: -35.22 }, camYaw: 0.2, camPitch: 0.1 });
          sample(fixture, "side-wall");
          fixture.camManual = 0;
        }
        return {
          mode, width, height, courses: [...courses], play, roof, minDistance, failures, examples,
          crests: recording.saved?.stars, samples, shots,
        };
      }, { width, height, mode });
      for (const [file, data] of Object.entries(shots)) {
        assert.match(data, /^data:image\/png;base64,/);
        writeFileSync(join(dir, file), Buffer.from(data.split(",")[1], "base64"));
      }
      runs.push(result);
    }
  }
  const file = join(dir, "smart-follow.json");
  writeFileSync(file, JSON.stringify({ runs, physicalDevices: false }, null, 2) + "\n");
  for (const run of runs) {
    assert.deepEqual(run.courses, ["keep", "meadow", "clouds", "ember"], file);
    assert.equal(run.crests.length, 11, file);
    // The 17 menu commands in play are replay events, not simulation ticks.
    assert.equal(run.play, 5891, file);
    assert.equal(run.roof, 26, file);
    assert.equal(run.failures, 0, file);
    assert.ok(run.minDistance > 2.5, file);
    const sideWall = run.mode === "smart" && run.width === 1280;
    assert.equal(run.samples.length, run.mode === "free" ? 5 : sideWall ? 31 : 30, file);
    if (sideWall) {
      const wall = run.samples.find((s) => s.file.endsWith("-side-wall.png"));
      assert.ok(wall?.sidePixels < 64, "non-obstructing wall faded: " + JSON.stringify(wall));
    }
    for (const sample of run.samples) {
      assert.ok(sample.silhouette > 100 && sample.fraction >= 0.9, "obscured Pip: " + JSON.stringify(sample));
    }
  }
  console.log(`Smart Follow: 4 campaigns, ${runs.reduce((n, r) => n + r.play, 0)} playing frames (${file})`);
}
