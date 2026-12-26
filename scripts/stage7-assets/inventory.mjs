import { sharedStage, skyGap } from "./art-sources.mjs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { filled, signed } from "./manifest.mjs";
import { loadInventoryInputs, pins, repo } from "./catalog.mjs";
import { approval, checkDependencies, inspectEvidence, isHold } from "./decisions.mjs";
import { allocations, compareSources, keyed, placement, proofMatrix, total } from "./coverage.mjs";
export { loadInventoryInputs };

const groups = { author: 20, shared_binding: 16, procedural: 14, defer_or_remove: 7 };
const count = (rows, predicate) => rows.filter(predicate).length;

function build(input, gate, assert) {
  const { review, provenance, referenceAudit } = input;
  const { variances, m3 } = compareSources(input, assert);
  const { unsafeTreeOffsets, ...locations } = placement(input, assert);
  const proof = proofMatrix(input.contract),
    byShot = keyed(proof);
  const allocationsByGroup = allocations(input.budgets, assert),
    plan = keyed(allocationsByGroup, "group");
  const surfaces = keyed(locations.surfaces);
  const files = new Map(provenance.filter((x) => x.verified).map((x) => [x.path, x.sha256]));
  const artGroups = new Set(proof.map((p) => p.group)).size;
  assert(
    artGroups === 22 &&
      byShot.size === 23 &&
      byShot.has("ART/SK-V07a") &&
      byShot.has("ART/SK-V07b"),
    "proof",
    "contract",
    "Expected 22 ART groups with separate wall and long-jump subcases",
  );
  const source = keyed(input.entries),
    gapData = keyed(input.gaps, "handle");
  const implementations = (paths, id) =>
    assert(
      Array.isArray(paths) && paths.length && paths.every((path) => files.has(path)),
      "implementation",
      id,
      "Name a verified source file for the current behavior",
    );
  for (const [key, v] of Object.entries(review.external)) {
    implementations(v.files, key);
    assert(filled(v.basis), "binding", key, "Missing external binding description");
  }
  const entries = [];
  for (const row of review.shared) {
    const { id, proposal, charge } = row,
      e = source.get(id);
    if (!e || e.stage !== sharedStage) continue;
    for (const key of Object.keys(row)) {
      if (Object.hasOwn(e, key) && !["id", "ownership", "approval", "evidence"].includes(key))
        assert(
          false,
          "drift",
          id,
          "Archived field cannot be replaced by the review overlay: " + key,
        );
    }
    assert(
      row.ownership === e.ownership &&
        proposal === e.proposed_disposition &&
        filled(row.discipline),
      "drift",
      id,
      "Ownership or baseline proposal changed",
    );
    assert(
      filled(row.review) &&
        Object.hasOwn(review.policies, row.policy) &&
        Array.isArray(row.supports) &&
        row.supports.every((k) => surfaces.has(k)),
      "placement",
      id,
      "Unspecified placement, policy or support",
    );
    if (["solid", "inset"].includes(row.policy))
      assert(row.supports.length > 0, "placement", id, "Missing solid reference");
    if (proposal === "author")
      assert(
        filled(e.proposed_source_path) && filled(e.proposed_runtime_path),
        "paths",
        id,
        "Missing source or runtime proposal",
      );
    if (proposal === "defer_or_remove")
      assert(
        row.policy === "absent" && charge === "hold",
        "scope",
        id,
        "A proposed deferral has no new placement or budget",
      );
    implementations(row.implementation, id);
    assert(
      plan.has(e.budget_group) &&
        (plan.has(charge) || ["startup_review", "reuse", "hold"].includes(charge)),
      "budget",
      id,
      "Unknown budget group or allocation route",
    );
    const approved = approval(row, assert);
    if (gate && !approved) assert(false, "unapproved", id, "Owner disposition outstanding");
    for (const shot of e.art_shots) {
      assert(byShot.has(shot), "proof", id, "Unknown ART reference " + shot);
      byShot.get(shot)?.ids.push(id);
    }
    const result = {
      ...e,
      ...row,
      production_status: "not_certified",
      colliderPolicy: review.policies[row.policy],
      budget_group_kB: plan.get(e.budget_group)?.decimalKB ?? null,
      proposed_sources:
        id === input.pip.id
          ? input.pip.source_paths
          : e.proposed_source_path
            ? [e.proposed_source_path]
            : [],
      implementation_sources: row.implementation.map((path) => ({ path, sha256: files.get(path) })),
      underlyingStatus:
        proposal === "defer_or_remove"
          ? "hold_requested"
          : proposal === "author"
            ? "not_authored_yet"
            : proposal === "procedural"
              ? "review_signed_behavior"
              : "binding_proposed",
      evidence: {
        ...structuredClone(review.evidenceDefaults),
        ...row.evidence,
        approved_disposition: approved ? row.approval.disposition : null,
        approved_by: approved ? row.approval.by : null,
        approved_at: approved ? row.approval.at : null,
      },
    };
    inspectEvidence(input.root, result, assert);
    entries.push(result);
  }
  const gaps = [];
  for (const g of review.gaps) {
    const { handle } = g,
      archived = gapData.get(handle);
    if (!archived) continue;
    assert(
      filled(g.recommendation) && filled(g.risk) && g.proof.length > 0,
      "coverage",
      handle,
      "Missing gap action, risk or evidence plan",
    );
    const decided = approval(g, assert, true);
    if (gate && !decided) assert(false, "unresolved-gap", handle, "Owner gap decision outstanding");
    const proposal = {
      ...archived,
      originalProof: archived.proof,
      ...g,
      decisionRecorded: decided,
    };
    if (handle === skyGap) {
      const s = g.sky,
        encodedMaps = total(Object.values(s.encodedMapBytes)),
        encodedScenarioBytes = encodedMaps + s.localGzipBytes;
      const ceiling = plan.get("meadow.textures").decimalKB * 1000;
      assert(
        s.rasterSha256 === "5386d8d7ac6f6303536e478c608c4a036c71b48d0ed5b5a1b1157e5821f721f9" &&
          s.rawPngBytes === 357183 &&
          s.localGzipBytes === 268944 &&
          encodedMaps === 1081238,
        "budget",
        handle,
        "Check measured map sizes and painted sky assumptions",
      );
      proposal.sky = {
        ...s,
        encodedMaps,
        encodedScenarioBytes,
        ceiling,
        excess: encodedScenarioBytes - ceiling,
        signed: { fog: [28, 78], key: 2.35, hemisphere: 1.15, skyTextureRequest: false },
        alternative: input.profiles,
      };
    }
    for (const shot of g.proof) {
      assert(byShot.has(shot), "proof", handle, "Unknown ART reference " + shot);
      byShot.get(shot)?.gaps.push(handle);
    }
    gaps.push(proposal);
  }
  for (const p of proof)
    assert(p.ids.length > 0, "proof", p.id, "No reviewed ID for this ART shot");
  checkDependencies(entries, gaps, review.external, assert);
  const byId = keyed(entries);
  for (const row of entries) {
    row.dependencies = row.targets.map((t) => {
      const asset = byId.get(t);
      return asset
        ? {
            id: t,
            status: asset.underlyingStatus,
            source: asset.proposed_source_path,
            runtime: asset.proposed_runtime_path,
            component: asset.component,
          }
        : { id: t, status: "external_review", ...review.external[t] };
    });
  }
  const proposed = Object.fromEntries(
    Object.keys(groups).map((k) => [k, count(entries, (r) => r.proposal === k)]),
  );
  for (const [name, n] of Object.entries(groups))
    assert(proposed[name] === n, "scope", name, "Unexpected proposal count");
  const audio = count(entries, (r) => r.id.startsWith("audio."));
  assert(audio === 6, "scope", "audio", "Expected four sound and two ambience rows");
  const approved = count(entries, (r) => r.evidence.approved_disposition !== null);
  const summary = {
    order: input.order.length,
    shared: entries.length,
    m3: m3.length,
    gaps: gaps.length,
    audio,
    proposed,
    approved,
    pending: entries.length - approved,
    approvedHolds: count(entries, (r) => isHold(r.evidence.approved_disposition)),
    gapApprovals: count(gaps, (r) => r.decisionRecorded),
    measuredTransfers: count(entries, (r) => r.evidence?.network_transfer_bytes > 0),
    evidenceSubmitted: count(entries, (r) => r.evidence?.validation_status === "passed"),
    productionVerified: 0,
    readyForProduction: false,
    artGroups,
    artCases: proof.length,
    unsafeTreeOffsets,
    verifiedFiles: count(provenance, (x) => x.verified),
    referenceOnly: count(provenance, (x) => !x.verified && x.availability === "reference_only"),
  };
  return {
    schema: "starstep-stage7-inventory/v1",
    mode: gate ? "owner_decisions" : "preparation",
    geometryRevision: signed,
    artRevision: pins.art,
    summary,
    referenceAudit,
    variances,
    entries,
    m3,
    gaps,
    proof,
    allocations: allocationsByGroup,
    ...locations,
    external: review.external,
    localLicenseReference: input.externalLicense,
    provenance,
  };
}

export function reconcile(input, { gate = false } = {}) {
  const findings = [];
  const assert = (ok, code, location, message) => {
    if (!ok) findings.push({ severity: "error", code, location, message });
  };
  let report = {};
  try {
    report = build(input, gate, assert);
  } catch (err) {
    assert(false, "structure", "inventory", "Incomplete input. " + err.message);
  }
  return { ...report, ok: findings.length === 0, findings };
}

export function inventoryReport(opts = {}) {
  try {
    return reconcile(loadInventoryInputs(opts), opts);
  } catch (error) {
    return {
      ok: false,
      findings: [
        { severity: "error", code: "reference", location: "inventory", message: error.message },
      ],
    };
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      root: { type: "string" },
      review: { type: "string" },
      sources: { type: "string" },
      gate: { type: "boolean" },
      full: { type: "boolean" },
    },
  });
  const report = inventoryReport({
    root: resolve(values.root ?? repo),
    reviewPath: values.review,
    sourcesPath: values.sources,
    gate: values.gate,
  });
  const { ok, summary, referenceAudit, findings, variances } = report;
  console.log(
    JSON.stringify(
      values.full ? report : { ok, summary, referenceAudit, variances, findings },
      null,
      2,
    ),
  );
  process.exitCode = ok ? 0 : 1;
}
