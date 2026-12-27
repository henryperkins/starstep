import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { once } from "node:events";
import { courseTransferBudget, courseTransfers, observeLocalResponse, openingTransfers, settledOpening, startupTransferBudget } from "./transfer-budget.mjs";

test("the compressed startup limit includes exactly five decimal megabytes", () => {
  assert.equal(startupTransferBudget(3_000_001).remaining, 1_999_999);
  assert.deepEqual(startupTransferBudget(5_000_000), { bytes: 5_000_000, limit: 5_000_000, remaining: 0 });
  assert.throws(() => startupTransferBudget(5_000_001), /above the 5000000-byte limit/);
});

test("missing or malformed counts cannot pass as a small opening", () => {
  for (const value of [undefined, NaN, -1, 0, 1.5]) {
    assert.throws(() => startupTransferBudget(value), /measured compressed startup/);
  }
});

test("each uncached course has its own decimal transfer ceiling", () => {
  assert.equal(courseTransferBudget(4_000_001).remaining, 1_999_999);
  assert.equal(courseTransferBudget(6_000_000).remaining, 0);
  assert.throws(() => courseTransferBudget(6_000_001), /above the 6000000-byte limit/);
  for (const value of [undefined, NaN, -1, 0, 1.5]) {
    assert.throws(() => courseTransferBudget(value), /measured compressed course/);
  }
});

test("include worker and repeated responses once each, plus external bytes, even after art readiness", async t => {
  const local = [];
  const server = createServer((req, res) => {
    observeLocalResponse(local, req.url, res);
    res.end(Buffer.alloc(1024));
  });
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const get = async path => (await fetch(origin + path)).arrayBuffer();
  await get("/game");
  const page = new Map([["game", { ...local[0], thirdParty: false }],
    ["font", { path: "/font", thirdParty: true, status: 200, wireBytes: 40 }]]);
  const snapshot = settledOpening(local, page);
  await get("/terrain-worker");
  await get("/game");
  const result = await snapshot;
  assert.equal(result.rows.length, 4);
  assert.ok(local.every(row => row.wireBytes > 1024 && row.wireBytes < 2048));
  assert.equal(result.bytes, local.reduce((n, row) => n + row.wireBytes, 40));
});

test("course windows count worker traffic and external bytes without borrowing another course's allowance", () => {
  const row = (at, wireBytes) => ({ at, status: 200, wireBytes });
  const local = [row(9, 9_000_000), row(10, 5_000_000), row(19, 900_000), row(20, 2_000_000)];
  const window = { fromMs: 10, untilMs: 20, external: [row(14, 100_000)], to: "meadow" };
  const result = courseTransfers(local, window, true);
  assert.equal(result.budget.remaining, 0);
  assert.equal(result.rows.length, 3);
  assert.throws(() => courseTransfers([...local, row(17, 1)], window, true), /6000001/);
  assert.throws(() => courseTransfers([...local, row(17)], window, true), /Pending/);
  const cached = { ...window, external: [] };
  assert.throws(() => courseTransfers([], cached, true), /measured compressed course/);
  assert.equal(courseTransfers([], cached, false).budget, undefined);
});

test("missing, unfinished or failed traffic cannot satisfy the startup check", () => {
  assert.throws(() => openingTransfers([], []), /Missing/);
  assert.throws(() => openingTransfers([{ status: 200 }], []), /Pending/);
  assert.throws(() => openingTransfers([{ status: 500, wireBytes: 80 }], []), /failed/);
});
