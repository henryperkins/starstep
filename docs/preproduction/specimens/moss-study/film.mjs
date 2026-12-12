// Two runs, one clock. 60 simulation ticks/sec sampled every third tick,
// played at half speed in the review. No interpolated poses.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const out = resolve(process.argv[2]);
const { runs, outputs } = JSON.parse(readFileSync(join(out, "report.json")));
const { routes } = runs.find((r) => r.orientation === "motion");
assert.equal(routes.stomp.hit, 375);
assert.equal(routes.hurt.hit, 372);
for (const action of ["stomp", "hurt"])
  for (let t = 279; t <= 444; t += 3) {
    const key = "ART-PIP-V05-" + action + "-" + t + ".jpg";
    assert.equal(
      createHash("sha256")
        .update(readFileSync(join(out, key)))
        .digest("hex"),
      outputs[key],
      key,
    );
  }
const font = process.env.MOSS_FONT || "/usr/share/fonts/truetype/open-sans/OpenSans-Semibold.ttf";
function text(words, x, y, size, c, when = "") {
  return (
    "drawtext=fontfile='" +
    font +
    "':text='" +
    words +
    "':x=" +
    x +
    ":y=" +
    y +
    ":fontsize=" +
    size +
    ":fontcolor=0x" +
    c +
    (when ? ":enable='" + when + "'" : "")
  );
}
const green = "164c42",
  red = "ad472e";
const style = [
  "[0:v][1:v]hstack,format=yuv420p,pad=1696:642:0:92:color=0xfffaf0",
  "drawbox=x=846:y=92:w=4:h=476:c=0xfffaf0:t=fill",
  text("01    Jump", 30, 28, 38, green),
  text("02    Run", 878, 28, 38, green),
  text("MEADOW RISE    /    HALF SPEED", 1387, 40, 18, red),
  text("Same approach", 30, 589, 24, green, "lt(n,20)"),
  text("Takeoff", 30, 589, 24, green, "between(n,20,31)"),
  text("Stomp and rebound     /     8 health", 30, 589, 24, green, "gte(n,32)"),
  text("Same approach", 878, 589, 24, green, "lt(n,20)"),
  text("Keep moving", 878, 589, 24, green, "between(n,20,30)"),
  text("Side contact     /     8 to 6 health", 878, 589, 24, red, "between(n,31,37)"),
  text("The critter keeps patrolling", 878, 589, 24, green, "gte(n,38)"),
  "tpad=stop_mode=clone:stop_duration=0.7",
].join(",");
const input = (action) => [
  "-framerate",
  "10",
  "-pattern_type",
  "glob",
  "-i",
  "ART-PIP-V05-" + action + "-*.jpg",
];
execFileSync(
  "ffmpeg",
  [
    "-y",
    "-v",
    "error",
    ...input("stomp"),
    ...input("hurt"),
    "-filter_complex",
    style,
    "-an",
    "-c:v",
    "libx264",
    "-crf",
    "16",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "Encounters.mp4",
  ],
  { cwd: out },
);
