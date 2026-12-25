// Opens the cards the way a player meets them: collect a crest, meet a save problem, pause, read.
const SAVE = "starstep-save-v2";
const crests = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery",
  "clouds-far", "clouds-reds", "clouds-secret", "clouds-mastery", "ember-vault", "ember-reds", "ember-secret", "ember-mastery", "crown-finale"];
const early = ["keep-roof", "keep-lookout", "meadow-summit"];
const late = crests.filter((id) => !["crown-finale", "ember-mastery", "ember-secret"].includes(id));
const thirteenth = late.slice(1);
// The courtyard crest is the only one a finished build can walk to.
const allButOne = crests.filter((id) => id !== "keep-courtyard");

const record = (stars) => JSON.stringify({
  v: 2, campaign: "m3-16", revision: 1, stars, legacyAccess: [], migration: { confirmedV1Ids: [], watchV1: true },
  settings: { muted: true, volume: 0.6, music: 0.5, effects: 0.8, sensitivity: 1, reducedMotion: false, preset: "balanced" },
  completed: stars.includes("crown-finale"),
});

/** Runs in the page before the game. A save can be refused, or written and then unreadable. */
function storage({ key, seed }) {
  if (seed && !localStorage.getItem(key)) localStorage.setItem(key, seed);
  const write = Storage.prototype.setItem, read = Storage.prototype.getItem;
  const trouble = (window.__saves = { refuse: false, hide: false, hidden: false });
  Storage.prototype.setItem = function (name, value) {
    if (name === key && trouble.refuse) throw new DOMException("refused by the check", "QuotaExceededError");
    if (name === key && trouble.hide) trouble.hidden = true;
    return write.call(this, name, value);
  };
  Storage.prototype.getItem = function (name) {
    if (name === key && trouble.hidden) throw new DOMException("hidden by the check", "SecurityError");
    return read.call(this, name);
  };
}

const mode = (page, wanted) => page.waitForFunction((m) => window.__controlsTest.snapshot().mode === m, wanted, { timeout: 60000 });
const button = (action) => `[data-pause-action="${action}"]`;

/** Press a button the way the keyboard does. */
export async function press(page, action) {
  await page.waitForSelector(button(action), { timeout: 30000 });
  await page.focus(button(action));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
}

export const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** Hold these controller buttons in turn, null for none. The game reads the controller once a frame, and a busy
    machine can go a second without one, so wait for frames and not for time. */
export async function hold(page, ...buttons) {
  for (const held of buttons) {
    await page.evaluate((value) => { window.__pad = value; }, held);
    await frames(page);
  }
}

const failed = button("retry-save"), done = '[data-p5-receipt="saved"]';

/** Take a crest and wait for its save to end as expected. Development builds
    can be placed at a crest. Finished builds walk to the one in the courtyard. */
async function collect(page, outcome, course = "keep", pos = { x: -9.5, y: 0.6, z: 14.5 }) {
  const placed = await page.evaluate(([course, pos]) => {
    if (!window.__controlsTest.pose) return false;
    window.__controlsTest.pose({ course, pos });
    return true;
  }, [course, pos]);
  if (!placed) {
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.__controlsTest.snapshot().z < 14.95, undefined, { timeout: 60000 });
    await page.keyboard.up("w");
    await page.keyboard.down("a");
  }
  await mode(page, "crest");
  if (!placed) await page.keyboard.up("a");
  await page.waitForSelector(outcome, { timeout: 60000 });
  await page.waitForTimeout(300);
}

/** The contrast between a colour and the average light of every pixel behind it, from 1 (none) to 21. */
export function contrastWith(color, pixels) {
  const light = (rgb) => [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
    const v = rgb[i] / 255;
    return sum + share * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  let behind = 0;
  for (let i = 0; i < pixels.length; i += 4) behind += light(pixels.slice(i, i + 3));
  const [low, high] = [behind / (pixels.length / 4), light(color)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

/** The contrast between some words and whatever is right behind their letters. A visit hides the scene to save
    time. Show it for this picture, or the words are compared with the empty page. */
async function contrast(page, cdp, words) {
  const { color, ...clip } = await page.evaluate((what) => {
    const item = document.querySelector(what), letters = document.createRange(), { color } = getComputedStyle(item);
    letters.selectNodeContents(item);
    const { x, y, width, height } = letters.getBoundingClientRect();
    document.querySelector("canvas").style.visibility = "visible";
    item.style.visibility = "hidden";
    return { x, y, width, height, color };
  }, words);
  await frames(page);
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
  const behind = await page.evaluate(async ({ what, png }) => {
    for (const shown of [what, "canvas"]) document.querySelector(shown).style.visibility = "";
    const picture = new Image();
    picture.src = `data:image/png;base64,${png}`;
    await picture.decode();
    // Keep it at full size. Squeezed into one pixel, only the middle of a wide picture would count.
    const { width, height } = picture, pen = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
    pen.drawImage(picture, 0, 0);
    return [...pen.getImageData(0, 0, width, height).data];
  }, { what: words, png: data });
  return contrastWith(color.match(/[\d.]+/g).map(Number), behind);
}

/** The count is the highest of the victory words, so it leaves the shade first. Each arrangement fades its shade out
    at its own height, and has a size here whose count stands on the bare castle if its limit is set too high. */
async function* overTheCastle(motion) {
  for (const [width, height, px] of [[640, 360, 24], [844, 390, 24], [412, 732, 22], [390, 844, 24], [768, 1024, 32],
    [960, 540, 20], [960, 540, 24], [1024, 600, 24], [1024, 768, 24], [1024, 804, 24]])
    yield { card: "victory", state: `words over the castle, ${motion}`, at: { size: [width, height], px }, async moment(p, cdp) {
      const found = await contrast(p, cdp, ".ending-ribbon");
      return found >= 4.5 ? [] : [`the words do not stand out from the castle: contrast ${found.toFixed(2)}, under 4.5`];
    } };
}

/** Save the last crest and go on to the screen for all sixteen. */
async function completeAll(page) {
  await collect(page, done);
  await press(page, "continue");
  await page.waitForSelector(".ending-complete", { timeout: 60000 });
}

/** Save the thirteenth crest at the beacon. The ending waits until Pip is back on the lawn. */
async function bringTheLightHome(page) {
  const { x, y, z } = await page.evaluate(() => window.__controlsTest.snapshot());
  await collect(page, done, "crown", { x: 0, y: 16.4, z: -54 });
  await press(page, "continue");
  await page.evaluate((pos) => window.__controlsTest.pose({ course: "keep", pos }), { x, y, z });
  await page.waitForSelector('[data-ending="victory"]', { timeout: 60000 });
}

const reopenReward = async (page) => { await press(page, "return"); await press(page, "stay"); };
const reopenPrompt = async (page) => { await press(page, "stay"); await press(page, "return"); };
const reopenJournal = async (page) => { await press(page, "back"); await press(page, "journal"); };

async function* rewardThenPrompt(page, state, reward = {}) {
  await collect(page, failed);
  yield { card: "reward", state, reopen: reopenReward, ...reward };
  await press(page, "return");
  yield { card: "prompt", state, reopen: reopenPrompt };
  await press(page, "stay");
}

async function* thenJournal(page, state) {
  await page.keyboard.press("Escape");
  await press(page, "journal");
  yield { card: "journal", state, reopen: reopenJournal };
}

/** The live comparison switch changes how a card looks. The save, the game behind the card and the chosen button stay the same. */
const switched = (card, compact = true) => ({ card, state: "switched to Before and back", async moment(p) {
  const look = () => p.evaluate((key) => {
    const { crowded = "none" } = (document.querySelector(".ending-view") ?? document.querySelector(".game-menu-card")).dataset;
    return { crowded, save: localStorage.getItem(key), game: JSON.stringify(window.__controlsTest.snapshot()), "chosen button": document.activeElement?.dataset?.pauseAction };
  }, SAVE);
  const sides = [await look()];
  for (const side of [1, 2]) {
    await p.keyboard.press("b");
    await frames(p);
    sides[side] = await look();
  }
  const [after, before, again] = sides, went = sides.map((side) => side.crowded).join();
  return [
    ...went === (compact ? "words,none,words" : "none,none,none") ? [] : [`compact styles went ${went}`],
    ...["save", "game", "chosen button"].filter((part) => !after[part] || before[part] !== after[part] || again[part] !== after[part])
      .map((part) => `the ${part} changed: ${after[part]}, then ${before[part]}, then ${again[part]}`),
  ];
} });

/** Each visit is one fresh browser session. It leaves every card it yields open for measuring. */
export const visits = [
  { name: "failed save", stars: early, trouble: "refuse", async *cards(page) {
    yield* rewardThenPrompt(page, "failed save");
    // Timber Trail needs a qualifying run. Its card differs only by this attribute.
    const timber = (on) => page.evaluate((v) => document.querySelector(".game-menu-card").toggleAttribute("data-p4-touchdown", v), on);
    await timber(true);
    yield { card: "reward", state: "Timber Trail, failed save" };
    yield { card: "reward", state: "Timber Trail's save warning", at: { px: 20 }, moment: (p) => p.evaluate(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // Both are at least 12 px at normal text.
      return [".card-words [data-pending-crests] p", ".card-words button"].flatMap((what) => {
        const size = parseFloat(getComputedStyle(document.querySelector(what)).fontSize) / rem;
        return size >= 0.74 ? [] : [`${what} did not grow with the text: ${size.toFixed(2)} rem`];
      });
    }) };
    await timber(false);
    yield* thenJournal(page, "failed save");
  } },
  { name: "unconfirmed save", stars: early, trouble: "hide", async *cards(page) {
    yield* rewardThenPrompt(page, "unconfirmed save");
    yield* thenJournal(page, "unconfirmed save");
  } },
  { name: "saved in another tab", stars: early, async *cards(page) {
    await page.evaluate(([key, other]) => localStorage.setItem(key, other), [SAVE, record(["keep-roof"])]);
    // Its long warning is already cut at normal text on sideways phones, so it is compact there too.
    yield* rewardThenPrompt(page, "saved in another tab", { crowdedWhenShort: true });
  } },
  { name: "first visit", async *cards(page) {
    yield* thenJournal(page, "first visit");
    await press(page, "journal-crown");
    yield { card: "journal", state: "Crown page" };
    await press(page, "journal-remaining");
    yield { card: "journal", state: "Left to find" };
    await press(page, "back");
    await press(page, "resume");
    await collect(page, done);
    yield { card: "reward", state: "saved" };
  } },
  { name: "longest note", placed: true, async *cards(page) {
    await collect(page, done, "keep", { x: 14, y: 3.55, z: 10.6 });
    yield { card: "reward", state: "with the longest note" };
  } },
  { name: "letter", placed: true, async *cards(page) {
    await collect(page, done, "meadow", { x: 0, y: 5.1, z: -17.2 });
    await press(page, "continue");
    await page.waitForTimeout(1100);
    for (let turn = 1; turn <= 8; turn++) {
      yield { card: "letter", state: `from the top of the Rise, page ${turn}` };
      if (await page.$(button("letter-done"))) break;
      await page.waitForTimeout(500);
      await press(page, "letter-next");
    }
  } },
  { name: "final crest", stars: late, trouble: "refuse", placed: true, async *cards(page) {
    await collect(page, failed, "crown", { x: 0, y: 16.4, z: -54 });
    yield { card: "reward", state: "final crest, failed save", reopen: reopenReward };
  } },
  { name: "retry works", stars: early, trouble: "refuse", async *cards(page) {
    await collect(page, failed);
    yield { card: "reward", state: "after a retry works", async moment(p) {
      await p.evaluate(() => { window.__saves.refuse = false; });
      await press(p, "retry-save");
      await p.waitForSelector(done, { timeout: 30000 });
    } };
  } },
  { name: "inside the journal", stars: early, async *cards(page) {
    await page.keyboard.press("Escape");
    await press(page, "journal");
    // Reading on can leave the chosen button behind. A press may show it again, but never act unseen.
    for (const [state, hit] of [
      ["Enter after scrolling past the button", (p) => p.keyboard.press("Enter")],
      ["controller press after scrolling past the button", async (p) => {
        await hold(p, null, 0, null);
        await p.evaluate(() => { window.__pad = undefined; });
      }],
    ]) yield { card: "journal", state, async moment(p) {
      const page = () => p.evaluate(() => document.getElementById("journal-page").textContent), focused = () => p.evaluate(() => window.__card.focused());
      await p.focus(button("journal-remaining"));
      const before = await page();
      for (let i = 0; i < 8 && (await focused()).shown; i++) {
        await p.keyboard.press("ArrowDown");
        await p.waitForTimeout(60);
      }
      const passed = await focused();
      await hit(p);
      await p.waitForTimeout(120);
      const after = await page(), { shown } = await focused();
      await hit(p);
      await p.waitForTimeout(120);
      const again = await page();
      // Leave the journal on the page it opened with.
      await press(p, "journal-keep");
      return [
        ...passed.shown || passed.action !== "journal-remaining" ? [`scrolling never left the button behind (${passed.action} ${passed.shown}%), so this proves nothing`] : [],
        ...after === before ? [] : ["the first press acted on a button that was out of sight"],
        ...shown >= 95 ? [] : [`the first press left the button ${shown}% on screen`],
        ...again !== before ? [] : ["the second press did nothing"],
      ];
    } };
    yield { card: "journal", state: "its words change while it is open", at: { size: [844, 390], px: 16 }, async moment(p) {
      const crowded = () => p.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return document.querySelector(".game-menu-card").dataset.crowded ?? "none";
      });
      const change = (text) => p.evaluate((value) => { document.querySelector(".journal-guide strong").textContent = value; }, text);
      const usual = await p.evaluate(() => document.querySelector(".journal-guide strong").textContent), start = await crowded();
      await change("a very long way to say where the next crest is hidden ".repeat(6));
      const longer = await crowded();
      await change(usual);
      const back = await crowded();
      return start === "none" && longer === "words" && back === "none" ? [] : [`went ${start}, ${longer}, ${back} instead of none, words, none`];
    } };
    yield { card: "journal", state: "a course chosen below the list", at: { size: [320, 568], px: 24 }, async moment(p) {
      const heading = () => p.evaluate(() => {
        const box = document.getElementById("journal-page").getBoundingClientRect(), page = document.querySelector(".journal-body").getBoundingClientRect();
        return { name: document.getElementById("journal-page").textContent, shown: box.top >= page.top && box.bottom <= page.bottom };
      });
      const opened = await heading();
      await press(p, "journal-meadow");
      const chosen = await heading();
      // The same again through "Try next", when the course it names is already open.
      await press(p, "journal-goal");
      await p.evaluate(() => window.__card.rewind());
      await press(p, "journal-goal");
      const next = await heading();
      return [...opened.shown ? ["this screen shows the list without scrolling, so it proves nothing"] : [],
        ...chosen.shown && chosen.name === "Meadow Rise" ? [] : [`${chosen.name} is out of sight after choosing Meadow`],
        ...next.shown && next.name === "Ring Isles" ? [] : [`${next.name} is out of sight after "Try next" with its page already open`]];
    } };
    yield { card: "journal", state: "opened again with Crown chosen", async moment(p) {
      await p.focus(button("journal-crown"));
      await p.keyboard.press("Escape");
      await press(p, "journal");
      const { action } = await p.evaluate(() => window.__card.focused()) ?? {};
      return action === "journal-crown" ? [] : [`${action} has the focus, so this proves nothing`];
    } };
    yield { card: "journal", state: "closed", rule: "focus", moment: (p) => press(p, "back") };
  } },
  { name: "comparison", stars: allButOne, trouble: "refuse", query: "&compare=quick", async *cards(page) {
    await collect(page, failed);
    // Prompts do not show the switch.
    yield switched("reward");
    await page.keyboard.press("Escape");
    await press(page, "journal");
    yield switched("journal");
    await press(page, "back");
    await press(page, "credits");
    yield switched("credits");
  } },
  { name: "run to lose", stars: early, placed: true, async *cards(page) {
    // Restart and Return ask first only when a run has something to lose, such as a red coin.
    await page.evaluate(() => window.__controlsTest.pose({ course: "meadow", pos: { x: -8, y: 1.6, z: 14 } }));
    await page.waitForFunction(() => window.__controlsTest.snapshot().reds > 0, undefined, { timeout: 60000 });
    await page.keyboard.press("Escape");
    for (const action of ["restart", "hub"]) {
      await press(page, action);
      yield { card: "prompt", state: action, async reopen(p) { await press(p, "stay"); await press(p, action); } };
      yield { card: "prompt", state: `${action}, closed`, rule: "focus", at: { px: 32 }, moment: (p) => press(p, "stay") };
    }
  } },
  { name: "credits", stars: crests, async *cards(page) {
    const reopen = async (p) => { await p.keyboard.press("Escape"); await press(p, "credits"); };
    await page.keyboard.press("Escape");
    await press(page, "credits");
    yield { card: "credits", state: "page 1", reopen };
    await press(page, "credits-next");
    yield { card: "credits", state: "page 2" };
    yield { card: "credits", state: "finished", rule: "focus", moment: (p) => press(p, "credits-finish") };
  } },
  // The endings keep one arrangement at every text size.
  { name: "all sixteen", stars: allButOne, async *cards(page) {
    await completeAll(page);
    yield { card: "collection", state: "all sixteen" };
    yield { card: "collection", state: "activation after scrolling past Continue", at: { size: [320, 568], px: 32 }, rule: "focus", async moment(p) {
      const focused = () => p.evaluate(() => window.__card.focused());
      const faults = [];
      for (const [input, activate] of [
        ["Enter", () => p.keyboard.press("Enter")],
        ["controller", () => hold(p, null, 0, null)],
      ]) {
        await p.focus(button("collection-continue"));
        await p.evaluate(() => window.__card.rewind());
        const before = await focused();
        if (before?.action !== "collection-continue" || before.shown >= 50) {
          faults.push(`${input}: Continue is still in sight, so this proves nothing`);
          continue;
        }
        await activate();
        await frames(p);
        if (!await p.locator(".ending-complete").count()) throw new Error(`${input} dismissed the collection screen while Continue was out of sight`);
        const after = await focused();
        if (after?.action !== "collection-continue" || after.shown < 95) faults.push(`${input} left Continue out of sight`);
      }
      await p.evaluate(() => { window.__pad = undefined; });
      return faults;
    } };
    await press(page, "collection-continue");
    await page.waitForSelector(".ending-view", { state: "detached" });
    await mode(page, "play");
  } },
  { name: "comparison at all sixteen", stars: allButOne, query: "&compare=quick", async *cards(page) {
    await completeAll(page);
    yield switched("collection", false);
  } },
  { name: "comparison at thirteen crests", stars: thirteenth, query: "&compare=quick", placed: true, async *cards(page) {
    await bringTheLightHome(page);
    yield switched("victory");
  } },
  { name: "thirteen crests", stars: thirteenth, placed: true, async *cards(page) {
    await bringTheLightHome(page);
    yield* overTheCastle("still");
    // A small window at normal text keeps the usual arrangement. Its count reaches almost as far up as it can be read.
    const usual = { card: "victory", at: { size: [960, 540], px: 16 }, rule: "normal", moment: () => [] };
    yield { ...usual, state: "normal text, still" };
    yield { card: "victory", state: "thirteen crests, still" };
    // With motion on, the medal is left out and the words stand alone.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForSelector('[data-ending="victory"]:not([data-still])', { timeout: 30000 });
    yield* overTheCastle("moving");
    yield { ...usual, state: "normal text" };
    yield { card: "victory", state: "thirteen crests" };
    yield { card: "credits", state: "after the victory", async moment(p) {
      await press(p, "victory-credits");
      await press(p, "credits-next");
    } };
  } },
];

/** Start the game and reach the lawn, with this visit's save and trouble in place. */
export async function begin(context, origin, { stars, trouble, query = "" }) {
  await context.addInitScript(storage, { key: SAVE, seed: stars && record(stars) });
  const page = await context.newPage();
  await page.goto(`${origin}/?diag=1${query}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__controlsTest?.snapshot, undefined, { timeout: 120000 });
  await page.waitForSelector(`${button("start")}:enabled`, { timeout: 120000 });
  await page.click(button("start"));
  await mode(page, "play");
  if (trouble) await page.evaluate((kind) => { window.__saves[kind] = true; }, trouble);
  return page;
}
