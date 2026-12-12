// Compose review plates around the original signed-HUD screenshots.
// No retiming of game inputs. Longer holds mark the points under discussion.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkedInput } from "../../stage7-arrival/checks.mjs";
import { verify } from "../verify.mjs";

const root = resolve(process.argv[2]),
  film = resolve(process.argv[3]),
  temp = resolve(process.argv[4]),
  game = resolve(process.argv[5]);
const { runs, m } = verify(root);
const here = dirname(fileURLToPath(import.meta.url));
const origin = "http://localhost/";
const files = new Map();
const url = (path, name = "frame-" + files.size + ".png") => {
  const address = origin + name;
  files.set(address, path);
  return address;
};
const { chromium } = createRequire(join(game, "package.json"))("playwright");
mkdirSync(temp);
copyFileSync(join(here, "film.html"), join(temp, "film.html"));
for (const name of ["baloo2.woff2", "outfit.woff2"])
  copyFileSync(join(root, "fonts", name), join(temp, name));
const frames = [];
function shot(route, tick, variant, label) {
  const run = (route === "coins" ? runs.portrait : runs.landscape)[route];
  const row = run.frames.find((f) => f.tick === tick);
  assert.ok(row, "Missing " + route + " " + tick);
  const data = variant === "native" ? row.native : row.views[variant];
  let path, sha;
  if (row.film && variant !== "native") {
    const file = row.film.scene + "-" + variant + "/" + row.film.index + ".png";
    path = join(film, file);
    sha = data.motionHash;
    checkedInput(film, file, sha);
  } else {
    path = join(root, data.hud);
    sha = m.outputs[data.hud];
    checkedInput(root, data.hud, sha);
  }
  return { path: url(path), label, route, tick, variant, sha };
}
const add = (panels, section, title, text, detail, pct, frames60) => {
  assert.ok(panels.every((p) => p.tick === panels[0].tick));
  const tick = panels[0].tick;
  const note = frames60 > 28 ? "Hold" : frames60 === 3 ? "Real time" : "Slow motion";
  frames.push({ panels, section, title, text, detail, tick, note, pct, frames60 });
};
const grove = (r, t) => [
  shot(r, t, "trees", "With both trees"),
  shot(r, t, "held", "Candidate  /  trees omitted"),
];
add(
  grove("west", 1298),
  "01     /     Hedge path",
  "Two trunks over open air",
  "Look just left of the coin on the narrow path. Both trunks hang beyond the grass shelf.",
  "Their centers miss the west edge by 1.50 and 1.30 units.",
  0.04,
  174,
);
for (const [a, b] of [
  [1215, 1461],
  [1554, 1800],
]) {
  const back = a > 1500;
  const ticks = Array.from({ length: 1 + (b - a) / 3 }, (_, i) => a + i * 3);
  if (back) ticks.push(1570);
  for (const t of ticks.sort((x, y) => x - y)) {
    add(
      grove("hedge", t),
      "01     /     Hedge path",
      back ? "Back to the meadow" : "Follow the grass shelf",
      back
        ? "From the sand, turn toward the gap. The far wall can make the trunks look rooted."
        : "Watch the two coins lead from the hedge to the sand. Both views use the same chase camera.",
      back
        ? "Pip returns with both crests saved and full health."
        : "The two trees are decorative. The playable path stays the same.",
      (t - a + 1) / (b - a + 1),
      t === 1570 ? 106 : t === 1461 ? 42 : t === 1800 ? 60 : 3,
    );
  }
}
for (let t = 465; t < 585; t += 3) {
  add(
    [shot("timber", t, "held", "Timber Trail   /   Approach")],
    "02     /     Timber Trail",
    "Read the last step",
    "The final two decks sit at the same height. The gap spans two units.",
    "The stripe center sits 0.06 units past the launch edge.",
    (t - 464) / 120,
    t === 567 ? 76 : 5,
  );
}
const shared = Array.from({ length: 16 }, (_, i) => 585 + 3 * i);
for (const t of [...shared, 586, 596, 604, 614, 629].sort((a, b) => a - b)) {
  const head =
    t <= 585
      ? "Same run-up"
      : t < 604
        ? "Two different jumps"
        : t < 614
          ? "First contact"
          : "A safe miss";
  const words =
    t <= 585
      ? "Both runs share every input through this last grounded step."
      : t < 604
        ? "Pip starts a long jump above. A normal jump tap below falls short."
        : t < 614
          ? "The long jump reaches the deck at tick 604. The game awards the crest at tick 606."
          : "The missed jump lands on grass with full health. Only the long jump earns a crest.";
  const desc =
    t < 604
      ? "At tick 586, the top run adds Shift. The lower run releases both keys after one tick."
      : t < 614
        ? "The camera moves in close below the launch deck."
        : "After braking, Pip has 1.83 units left to the far edge on the upper deck.";
  add(
    [
      shot("timber", t, "held", "Long jump   /   MP04"),
      shot("miss", t, "held", "Normal jump tap   /   MP00"),
    ],
    "02     /     Timber Trail",
    head,
    words,
    desc,
    (t - 584) / 46,
    { 585: 65, 596: 50, 604: 88, 614: 100, 630: 62 }[t] ?? 8,
  );
}
add(
  [
    shot("miss", 613, "native", "Signed graybox"),
    shot("miss", 613, "held", "Approved Pip   /   Toon A"),
  ],
  "02     /     Timber Trail",
  "One tick before landing",
  "The camera has moved under the deck. Pip fills the frame and less of the landing marker shows.",
  "The catch is safe. Review this moment on a phone.",
  1,
  178,
);
for (let t = 275; t <= 353; t += 2) {
  const title =
    t < 305
      ? "The first coin"
      : t < 319
        ? "A clearer face"
        : t < 347
          ? "The next coin"
          : "Both collected";
  const words =
    t < 305
      ? "Watch the marker cap below the coin as the camera settles. The last two views differ only in the gold material."
      : t < 319
        ? "The short post clears the lower edge. Compare the stamped face with the flat gold beside it."
        : t < 347
          ? "The reward ring still crosses the second coin. Pip catches the first coin at tick 319."
          : "The two coins disappear at ticks 319 and 347 in all three views.";
  const desc =
    t < 319
      ? "Pip’s pom still overlaps the pickup as he approaches."
      : "The coin positions, size and collection rules stay fixed.";
  add(
    ["original", "short", "rim"].map((v, i) =>
      shot("coins", t, v, ["Original   /   0.96", "Short post   /   0.58", "Short post + rim"][i]),
    ),
    "03     /     Gold pickups",
    title,
    words,
    desc,
    (t - 274) / 79,
    { 275: 84, 305: 159, 319: 84, 347: 110, 353: 40 }[t] ?? 6,
  );
}
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const font of ["baloo2.woff2", "outfit.woff2"]) url(join(temp, font), font);
  await page.route("**/*", (route) => {
    const path = files.get(route.request().url());
    return path ? route.fulfill({ path }) : route.abort();
  });
  await page.goto(url(join(temp, "film.html"), "film.html"));
  const list = [];
  for (const [i, frame] of frames.entries()) {
    await page.evaluate(async (f) => {
      const $ = (q) => document.querySelector(q);
      document.body.className = ["", "single", "", "coins"][f.panels.length];
      $("main").replaceChildren(
        ...f.panels.map((p) => {
          const fig = document.createElement("figure"),
            label = document.createElement("figcaption"),
            img = new Image();
          label.textContent = p.label;
          img.src = p.path;
          fig.append(label, img);
          return fig;
        }),
      );
      for (const [q, s] of [
        [".key", f.section],
        ["h1", f.title],
        ["p", f.text],
        ["#detail", f.detail],
        ["#clock span", "Tick " + f.tick],
        ["#clock span:last-child", f.note],
      ])
        $(q).textContent = s;
      $("#fill").style.width = 100 * f.pct + "%";
      await Promise.all([
        document.fonts.ready,
        ...Array.from(document.images, (img) => img.decode()),
      ]);
      const overflow = [...document.querySelectorAll("main,aside,article")].find(
        (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
      );
      if (overflow)
        throw Error(
          "Plate overflow " +
            overflow.tagName +
            " at " +
            f.tick +
            " " +
            overflow.scrollHeight +
            "/" +
            overflow.clientHeight,
        );
    }, frame);
    await page.screenshot({ path: join(temp, i + ".png") });
    list.push(
      "file '" + i + ".png'",
      "option framerate 60",
      "duration " + (frame.frames60 / 60).toFixed(7),
    );
    if (i % 50 === 0) console.log("Plate", i, frame.section, frame.tick);
  }
  list.push("file '" + (frames.length - 1) + ".png'", "option framerate 60", "");
  writeFileSync(join(temp, "cuts.txt"), list.join("\n"));
} finally {
  await browser.close();
}
const total = frames.reduce((s, f) => s + f.frames60, 0);
execFileSync(
  "ffmpeg",
  [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    join(temp, "cuts.txt"),
    "-vf",
    "fps=60,format=yuv420p",
    "-frames:v",
    String(total),
    "-c:v",
    "libx264",
    "-threads",
    "3",
    "-crf",
    "16",
    "-preset",
    "fast",
    "-movflags",
    "+faststart",
    "-metadata",
    "title=Starstep | Meadow Rise motion studies | 61adf95",
    join(root, "Motion.mp4"),
  ],
  { stdio: "inherit" },
);
const meta = JSON.parse(
  execFileSync("ffprobe", [
    "-v",
    "quiet",
    "-show_entries",
    "stream=width,height,nb_frames,avg_frame_rate,duration",
    "-of",
    "json",
    join(root, "Motion.mp4"),
  ]),
);
assert.equal(Number(meta.streams[0].nb_frames), total);
const ledger = frames.map((f) => ({ ...f, panels: f.panels.map(({ path: _path, ...v }) => v) }));
writeFileSync(
  join(root, "motion.json"),
  JSON.stringify(
    {
      media: meta.streams[0],
      source:
        "60 Hz simulation. Landscape every third tick, portrait every second tick, additional labeled stills. No interpolation.",
      frames: ledger,
    },
    null,
    2,
  ) + "\n",
);
console.log(meta.streams[0]);
