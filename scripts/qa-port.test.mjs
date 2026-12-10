import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { assertPortFree, candidateMatches, QA_DEV_PORT, QA_ID_PATH, QA_PREVIEW_PORT, qaPort } from "./qa-port.mjs";

test("QA ports stay off the live preview", () => {
  assert.equal(qaPort("dev"), QA_DEV_PORT);
  assert.equal(qaPort("production"), QA_PREVIEW_PORT);
  assert.equal(QA_DEV_PORT, 8090);
  assert.equal(QA_PREVIEW_PORT, 8091);
  assert.notEqual(QA_DEV_PORT, 8080);
  assert.equal(QA_ID_PATH, "/__starstep-qa-id");
});

test("an unrelated server on a QA port is rejected", async () => {
  const server = createServer((_req, res) => {
    res.end("foreign preview");
  });
  await new Promise((resolve) => server.listen(QA_DEV_PORT, "127.0.0.1", resolve));
  try {
    await assert.rejects(() => assertPortFree(QA_DEV_PORT), /already occupied/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("a free port can be claimed and the identity must match exactly", async () => {
  await assertPortFree(QA_PREVIEW_PORT);
  assert.equal(candidateMatches("abc", "abc"), true);
  assert.equal(candidateMatches("foreign preview", "abc"), false);
  assert.equal(candidateMatches("abc\n", "abc"), false);
});
