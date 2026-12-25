#!/usr/bin/env node
// Walks up to everybody in the story in a real browser and talks to them, on every screen.
// Checks what a player would notice: who is there, the signs, every bubble and its recording,
// the picture, Pip's answer, the title line, the notes and the letter. Before must have none of it.
// What they should say comes from the game's own script. Its tests hold the words to the recordings.
//
//   npm run check:story -- [--url http://127.0.0.1:8080] [--screens 1280x800,390x844] [--shots]
//
// It puts Pip where it needs him, which only a development server allows. Without --url it starts one.
// STARSTEP_QA_GPU=1 draws with the graphics card. It's much faster, and most computers are too slow without it to show Pip's answer.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, openSync, readFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { letters, parcelSlips, storyTitle } from "../src/game/content/story-words.ts";
import { LEVELS } from "../src/game/levels.ts";
import { NAMES, PLACES, TALKS } from "../src/game/story/script.ts";
import { nextTalk } from "../src/game/story/talk-rule.ts";
import { checkedUrl } from "./browser-guard.mjs";
import { findQaPort, qaServerCommand, stopProcessTree } from "./qa-port.mjs";

const vault = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds",
  "meadow-mastery", "clouds-far", "clouds-reds", "clouds-secret", "clouds-mastery", "ember-vault"];
const stages = [
  { name: "a new game", crests: [], heard: [] },
  // The page was closed before anybody read the letter from it.
  { name: "after Top of the Rise", crests: ["meadow-summit"], heard: TALKS.filter(talk => talk.when === "start").map(talk => talk.id), unread: true },
  // Who is there doesn't depend on the screen, so one of each kind will do.
  { name: "an older save after the Vault", crests: vault, heard: [], few: true },
  { name: "Before", crests: [], heard: [], before: true, few: true },
];
const few = ["1280x800", "390x844"], summit = Object.keys(letters)[0];
const crestOf = id => LEVELS[id.split("-")[0]].stars.find(star => star.id === id);
// The other two have to be earned first.
const notes = Object.keys(parcelSlips).filter(id => !crestOf(id).reds && !crestOf(id).requiresMastery);
const save = stars => JSON.stringify({
  v: 2, campaign: "m3-16", revision: 1, stars, legacyAccess: [], migration: { confirmedV1Ids: [], watchV1: true },
  settings: { muted: false, volume: 0.6, music: 0, effects: 0.8, sensitivity: 1, reducedMotion: false, preset: "performance" }, completed: false,
});

/** Tells one recording from another. */
const print = bytes => bytes.reduce((sum, byte) => Math.imul(sum ^ byte, 16777619) >>> 0, 2166136261);
const recording = ({ audio }) => print(readFileSync(new URL(`../src/game/story/voices/${audio}`, import.meta.url)));

/** Runs in the page before the game. Keeps hold of the picture and of every sound that starts or stops. */
function watch(storage) {
  for (const [key, value] of Object.entries(storage)) if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  const seen = window.__seen = { started: [], stopped: [] }, sounds = new WeakMap();
  // three.js shows every renderer to its developer tools.
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
    if (!detail.isWebGLRenderer) return;
    const { render } = detail;
    detail.render = function (scene, camera) {
      if (camera.isPerspectiveCamera) Object.assign(seen, { scene, camera });
      return render.call(this, scene, camera);
    };
  });
  const { decodeAudioData } = BaseAudioContext.prototype, { start } = AudioBufferSourceNode.prototype;
  const { stop } = AudioScheduledSourceNode.prototype;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes, ...rest) {
    const mark = window.__qa.print(new Uint8Array(bytes)), sound = await decodeAudioData.call(this, bytes, ...rest);
    sounds.set(sound, mark);
    return sound;
  };
  AudioBufferSourceNode.prototype.start = function (...when) {
    seen.started.push(sounds.get(this.buffer));
    return start.apply(this, when);
  };
  AudioScheduledSourceNode.prototype.stop = function (...when) {
    if (this.buffer) seen.stopped.push(sounds.get(this.buffer));
    return stop.apply(this, when);
  };
}

/** Runs in the page. What the picture shows of somebody, or null if they aren't in this land. */
function look(who) {
  const { scene, camera } = window.__seen, root = scene?.getObjectByName(who), pip = scene?.getObjectByName("Pip");
  if (!root || !pip) return null;
  const shown = part => { while (part?.visible) part = part.parent; return part === null; };
  const face = body => {
    const spot = (body.getObjectByName("head") ?? body.getObjectByName("body")).getWorldPosition(camera.position.clone());
    const side = spot.applyMatrix4(camera.matrixWorldInverse).x, { x, y, z } = spot.applyMatrix4(camera.projectionMatrix);
    return { x: (x + 1) / 2 * innerWidth, y: (1 - y) / 2 * innerHeight, ahead: z < 1, side };
  };
  const strap = root.getObjectByName("Strap");
  return { here: shown(root), sign: shown(root.getObjectByName("news")), strap: !!strap && shown(strap), face: face(root), pip: face(pip.parent) };
}

/** Runs in the page. The bubble on screen now: its words, its button, and anything wrong with where it is. */
function read(touch) {
  const bubble = document.querySelector(".speech"), words = bubble?.querySelector(".speech-words"), faults = [];
  const button = touch ? document.querySelector("[data-talk]")?.getAttribute("aria-label")
    : bubble?.querySelector(".speech-next")?.textContent.split(" · ").at(-1);
  if (!words) return { button, faults };
  const box = bubble.getBoundingClientRect(), card = words.getBoundingClientRect(), range = document.createRange();
  range.selectNodeContents(words);
  const text = range.getBoundingClientRect();
  if (text.left < card.left || text.right > card.right || text.top < card.top || text.bottom > card.bottom) faults.push("words spill out");
  if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) faults.push("off the screen");
  for (const other of document.querySelectorAll("[data-hud-surface], [data-keep-part], button")) {
    if (other === bubble || other.contains(bubble) || bubble.contains(other)) continue;
    const b = other.getBoundingClientRect(), style = getComputedStyle(other);
    if (!b.width || style.visibility === "hidden" || style.opacity === "0") continue;
    if (b.left < box.right - 1 && b.right > box.left + 1 && b.top < box.bottom - 1 && b.bottom > box.top + 1) {
      faults.push(`over ${other.getAttribute("aria-label") ?? other.dataset.keepPart ?? "a card"}`);
    }
  }
  return { button, faults, box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
    name: bubble.querySelector(".speech-name")?.textContent, aloud: document.querySelector("[data-speech-announcement]")?.textContent };
}

async function visit(browser, origin, dir, [width, height], { name, crests, heard: met, unread, before }, note) {
  const touch = width < 1000, screen = `${width}x${height}`, heard = new Set(met), found = new Set(crests);
  const asked = new Set(), faults = [], began = Date.now();
  let where = "the title", bubbles = 0, unseen = false;
  const fault = message => { faults.push(message); console.log(`  WRONG  ${screen}, ${name}, ${where}: ${message}`); };
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  try {
    await context.addInitScript(`window.__qa = { print: ${print}, look: ${look}, read: ${read} };`);
    await context.addInitScript(watch, { "starstep-save-v2": save(crests), "starstep-story-v1": JSON.stringify({ v: 1, heard: met, unread: unread && [summit] }) });
    const page = await context.newPage();
    page.on("pageerror", error => fault(`page error: ${error.message}`));
    page.on("console", message => { if (message.text().includes("[STARSTEP]")) fault(message.text()); });
    page.on("request", request => {
      const { pathname, search } = new URL(request.url());
      // The development server also asks for each file's address, with a query. That isn't the file.
      if (!search && /\/story\/.+\.(glb|mp3|webp)$/.test(pathname)) asked.add(pathname.split("/story/").at(-1));
    });
    const until = (test, value, timeout = 30000) => page.waitForFunction(test, value, { timeout }).then(() => true, () => false);
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const picture = who => page.evaluate(who => window.__qa.look(who), who);
    const arrived = who => until(who => window.__seen.scene?.getObjectByName(who), who);
    const button = action => `[data-pause-action="${action}"]`;
    const pose = async (course, { x, y, z }, camYaw = 0) => {
      await page.evaluate(to => { window.__controlsTest.pose(to); }, { course, pos: { x, y, z }, camYaw });
      await settle();
    };
    const offers = wanted => until(([touch, wanted]) => (touch ? document.querySelector("[data-talk]")?.getAttribute("aria-label") ?? ""
      : [...document.querySelectorAll("[data-hud-surface]")].map(card => card.textContent).find(text => text.includes("Talk to")) ?? "").includes(wanted), [touch, wanted]);
    /** Hold the button until something has changed, however slowly this machine draws. */
    const press = async words => {
      const finger = { pointerType: "touch", pointerId: 1, isPrimary: true, bubbles: true };
      if (touch) await page.dispatchEvent("[data-talk]", "pointerdown", finger); else await page.keyboard.down("KeyG");
      const changed = await until(words => (document.querySelector(".speech-words")?.textContent ?? "") === words, words, 10000);
      if (touch) await page.dispatchEvent("[data-talk]", "pointerup", finger, { timeout: 2000 }).catch(() => {}); else await page.keyboard.up("KeyG");
      await settle();
      return changed;
    };

    /** Somebody says this line. Without it there is nothing more to check here. */
    async function hear(line, { who, more }) {
      const sound = recording(line), sounds = await page.evaluate(() => window.__seen.started.length);
      if (!await press(line.text)) throw new Error(`never said "${line.text}"`);
      bubbles++;
      const now = await page.evaluate(touch => window.__qa.read(touch), touch), label = line.button ?? (more ? "Next" : "Done");
      for (const each of now.faults) fault(`${each}: "${line.text}"`);
      if (now.name !== NAMES[who].full) fault(`"${now.name}" said "${line.text}"`);
      if (now.aloud !== `${NAMES[who].full}: ${line.text}`) fault(`a screen reader hears "${now.aloud}"`);
      if (now.button !== label) fault(`the button says "${now.button}", not "${label}": "${line.text}"`);
      if (!await until(([sound, from]) => window.__seen.started.slice(from).includes(sound), [sound, sounds], 8000)) fault(`${line.audio} didn't play`);
      if ((await picture(who)).sign) fault("their sign is up while they talk");
    }

    /** Both of them can be seen, side by side and clear of the words. */
    async function together(who) {
      const beside = await until(([who, touch]) => {
        const { here, face, pip } = window.__qa.look(who), { box } = window.__qa.read(touch);
        const clear = ({ x, y, ahead }) => ahead && x > 0 && x < innerWidth && y > 0 && y < innerHeight &&
          !(box && x > box.left && x < box.right && y > box.top && y < box.bottom);
        // Pip's head is most of a unit across.
        return here && clear(face) && clear(pip) && Math.abs(face.side - pip.side) > 0.7;
      }, [who, touch], 4000);
      if (!beside) fault(`they and Pip can't both be seen: ${JSON.stringify(await picture(who))}`);
    }

    /** Pip turns his head one way and then the other. Glancing about by himself, he never goes so far so fast. */
    async function shakes() {
      const turns = await page.evaluate(() => new Promise(done => {
        const head = window.__seen.scene.getObjectByName("Pip").skeleton.getBoneByName("head"), turns = [], from = performance.now();
        (function next() {
          turns.push(head.rotation.y);
          if (performance.now() - from > 1100) done(turns); else requestAnimationFrame(next);
        })();
      })), swing = Math.max(...turns) - Math.min(...turns);
      // Below ten frames a second, most of it can fall between two of them.
      if (turns.length < 11) unseen = true; else if (swing < 0.75) fault(`Pip didn't shake his head: it swung ${swing.toFixed(2)}`);
    }

    /** The letter from Top of the Rise. Nobody has read it until its last page is closed. */
    async function letter(when, read = true) {
      const { note, pencil, signed } = letters[summit];
      const open = await page.waitForSelector('[data-story="letter"]', { timeout: 8000 }).then(() => true, () => false);
      // A press counts once the letter has been up for a second and the tapping has stopped.
      await page.waitForTimeout(1100);
      const seen = [];
      for (let turn = 0; open && turn < 8; turn++) {
        seen.push(await page.locator("#letter-words").innerText().catch(() => ""));
        if (dir && turn === 0) await page.screenshot({ path: join(dir, `${screen} ${name}, the letter ${when}.png`) });
        if (await page.$(button("letter-done"))) break;
        if (!await page.$(button("letter-next"))) break;
        // A second press inside 400 ms is taken for the jump that opened the letter.
        await page.waitForTimeout(500);
        await page.click(button("letter-next"));
      }
      const plain = (text) => text.replace(/\s+/g, " ");
      const words = plain(seen.join(" "));
      if (!open || ![note, pencil, signed].every(part => words.includes(plain(part)))) fault(`the letter ${when} is "${words}"`);
      // The press that turned the last page still holds the next one for a moment.
      if (open && read) {
        await page.waitForTimeout(500);
        await page.click(button("letter-done"));
      }
    }

    /** Past the title screen, and past a letter that was left unread. */
    async function start(unread) {
      // The button is on the page before the game is there to answer it.
      await page.waitForFunction(start => window.__controlsTest && document.querySelector(start), `${button("start")}:enabled`, { timeout: 240000 });
      if (await page.evaluate(title => document.body.textContent.includes(title), storyTitle) === !!before) {
        fault(before ? "the story's line is on the title screen" : "the story's line isn't on the title screen");
      }
      await page.click(button("start"));
      if (unread) await letter("with Start");
      await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play" || document.querySelector('[data-story="letter"]'), undefined, { timeout: 90000 });
      if (await page.evaluate(() => window.__controlsTest.snapshot().mode !== "play")) throw new Error("a letter came that nobody was waiting for");
    }

    /** The phone locks and wakes, which pauses the game. */
    const lock = () => page.evaluate(() => {
      for (const value of ["hidden", "visible"]) {
        Object.defineProperty(document, "visibilityState", { configurable: true, value });
        document.dispatchEvent(new Event("visibilitychange"));
      }
    });

    await page.goto(`${origin}/?diag=1${before ? "&p5=story&view=before" : ""}`, { waitUntil: "domcontentloaded" });
    await start(unread);
    assert.ok(await page.evaluate(() => !!window.__controlsTest.pose), "Only a development server can put Pip beside people.");

    let land = "", left = false, reloaded = false;
    for (const place of PLACES) {
      const { who, at: [x, y, z], toward } = place, next = () => nextTalk(TALKS, who, place.land, found, heard);
      if (place.land !== land) {
        land = place.land;
        where = `arriving in ${land}`;
        await pose(land, land === "meadow" ? { x: 0, y: 2.2, z: 18 } : { x: 0, y: 0.6, z: 16 });
        const people = PLACES.filter(({ who, land: home }) => home === land && !before && nextTalk(TALKS, who, land, found, heard));
        for (const { who } of people) if (!await arrived(who)) fault(`${who} never came`);
        await settle();
      }
      where = `${who} in ${land}`;
      const should = before ? null : next(), facing = Math.atan2(toward[0] - x, toward[1] - z);
      // Come from in front, with the camera behind Pip. Where nobody can hold a key, Pip starts within reach.
      const stand = from => pose(land, { x: x + Math.sin(facing) * from, y: y + 0.6, z: z + Math.cos(facing) * from }, facing);
      const come = async () => {
        // Any sooner, and Pip would walk past the spot where they are about to stand.
        await arrived(who);
        await stand(touch ? 1.7 : 4);
        if (!touch) await page.keyboard.down("KeyW");
        const near = await offers(`Talk to ${NAMES[who].short}`);
        if (!touch) await page.keyboard.up("KeyW");
        // Talk from the same spot every time.
        await stand(1.7);
        return near;
      };
      if (!should) {
        await stand(1.7);
        await page.waitForTimeout(600);
        if ((await picture(who))?.here) fault("is still there");
        if (await page.evaluate(() => document.body.textContent.includes("Talk to") || !!document.querySelector("[data-talk]"))) fault("the button offers a talk");
        continue;
      }
      if (!await come()) { fault("nobody to talk to"); continue; }
      for (const { audio } of should.lines) if (!asked.has(`voices/${audio}`)) fault(`${audio} wasn't ready in time`);
      if (!left) {
        // Walking away ends it in the middle, and so does a phone that locks. They start again next time.
        left = true;
        const [line] = should.lines, sound = recording(line);
        await hear(line, { who, more: should.lines.length > 1 });
        if (touch) await lock(); else await page.keyboard.down("KeyS");
        if (!await until(() => !document.querySelector(".speech"), undefined, 8000)) fault("went on talking after Pip had left");
        if (!await until(sound => window.__seen.stopped.includes(sound), sound, 3000)) fault("the voice went on after Pip had left");
        if (touch) await page.click(button("resume")); else await page.keyboard.up("KeyS");
        await settle();
        if (!(await picture(who)).sign) fault("their sign didn't come back");
        if (!await come()) throw new Error("nobody to talk to the second time");
      }
      for (let again = false; !again;) {
        const { talk, lines, ...now } = next();
        again = now.again;
        if ((await picture(who)).sign === again) fault(again ? "their sign is up with nothing new to say" : "they have something to say and no sign");
        let answer;
        for (const [i, line] of lines.entries()) {
          await hear(line, { who, more: i < lines.length - 1 });
          if (!i) await together(who);
          if (dir && !i) await page.screenshot({ path: join(dir, `${screen} ${name}, ${talk.id.replace("/", " ")}${again ? " again" : ""}.png`) });
          await answer;
          // The press that moves on from this line is Pip's answer.
          answer = line.pip && shakes();
        }
        if (!await press("")) throw new Error("didn't stop talking");
        await answer;
        heard.add(talk.id);
        if (!reloaded) {
          // What Pip has heard is remembered.
          reloaded = true;
          await page.reload({ waitUntil: "domcontentloaded" });
          await start();
          if (!await come()) throw new Error("nobody to talk to after a reload");
        }
      }
      const strap = who === "handsel" && heard.has("handsel/meadow-rise") && land === "meadow";
      if ((await picture(who)).strap !== strap) fault(strap ? "the bag has no strap" : "the bag has a strap already");
    }

    // A parcel's note, and then the letter from Top of the Rise.
    for (const crest of crests.length ? [] : [note, summit]) {
      where = crest;
      await pose(crest.split("-")[0], crestOf(crest));
      await page.waitForSelector(button("continue"), { timeout: 30000 });
      await page.waitForTimeout(400);
      const slip = await page.evaluate(() => document.querySelector(".parcel-slip")?.textContent ?? "");
      if (slip !== (before ? "" : parcelSlips[crest] ?? "")) fault(`the card's note is "${slip}"`);
      if (dir) await page.screenshot({ path: join(dir, `${screen} ${name}, ${crest}.png`) });
      // The letter comes however its card closes.
      const posted = letters[crest] && !before;
      if (crest === summit && touch && height > width) {
        await lock();
        if (posted) await letter("in Pause");
        await page.click(button("resume"));
      } else if (!posted) await page.click(button("continue"));
      else {
        // Somebody still tapping jump closes the card, and not the letter.
        if (!touch) {
          for (let tap = 0; tap < 8; tap++) { await page.keyboard.press("Space"); await page.waitForTimeout(150); }
          await letter("from its card", false);
        }
        // Then the page closes, on the card or with the letter open. The letter comes back until it has been read.
        if (!await until(crest => localStorage.getItem("starstep-save-v2").includes(crest), crest)) fault("the crest wasn't saved");
        for (const unread of [true, false]) {
          await page.reload({ waitUntil: "domcontentloaded" });
          await start(unread);
        }
      }
      if (!await until(() => window.__controlsTest.snapshot().mode === "play" && !document.querySelector(".ending-view"))) fault("play didn't go on");
      found.add(crest);
    }

    where = "at the end";
    const [kept, { stars }] = await page.evaluate(() => ["starstep-story-v1", "starstep-save-v2"].map(key => JSON.parse(localStorage.getItem(key))));
    if ([...kept.heard].sort().join() !== [...heard].sort().join()) fault(`remembers ${kept.heard}, not ${[...heard]}`);
    if (kept.unread) fault("the letter is still waiting to be read");
    if ([...stars].sort().join() !== [...found].sort().join()) fault(`saved ${stars}, not ${[...found]}`);
    const files = [...asked].filter(file => before || (found.has("ember-vault") && file.includes("handsel")));
    if (files.length) fault(`fetched ${files}`);
  } catch (error) {
    fault(error.message.split("\n")[0]);
  } finally {
    await context.close();
  }
  console.log(`${screen}, ${name}: ${bubbles} bubbles, ${faults.length ? `${faults.length} wrong` : "all well"}${unseen ? ", but too slow to see Pip's answer" : ""} (${Math.round((Date.now() - began) / 1000)} s)`);
  return faults;
}

const { values } = parseArgs({ options: { url: { type: "string" }, screens: { type: "string" }, shots: { type: "boolean" } } });
const screens = values.screens?.split(",") ?? ["1280x800", "390x844", "360x640", "320x568", "844x390", "667x375", "640x360"];
const out = join("artifacts/game-qa/story", new Date().toISOString().replace(/[:.]/g, "-"));
let origin = values.url && checkedUrl(values.url).replace(/\/$/, ""), server, browser;
if (values.shots || !origin) mkdirSync(out, { recursive: true });
try {
  if (!origin) {
    const port = await findQaPort(), { command, args } = qaServerCommand("dev", port), log = openSync(join(out, "server.log"), "w");
    origin = `http://127.0.0.1:${port}`;
    server = spawn(command, args, { stdio: ["ignore", log, log], detached: process.platform !== "win32",
      env: { ...process.env, PATH: resolve("node_modules/.bin") + delimiter + process.env.PATH } });
    for (let i = 0; ; i++) {
      assert.ok(server.exitCode === null && i < 120, `The development server did not start. See ${join(out, "server.log")}`);
      if (await fetch(origin, { signal: AbortSignal.timeout(5000) }).then(answer => answer.ok, () => false)) break;
      await new Promise(done => setTimeout(done, 1000));
    }
  }
  const { chromium } = await import("playwright");
  browser = await chromium.launch(process.env.STARSTEP_QA_GPU === "1"
    ? { channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] }
    : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const waiting = screens.flatMap((screen, i) => stages.filter(stage => !stage.few || few.includes(screen))
    .map(stage => [screen.split("x").map(Number), stage, notes[i % notes.length]]));
  assert.ok(waiting.length, "Nothing to check. Look at the names given to --screens.");
  const faults = [];
  const lane = async () => { for (let next; (next = waiting.shift());) faults.push(...await visit(browser, origin, values.shots && out, ...next)); };
  await Promise.all([lane(), lane(), lane()]);
  console.log(faults.length ? `${faults.length} wrong` : "Everybody says what they should, on every screen.", values.shots ? out : "");
  process.exitCode = faults.length ? 1 : 0;
} finally {
  await browser?.close();
  if (server) await stopProcessTree(server);
}
