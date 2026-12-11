import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const timeout = 90000;

function writeDataUrlPng(path, dataUrl) {
  const prefix = "data:image/png;base64,";
  assert.ok(typeof dataUrl === "string" && dataUrl.startsWith(prefix), "expected PNG data URL for " + path);
  writeFileSync(path, Buffer.from(dataUrl.slice(prefix.length), "base64"));
}

export async function mountCameraFixture(page, origin) {
  const target = origin + "/__starstep-camera-qa?diag=1";
  await page.route(target, (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: '<!doctype html><html><body style="margin:0;overflow:hidden;background:#000"><main id="fixture"></main></body></html>',
    }),
  );
  await page.goto(target, { waitUntil: "domcontentloaded", timeout });

  // Mount deterministic World + Sim fixture inside the page.
  await page.evaluate(async () => {
    const [{ World }, { Sim, TUNE }, { Input }, { emberRoute }, { runReplay }, viewClip] = await Promise.all([
      import("/src/game/render.ts"),
      import("/src/game/sim.ts"),
      import("/src/game/input.ts"),
      import("/src/game/ember-route.ts"),
      import("/src/game/diagnostics.ts"),
      import("/src/game/view-clip.ts"),
    ]);

    function mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function boxContains(p, b) {
      return p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY && p.z >= b.minZ && p.z <= b.maxZ;
    }

    function distPointBox(p, b) {
      const dx = p.x < b.minX ? b.minX - p.x : p.x > b.maxX ? p.x - b.maxX : 0;
      const dy = p.y < b.minY ? b.minY - p.y : p.y > b.maxY ? p.y - b.maxY : 0;
      const dz = p.z < b.minZ ? b.minZ - p.z : p.z > b.maxZ ? p.z - b.maxZ : 0;
      return Math.hypot(dx, dy, dz);
    }

    function checkFrame(world, sim) {
      const dbg = world.cameraDebug();
      const boxes = viewClip.visualSolidBoxes(sim.solids);
      const pts = [dbg.eye, dbg.base, dbg.look, ...dbg.nearCorners];
      for (const pt of pts) {
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.z)) {
          throw new Error("non-finite camera coordinate: " + JSON.stringify(pt));
        }
      }
      let eyeInside = false;
      let rectHits = 0;
      let minClearance = Infinity;
      for (const box of boxes) {
        if (boxContains(dbg.eye, box)) eyeInside = true;
        if (viewClip.nearRectIntersectsAabb(dbg.nearRect, box)) rectHits++;
        minClearance = Math.min(minClearance, distPointBox(dbg.eye, box));
        for (const c of dbg.nearCorners) minClearance = Math.min(minClearance, distPointBox(c, box));
      }
      const ndc = dbg.lookNdc;
      const lookInFrustum =
        dbg.eyeDist < dbg.near + 0.02 ||
        (ndc.x >= -1 && ndc.x <= 1 && ndc.y >= -1 && ndc.y <= 1 && ndc.z > -1 && ndc.z < 1);
      const heroHideOk = sim.mode === "title" || dbg.eyeDist >= 0.55 || dbg.heroVisible === false;
      return {
        dbg,
        eyeInside,
        rectHits,
        minClearance,
        ndc: { x: ndc.x, y: ndc.y, z: ndc.z },
        lookInFrustum,
        heroHideOk,
      };
    }

    function bodyOf(sim) {
      const p = sim.player.pos;
      return {
        minX: p.x - TUNE.halfX,
        maxX: p.x + TUNE.halfX,
        minY: p.y - TUNE.halfY,
        maxY: p.y + TUNE.halfY,
        minZ: p.z - TUNE.halfX,
        maxZ: p.z + TUNE.halfX,
      };
    }

    function penetration(b, a) {
      const px = Math.min(b.maxX, a.maxX) - Math.max(b.minX, a.minX);
      const py = Math.min(b.maxY, a.maxY) - Math.max(b.minY, a.minY);
      const pz = Math.min(b.maxZ, a.maxZ) - Math.max(b.minZ, a.minZ);
      if (px <= 0 || py <= 0 || pz <= 0) return null;
      const depth = Math.min(px, py, pz);
      const axis = px <= py && px <= pz ? "x" : py <= pz ? "y" : "z";
      return { depth, axis };
    }

    const host = document.querySelector("#fixture");
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "width:1280px;height:800px;display:block";
    host.append(canvas);
    const world = new World(canvas, { random: mulberry32(0x53544152) });
    const sim = new Sim();
    world.load(sim);

    window.__camQa = {
      World,
      Sim,
      TUNE,
      Input,
      emberRoute,
      runReplay,
      viewClip,
      mulberry32,
      canvas,
      world,
      sim,
      checkFrame,
      bodyOf,
      penetration,
      resize(width, height) {
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
        world.resize();
      },
      pose({ course, mode = "play", pos, grounded = true, action = "idle", yaw = 0, camYaw = 0, camPitch = 0.32, snap = true, shake = 0 }) {
        if (course && sim.level.id !== course) {
          sim.load(course, false);
          world.load(sim);
        }
        sim.mode = mode;
        if (pos) {
          sim.player.pos.x = pos.x;
          sim.player.pos.y = pos.y;
          sim.player.pos.z = pos.z;
          sim.player.vel.x = 0;
          sim.player.vel.y = 0;
          sim.player.vel.z = 0;
        }
        sim.player.grounded = grounded;
        sim.player.action = action;
        sim.player.yaw = yaw;
        sim.player.invuln = 0;
        sim.camYaw = camYaw;
        sim.moveYaw = camYaw;
        sim.camPitch = camPitch;
        sim.snapCam = snap;
        sim.shake = shake;
        world.sync(sim, 1 / 60);
        world.render(sim);
        return { ...checkFrame(world, sim), counts: world.renderCounts() };
      },
      dispose() {
        world.dispose();
        canvas.remove();
      },
    };
  });

}

export async function cameraCheck(page, _context, origin, dir) {
  await mountCameraFixture(page, origin);
  const screenshots = [];
  const obstacles = [];

  async function setViewport(width, height) {
    await page.setViewportSize({ width, height });
    await page.evaluate(({ w, h }) => window.__camQa.resize(w, h), { w: width, h: height });
  }

  async function snapShot(name) {
    const file = `m1-${name}.png`;
    await page.screenshot({ path: `${dir}/${file}`, timeout });
    screenshots.push(file);
    return file;
  }

  function assertCheck(label, res) {
    assert.equal(res.eyeInside, false, `${label}: eye inside visual solid`);
    assert.equal(res.rectHits, 0, `${label}: Three.js near-plane rectangle intersected ${res.rectHits} visual solid(s)`);
    assert.equal(res.lookInFrustum, true, `${label}: look target outside NDC frustum ${JSON.stringify(res.ndc)}`);
    assert.equal(res.heroHideOk, true, `${label}: hero must be hidden when eyeDist < 0.55 (${res.dbg.eyeDist})`);
  }

  try {
    // 1. Title mode must hide the landing blob.
    await setViewport(1280, 800);
    const titleRes = await page.evaluate(() =>
      window.__camQa.pose({ course: "keep", mode: "title", pos: { x: 0, y: 0.58, z: 16 }, grounded: true, snap: true }),
    );
    assert.equal(titleRes.dbg.landingVisible, false, "title mode must hide landing blob");
    obstacles.push({ name: "title-no-blob", viewport: "1280x800", landingVisible: titleRes.dbg.landingVisible, passed: true });

    // 2. Skykeep fountain corner 12-angle yaw sweep.
    const keepCorner = await page.evaluate(() => {
      let worst = null;
      for (let i = 0; i < 12; i++) {
        const yaw = (i / 12) * Math.PI * 2;
        const res = window.__camQa.pose({
          course: "keep",
          pos: { x: 2.1, y: 0.58, z: 7.9 },
          grounded: true,
          camYaw: yaw,
          camPitch: 0.24,
          snap: true,
        });
        if (!worst || res.minClearance < worst.minClearance) worst = { yaw, ...res };
        if (res.eyeInside || res.rectHits > 0 || !res.lookInFrustum || !res.heroHideOk) return { failed: true, yaw, ...res };
      }
      // Re-pose at representative corner angle for screenshot.
      const shot = window.__camQa.pose({
        course: "keep",
        pos: { x: 2.1, y: 0.58, z: 7.9 },
        grounded: true,
        camYaw: 0.72,
        camPitch: 0.24,
        snap: true,
      });
      return { failed: false, frames: 12, worstMinClearance: worst.minClearance, shot };
    });
    assert.equal(keepCorner.failed, false, JSON.stringify(keepCorner));
    assertCheck("keep-fountain-corner", keepCorner.shot);
    obstacles.push({
      name: "keep-fountain-corner",
      viewport: "1280x800",
      frames: keepCorner.frames,
      minClearance: keepCorner.worstMinClearance,
      screenshot: await snapShot("cam-keep-fountain"),
    });

    // 3. Skykeep flush wall close-compression hero hide (< 0.55).
    const flushWall = await page.evaluate(() =>
      window.__camQa.pose({
        course: "keep",
        pos: { x: 0, y: 0.58, z: -11.67 },
        grounded: true,
        yaw: Math.PI,
        camYaw: Math.PI,
        camPitch: 0.25,
        snap: true,
      }),
    );
    assertCheck("keep-flush-wall-hide", flushWall);
    assert.ok(flushWall.dbg.eyeDist < 0.55, `expected flush-wall eyeDist < 0.55, got ${flushWall.dbg.eyeDist}`);
    assert.equal(flushWall.dbg.heroVisible, false, "hero must be hidden under < 0.55 close-wall compression");
    obstacles.push({
      name: "keep-flush-wall-hide",
      viewport: "1280x800",
      eyeDist: flushWall.dbg.eyeDist,
      heroVisible: flushWall.dbg.heroVisible,
      screenshot: await snapShot("cam-keep-flush-wall"),
    });

    // 4. Skykeep crates / roof overhang landing on solid[7] (y = 4.15).
    const keepRoof = await page.evaluate(() =>
      window.__camQa.pose({
        course: "keep",
        pos: { x: -12.2, y: 5.5, z: -10.8 },
        grounded: false,
        action: "jump",
        camYaw: -0.4,
        camPitch: 0.36,
        snap: true,
      }),
    );
    assertCheck("keep-roof-overhang", keepRoof);
    assert.equal(keepRoof.dbg.landingVisible, true);
    assert.ok(Math.abs(keepRoof.dbg.landingY - 4.15) < 1e-4, `expected landingY=4.15, got ${keepRoof.dbg.landingY}`);
    obstacles.push({
      name: "keep-roof-overhang",
      viewport: "1280x800",
      landingY: keepRoof.dbg.landingY,
      screenshot: await snapShot("cam-keep-roof"),
    });

    // 5. Meadow terrace wall & 1.012x cap grazing sweep.
    const meadowTerrace = await page.evaluate(() => {
      let minClearance = Infinity;
      for (const pitch of [0.1, 0.32, 0.65]) {
        for (let i = 0; i < 4; i++) {
          const yaw = Math.PI + (i - 1.5) * 0.45;
          const res = window.__camQa.pose({
            course: "meadow",
            pos: { x: 0, y: 1.63, z: -4.65 },
            grounded: true,
            camYaw: yaw,
            camPitch: pitch,
            snap: true,
          });
          minClearance = Math.min(minClearance, res.minClearance);
          if (res.eyeInside || res.rectHits > 0 || !res.lookInFrustum || !res.heroHideOk) {
            return { failed: true, yaw, pitch, ...res };
          }
        }
      }
      const shot = window.__camQa.pose({
        course: "meadow",
        pos: { x: 0, y: 1.63, z: -4.65 },
        grounded: true,
        camYaw: Math.PI - 0.55,
        camPitch: 0.28,
        snap: true,
      });
      return { failed: false, frames: 12, minClearance, shot };
    });
    assert.equal(meadowTerrace.failed, false, JSON.stringify(meadowTerrace));
    assertCheck("meadow-terrace-cap", meadowTerrace.shot);
    obstacles.push({
      name: "meadow-terrace-cap",
      viewport: "1280x800",
      frames: meadowTerrace.frames,
      minClearance: meadowTerrace.minClearance,
      screenshot: await snapShot("cam-meadow-terrace"),
    });

    // 6. Meadow airborne landing on solid[1] (1.05) vs hidden over void.
    const meadowAir = await page.evaluate(() => {
      const overVoid = window.__camQa.pose({
        course: "meadow",
        pos: { x: 18, y: 3.6, z: 18 },
        grounded: false,
        action: "jump",
        camYaw: 0,
        camPitch: 0.35,
        snap: true,
      });
      const overSolid = window.__camQa.pose({
        course: "meadow",
        pos: { x: 0, y: 3.6, z: -1 },
        grounded: false,
        action: "jump",
        camYaw: 0,
        camPitch: 0.38,
        snap: true,
      });
      return { overVoid, overSolid };
    });
    assertCheck("meadow-airborne-void", meadowAir.overVoid);
    assert.equal(meadowAir.overVoid.dbg.landingVisible, false, "landing blob must hide over void");
    assertCheck("meadow-airborne-solid", meadowAir.overSolid);
    assert.equal(meadowAir.overSolid.dbg.landingVisible, true);
    assert.ok(Math.abs(meadowAir.overSolid.dbg.landingY - 1.05) < 1e-4);
    obstacles.push({
      name: "meadow-airborne-landing",
      viewport: "1280x800",
      landingY: meadowAir.overSolid.dbg.landingY,
      voidHidden: !meadowAir.overVoid.dbg.landingVisible,
      airborneDrawCalls: meadowAir.overSolid.counts.calls,
      screenshot: await snapShot("cam-meadow-airborne"),
    });

    // 7. Ring Isles moving platform airborne landing + void gap check.
    const cloudsMover = await page.evaluate(() => {
      const { sim, world, Input } = window.__camQa;
      sim.load("clouds", false);
      world.load(sim);
      sim.mode = "play";
      const input = new Input();
      try {
        for (let i = 0; i < 51; i++) {
          input.beginFrame();
          sim.step(1 / 60, true, input);
          input.clearEdges();
        }
      } finally {
        input.dispose();
      }
      const mover = sim.colliders[6];
      const cx = (mover.minX + mover.maxX) * 0.5;
      const overGap = window.__camQa.pose({
        pos: { x: 0, y: 2.5, z: -6.5 },
        grounded: false,
        action: "jump",
        camYaw: 0,
        camPitch: 0.36,
        snap: true,
      });
      const overMover = window.__camQa.pose({
        pos: { x: cx, y: 3.5, z: -38 },
        grounded: false,
        action: "jump",
        camYaw: 0.15,
        camPitch: 0.38,
        snap: true,
      });
      return { cx, overGap, overMover };
    });
    assert.ok(Math.abs(cloudsMover.cx) > 2.5, `mover did not shift: cx=${cloudsMover.cx}`);
    assertCheck("clouds-gap-void", cloudsMover.overGap);
    assert.equal(cloudsMover.overGap.dbg.landingVisible, false, "landing blob must hide over cloud gap");
    assertCheck("clouds-mover-airborne", cloudsMover.overMover);
    assert.equal(cloudsMover.overMover.dbg.landingVisible, true);
    assert.ok(Math.abs(cloudsMover.overMover.dbg.landingY - 1.3) < 1e-4);
    obstacles.push({
      name: "clouds-mover-airborne",
      viewport: "1280x800",
      moverX: cloudsMover.cx,
      landingY: cloudsMover.overMover.dbg.landingY,
      gapHidden: !cloudsMover.overGap.dbg.landingVisible,
      screenshot: await snapShot("cam-clouds-mover"),
    });

    // 8. Ring Isles mobile portrait (390x844) & landscape (844x390) views + sweeps.
    for (const [label, w, h] of [
      ["clouds-portrait", 390, 844],
      ["clouds-landscape", 844, 390],
    ]) {
      await setViewport(w, h);
      const mobileClouds = await page.evaluate(() => {
        const { sim } = window.__camQa;
        const mover = sim.colliders[6];
        const cx = (mover.minX + mover.maxX) * 0.5;
        let minClearance = Infinity;
        for (let i = 0; i < 8; i++) {
          const yaw = (i / 8) * Math.PI * 2;
          const res = window.__camQa.pose({
            pos: { x: cx, y: 3.1, z: -38 },
            grounded: false,
            action: "jump",
            camYaw: yaw,
            camPitch: 0.36,
            snap: true,
          });
          minClearance = Math.min(minClearance, res.minClearance);
          if (res.eyeInside || res.rectHits > 0 || !res.lookInFrustum || !res.heroHideOk) {
            return { failed: true, yaw, ...res };
          }
        }
        const shot = window.__camQa.pose({
          pos: { x: cx, y: 3.1, z: -38 },
          grounded: false,
          action: "jump",
          camYaw: 0.15,
          camPitch: 0.36,
          snap: true,
        });
        return { failed: false, frames: 8, minClearance, shot };
      });
      assert.equal(mobileClouds.failed, false, label + ": " + JSON.stringify(mobileClouds));
      assertCheck(label, mobileClouds.shot);
      assert.equal(mobileClouds.shot.dbg.landingVisible, true);
      obstacles.push({
        name: label,
        viewport: `${w}x${h}`,
        frames: mobileClouds.frames,
        minClearance: mobileClouds.minClearance,
        screenshot: await snapShot(`cam-${label}`),
      });
    }

    // 9. Ember vault 3.4-unit corridor & 5.9 overhang sweep in desktop (1280x800) AND landscape (844x390).
    for (const [label, w, h] of [
      ["ember-vault-desktop", 1280, 800],
      ["ember-vault-landscape", 844, 390],
    ]) {
      await setViewport(w, h);
      const emberSweep = await page.evaluate(() => {
        let minClearance = Infinity;
        const pitches = [0.05, 0.25, 0.5, 0.8];
        const yaws = [0, 0.45, -0.45, Math.PI * 0.5];
        for (const pitch of pitches) {
          for (const yaw of yaws) {
            const res = window.__camQa.pose({
              course: "ember",
              pos: { x: 0, y: 3.78, z: -34.2 },
              grounded: true,
              camYaw: yaw,
              camPitch: pitch,
              snap: true,
            });
            minClearance = Math.min(minClearance, res.minClearance);
            if (res.eyeInside || res.rectHits > 0 || !res.lookInFrustum || !res.heroHideOk) {
              return { failed: true, yaw, pitch, ...res };
            }
          }
        }
        const shot = window.__camQa.pose({
          course: "ember",
          pos: { x: 0, y: 3.78, z: -34.2 },
          grounded: true,
          camYaw: 0.22,
          camPitch: 0.28,
          snap: true,
        });
        return { failed: false, frames: pitches.length * yaws.length, minClearance, shot };
      });
      assert.equal(emberSweep.failed, false, label + ": " + JSON.stringify(emberSweep));
      assertCheck(label, emberSweep.shot);
      obstacles.push({
        name: label,
        viewport: `${w}x${h}`,
        frames: emberSweep.frames,
        minClearance: emberSweep.minClearance,
        screenshot: await snapShot(`cam-${label}`),
      });
    }

    // 10. Ember portrait -> landscape mid-scene aspect flip with snapCam === false at (-1.25, 3.78, -34.2), yaw -0.065, pitch 0.2.
    await setViewport(390, 844);
    const flipPortrait = await page.evaluate(() =>
      window.__camQa.pose({
        course: "ember",
        pos: { x: -1.25, y: 3.78, z: -34.2 },
        grounded: true,
        camYaw: -0.065,
        camPitch: 0.2,
        snap: true,
      }),
    );
    assertCheck("ember-flip-portrait", flipPortrait);
    const flipPortraitPng = await snapShot("cam-ember-flip-portrait");

    await setViewport(844, 390);
    const flipLandscape = await page.evaluate(() => {
      const { sim, world, checkFrame } = window.__camQa;
      sim.snapCam = false;
      world.sync(sim, 1 / 60);
      world.render(sim);
      return checkFrame(world, sim);
    });
    assertCheck("ember-flip-landscape-first-frame", flipLandscape);
    const flipLandscapePng = await snapShot("cam-ember-flip-landscape");
    obstacles.push({
      name: "ember-vault-aspect-flip",
      viewport: "390x844->844x390",
      snapCam: false,
      portraitClearance: flipPortrait.minClearance,
      landscapeFirstFrameClearance: flipLandscape.minClearance,
      screenshots: [flipPortraitPng, flipLandscapePng],
    });

    // 11. Ember airborne over lava gap: landing indicator MUST stay hidden (never project onto lava).
    await setViewport(1280, 800);
    const emberLava = await page.evaluate(() =>
      window.__camQa.pose({
        course: "ember",
        pos: { x: 0, y: 3.8, z: -5.5 },
        grounded: false,
        action: "jump",
        camYaw: 0,
        camPitch: 0.35,
        snap: true,
      }),
    );
    assertCheck("ember-lava-gap", emberLava);
    assert.equal(emberLava.dbg.landingVisible, false, "landing indicator must NEVER project onto Ember lava");
    obstacles.push({
      name: "ember-lava-gap",
      viewport: "1280x800",
      landingVisible: emberLava.dbg.landingVisible,
      screenshot: await snapShot("cam-ember-lava-gap"),
    });

    // 12. Post-shake close-wall hero hide boundary: baseDist >= 0.55 while post-shake eyeDist < 0.55 hides hero immediately.
    const shakeHide = await page.evaluate(() => {
      const baseRes = window.__camQa.pose({
        course: "ember",
        pos: { x: -0.82, y: 3.78, z: -34.2 },
        grounded: true,
        yaw: -Math.PI / 2,
        camYaw: -Math.PI / 2,
        camPitch: 0,
        snap: true,
        shake: 0,
      });
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      const calmBaseDist = dist(baseRes.dbg.base, baseRes.dbg.look);
      let shaken = null;
      for (let i = 0; i < 16; i++) {
        const res = window.__camQa.pose({
          course: "ember",
          pos: { x: -0.82, y: 3.78, z: -34.2 },
          grounded: true,
          yaw: -Math.PI / 2,
          camYaw: -Math.PI / 2,
          camPitch: 0,
          snap: false,
          shake: 0.45,
        });
        const baseDist = dist(res.dbg.base, res.dbg.look);
        if (baseDist >= 0.55 && res.dbg.eyeDist < 0.55) {
          shaken = { ...res, baseDist, step: i + 1 };
          break;
        }
      }
      return { baseRes, calmBaseDist, shaken };
    });
    assertCheck("ember-shake-calm", shakeHide.baseRes);
    assert.ok(shakeHide.calmBaseDist >= 0.55, `expected calm baseDist >= 0.55, got ${shakeHide.calmBaseDist}`);
    assert.equal(shakeHide.baseRes.dbg.heroVisible, true, "hero must stay visible when calm eyeDist >= 0.55");
    assert.ok(shakeHide.shaken, "seeded shake did not cross the < 0.55 post-shake boundary");
    assertCheck("ember-shake-compressed", shakeHide.shaken);
    assert.ok(shakeHide.shaken.baseDist >= 0.55, `pre-shake baseDist dropped below 0.55: ${shakeHide.shaken.baseDist}`);
    assert.ok(shakeHide.shaken.dbg.eyeDist < 0.55, `post-shake eyeDist did not drop below 0.55: ${shakeHide.shaken.dbg.eyeDist}`);
    assert.equal(shakeHide.shaken.dbg.heroVisible, false, "hero must hide on the exact shaken frame when eyeDist < 0.55");
    obstacles.push({
      name: "ember-shake-hero-hide",
      viewport: "1280x800",
      calmBaseDist: shakeHide.calmBaseDist,
      shakenBaseDist: shakeHide.shaken.baseDist,
      shakenEyeDist: shakeHide.shaken.dbg.eyeDist,
      heroVisibleWhenShaken: shakeHide.shaken.dbg.heroVisible,
      passed: true,
    });

    // Part B: Full 5,460-tick eight-crest campaign camera audit via runReplay + full-span & neighbor overlap captures.
    await setViewport(1280, 800);
    const campaign = await page.evaluate(() => {
      const { World, emberRoute, runReplay, mulberry32, checkFrame, bodyOf, penetration } = window.__camQa;
      const samples = [];
      runReplay(emberRoute, (snapshot, tick, sim) => {
        if (snapshot.mode !== "play") return;
        const body = bodyOf(sim);
        sim.colliders.forEach((solid, index) => {
          const hit = penetration(body, solid);
          if (!hit || hit.depth <= 0.05) return;
          samples.push({
            tick,
            course: snapshot.course,
            solid: index,
            depth: hit.depth,
            axis: hit.axis,
            action: sim.player.action,
            grounded: sim.player.grounded,
          });
        });
      });
      const grouped = [];
      for (const sample of samples) {
        const open = grouped.at(-1);
        const prev = open?.at(-1);
        if (open && prev && prev.course === sample.course && prev.solid === sample.solid && sample.tick === prev.tick + 1) {
          open.push(sample);
        } else {
          grouped.push([sample]);
        }
      }
      const episodes = grouped.map((ticks, index) => {
        const first = ticks[0];
        const last = ticks.at(-1);
        let peakSample = first;
        for (const item of ticks) if (item.depth > peakSample.depth) peakSample = item;
        return {
          index: index + 1,
          course: first.course,
          solid: first.solid,
          first: first.tick,
          last: last.tick,
          ticks: ticks.length,
          peakTick: peakSample.tick,
          peakDepth: peakSample.depth,
          axis: peakSample.axis,
          action: peakSample.action,
          grounded: peakSample.grounded,
        };
      });

      // Build per-tick capture schedule covering [first - 1 .. last + 1] for every episode.
      const schedule = new Map();
      for (const ep of episodes) {
        for (let t = ep.first - 1; t <= ep.last + 1; t++) {
          const role =
            t === ep.peakTick ? "peak" : t < ep.first ? "pre" : t > ep.last ? "post" : "span";
          const list = schedule.get(t) ?? [];
          list.push({ episode: ep, role });
          schedule.set(t, list);
        }
      }

      const host = document.querySelector("#fixture");
      const replayCanvas = document.createElement("canvas");
      replayCanvas.style.cssText = "width:1280px;height:800px;display:block";
      host.append(replayCanvas);
      const replayWorld = new World(replayCanvas, { random: mulberry32(0x53544152) });
      let loadedCourse = null;
      let totalTicks = 0;
      let playTicks = 0;
      let violations = 0;
      let minClearance = Infinity;
      const violationDetails = [];
      const captures = [];

      try {
        runReplay(emberRoute, (snapshot, tick, sim) => {
          totalTicks++;
          if (sim.level.id !== loadedCourse) {
            replayWorld.load(sim);
            loadedCourse = sim.level.id;
          }
          replayWorld.sync(sim, 1 / 60);
          if (snapshot.mode === "play") {
            playTicks++;
            const check = checkFrame(replayWorld, sim);
            minClearance = Math.min(minClearance, check.minClearance);
            if (check.eyeInside || check.rectHits > 0 || !check.heroHideOk) {
              violations++;
              if (violationDetails.length < 10) {
                violationDetails.push({
                  tick,
                  course: snapshot.course,
                  eyeInside: check.eyeInside,
                  rectHits: check.rectHits,
                  heroHideOk: check.heroHideOk,
                  eye: check.dbg.eye,
                  look: check.dbg.look,
                });
              }
            }
          }
          const jobs = schedule.get(tick);
          if (jobs) {
            replayWorld.render(sim);
            const dataUrl = replayCanvas.toDataURL("image/png");
            const check = checkFrame(replayWorld, sim);
            for (const { episode, role } of jobs) {
              const id = String(episode.index).padStart(2, "0");
              const file = `m1-overlap-${id}-${episode.course}-s${episode.solid}-t${tick}-${role}.png`;
              captures.push({
                episode: episode.index,
                course: episode.course,
                solid: episode.solid,
                tick,
                role,
                mode: snapshot.mode,
                file,
                eyeDist: check.dbg.eyeDist,
                heroVisible: check.dbg.heroVisible,
                rectHits: check.rectHits,
                eyeInside: check.eyeInside,
                dataUrl,
              });
            }
          }
        });
      } finally {
        replayWorld.dispose();
        replayCanvas.remove();
      }
      return { totalTicks, playTicks, violations, violationDetails, minClearance, episodes, captures };
    });

    assert.equal(campaign.totalTicks, 5460, `expected 5460 total campaign ticks, got ${campaign.totalTicks}`);
    assert.equal(campaign.playTicks, 4902, `expected 4902 play ticks, got ${campaign.playTicks}`);
    assert.equal(campaign.episodes.length, 13, `expected 13 overlap episodes, got ${campaign.episodes.length}`);
    assert.equal(
      campaign.violations,
      0,
      `campaign camera had ${campaign.violations} violations: ${JSON.stringify(campaign.violationDetails)}`,
    );

    const overlapFrames = [];
    for (const capture of campaign.captures) {
      writeDataUrlPng(`${dir}/${capture.file}`, capture.dataUrl);
      screenshots.push(capture.file);
      const { dataUrl: _omit, ...meta } = capture;
      overlapFrames.push(meta);
    }

    const summary = {
      measuredAt: new Date().toISOString(),
      physicalDevices: false,
      softwareWebGL: true,
      seededShake: "mulberry32(0x53544152)",
      drawCallBudget: "0 new geometries/materials/textures; reusing persistent blob adds +1 draw call on airborne frames over safe colliders",
      obstacles,
      campaign: {
        totalTicks: campaign.totalTicks,
        playTicksChecked: campaign.playTicks,
        violations: campaign.violations,
        minClearance: campaign.minClearance,
        overlapEpisodes: campaign.episodes,
        overlapSequenceFrames: overlapFrames,
      },
    };
    writeFileSync(`${dir}/m1-camera-summary.json`, JSON.stringify(summary, null, 2) + "\n");

    return {
      obstaclesPassed: obstacles.length,
      aspectFlipPassed: true,
      heroHidePassed: true,
      lavaHidePassed: true,
      campaignTotalTicks: campaign.totalTicks,
      campaignPlayTicksChecked: campaign.playTicks,
      campaignViolations: campaign.violations,
      campaignMinClearance: campaign.minClearance,
      overlapEpisodes: campaign.episodes.length,
      overlapSequenceFrames: overlapFrames.length,
      screenshots: screenshots.length,
      softwareWebGL: true,
      physicalDevices: false,
    };
  } finally {
    await page.evaluate(() => window.__camQa?.dispose()).catch(() => {});
  }
}
