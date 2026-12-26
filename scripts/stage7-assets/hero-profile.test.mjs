import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkedProduction, observePip, resolveHero } from "./hero-profile.mjs";
import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";

test("a failed or superseded request cannot provide the active hero digest", async () => {
  const hero = { model: "production", url: "/assets/hero/pip.glb" };
  const location = new URL("http://localhost/");
  const url = new URL(hero.url, location).href;
  const replies = [];
  const window = { fetch: () => replies.shift() };
  runInNewContext("(" + observePip + ")(hero)", { window, location, hero, URL, crypto });
  const reply = body => ({ ok: true, url, clone: () => new Response(body) });
  const hash = text => createHash("sha256").update(text).digest("hex");
  replies.push(reply("first"));
  await window.fetch(url);
  assert.equal(window.__pipProof.observed, hash("first"));
  replies.push(Promise.reject(Error("offline")));
  await assert.rejects(window.fetch(url), /offline/);
  assert.equal(window.__pipProof.observed, null);
  const slow = Promise.withResolvers();
  replies.push(slow.promise, reply("new"));
  const old = window.fetch({ url });
  await window.fetch(url);
  slow.resolve(reply("old"));
  await old;
  assert.equal(window.__pipProof.observed, hash("new"));
  for (const fault of [{ ok: false }, { redirected: true }, { url: url + ".bad" }]) {
    replies.push({ ...reply("fault"), ...fault });
    await window.fetch(url);
    assert.equal(window.__pipProof.observed, null);
  }
});

test("a preparation pass, unreviewed receipt or missing model never satisfies production", t => {
  assert.throws(() => resolveHero("study"), /unknown/i);
  assert.throws(() => resolveHero("other"), /unknown/i);
  const root = mkdtempSync(join(tmpdir(), "starstep-missing-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const data = "docs/preproduction/pip-v0.3/data";
  cpSync(join(import.meta.dirname, "../..", data), join(root, data), { recursive: true });
  assert.throws(() => resolveHero("m3-production", root), /required/);
});

// Test only the acceptance predicate. The real GLB, live inventory and
// receipt must still be inspected by the candidate command.
test("only a measured production import with matching bytes qualifies", () => {
  const sha256 = "7".repeat(64);
  const report = {
    ok: true, mode: "production_preflight", productionCertified: false,
    stage7: { ok: true }, findings: [], manifest: { ok: true, runtimeSha256: sha256 },
    glbInspection: { status: "measured", ok: true, path: "public/assets/hero/pip.glb",
      sha256, standards: { status: "passed" } },
  };
  assert.deepEqual(checkedProduction(report), { model: "production", sha256, url: "/assets/hero/pip.glb" });
  for (const change of [
    r => r.mode = "preparation", r => r.productionCertified = true, r => r.ok = false,
    r => r.glbInspection.status = "missing", r => r.glbInspection.standards.status = "unavailable",
    r => r.manifest.ok = false, r => r.manifest.runtimeSha256 = "9".repeat(64),
    r => r.glbInspection.path = "other.glb", r => r.findings.push({ code: "specimen" }),
    r => r.stage7.ok = false,
  ]) {
    const altered = structuredClone(report);
    change(altered);
    assert.throws(() => checkedProduction(altered));
  }
});
