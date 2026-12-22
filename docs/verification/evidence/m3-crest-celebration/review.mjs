// Reproduces the four findings of the PR #15 review on a stepped clock and
// measures them. Reference copy of the script used for this record. It is not
// part of the test suites.
//
// Serve the integrated entry from a separate checkout, as in capture.mjs, then
// run from the repository root, so that playwright resolves:
//   node docs/verification/evidence/m3-crest-celebration/review.mjs http://127.0.0.1:8474 <out-dir> <tag>
//     [card] [fit] [photos] [still] [switch] [preference] [facing] [narrow] [built]
// With no section named, it runs the first six. "facing" and "narrow" were
// added for the check before the merge. "built" needs the integrated bundle,
// served as in built-capture.mjs.
//
// The game does not publish its scene. The browser receives a copy of game.ts
// with one more line that does, so no source file changes.
/* global sim, world, THREE */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [origin, out, tag, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
const percent = share => Math.round(share * 100);

// The ground under one crest for each card position, with room to run at it.
const places = {
  "Last Isle": ["clouds", "clouds-far", 0, 0.75, -54.3],
  "Hidden Nimbus": ["clouds", "clouds-secret", -18.8, 4.1, -42.65],
  "Top of the Rise": ["meadow", "meadow-summit", 0, 3.4, -17.2, "Space"], // left-hand card, and just out of reach without a hop
  "Timber Trail": ["meadow", "meadow-mastery", 15.3, 2.25, 6.4], // its own card
  "Lookout Lesson": ["keep", "keep-lookout", 14, 2.25, 10.6],
  "Courtyard Trail": ["keep", "keep-courtyard", -9.5, 0, 14.5],
};

// `size` is [width, height, inset], the inset being a notched phone's safe area.
async function enter({ size = [844, 390], scale = 1, reduced = false, denied = false, query = "", before = false, built = false }) {
  const [width, height, inset = 0] = size, phone = width < 1200;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale,
    isMobile: phone, hasTouch: phone, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route(/\/src\/game\/game\.ts/, async route => {
    const response = await route.fetch(), body = await response.text();
    const three = /from "([^"]*\/three\.js[^"]*)"/.exec(body)[1];
    const hook = "window.__controlsTest = controls;";
    if (body.split(hook).length !== 2) throw new Error("game.ts changed: no single place to publish the scene");
    await route.fulfill({ response, body: `import * as SCENE from "${three}";` +
      body.replace(hook, hook + " Object.assign(window, { world: this.world, sim: this.sim, THREE: SCENE });") });
  });
  await context.addInitScript(denied => {
    window.denied = denied;
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, raw) {
      if (window.denied && this === localStorage && /^starstep-save-v/.test(key)) throw new DOMException("capture denial", "QuotaExceededError");
      return write.call(this, key, raw);
    };
  }, denied);
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  page.on("pageerror", e => errors.push(String(e.message || e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: inset, right: inset, bottom: inset && 21 } });
  await page.clock.install();
  await page.goto(`${origin}/?diag${query}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(built => built ? window.__controlsTest?.snapshot : window.world, built, { timeout: 240000 });
  await page.getByRole("button", { name: "Start", exact: true }).click({ timeout: 240000 });
  await page.waitForFunction(([before, built]) => {
    const { mode, grounded } = window.__controlsTest.snapshot();
    return mode === "play" && grounded && (built || world.pip && !world.pip.pending && (before || world.pip.production));
  }, [before, built], { timeout: 240000 });
  await page.waitForTimeout(built ? 2500 : 1200);
  // Under load the page clock can pass a near target before the call lands.
  for (let attempt = 0; ; attempt++) {
    const now = await page.evaluate(() => Date.now());
    try { await page.clock.pauseAt(now + 400 + attempt * 600); break; }
    catch (error) { if (attempt === 6) throw error; }
  }
  let ms = 16, course = "";
  const mode = () => page.evaluate(() => sim.mode);
  // runFor() draws every 16 ms frame that falls due. fastForward() draws one
  // frame however long the jump, which is what a slow device does.
  const step = async (n = 1) => { for (let i = 0; i < n; i++) await page.clock[ms === 16 ? "runFor" : "fastForward"](ms); };
  const leave = async () => {
    if (await mode() !== "crest") return;
    ms = 16;
    await page.getByRole("button", { name: "Continue exploring" }).click();
    for (let i = 0; await mode() !== "play"; i++) { if (i === 50) throw new Error("Continue did nothing"); await step(); }
  };
  return {
    page, cdp, step, leave,
    // Heading 0 runs straight away from the camera and 90 to picture right.
    async earn(place, { heading = 90, from = 2.1, pitch = 0.32, frame = 16 } = {}) {
      const [level, crest, x, y, z, ...hop] = places[place], turn = heading * Math.PI / 180;
      const pose = () => page.evaluate(start => window.__controlsTest.pose(start), { course: level, camYaw: 0, camPitch: pitch,
        pos: { x: x - Math.sin(turn) * from, y: y + 0.6, z: z + Math.cos(turn) * from } });
      await leave();
      ms = 16;
      await pose();
      if (course !== level) await page.waitForTimeout(1500); // the illustration can still be installing
      course = level;
      // Put the crest back, so one page can earn it on every approach.
      await page.evaluate(crest => {
        sim.found.delete(crest);
        sim.stars.find(s => s.id === crest).got = false;
        if (crest === "meadow-mastery") sim.longJump.status = "qualified";
      }, crest);
      await step(3);
      await pose(); // once more, so the camera starts on the chosen view
      ms = frame;
      const near = way => Math.abs((heading - way + 540) % 360 - 180) < 67.4;
      const keys = [["w", 0], ["d", 90], ["s", 180], ["a", 270]].filter(([, way]) => near(way)).map(([key]) => key).concat(hop);
      for (const key of keys) await page.keyboard.down(key);
      for (let i = 0; await mode() !== "crest"; i++) {
        if (i === 200) throw new Error("Pip never reached " + place);
        await page.evaluate(() => { sim.camManual = 2; });
        await step();
      }
      for (const key of keys) await page.keyboard.up(key);
      if (await page.evaluate(() => sim.crestId) !== crest) throw new Error("another crest was closer than " + place);
    },
    // The same moment with the write done or still pending.
    save: pending => page.evaluate(async ([pending, warning]) => {
      const { useHud } = await import("/src/game/store.ts");
      useHud.setState({ durableFound: pending ? [] : useHud.getState().found, saveWarning: pending ? warning : null });
      await new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });
    }, [pending, "Progress could not be saved on this device. Retry save before closing."]),
    measure: () => page.evaluate(measure),
    async photo(name, clip = { x: 0, y: 0, width, height }) {
      await page.waitForTimeout(250); // let the card's DOM settle in real time
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88, clip: { ...clip, scale: 1 } }); // saved at CSS size
      writeFileSync(`${out}/${tag}-${name}.jpg`, Buffer.from(data, "base64"));
    },
    close: () => context.close(),
  };
}

// Runs in the page. Draws the held crest flat magenta, once alone and once in
// its place in the scene, and counts its pixels there and outside the card.
function measure() {
  const { renderer, camera, catcher } = world, crest = catcher.crest, material = crest.material;
  const { width, height } = renderer.domElement.getBoundingClientRect(), W = Math.round(width), H = Math.round(height);
  const card = document.querySelector(".game-menu-card");
  const parts = getComputedStyle(card).backgroundImage !== "none" ? [card]
    : [card.querySelector(".reward-plate"), card.querySelector("[data-pending-crests]"), ...card.querySelectorAll("button")].filter(Boolean);
  const boxes = parts.map(part => part.getBoundingClientRect());
  const target = new THREE.WebGLRenderTarget(W, H), kept = renderer.getRenderTarget();
  const flat = new THREE.MeshBasicMaterial({ color: 0xff00ff, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const read = () => { const data = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(target, 0, 0, W, H, data); return data; };
  renderer.setRenderTarget(target);
  crest.material = flat;
  world.render(sim);
  const placed = read();
  const scene = new THREE.Scene(), copy = new THREE.Mesh(crest.geometry, flat);
  crest.updateWorldMatrix(true, false);
  copy.matrixAutoUpdate = false;
  copy.matrix.copy(crest.matrixWorld);
  scene.background = new THREE.Color(0);
  scene.add(copy);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  const alone = read();
  renderer.setRenderTarget(kept);
  crest.material = material;
  flat.dispose();
  target.dispose();
  world.render(sim);
  const magenta = (data, i) => data[i] > 200 && data[i + 1] < 60 && data[i + 2] > 200;
  let all = 0, beside = 0, ahead = 0, seen = 0, left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ((H - 1 - y) * W + x) * 4;
    if (!magenta(alone, i)) continue;
    const covered = boxes.some(b => x >= b.left && x < b.right && y >= b.top && y < b.bottom), front = magenta(placed, i);
    all++; left = Math.min(left, x); right = Math.max(right, x + 1);
    if (!covered) beside++;
    if (front) ahead++;
    if (front && !covered) seen++;
  }
  return { clearOfCard: beside / all, clearOfPip: ahead / all, inView: seen / all,
    reach: [(W / 2 - left) / H, (right - W / 2) / H] }; // from the picture's centre, in view heights
}

// Also in the page. The gap runs from the card to the picture's centre, in % of
// the view's height.
function describe() {
  const card = document.querySelector(".game-menu-card"), r = card.getBoundingClientRect(), middle = innerWidth / 2;
  const buttons = [...card.querySelectorAll("button")].map(b => [b.textContent.trim(), b.getBoundingClientRect()]);
  const cut = [...card.querySelectorAll("h2,p,button,strong")].some(e => !e.closest(".sr-only") && getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1);
  return { card: [Math.round(r.width), Math.round(r.height)], gap: +((r.left > middle ? r.left - middle : middle - r.right) / innerHeight * 100).toFixed(1),
    scrolls: card.scrollHeight - card.clientHeight, cut: cut || card.scrollWidth > card.clientWidth + 1,
    offScreen: r.top < -0.5 || r.bottom > innerHeight + 0.5 || r.left < -0.5 || r.right > innerWidth + 0.5,
    small: buttons.filter(([, b]) => b.width < 43.9 || b.height < 43.9).map(([text]) => text),
    belowFold: buttons.filter(([, b]) => b.bottom > r.bottom + 0.5).map(([text]) => text) };
}

const name = ([w, h, inset]) => `${w}x${h}${inset ? "+" + inset : ""}`;
const landscapes = [[844, 390], [667, 375], [640, 360], [740, 360], [844, 390, 47], [812, 375, 50], [852, 393, 59], [932, 430, 59], [1024, 768], [1280, 800], [1440, 900]];
async function resize(run, [width, height, inset = 0]) {
  await run.page.setViewportSize({ width, height });
  await run.cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: inset, right: inset, bottom: inset && 21 } });
  await run.step(3);
}
// The held crest clear of Pip at every heading, at the camera's lowest, resting
// and highest pitch.
async function headings(run) {
  const rows = [], pitches = [-0.15, 0.32, 1.05];
  for (let heading = 0; heading < 360; heading += 22.5) {
    const row = { heading };
    for (const pitch of pitches) {
      await run.page.evaluate(([heading, pitch]) => {
        sim.player.yaw = sim.camYaw - heading * Math.PI / 180;
        for (let i = 0; i < 10; i++) world.sync(sim, 1 / 60);
        const { pos } = sim.player, look = new THREE.Vector3(pos.x, pos.y + 0.42, pos.z), flat = 5.7 * Math.cos(pitch);
        world.camera.position.set(look.x + flat * Math.sin(sim.camYaw), look.y + 5.7 * Math.sin(pitch), look.z + flat * Math.cos(sim.camYaw));
        world.camera.lookAt(look);
        world.camera.updateMatrixWorld(true);
      }, [heading, pitch]);
      row[pitch] = percent((await run.measure()).clearOfPip);
    }
    rows.push(row);
  }
  return rows;
}
const sections = {
  // Finding 1. How much of the crest the card leaves in view. The crest is
  // touched on whichever tick of a frame reaches it, so slow frames start from
  // several distances. Each resize comes before the run, because it puts Pip
  // back in the middle of the view.
  async card(save) {
    const rows = [], frames = [[16, 2.1], [50, 2.1], [50, 2.2], [50, 2.3]];
    const sweep = async (options, cases) => {
      let run = await enter(options);
      const measured = async (size, place, heading, frame, from) => {
        await run.leave();
        await resize(run, size);
        await run.earn(place, { heading, from, frame });
        await run.step(Math.ceil(850 / frame)); // Pip is in the hold after 0.75 s
        const row = { size: name(size), place, heading, reduced: !!options.reduced, frame, from: +from.toFixed(1) };
        for (const state of ["saved", "pending"]) {
          await run.save(state === "pending");
          const m = await run.measure();
          row[state] = { clearOfCard: percent(m.clearOfCard), inView: percent(m.inView) };
          row.reach = m.reach.map(share => +(share * 100).toFixed(1));
        }
        rows.push(row);
        save(rows);
      };
      for (const [size, place, heading, nearer = 0] of cases) for (const [frame, from] of frames) {
        try { await measured(size, place, heading, frame, from - nearer); }
        catch (error) {
          console.log("again:", name(size), place, heading, String(error).split("\n")[0]);
          await run.close();
          run = await enter(options);
          await measured(size, place, heading, frame, from - nearer);
        }
      }
      await run.close();
    };
    const phones = [[844, 390], [667, 375], [640, 360], [740, 360], [844, 390, 47], [852, 393, 59], [390, 844]], [phone,, short] = phones;
    await Promise.all([
      sweep({}, [...phones.map(size => [size, "Last Isle", 90]), [phone, "Last Isle", 270], [phone, "Hidden Nimbus", 90], [phone, "Hidden Nimbus", 270],
        ...phones.map(size => [size, "Top of the Rise", 270]), [phone, "Top of the Rise", 90], [phone, "Timber Trail", 0, 0.4]]),
      sweep({ size: [1280, 800] }, ["Last Isle", "Top of the Rise"].flatMap(place => [[1024, 768], [1280, 800]].map(size => [size, place, place === "Last Isle" ? 90 : 270]))),
      sweep({ reduced: true }, [phone, short].flatMap(size => [45, 90, 270].map(heading => [size, "Last Isle", heading]))),
    ]);
    return rows;
  },

  // Finding 1, the other side. The card's room and fit in real campaign states:
  // anything that scrolls, is cut off or is off screen, and any action under 44 px.
  async fit(save, sizes = landscapes, css = "") {
    const warnings = { failed: "Progress could not be saved on this device. Retry save before closing.",
      unconfirmed: "Progress could not be verified. Retry save before closing.",
      conflict: "The saved campaign no longer matches this session. Check your other tabs before retrying." };
    // label, crest, crests earned before it, crests saved, warning, course opened
    const states = [
      ["saved", "clouds-far", 5, 6], ["saved, opens a course", "ember-mastery", 11, 12, null, "Crown of Skykeep"],
      ["saving", "keep-courtyard", 3, 3],
      ["pending", "clouds-far", 0, 0, "failed"], ["pending, opens a course", "keep-courtyard", 2, 0, "failed", "Ring Isles"],
      ["pending, 12th, opens a course", "ember-mastery", 11, 3, "failed", "Crown of Skykeep"],
      ["unconfirmed", "clouds-far", 0, 0, "unconfirmed"],
      ["unconfirmed, 12th, opens a course", "ember-mastery", 11, 3, "unconfirmed", "Crown of Skykeep"],
      ["conflict", "clouds-far", 5, 5, "conflict"],
      ["left-hand card, pending", "meadow-summit", 2, 0, "failed", "Ring Isles"],
      ["finale, pending", "crown-finale", 13, 0, "failed"], ["finale, saved", "crown-finale", 13, 14],
      ["Timber Trail, pending", "meadow-mastery", 4, 0, "failed"],
      ["Timber Trail, unconfirmed, 12th, opens a course", "meadow-mastery", 11, 3, "unconfirmed", "Crown of Skykeep"],
    ];
    const run = await enter({}), rows = [];
    if (css) await run.page.addStyleTag({ content: css });
    await run.earn("Last Isle", { heading: 0 });
    await run.step(60);
    for (const size of sizes) {
      await resize(run, size);
      for (const [state, id, earned, saved, warning, opens] of states) {
        await run.page.evaluate(async ([id, earned, saved, warning, opens]) => {
          const { useHud } = await import("/src/game/store.ts"), hud = useHud.getState(), all = hud.review.context.campaign.objectives;
          const others = all.map(o => o.id).filter(o => o !== id && o !== "crown-finale").slice(0, earned), found = [...others, id];
          useHud.setState({ mode: "crest", crestId: id, crest: all.find(o => o.id === id).name, crestFoundBefore: earned, stars: found.length,
            found, durableFound: saved > earned ? found : others.slice(0, saved), saveWarning: warning ?? null, review: { ...hud.review, opened: opens ? [opens] : [] } });
          await new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });
        }, [id, earned, saved, warnings[warning], opens]);
        rows.push({ size: name(size), state, ...await run.page.evaluate(describe) });
      }
    }
    await run.close();
    return rows;
  },

  // Finding 1 as the player sees it, with the write really refused.
  async photos() {
    const shots = [["last-isle", [844, 390], 50, "Last Isle", 90], ["hidden-nimbus", [844, 390], 50, "Hidden Nimbus", 90],
      ["notched", [852, 393, 59], 16, "Last Isle", 90], ["left-hand", [640, 360], 50, "Top of the Rise", 270]], rows = [];
    for (const [file, size, frame, place, heading] of shots) {
      const run = await enter({ size, scale: 2, denied: true });
      await run.earn(place, { heading, frame });
      await run.step(Math.ceil(1200 / frame));
      const inView = async () => percent((await run.measure()).inView);
      const row = { file, size: name(size), place, pending: await inView() };
      await run.photo(file);
      await run.page.evaluate(() => { window.denied = false; });
      await run.page.getByRole("button", { name: "Retry save" }).click();
      for (let i = 0; await run.page.evaluate(() => document.querySelector("[data-p4-reward]")); i++) {
        if (i === 200) throw new Error("the retried save never landed");
        await run.step(); // the save needs both frames and real time
        await run.page.waitForTimeout(50);
      }
      row.afterRetry = await inView();
      await run.photo(file + "-retried");
      rows.push(row);
      await run.close();
    }
    return rows;
  },

  // Finding 2. The held crest at every heading, and the reported case walked
  // for real.
  async still() {
    const run = await enter({ reduced: true });
    await run.earn("Lookout Lesson", { heading: 45, from: 1.35 });
    await run.step(12);
    const rows = await headings(run);
    await run.close();
    for (const reduced of [true, false]) {
      const walk = await enter({ size: [1280, 800], reduced });
      await walk.earn("Lookout Lesson", { heading: 45, from: 1.35, pitch: -0.15 });
      await walk.step(75);
      rows.push({ walked: "Lookout Lesson at 45°, lowest camera", reduced, clearOfPip: percent((await walk.measure()).clearOfPip) });
      await walk.photo(reduced ? "still" : "still-motion", { x: 340, y: 160, width: 600, height: 450 });
      await walk.close();
    }
    return rows;
  },

  // Finding 3. Earn a crest in Before beside a coin pickup, press B with the
  // card open, then Continue. With "Pickup glints" off, pickups throw particles.
  async switch() {
    const rows = [];
    for (const effect of ["glints", "particles"]) {
      const run = await enter({ size: [1280, 800], query: "&compare=quick&view=before", before: true });
      const count = async when => rows.push({ effect, when, ...await run.page.evaluate(() => {
        let glints = 0;
        world.levelRoot.traverse(o => { if (o.name === "pickup-glints") glints += o.count; });
        const live = color => world.particles.filter(p => p.life > 0 && p.mesh.visible && p.mesh.material.color.getHex() === color).length;
        return { mode: sim.mode, caught: !!world.catcher?.crest, glints, crestParticles: live(0xffd15c), coinParticles: live(0xf0b429) };
      }) });
      await run.page.evaluate(async on => { (await import("/src/game/scenery.ts")).useScenery.setState({ glints: on }); }, effect === "glints");
      await run.earn("Courtyard Trail", { heading: 0 });
      await run.page.evaluate(() => { const { x, y, z } = sim.player.pos; sim.fx.push({ kind: "coin", x: x - 1.2, y: y + 0.4, z }); });
      await run.step(20);
      await count("Before, card open");
      await run.page.keyboard.press("b");
      await run.page.waitForFunction(() => world.pip?.production, null, { polling: 50, timeout: 60000 });
      await run.step(70);
      await count("After, card open");
      const clip = { x: 340, y: 100, width: 600, height: 450 };
      if (effect === "glints") await run.photo("switched", clip);
      await run.page.getByRole("button", { name: "Continue exploring" }).click();
      for (const frames of [1, 5, 5, 20]) {
        await run.step(frames);
        await count("Continue, " + frames + " more");
        if (effect === "glints" && rows.at(-1).when === "Continue, 5 more" && rows.at(-2).when === "Continue, 1 more") await run.photo("continued", clip);
      }
      await run.close();
    }
    return rows;
  },

  // Finding 4. Turn the system's reduced motion on with the crest in the air.
  async preference() {
    const run = await enter({ size: [1280, 800] }), rows = [];
    const note = async when => rows.push({ when, ...await run.page.evaluate(() => {
      const { position, scale } = world.catcher.crest;
      return { reduced: sim.reducedMotion, at: position.toArray().map(v => +v.toFixed(3)), size: +scale.x.toFixed(3) };
    }) });
    await run.earn("Courtyard Trail", { heading: 0 });
    await run.step(4);
    await note("in the air");
    await run.page.emulateMedia({ reducedMotion: "reduce" });
    await run.cdp.send("Page.captureScreenshot", { format: "jpeg" }); // a real frame delivers the change
    await run.page.waitForFunction(() => sim.reducedMotion, null, { polling: 50, timeout: 20000 });
    for (const frames of [1, 1, 2, 4, 8, 16]) { await run.step(frames); await note(frames + " more"); }
    await run.close();
    return rows;
  },

  // Before the merge. "Pip's salute" switched off leaves Pip facing the path
  // with motion on too. The same headings, and the same walk.
  async facing() {
    const query = "&p5=salute", run = await enter({ query });
    await run.earn("Lookout Lesson", { heading: 45, from: 1.35 });
    await run.step(60);
    const rows = await headings(run);
    await run.close();
    for (const [camera, pitch] of [["resting", 0.32], ["lowest", -0.15]]) {
      const walk = await enter({ size: [1280, 800], query });
      await walk.earn("Lookout Lesson", { heading: 45, from: 1.35, pitch });
      await walk.step(75);
      rows.push({ walked: `Lookout Lesson at 45°, ${camera} camera`, clearOfPip: percent((await walk.measure()).clearOfPip) });
      if (camera === "resting") await walk.photo("facing", { x: 340, y: 160, width: 600, height: 450 });
      await walk.close();
    }
    return rows;
  },

  // Before the merge. Where the card is at its least width: landscape views
  // under 640 px wide, and phones with 24 px root text. First how much of the
  // crest it leaves clear, then the card's fit with that least width and without.
  async narrow(save) {
    const rows = [], sizes = [[568, 320], [533, 320], [600, 360], [600, 500]];
    const run = await enter({ size: sizes[0] });
    for (const [text, size] of [...sizes.map(size => [16, size]), ...landscapes.slice(0, 3).map(size => [24, size])]) {
      for (const [frame, from] of [[16, 2.1], [50, 2.1], [50, 2.2], [50, 2.3]]) {
        await run.leave();
        await run.page.evaluate(text => { document.documentElement.style.fontSize = text + "px"; }, text);
        await resize(run, size);
        await run.earn("Last Isle", { heading: 90, from, frame });
        await run.step(Math.ceil(850 / frame));
        const row = { text, size: name(size), frame, from };
        for (const state of ["saved", "pending"]) {
          await run.save(state === "pending");
          row[state] = percent((await run.measure()).clearOfCard);
        }
        rows.push(row);
        save(rows);
      }
    }
    await run.close();
    const none = "@media (orientation: landscape) { [data-p5-surface=reward] .game-menu-card { max-width: calc(50vw - var(--reward-edge) - 18dvh) !important; } }";
    for (const css of ["", none]) for (const row of await sections.fit(save, sizes, css)) rows.push({ leastWidth: css ? "none" : "14.5rem", ...row });
    return rows;
  },

  // Finding 1 in the production bundle, which minifies the CSS. It has neither
  // the scene nor pose(), so Pip walks capture.mjs's route to the Courtyard
  // crest with the write refused, and only the card is measured.
  async built() {
    const rows = [], run = await enter({ denied: true, built: true, scale: 2 });
    const state = () => run.page.evaluate(() => { const { mode, z } = window.__controlsTest.snapshot(); return { mode, z }; });
    for (const [key, done] of [["w", s => s.z < 14.95], ["a", s => s.mode === "crest"]]) {
      await run.page.keyboard.down(key);
      for (let i = 0; !done(await state()); i++) {
        if (i === 600) throw new Error("Pip never reached the crest");
        await run.step();
      }
      await run.page.keyboard.up(key);
    }
    await run.step(75);
    await run.photo("built");
    for (const size of landscapes) {
      await resize(run, size);
      rows.push({ size: name(size), state: "pending", ...await run.page.evaluate(describe) });
    }
    await run.close();
    return rows;
  },
};

// One row to a line, saved as it goes.
const report = {};
const save = section => rows => {
  report[section] = rows;
  const lines = Object.entries(report).map(([key, rows]) => ` "${key}": [\n  ${rows.map(row => JSON.stringify(row)).join(",\n  ")}\n ]`);
  writeFileSync(`${out}/${tag}.json`, `{\n "tag": ${JSON.stringify(tag)},\n "errors": ${JSON.stringify(errors)},\n${lines.join(",\n")}\n}\n`);
};
for (const [section, run] of Object.entries(sections)) {
  if (only.length ? !only.includes(section) : ["facing", "narrow", "built"].includes(section)) continue;
  const rows = await run(save(section));
  save(section)(rows);
  console.log(section, rows.length, "rows");
}
console.log(errors.length ? "browser errors: " + errors.slice(0, 3).join(" | ") : "no browser errors");
await browser.close();
process.exitCode = errors.length ? 1 : 0;
