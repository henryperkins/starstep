import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { check, summary, ROLES, PROFILES, WINDOWS } from "../protocol.mjs";
import { processData } from "./data.mjs";
const base = dirname(fileURLToPath(import.meta.url));
const comma = (x) => x.toLocaleString("en-US");
const ms = (n) => (n == null ? "—" : n.toFixed(2));
const profileName = (k) => k[0].toUpperCase() + k.slice(1);
const line = (items) => "| " + items.join(" | ") + " |";
const table = (names, rows, keys = 1) =>
  [line(names), line(names.map((_, i) => (i < keys ? "---" : "---:"))), ...rows.map(line)].join(
    "\n",
  );
export function timingComparison(timings) {
  const signed = timings.filter((r) => r.scope === "signed");
  let lowerA = 0,
    lowerB = 0,
    overlap = 0;
  for (const profile of Object.keys(PROFILES)) {
    for (const pass of ["cold", "warm"]) {
      const rows = signed.filter((r) => r.profile === profile && r.pass === pass);
      const [a, b] = ["A", "B"].map((m) => rows.find((r) => r.mode === m));
      check(rows.length === 2 && a && b, "Incomplete timing pair " + profile + " " + pass);
      const range = (r) => [r.p95_run1, r.p95_run2];
      check(
        [a, b].every((r) => [r.frame_p95, ...range(r)].every(Number.isFinite)),
        "Missing repeat p95",
      );
      if (a.frame_p95 < b.frame_p95) lowerA++;
      if (b.frame_p95 < a.frame_p95) lowerB++;
      const lo = Math.max(Math.min(...range(a)), Math.min(...range(b)));
      const hi = Math.min(Math.max(...range(a)), Math.max(...range(b)));
      if (lo <= hi) overlap++;
    }
  }
  const pairs = Object.keys(PROFILES).length * 2;
  check(signed.length === pairs * 2, "Unexpected signed timing rows");
  return { pairs, lowerA, lowerB, tied: pairs - lowerA - lowerB, overlap };
}
export function writeReport(root, data) {
  const { timings, assets, overview, frames, visuals, devices } = data;
  const { counters } = overview;
  const index = JSON.parse(readFileSync(join(root, "visual", "manifest.json")));
  const direct = Object.fromEntries(
    visuals.filter((v) => v.profile === "desktop" && v.scope === "signed").map((v) => [v.shot, v]),
  );
  const shot = direct.gate;
  const tablet = data.roles.find(
    (r) =>
      r.profile === "desktop" && r.scope === "signed" && r.shot === "gate" && r.role === "tablet",
  );
  const pair = (id, metric) =>
    ["A", "B"].map((k) => direct[id][metric + "_" + k].toFixed(1)).join(" | ");
  const consecutive = (first, last) =>
    ["A", "B"]
      .map((k) =>
        [direct[first]["outline_" + k], direct[last]["outline_" + k]]
          .map((n) => n.toFixed(1))
          .join(" / "),
      )
      .join(" | ");
  const assetRows = Object.keys(ROLES).map((role) => {
    const rows = assets.filter((r) => r.role === role);
    const first = rows[0];
    check(
      rows.every(
        (r) =>
          r.raw_bytes === first.raw_bytes &&
          r.encoded_bytes === first.encoded_bytes &&
          r.cold_transfer_bytes === first.cold_transfer_bytes,
      ),
      "Check transfer variability " + role,
    );
    return [
      role,
      comma(first.raw_bytes),
      comma(first.encoded_bytes),
      comma(first.cold_transfer_bytes),
      ms(summary(rows.map((r) => r.decode_ms)).p50),
      ms(summary(rows.map((r) => r.upload_sync_ms)).p50),
    ];
  });
  const tableOfTimes = (scope) =>
    table(
      [
        "Profile",
        "Pass",
        "Finish",
        "p50",
        "p95",
        "p99",
        "Both p95s",
        "fps",
        "CPU p95",
        "Query p95",
      ],
      timings
        .filter((r) => r.scope === scope)
        .map((r) => [
          profileName(r.profile),
          r.pass,
          r.mode,
          ms(r.frame_p50),
          ms(r.frame_p95),
          ms(r.frame_p99),
          ms(r.p95_run1) + " / " + ms(r.p95_run2),
          ms(r.fps),
          ms(r.cpu_submit_p95),
          ms(r.gpu_query_p95),
        ]),
      3,
    );
  const workload = [];
  for (const profile of Object.keys(PROFILES))
    for (const { id } of WINDOWS) {
      const rows = frames.filter(
        (r) => r.profile === profile && r.scope === "signed" && r.segment === id,
      );
      const f = rows[0];
      check(
        rows.length === 8 &&
          rows.every(
            (r) =>
              r.state_sha === f.state_sha &&
              r.counts_sha === f.counts_sha &&
              r.transforms_sha === f.transforms_sha,
          ),
        "Mismatched workload",
      );
      const warm = rows.filter((r) => r.pass === "warm");
      const a = warm.find((r) => r.mode === "A"),
        b = warm.find((r) => r.mode === "B");
      check(
        warm.every(
          (r) =>
            r.geometry_post === a.geometry_post &&
            r.textures_post === (r.mode === "A" ? a : b).textures_post,
        ),
        "Warm resources changed",
      );
      workload.push([
        profileName(profile),
        id,
        comma(f.calls_peak),
        comma(f.triangles_peak),
        a.geometry_post,
        a.textures_post,
        b.textures_post,
      ]);
    }
  const resA = frames.filter((r) => r.mode === "A");
  const extra = resA.every((r) => {
    const b = frames.find(
      (x) =>
        x.mode === "B" &&
        r.scope === x.scope &&
        r.profile === x.profile &&
        r.segment === x.segment &&
        r.pass === x.pass,
    );
    return b && r.textures_post + 1 === b.textures_post && r.geometry_post === b.geometry_post;
  });
  const clean = devices.every(
    (d) => !d.released_geometries_remaining && !d.released_textures_remaining,
  );
  const garmentRows = [];
  const features = [
    ["Knit cap", ["knit crown"]],
    ["Folded cuff", ["folded cuff"]],
    ["Muzzle", ["cheek 0", "cheek 1"]],
    ["Scarf", ["scarf"]],
    ["Coat", ["coat shell"]],
    ["Boots", ["boot"]],
  ];
  for (const [label, pieces] of features) {
    const hits = data.garment.filter(
      (p) =>
        p.scope === "signed" &&
        p.profile === "desktop" &&
        p.shot === "light" &&
        pieces.includes(p.piece),
    );
    const n = hits.reduce((v, p) => v + p.n, 0);
    check(n > 0, "Missing sample " + label);
    const mean = (k) => (hits.reduce((v, p) => v + p.n * p[k], 0) / n).toFixed(1);
    garmentRows.push([label, comma(n), mean("A_mean"), mean("B_mean")]);
  }
  const time = timingComparison(timings);
  const byteRow = (totals) => [totals.raw, totals.encoded, totals.transfer].map(comma).join(" | ");
  const capGap = (column) => {
    const part = (piece) =>
      data.garment.find(
        (p) =>
          p.scope === "signed" &&
          p.profile === "desktop" &&
          p.shot === "light" &&
          p.piece === piece,
      )[column];
    return Math.round(part("folded cuff") - part("knit crown"));
  };
  const replacement = {
    GAP_A: capGap("A_mean"),
    GAP_B: capGap("B_mean"),
    TIME_COMPARISONS: time.pairs,
    TIME_A: time.lowerA,
    TIME_B: time.lowerB,
    TIME_TIE: time.tied,
    OVERLAP: time.overlap,
    ART_PAYLOAD: byteRow(overview.transfer),
    TOTAL_PAYLOAD: byteRow(overview.devicePage),
    ARRIVAL: pair("arrival", "pip"),
    LIGHT: pair("light", "outline"),
    CROWN: pair("crown", "turf"),
    WALL: pair("wall", "outline"),
    JUMP: consecutive("air", "land"),
    DECK: consecutive("deck", "slide"),
    TABLET: [tablet.A_p95 - tablet.A_p05, tablet.B_p95 - tablet.B_p05].join(" | "),
    PIP_DETAIL: table(["Pip in daylight", "Interior pixels", "Toon A", "Matte B"], garmentRows),
    PIP_MATCH: (Math.floor(10000 * Math.min(...data.sampling.map((s) => s.ratio))) / 100).toFixed(
      2,
    ),
    STONE_A: shot.stone_A.toFixed(1),
    STONE_B: shot.stone_B.toFixed(1),
    PIXELS: comma(overview.all.pixels),
    BACKGROUND: comma(overview.all.black_mask_pixels),
    OUTSIDE: comma(overview.all.changed_black_mask),
    BROWSER: index.browser,
    INTERVALS: comma(counters.frames),
    SEGMENTS: overview.overall.segments,
    TRAVERSALS: overview.overall.traversals,
    CONTEXTS: counters.contexts,
    TIMES_SIGNED: tableOfTimes("signed"),
    TIMES_FIT: tableOfTimes("fit"),
    ASSETS: table(
      ["Role", "Raw B", "Encoded B", "Transferred B", "Decode ms", "Upload + sync ms"],
      assetRows,
    ),
    WORKLOAD: table(
      [
        "Profile",
        "Window",
        "Calls",
        "Triangles",
        "Warm geometries",
        "Warm textures A",
        "Warm textures B",
      ],
      workload,
      2,
    ),
    RESOURCE_NOTE:
      (extra
        ? "Matte retained one additional texture at every observed window end. Three.js r187 provides a 16 × 16 half-float lookup texture for physically based shading, consistent with the observed difference. "
        : "See the resource counts by window. ") +
      (clean
        ? "Every context returned to zero tracked geometries and textures before forced context loss. "
        : "Inspect remaining resources. ") +
      "These are WebGL object counts. They do not measure resident GPU bytes. " +
      comma(counters.gpu) +
      " intervals have usable software timer readings.",
    WARM_NOTE:
      counters.warmNetwork === 0 && assets.every((a) => a.warm_transfer_bytes === 0)
        ? "The browser reported zero transfer bytes on all " +
          counters.warmAssets +
          " warm asset requests."
        : "Warm requests used " + comma(counters.warmNetwork) + " reported transfer bytes.",
  };
  let content = readFileSync(join(base, "results.in.md"), "utf8");
  for (const [key, text] of Object.entries(replacement))
    content = content.replaceAll("%%" + key + "%%", String(text));
  check(!content.includes("%%"), "Report template incomplete");
  writeFileSync(join(root, "Results.md"), content);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] || join(base, "../.."));
  writeReport(root, processData(root));
}
