// Package-level checks run without a browser, network, Git, or game dependencies.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkedInput, hash } from "../../stage7-arrival/checks.mjs";
import { verify } from "../verify.mjs";
import { sizes } from "../routes.mjs";

const read = (root, n) => JSON.parse(readFileSync(join(root, n), "utf8"));
export function checksums(root) {
  const entries = readFileSync(join(root, "SHA256SUMS"), "utf8").trimEnd().split(/\r?\n/);
  const seen = new Set();
  for (const s of entries) {
    const match = /^([a-f0-9]{64}) {2}(?:\.\/)?([A-Za-z0-9][A-Za-z0-9_./-]*)$/.exec(s);
    assert.ok(match && !match[2].includes(".."), "Unexpected checksums entry");
    const [, sha, n] = match;
    assert.ok(!seen.has(n), "Duplicate checksum for " + n);
    seen.add(n);
    checkedInput(root, n, sha);
  }
  for (const required of [
    "manifest.json",
    "Review.html",
    "Meadow-Routes.pdf",
    "Motion.mp4",
    "motion.json",
    "Findings.md",
    "reports/verification.json",
  ])
    assert.ok(seen.has(required), "Missing checksum for " + required);
  return seen.size;
}
export function panels(ledger, sources) {
  let duration = 0;
  const used = new Set();
  for (const [index, f] of ledger.frames.entries()) {
    assert.ok(Number.isInteger(f.frames60) && f.frames60 > 0);
    const first = f.panels[0].route;
    const id = (route, variant) => route + "/" + variant;
    const expected =
      first === "coins"
        ? ["original", "short", "rim"].map((v) => id("coins", v))
        : first === "miss"
          ? ["miss/native", "miss/held"]
          : first === "timber"
            ? f.tick < 585
              ? ["timber/held"]
              : ["timber/held", "miss/held"]
            : [id(first, "trees"), id(first, "held")];
    assert.deepEqual(
      f.panels.map((p) => id(p.route, p.variant)),
      expected,
      "Unpaired film panels at " + index,
    );
    for (const p of f.panels) {
      const key = [p.route, p.tick, p.variant].join("/");
      const source = sources.get(key);
      assert.ok(source, "Unknown film source " + key);
      assert.equal(p.tick, f.tick, "Unmatched comparison tick");
      assert.equal(p.sha, source.sha, "Film panel digest at " + index);
      assert.ok(!used.has(key), "Repeated panel " + key);
      used.add(key);
    }
    duration += f.frames60;
  }
  for (const [key, source] of sources)
    if (source.motion) assert.ok(used.has(key), "Missing motion sample " + key);
  assert.equal(Number(ledger.media.nb_frames), duration);
  assert.ok(Math.abs(Number(ledger.media.duration) - duration / 60) < 0.00001);
  return { cuts: ledger.frames.length, panels: used.size, frames: duration };
}
export function notes(runs) {
  for (const [profile, all] of Object.entries(runs)) {
    const { timber, miss, coins } = all;
    const shot = (r, t) => r.frames.find((f) => f.tick === t && f.key);
    assert.deepEqual(
      timber.contactSeries[0],
      miss.contactSeries[0],
      "Branches changed before takeoff",
    );
    for (const [route, lo, hi] of [
      [timber, 591, 600],
      [miss, 596, 612],
    ]) {
      const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      for (const v of ["native", "held"])
        assert.deepEqual(
          route.contactSeries.filter((f) => f[v].outsideHud === 0).map((f) => f.tick),
          ticks,
        );
    }
    const contact = shot(timber, 604),
      short = shot(miss, 613);
    const target = profile === "portrait" ? 53 : 60;
    assert.deepEqual(
      [contact.native.patch.visible, contact.views.held.patch.visible],
      [target + 2, target],
    );
    assert.deepEqual(
      [contact.native.patch.blocked.Pip, contact.views.held.patch.blocked.Pip],
      [11, 13],
    );
    assert.deepEqual(
      [short.native.disc.outsideHud, short.views.held.disc.outsideHud],
      {
        desktop: [5659, 784],
        portrait: [5240, 848],
        landscape: [1322, 185],
      }[profile],
    );
    assert.deepEqual(
      miss.frames.filter((f) => f.key && !f.views.held.hero.inside).map((f) => f.tick),
      [612, 613],
    );
    assert.equal(
      coins.perTick.slice(0, 44).filter((f) => f.original.clear < f.short.clear).length,
      40,
    );
    const last = shot(coins, 318).views.short.pickup;
    assert.deepEqual([last.hits, last.clear, last.body + last.pom], [485, 2, 483]);
    for (const v of Object.values(shot(coins, 305).views)) {
      assert.deepEqual([v.nextCoin.hits, v.nextCoin.ring], [478, 237]);
    }
    const bases = all.west.bases;
    assert.deepEqual(
      bases.map((b) => Number((b.edge - b.east).toFixed(3))),
      [1.325, 1.146, -0.112],
    );
    assert.equal((bases[2].edge - bases[2].west).toFixed(3), "0.112");
  }
}
export function audit(root) {
  const files = checksums(root);
  const { m, runs, result } = verify(root);
  const arrivals = JSON.parse(
    checkedInput(root, "inputs/Arrival/manifest.json", m.previousManifest),
  );
  const guide = JSON.parse(checkedInput(root, "inputs/Direction/Sources.json", m.guide.sha256));
  assert.deepEqual(guide.counts, m.guide.counts);
  assert.equal(Object.keys(guide.files).length, 539);
  for (const [name, h] of Object.entries(m.fontHashes)) {
    checkedInput(root, "fonts/" + name, h);
    checkedInput(root, "inputs/Materials/Device/assets/" + name, h);
  }
  const sources = new Map();
  let originals = 0;
  for (const [profile, sessions] of Object.entries(runs)) {
    const before = arrivals.runs.find((r) => r.label === profile);
    for (const run of Object.values(sessions)) {
      assert.deepEqual(run.anchors, before.anchors);
      for (const [key, val] of Object.entries(run.settings))
        assert.deepEqual(val, before.profile[key]);
      const route = run.route;
      for (const row of run.frames) {
        if (route === "coins" && [275, 305].includes(row.tick)) {
          const { A, graybox } = before.frames.find((f) => f.tick === row.tick).variants;
          const current = row.views.original;
          assert.equal(row.restoredNativeHash, arrivals.outputs[graybox.file]);
          assert.equal(m.outputs[current.file], arrivals.outputs[A.file]);
          assert.equal(m.outputs[current.hud], arrivals.outputs[A.hudFile]);
        }
        if (profile !== (route === "coins" ? "portrait" : "landscape")) continue;
        const items = { ...row.views, ...(row.native ? { native: row.native } : {}) };
        for (const [variant, v] of Object.entries(items)) {
          const motion = !!v.motionHash;
          const sha = motion ? v.motionHash : m.outputs[v.hud];
          if (motion) {
            const file = "motion/" + row.film.scene + "-" + variant + "/" + row.film.index + ".png";
            const buf = checkedInput(root, file, sha);
            assert.equal(buf.toString("hex", 0, 8), "89504e470d0a1a0a");
            assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], sizes[profile]);
            originals++;
          }
          sources.set([route, row.tick, variant].join("/"), { sha, motion });
        }
      }
    }
  }
  notes(runs);
  assert.equal(originals, result.motion);
  const geom = readdirSync(join(root, "checks/geometry")).filter((n) => n.endsWith(".png"));
  assert.equal(geom.length, 92);
  const proof = panels(read(root, "motion.json"), sources);
  assert.deepEqual(proof, { cuts: 270, panels: 540, frames: 2503 });
  const doc = readFileSync(join(root, "Review.html"), "utf8");
  const start = doc.indexOf('<script id="records"');
  assert.ok(start > 0);
  const record = JSON.parse(
    doc.slice(doc.indexOf(">", start) + 1, doc.indexOf("</script>", start)),
  );
  assert.equal(record.movieMeta.sha, hash(readFileSync(join(root, "Motion.mp4"))));
  assert.deepEqual(
    record.registry,
    Object.fromEntries(Object.entries(m.outputs).filter(([k]) => k.startsWith("frames/"))),
  );
  return { checksums: files, ...result, geometryImages: geom.length, film: proof };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.ok(process.argv[2], "audit.mjs EXTRACTED_FOLDER");
  console.log(JSON.stringify(audit(resolve(process.argv[2])), null, 2));
}
