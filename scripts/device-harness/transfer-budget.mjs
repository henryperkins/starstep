import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { artLimits } from "../art-contract.mjs";

function transferBudget(name, bytes, limit) {
  assert.ok(Number.isSafeInteger(bytes) && bytes > 0, "Expected a measured compressed " + name + " transfer");
  assert.ok(bytes <= limit, `Compressed ${name} used ${bytes} bytes, above the ${limit}-byte limit`);
  return { bytes, limit, remaining: limit - bytes };
}

export const startupTransferBudget = bytes => transferBudget("startup", bytes, artLimits.startup);
export const courseTransferBudget = bytes => transferBudget("course", bytes, artLimits.course);

// The loopback proxy sees dedicated workers too. Count real compressed bytes
// including HTTP/1.1 headers and framing on each serial response, even on reuse.
export function observeLocalResponse(rows, path, response) {
  const row = { path, at: performance.timeOrigin + performance.now() };
  rows.push(row);
  const socket = response.req.socket;
  const start = socket.bytesWritten;
  response.once("finish", () => {
    row.status = response.statusCode;
    row.wireBytes = socket.bytesWritten - start;
  });
}

export function openingTransfers(local, requests) {
  assert.ok(local.length, "Missing opening proxy traffic");
  // Page observations of local responses overlap the proxy. Only add traffic
  // outside the proxy. Never deduplicate actual downloads by URL or digest.
  return totalTransfers([...local, ...requests.filter(row => row.thirdParty)]);
}

function totalTransfers(rows) {
  for (const row of rows) {
    assert.ok(row.status >= 200 && row.status < 400, "Incomplete or failed request " + row.path);
    assert.ok(Number.isSafeInteger(row.wireBytes) && row.wireBytes >= 0, "Pending request " + row.path);
  }
  const bytes = rows.reduce((sum, row) => sum + row.wireBytes, 0);
  return { rows, bytes };
}

// Both clocks are on the same loopback host. Count by start time even when
// the response finishes later. Page timings alone can omit a worker response.
export function courseTransfers(local, { fromMs, untilMs, external, to }, firstVisit) {
  assert.ok(Number.isFinite(fromMs) && Number.isFinite(untilMs) && untilMs > fromMs, "Invalid doorway interval");
  const responses = local.filter(r => r.at >= fromMs && r.at < untilMs);
  const result = totalTransfers([...responses, ...external]);
  if (firstVisit || result.bytes) result.budget = courseTransferBudget(result.bytes);
  return { to, ...result };
}

// Begin after the first illustrated playable frame. Keep the original title,
// first-play and art-ready timestamps independent of the settling interval.
export async function settledOpening(local, requests) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const count = local.length + requests.size;
    await delay(500);
    const page = [...requests.values()];
    if (count === local.length + requests.size &&
        [...local, ...page].every(row => row.wireBytes != null)) {
      return openingTransfers(local, page);
    }
  }
  throw Error("Opening transfers did not settle. Full startup budget is unverified.");
}
