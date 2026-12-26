// Unit tests of decision logic only. Bind test orders to a synthetic file so
// the tests can exercise positive and negative cases during a pending art review.
// No checkout file receives a new approval or a replacement digest.
import { createHash } from "node:crypto";
import { loadInventoryInputs } from "./catalog.mjs";

export function orderFixture() {
  const data = loadInventoryInputs();
  const path = "fixture-only/illustration.ts";
  const sha256 = createHash("sha256").update("fixture only").digest("hex");
  data.provenance = data.provenance.filter(x => x.path.startsWith("docs/") || x.path === "package-lock.json");
  data.provenance.push({ path, sha256, verified: true });
  for (const entry of data.review.shared) entry.implementation = [path];
  for (const source of Object.values(data.review.external)) source.files = ["package-lock.json", path];
  return data;
}
