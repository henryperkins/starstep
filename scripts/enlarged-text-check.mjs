#!/usr/bin/env node
// Opens the 16-crest game's journal, reward card, prompts, credits and endings
// at enlarged text and phone zoom, and fails if a player would lose anything.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, openSync, writeFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkedUrl } from "./browser-guard.mjs";
import { begin, frames, hold, visits } from "./enlarged-text/cards.mjs";
import { installReader } from "./enlarged-text/read-card.mjs";
import { findQaPort, qaServerCommand, stopProcessTree } from "./qa-port.mjs";

const screens = [[844, 390], [667, 375], [640, 360], [640, 400], [390, 844], [360, 800], [360, 640], [320, 568], [1280, 800]];
// Phones at 130% and 150% page zoom lay out in fewer pixels, with text still at 16.
const zoomed = [[649, 300], [300, 649], [563, 260], [260, 563]];
// In-between sizes where the arrangements change over. Each of these once lost something.
const between = [{ size: [412, 915], px: 22, rule: "held" }, { size: [568, 320], px: 26, rule: "reach" }, { size: [320, 480], px: 28, rule: "reach" }];
// One screen at a time, because resizing the game is the slow part.
const rounds = [
  ...screens.flatMap((size) => [{ size, px: 16, rule: "normal" }, { size, px: 20, rule: "held" },
    { size, px: 24, rule: "held" }, { size, px: 32, rule: "reach" }]),
  ...zoomed.map((size) => ({ size, px: 16, rule: "held" })), ...between,
];

/** What a player would lose on this card. "normal" and "held" keep the buttons in view, "opened" the focused one
    too. "reach" only needs scrolling to work. "focus" looks at nothing but the button that has the focus. */
export function faults(reading, rule) {
  const { focused } = reading, unseen = !focused ? ["no button has the focus"]
    : focused.shown < 95 ? [`${focused.action} has the focus but is ${focused.shown}% on screen`] : [];
  if (rule === "focus") return unseen;
  const found = [
    ...reading.lost.map((text) => `lost: ${text}`),
    ...reading.spilled.map((text) => `outside its button: ${text}`),
    ...reading.overlaps.map((pair) => `overlap: ${pair}`),
    ...reading.buttons.filter((b) => b.width < 43.5 || b.height < 43.5).map((b) => `${b.action} is ${b.width}x${b.height}, too small to tap`),
  ];
  if (!reading.buttons.length) found.push("no buttons on the card");
  if (reading.horizontal > 1) found.push(`card overflows horizontally by ${reading.horizontal} px`);
  if (reading.overPip > 1) found.push(`reaches ${reading.overPip} px further over Pip than at normal text`);
  if (rule === "normal" && reading.crowded) found.push(`compact at normal text (${reading.crowded})`);
  if (rule === "reach") return found;
  if (!reading.title) found.push("opens past its title");
  if (rule === "opened") found.push(...unseen);
  if (reading.pinned) found.push(...reading.buttons.filter((b) => b.shown < 95).map((b) => `${b.action} is ${b.shown}% on screen`));
  return found;
}

/** A lost graphics context puts its own screen over the card. That says nothing about the card, so start the visit again. */
async function visitOnceMore(run, next) {
  try {
    return await visit(run, next);
  } catch (error) {
    console.log(`${next.name}: ${error.message.split("\n")[0]} Starting this visit again.`);
    try {
      return await visit(run, next);
    } catch (retryError) {
      const fault = `visit failed after retry: ${retryError.message}`;
      console.log(`${next.name}: ${fault}`);
      return [{ card: "page", state: next.name, faults: [fault] }];
    }
  }
}

async function show(view, { size: [width, height], px }) {
  const now = view.page.viewportSize();
  if (now.width !== width || now.height !== height) await view.page.setViewportSize({ width, height });
  // Chrome's own text size setting, as a player would change it.
  await view.cdp.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: 13 } });
  await frames(view.page);
}
async function read({ page }, card) {
  return { ...await page.evaluate(() => window.__card.read()), pinned: card !== "journal" };
}

/** Real input. Each way is tried until nothing moves and nothing new shows. */
const walks = {
  keys: { ways: ["ArrowDown", "ArrowUp", "ArrowRight"], step: ({ page }, key) => page.keyboard.press(key) },
  controller: { ways: [13, 12, 15], step: ({ page }, button) => hold(page, button, null) },
  wheel: { ways: [1, -1], async step({ page }, way, at) {
    await page.mouse.move(at.x, (at.top + at.bottom) / 2);
    await page.mouse.wheel(0, way * at.step);
    await page.waitForTimeout(60);
  } },
  touch: { ways: [-1, 1], async step({ page, cdp }, way, at) {
    const finger = (type, part) => cdp.send("Input.dispatchTouchEvent", { type,
      touchPoints: part === undefined ? [] : [{ x: at.x, y: (way < 0 ? at.bottom : at.top) + way * part * at.step }] });
    await finger("touchStart", 0);
    for (const part of [0.3, 0.6, 1]) await finger("touchMove", part);
    // Hold still before lifting, or the text flies on past the next reading.
    await page.waitForTimeout(150);
    await finger("touchMove", 1);
    await finger("touchEnd");
  } },
};
async function walk(view, name) {
  const { page } = view, { ways, step } = walks[name], byButton = name === "keys" || name === "controller";
  await page.evaluate(() => {
    window.__card.rewind();
    const actions = [...document.querySelectorAll(".ending-view [data-pause-action], .game-menu-card [data-pause-action]")];
    const first = actions.find((e) => e.hasAttribute("data-menu-default")) ?? actions[0];
    if (!first) throw new Error("No action button to start the input walk");
    first.focus({ preventScroll: true });
  });
  await frames(page);
  const seen = new Set(), used = new Set();
  let place;
  const look = async () => {
    const now = await page.evaluate(() => window.__card.glance()), before = seen.size + used.size, moved = now.place !== place;
    place = now.place;
    now.seen.forEach((id) => seen.add(id));
    if (byButton) used.add(now.focus);
    return { ...now, news: moved || seen.size + used.size > before,
      done: seen.size === now.text.length && (!byButton || now.actions.every((action) => used.has(action))) };
  };
  let now = await look();
  for (const way of ways) for (let idle = 0; !now.done && idle < 3 && (byButton || now.at); idle = now.news ? 0 : idle + 1) {
    await step(view, way, now.at);
    await frames(page);
    now = await look();
  }
  return [
    ...new Set(now.text.filter((_, id) => !seen.has(id)).map((text) => `${name} never showed: ${text}`)),
    ...(byButton ? now.actions.filter((action) => !used.has(action)).map((action) => `${name} never reached: ${action}`) : []),
  ];
}

async function visit({ launch, origin, wanted, shots, sweep, dir }, { name, cards, placed, ...setup }) {
  const browser = await launch(), results = [];
  try {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, reducedMotion: "reduce" });
    await context.addInitScript(installReader);
    await context.addInitScript(() => {
      const buttons = (held) => Array.from({ length: 17 }, (_, i) => ({ pressed: i === held, touched: i === held, value: +(i === held) }));
      navigator.getGamepads = () => window.__pad === undefined ? []
        : [{ index: 0, id: "check", connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: buttons(window.__pad) }];
    });
    const page = await begin(context, origin, setup), errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (placed && !await page.evaluate(() => !!window.__controlsTest.pose)) {
      console.log(`${name}: skipped, because only a development build can go there directly.`);
      return [];
    }
    const view = { page, cdp: await context.newCDPSession(page) };
    // The scene costs the most to draw and is only needed in pictures.
    if (!shots) await page.addStyleTag({ content: "canvas { visibility: hidden }" });
    for await (const { card, state, reopen, moment, at, rule, crowdedWhenShort } of cards(page)) {
      if (!wanted(card)) continue;
      const note = (round, found, extra) => {
        results.push({ card, state, size: round.size.join("x"), px: round.px, rule: round.rule, faults: found, ...extra });
        for (const fault of found) console.log(`${card} · ${state} · ${round.size.join("x")} at ${round.px} px: ${fault}`);
      };
      const tight = { size: [640, 360], px: 24, rule: "held" };
      if (moment) {
        // Something happens to a card that is already open.
        const round = { ...tight, ...at, rule: rule ?? "opened" };
        await show(view, round);
        await page.evaluate(() => window.__card.rewind());
        const wrong = await moment(page, view.cdp) ?? [];
        await frames(page);
        const reading = await read(view, card);
        note(round, [...wrong, ...faults(reading, round.rule)], { crowded: reading.crowded });
        continue;
      }
      await page.evaluate(() => window.__controlsTest.holdFrame?.(true));
      const usual = {};
      for (const round of sweep ? rounds : []) {
        await show(view, round);
        await page.evaluate(() => window.__card.rewind());
        const reading = await read(view, card), wide = round.size[0] > round.size[1], short = wide && round.size[1] < 500;
        // Every screen starts at normal text. A reward card stands beside Pip when the screen is wide.
        if (card === "reward" && wide) reading.overPip = reading.overCrest - (usual[round.size] ??= reading.overCrest);
        const found = faults(reading, round.rule === "normal" && crowdedWhenShort && short ? "held" : round.rule);
        if (round.rule === "reach") for (const input of Object.keys(walks)) found.push(...await walk(view, input));
        await page.evaluate(() => { window.__pad = undefined; });
        note(round, found, { crowded: reading.crowded, buttons: reading.buttons });
        if (shots) {
          const { data } = await view.cdp.send("Page.captureScreenshot", { format: "png" });
          writeFileSync(join(dir, `${card}-${state}-${round.size.join("x")}-${round.px}.png`.replace(/[ ,]+/g, "_")), Buffer.from(data, "base64"));
        }
      }
      if (reopen) {
        // Turn the phone with the card open and its last button chosen. It must end up like a card opened that way.
        await show(view, { size: [390, 844], px: 24 });
        await page.evaluate(() => {
          const last = [...document.querySelectorAll(".ending-view [data-pause-action], .game-menu-card [data-pause-action]")].at(-1);
          if (!last) throw new Error("No action button to focus before rotating the phone");
          last.focus();
        });
        await show(view, tight);
        await page.evaluate(() => window.__controlsTest.holdFrame?.(false));
        const turned = await read(view, card);
        await reopen(page);
        await frames(page);
        const fresh = await read(view, card), found = faults(fresh, "opened");
        const look = ({ crowded, buttons }) => JSON.stringify([crowded, buttons.map((b) => [b.action, b.width, b.height])]);
        if (look(turned) !== look(fresh)) found.push(`turning the phone leaves it different: ${look(turned)} not ${look(fresh)}`);
        found.push(...faults(turned, "focus").map((fault) => `after turning the phone ${fault}`));
        note({ ...tight, rule: "reopened" }, found, { crowded: fresh.crowded });
      }
      await show(view, { size: [844, 390], px: 16 });
      await page.evaluate(() => window.__controlsTest.holdFrame?.(false));
    }
    if (errors.length) results.push({ card: "page", state: name, faults: [...new Set(errors)].map((text) => `error: ${text}`) });
    return results;
  } finally {
    await browser.close();
  }
}

async function main(args) {
  const value = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
  const only = value("--only")?.split(","), dir = join("artifacts/game-qa/enlarged-text", new Date().toISOString().replace(/[:.]/g, "-"));
  mkdirSync(dir, { recursive: true });
  let origin = value("--url") && checkedUrl(value("--url")).replace(/\/$/, ""), server;
  try {
    if (!origin) {
      const port = await findQaPort(), { command, args: serve } = qaServerCommand("dev", port);
      origin = `http://127.0.0.1:${port}`;
      const log = openSync(join(dir, "server.log"), "w"), PATH = resolve("node_modules/.bin") + delimiter + process.env.PATH;
      server = spawn(command, serve, { stdio: ["ignore", log, log], detached: process.platform !== "win32", env: { ...process.env, PATH } });
      for (let i = 0; ; i++) {
        assert.ok(server.exitCode === null && i < 120, `The development server did not start. See ${join(dir, "server.log")}`);
        if (await fetch(origin, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false)) break;
        await new Promise((done) => setTimeout(done, 1000));
      }
    }
    const { chromium } = await import("playwright");
    const launch = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const run = { launch, origin, dir, shots: args.includes("--shots"), sweep: !args.includes("--moments"), wanted: (card) => !only || only.includes(card) };
    const waiting = visits.filter(({ name }) => !args.includes("--visit") || name === value("--visit")), results = [];
    const lane = async () => { for (let next; (next = waiting.shift());) results.push(...await visitOnceMore(run, next)); };
    await Promise.all([lane(), lane(), lane()]);
    // A mistyped option must not look like a pass.
    assert.ok(results.length, "Nothing was checked. Look at the names given to --only and --visit.");
    const failed = results.filter((result) => result.faults.length);
    writeFileSync(join(dir, "report.json"), JSON.stringify({ passed: !failed.length, checked: results.length, failed: failed.length, results }, null, 1) + "\n");
    console.log(`${results.length} checks, ${failed.length} with faults. ${join(dir, "report.json")}`);
    return failed.length ? 1 : 0;
  } finally {
    if (server) await stopProcessTree(server);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
