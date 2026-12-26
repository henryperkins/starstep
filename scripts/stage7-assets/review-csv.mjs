import { writeReview } from "./art-sources.mjs";
// Read the two exported worksheets. No formula, summary, test result or proposed
// choice can grant an approval. Only the four explicit review columns are inputs.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { parseCsvRows } from "./csv.mjs";
import { loadInventoryInputs, reconcile } from "./inventory.mjs";
import { sameSet } from "./coverage.mjs";

const labels = {
  author: "Author",
  shared_binding: "Reuse",
  procedural: "Procedural",
  defer_or_remove: "Defer / remove",
};
const common = { Defer: "defer", Remove: "remove" };
const assetChoices = {
  ...common,
  Author: "author",
  Reuse: "shared_binding",
  Procedural: "procedural",
};
const gapChoices = { ...common, Bind: "bind", "Change scope": "scope_change" };

function readSheet(text, gap, m3) {
  const rows = parseCsvRows(text.replace(/^\ufeff/, ""));
  const pair = gap ? ["Gap", "Need"] : ["Asset ID", "Proposal"];
  const columns = [...pair, "Decision", "Reviewer", "Date", "Decision note"];
  const start = rows.findIndex((row) => columns.every((col, i) => row[i] === col));
  if (start < 0) throw Error("Missing review columns. Expected " + columns.join(", "));
  const data = rows.slice(start + 1);
  const footer = gap ? data.findIndex((row) => row[0] === "M3 orders") : -1;
  if (footer !== -1) {
    const extra = data.splice(footer);
    const held = extra.filter((row) => row[0] === "M3");
    if (
      !sameSet(
        held.map((row) => row[1]),
        m3.map((r) => r.id),
      ) ||
      held.some((row) => row[6] !== "Deferred") ||
      extra.some(
        (row) => !["M3 orders", "Scope", "M3"].includes(row[0]) && !row[0].startsWith("Sources "),
      )
    )
      throw Error("M3 footer changed. Leave the six orders deferred.");
  }
  const map = new Map();
  for (const row of data) {
    if (row.length < 6 || !row[0] || map.has(row[0]))
      throw Error("Missing fields or duplicate ID near " + row[0]);
    map.set(
      row[0],
      row.slice(1, 6).map((c) => c.trim()),
    );
  }
  return map;
}

function decide(id, row, baseline, choices, current) {
  if (!row || row[0] !== baseline) throw Error(id + " missing or baseline proposal changed");
  const [, decision, reviewer, date, note] = row;
  const pending = decision === "Pending" || decision === "Revise";
  if (!pending && !Object.hasOwn(choices, decision)) throw Error(id + " has an unknown decision");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error(id + " needs YYYY-MM-DD");
  const next = {
    status: pending ? (decision === "Revise" ? "revise" : "pending_review") : "approved",
    disposition: pending ? null : choices[decision],
    by: reviewer || null,
    at: date || null,
    note: note || null,
  };
  if (current.status === "approved" && !isDeepStrictEqual(next, current))
    throw Error("Preserve the existing disposition for " + id + ". Review a revision separately.");
  return next;
}

export function reviewCandidate(inputs, assetsCsv, gapsCsv) {
  const review = structuredClone(inputs.review);
  const assets = readSheet(assetsCsv, false, review.m3),
    gaps = readSheet(gapsCsv, true, review.m3);
  if (assets.size !== review.shared.length || gaps.size !== review.gaps.length)
    throw Error("Supply exactly 57 shared decisions and five gap records, including pending rows");
  for (const row of review.shared)
    row.approval = decide(
      row.id,
      assets.get(row.id),
      labels[row.proposal],
      assetChoices,
      row.approval,
    );
  for (const row of review.gaps)
    row.approval = decide(
      row.handle,
      gaps.get(row.handle),
      inputs.gaps.find((g) => g.handle === row.handle)?.name,
      gapChoices,
      row.approval,
    );
  const checked = reconcile({ ...inputs, review });
  if (!checked.ok)
    throw Error(checked.findings.map((f) => f.location + " — " + f.message).join("\n"));
  return { review, summary: checked.summary };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({
      options: Object.fromEntries(
        ["assets", "gaps", "out", "root", "review"].map((key) => [key, { type: "string" }]),
      ),
    });
    if (!values.assets || !values.gaps)
      throw Error("Supply --assets Assets.csv --gaps Gaps.csv [--out candidate.json]");
    const inputs = loadInventoryInputs({ root: values.root, reviewPath: values.review });
    const { review, summary } = reviewCandidate(
      inputs,
      readFileSync(values.assets, "utf8"),
      readFileSync(values.gaps, "utf8"),
    );
    if (values.out)
      writeFileSync(values.out, JSON.stringify(writeReview(review), null, 2) + "\n", { flag: "wx" });
    console.log(
      JSON.stringify(
        { ok: true, written: !!values.out, candidate: values.out ?? null, summary },
        null,
        2,
      ),
    );
  } catch (error) {
    console.error(JSON.stringify({ ok: false, written: false, error: error.message }));
    process.exitCode = 1;
  }
}
