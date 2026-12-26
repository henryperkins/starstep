import assert from "node:assert/strict";
import { crownApproach } from "@/game/m3-routes";
import { assertTitle, checkDiagnostics, drive, enter, exercise, pause } from "./session.mjs";

// Exercise the public input and menu paths independently of campaign timing.
const controls = () => {
  const taps = window.d18Contacts = [];
  document.addEventListener("pointerdown", e => {
    taps.push({ trusted: e.isTrusted, type: e.pointerType, target: e.target.tagName, at: e.timeStamp });
  }, true);
  const pad = { index: 0, id: "D18 standard controller fixture", connected: false, mapping: "standard", axes: [0, 0, 0, 0] };
  window.d18Pad = down => {
    pad.connected = down !== null;
    pad.buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: i === down, touched: i === down, value: +(i === down) }));
  };
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad.connected ? pad : null] });
};
const tick = (b, count = 3) => b.call("run", [[count, []]]);
const canvas = "canvas[data-pip-model]";
function reload(b, test) {
  const report = b.diagnostics();
  b.evidence(test, report);
  checkDiagnostics(report);
  assert.equal(report.observed.last.raw, null);
  b.run("reload");
  b.wait("window.study?.ready()");
  assertTitle(b.call("read"));
  enter(b);
  return tick(b, 25);
}

function pad(b, button) {
  b.page("window.d18Pad(" + button + ");true");
  tick(b, 3);
  b.page("window.d18Pad(-1);true");
  return tick(b, 3);
}

function gate(b) {
  const view = drive(b, crownApproach.slice(26));
  assert.equal(view.s.course, "keep");
  assert.equal(view.s.found.length, 0);
  const requirement = /12 more crests including Top of the Rise, Last Isle, The Vault/;
  assert.match(view.text, requirement);
  assert.match(view.text, /Crown of Skykeep/);
  b.screen("g4");
  pause(b);
  b.click("journal");
  b.click("journal-crown");
  const journal = b.call("read");
  assert.equal(journal.focus, "journal-crown");
  assert.match(journal.text, requirement);
  assert.match(journal.text, /Routes to the Crown/);
  assert.match(journal.text, /east tower/i);
  assert.equal(journal.overflow, 0);
  const buttons = b.page(`[...document.querySelectorAll('[aria-label="Courses"] button')].map(btn => [btn.textContent.trim(), btn.ariaLabel])`);
  for (const [visible, name] of buttons) assert.ok(visible && name.startsWith(visible), "Journal course and count must be one accessible label");
  const locked = buttons.map(([, name]) => name);
  assert.equal(locked.length, 5);
  assert.deepEqual(locked.map(label => /locked/.test(label)), [false, false, true, true, true]);
  checkAtlas(b, "kingdom-journal");
  b.screen("journal-crown");
  b.click("journal-remaining");
  const rows = b.page(`[...document.querySelectorAll('[data-crest-id]')].map(r => [r.dataset.crestId,r.dataset.status])`);
  assert.equal(new Set(rows.map(r => r[0])).size, 16);
  assert.ok(rows.every(r => r[1] === "not-earned"));
  b.click("back");
  assert.equal(b.call("read").focus, "journal");
  b.click("resume");
  assert.equal(tick(b).focus, "CANVAS");
  b.evidence("locked", { view, journal, rows, locked });
}

function checkAtlas(b, name) {
  const backgrounds = b.page("Array.from(document.querySelectorAll('.campaign-journal .journal-image'), el => getComputedStyle(el).backgroundImage)");
  assert.equal(backgrounds.length, 5);
  assert.ok(backgrounds.every(value => value.includes("/" + name)), "Wrong atlas for " + name);
  b.wait("performance.getEntriesByType('resource').some(e => e.name.includes('/" + name + "'))");
}

// Both atlases ship. Exercise the explicit M3 journal treatment separately,
// without substituting it for the default during any gameplay journey.
function journalTreatment(b) {
  const prior = b.diagnostics();
  checkDiagnostics(prior);
  b.evidence("default-controls", prior);
  const title = b.open("/?p5=fieldGuide&view=before");
  assertTitle(title);
  enter(b);
  tick(b, 25);
  pause(b);
  b.click("journal");
  checkAtlas(b, "course-journal");
  const view = b.call("read");
  assert.equal(view.assets.skykeep, "illustrated");
  assert.match(view.text, /0\/16 saved/);
  b.screen("journal-treatment");
}

function mobileInput(b, spawn) {
  assert.deepEqual(spawn.viewport.slice(0, 2), [390, 844]);
  assert.ok(b.page("navigator.maxTouchPoints") > 0);
  const targets = b.page(`["Move joystick", "Jump", "Dive", "Pause"].map(label => {
    const element = document.querySelector('[aria-label="' + label + '"]');
    const r = element.getBoundingClientRect();
    return { label, ...r.toJSON(), reachable: element.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) };
  })`);
  assert.ok(targets.every(t => t.reachable && t.width >= 44 && t.height >= 44 && t.x >= 0 && t.y >= 0 &&
    t.right <= 390 && t.bottom <= 844), JSON.stringify(targets));
  b.run("tap", '[aria-label="Jump"]');
  const air = tick(b, 5);
  assert.ok(!air.s.grounded && air.s.y > spawn.s.y);
  b.screen("jump");
  tick(b, 50);
  const { x, y, width, height } = targets[0];
  const left = String(Math.round(x + width / 2)), top = String(Math.round(y + height / 2));
  b.run("mouse", "move", left, top);
  b.run("mouse", "down", "left");
  let walk;
  try {
    b.run("mouse", "move", left, String(Number(top) - 32));
    walk = tick(b, 14);
    assert.ok(walk.s.z < spawn.s.z - .5);
  } finally { b.run("mouse", "up", "left"); }
  const still = tick(b, 25);
  assert.ok(Math.hypot(still.s.vx, still.s.vz) < .1);
  assert.equal(b.page(`document.querySelectorAll('.touch-controls [data-held="true"]').length`), 0);
  b.run("tap", '[aria-label="Pause"]');
  assert.equal(b.snapshot().mode, "pause");
  b.click("resume");
  b.run("set", "viewport", "844", "390");
  const landscape = tick(b);
  assert.equal(landscape.overflow, 0);
  assert.deepEqual(landscape.viewport.slice(0, 2), [844, 390]);
  b.screen("landscape");
  b.run("set", "device", "iPhone 14");
  b.evidence("touch", { targets, air, walk, still, landscape, contacts: b.page("window.d18Contacts") });
}

function desktopInput(b, spawn) {
  assert.equal(spawn.focus, "CANVAS");
  b.run("keydown", "w");
  b.run("keydown", "a");
  const left = tick(b, 17);
  b.run("keyup", "a");
  b.run("keydown", "d");
  const right = tick(b, 26);
  b.run("keyup", "d");
  b.run("keyup", "w");
  assert.ok(left.s.x < spawn.s.x - .4 && left.s.z < spawn.s.z - .4);
  assert.ok(right.s.x > left.s.x + .4 && right.s.z < left.s.z - .4);
  b.run("press", "Escape");
  const pause = tick(b);
  assert.equal(pause.s.mode, "pause");
  assert.equal(pause.focus, "resume");
  b.run("press", "Tab");
  assert.notEqual(b.call("read").focus, "CANVAS");
  b.run("press", "Escape");
  assert.equal(tick(b).focus, "CANVAS");
  b.page("window.d18Pad(-1);true");
  tick(b);
  const controller = pad(b, 9);
  assert.equal(controller.s.mode, "pause");
  const play = pad(b, 0);
  assert.equal(play.s.mode, "play");
  assert.equal(play.focus, "CANVAS");
  b.evidence("desktop", { left, right, pause, controller, play });
}

export function checkControls(options) {
  return exercise({ ...options, extra: "(" + controls.toString() + ")();" }, b => {
    enter(b);
    const spawn = tick(b, 25);
    assert.equal(spawn.overflow, 0);
    b.screen("playing");
    if (options.mobile) mobileInput(b, spawn);
    else desktopInput(b, spawn);
    const start = reload(b, "inputs");
    const turned = b.call("run", [[36, ["KeyE"]], [8, []], [20, ["KeyW"]]]);
    assert.ok(Math.abs(turned.s.x - start.s.x) > .6);
    const home = reload(b, "orbit");
    b.call("run", [[36, ["KeyE"]], [8, []]]);
    let contacts;
    if (options.mobile) {
      b.run("batch", "--bail", "tap " + canvas, "tap " + canvas);
      contacts = b.page("window.d18Contacts.slice(-2)");
      assert.equal(contacts.length, 2);
      assert.ok(contacts.every(e => e.trusted && e.type === "touch" && e.target === "CANVAS"));
      assert.ok(contacts[1].at - contacts[0].at <= 320, "Double tap took too long " + JSON.stringify(contacts));
    } else b.run("press", "r");
    const reset = b.call("run", [[8, []], [20, ["KeyW"]]]);
    assert.ok(Math.abs(reset.s.x - home.s.x) < .15 && reset.s.z < home.s.z - .8, JSON.stringify(reset.s));
    b.evidence("camera", { start, turned, home, contacts, reset });
    reload(b, "reset");
    gate(b);
    if (!options.mobile) journalTreatment(b);
    return { mobile: options.mobile, contacts, locked: true, input: true, reset: true };
  });
}
