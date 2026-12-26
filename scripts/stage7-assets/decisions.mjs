import { readFileSync } from "node:fs";
import { signed, approvalDate, filled, repositoryFile, digest } from "./manifest.mjs";
import { object, integer } from "./binary.mjs";
export const sealStates = ["nothing earned", "pending", "durable", "denied save"];

const options = ["author", "shared_binding", "procedural", "defer", "remove"];
export const isHold = (decision) => ["defer", "remove"].includes(decision);

export function approval(row, report, gap = false) {
  let complete = true;
  const assert = (ok, ...details) => {
    if (!ok) complete = false;
    report(ok, ...details);
  };
  const a = row.approval,
    id = row.id ?? row.handle;
  const valid = object(a) && ["pending_review", "approved", "revise"].includes(a.status);
  assert(valid, "approval", id, "Missing approval state");
  if (!valid) return false;
  const approved = a.status === "approved";
  if (approved) {
    assert(
      filled(a.by) &&
        approvalDate(a.at) &&
        (gap
          ? ["bind", "scope_change", "defer", "remove"].includes(a.disposition)
          : options.includes(a.disposition)),
      "approval",
      id,
      "An owner decision needs a named reviewer, date and explicit disposition",
    );
    if (id === "hero.pip")
      assert(
        a.disposition === "author",
        "approval",
        id,
        "Only authored production Pip can fulfill this row",
      );
    if (
      isHold(a.disposition) ||
      a.disposition === "scope_change" ||
      (!gap && a.disposition !== row.proposal)
    ) {
      assert(filled(a.note), "approval", id, "Explain the scope or disposition decision");
    }
  } else {
    assert(
      a.disposition === null && !a.by && !a.at,
      "approval",
      id,
      "A pending row cannot carry approval data",
    );
    if (a.status === "revise") assert(filled(a.note), "approval", id, "Record what must change");
  }
  return approved && complete;
}

function checkFile(root, path, hash, assert, id) {
  let bytes;
  try {
    bytes = readFileSync(repositoryFile(root, path));
  } catch {
    assert(false, "evidence", id, "Missing or unsafe evidence path " + path);
    return null;
  }
  assert(
    bytes.length > 0 && digest(bytes) === hash,
    "evidence",
    id,
    "Missing content or incorrect SHA-256 at " + path,
  );
  return bytes;
}

export function inspectEvidence(root, row, assert) {
  const { id, approval: a, evidence: e } = row,
    verify = (c, why) => assert(c, "evidence", id, why);
  const valid = object(e) && ["pending", "failed", "passed"].includes(e.validation_status);
  verify(valid, "Expected a validation status");
  if (!valid) return false;
  const accepted = e.validation_status === "passed";
  if (e.accepted_geometry_sha !== null)
    verify(e.accepted_geometry_sha === signed, "Proof uses another geometry revision");
  if (e.raw_bytes !== null)
    verify(integer(e.raw_bytes) && e.raw_bytes > 0, "Expected a positive raw size");
  if (e.network_transfer_bytes !== null)
    verify(
      integer(e.network_transfer_bytes) && e.network_transfer_bytes > 0,
      "Measure a cold transfer for the referenced resource or leave it unknown",
    );
  for (const key of ["material_slots", "triangle_count"])
    if (e[key] !== null) verify(integer(e[key]), "Invalid " + key);
  for (const k of ["source", "runtime"]) {
    const path = e[k + "_path"],
      hash = e[k + "_sha256"];
    if (accepted || path !== null || hash !== null) {
      const bytes = checkFile(root, path, hash, assert, id);
      if (k === "runtime" && bytes)
        verify(e.raw_bytes === bytes.length, "Raw size differs from runtime file");
    }
  }
  if (e.network_transfer_bytes !== null || e.transfer_record) {
    const record = checkFile(root, e.transfer_record?.path, e.transfer_record?.sha256, assert, id);
    let net;
    try {
      net = JSON.parse(record);
    } catch {
      /* Evidence check below. */
    }
    verify(
      net &&
        net.path === e.runtime_path &&
        net.sha256 === e.runtime_sha256 &&
        net.network_transfer_bytes === e.network_transfer_bytes,
      "Network report does not match the runtime hash and measured bytes",
    );
  }
  if (e.rights_record) checkFile(root, e.rights_record.path, e.rights_record.sha256, assert, id);
  const captures = Array.isArray(e.capture_refs) ? e.capture_refs : [];
  const seals = new Map();
  assert(Array.isArray(e.capture_refs), "proof", id, "Expected a capture list");
  for (const ref of captures) {
    if (
      !object(ref) ||
      !row.art_shots.includes(ref.shot) ||
      ref.geometryRevision !== signed ||
      !e.runtime_sha256 ||
      ref.runtimeSha256 !== e.runtime_sha256
    ) {
      assert(
        false,
        "proof",
        id,
        "Use the required ART shot, exact runtime hash and signed revision",
      );
    } else {
      checkFile(root, ref.path, ref.sha256, assert, id);
      if (ref.shot === "ART/SK-V05") {
        assert(
          sealStates.includes(ref.state) &&
            (!seals.has(ref.sha256) || seals.get(ref.sha256) === ref.state),
          "proof",
          id,
          "Identify the seal state and use a distinct capture for each state",
        );
        seals.set(ref.sha256, ref.state);
      }
    }
  }
  if (accepted) {
    verify(
      a?.status === "approved" && !isHold(a?.disposition),
      "Reviewed evidence requires an approved active row",
    );
    verify(
      [e.license, e.provenance, e.credit].every(filled) && e.rights_record,
      "Provide rights with provenance, credit and a local record",
    );
    verify(
      e.network_transfer_bytes > 0 && e.raw_bytes > 0 && e.accepted_geometry_sha === signed,
      "Incomplete byte or geometry evidence",
    );
    verify(
      row.art_shots.every((s) => captures.some((c) => c?.shot === s)),
      "Missing required ART coverage",
    );
    if (row.art_shots.includes("ART/SK-V05")) {
      const states = new Set(seals.values());
      assert(
        sealStates.every((state) => states.has(state)),
        "proof",
        id,
        "Missing one or more of the four ART/SK-V05 return states",
      );
    }
    if (a?.disposition === "shared_binding")
      verify(row.targets.includes(e.actual_binding), "Shared evidence must name its source");
    if (id === "hero.pip")
      verify(
        e.runtime_path === row.proposed_runtime_path &&
          e.raw_bytes <= 350000 &&
          e.network_transfer_bytes <= 350000 &&
          e.triangle_count > 0 &&
          e.triangle_count <= 12000 &&
          e.material_slots > 0 &&
          e.material_slots <= 3 &&
          e.actual_binding !== "fallback",
        "Check the production hero independently",
      );
  }
  return accepted;
}

export function checkDependencies(entries, gaps, external, assert) {
  const rows = new Map(entries.map((e) => [e.id, e]));
  const seen = new Set(),
    visiting = new Set();
  function walk(id) {
    if (visiting.has(id)) {
      assert(false, "cycle", id, "Circular reuse graph");
      return;
    }
    const row = rows.get(id);
    if (!row || seen.has(id)) return;
    visiting.add(id);
    for (const t of row.targets) walk(t);
    visiting.delete(id);
    seen.add(id);
  }
  for (const source of [...entries, ...gaps]) {
    const id = source.id ?? source.handle;
    const required =
      source.handle ||
      source.proposal === "shared_binding" ||
      source.approval?.disposition === "shared_binding";
    const targets = source.targets;
    assert(
      (!required || targets.length) &&
        new Set(targets).size === targets.length &&
        filled(source.component),
      "binding",
      id,
      "Name each binding and give a distinct source",
    );
    for (const target of targets) {
      const t = rows.get(target);
      const disposition = t?.approval?.disposition ?? t?.proposal;
      const available = t && disposition !== "defer_or_remove" && !isHold(disposition);
      assert(
        available || Object.hasOwn(external, target),
        "binding",
        id,
        "Unknown or held reuse target " + target,
      );
      if (source.evidence?.validation_status === "passed" && t)
        assert(
          t.evidence.validation_status === "passed",
          "binding",
          id,
          "Source evidence is still outstanding for " + target,
        );
    }
    walk(id);
  }
}
