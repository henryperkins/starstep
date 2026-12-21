import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareScene } from "@/game/art/prepare-scene";

function request<T>() {
  let finish!: (v: T) => void, reject!: (reason: unknown) => void;
  const promise = new Promise<T>((ok, no) => { finish = ok; reject = no; });
  return { promise, finish, reject };
}
const next = () => new Promise<void>(resolve => setImmediate(resolve));

test("Only a ready model and paint can attach on the opening frame, under a single owner", async () => {
  for (const order of ["both", "mesh", "paint", "neither"]) {
    const paint = request<string>(), model = request<{ id: number }>();
    const held: string[] = [], released: number[] = [], errors: unknown[] = [];
    const visit = prepareScene(model.promise, paint.promise, z => released.push(z.id));
    if (order === "both" || order === "mesh") model.finish({ id: 11 });
    if (order === "both" || order === "paint") paint.finish("grass");
    await next();
    visit.take((s, p) => held.push(s.id + p), e => errors.push(e));
    assert.equal(held.length, order === "both" ? 1 : 0);
    assert.throws(() => visit.take(() => {}, () => {}), /once/);
    model.finish({ id: 11 });
    paint.finish("grass");
    await next();
    visit.discard();
    assert.deepEqual([held, released, errors], [["11grass"], [], []]);
  }
});

test("Abandon before, between or after decoding always releases the detached model once", async () => {
  for (const phase of [0, 1, 2, 3]) {
    const paint = request<string>(), model = request<object>();
    const released: object[] = [], calls: string[] = [];
    const actual = {};
    const visit = prepareScene(model.promise, paint.promise, s => released.push(s));
    if (phase < 3) visit.take(() => calls.push("installed"), () => calls.push("failed"));
    if (phase === 0) visit.discard();
    model.finish(actual);
    await next();
    if (phase === 1) visit.discard();
    paint.finish("stone");
    if (phase === 2) visit.discard();
    await next();
    visit.discard();
    if (phase === 3) visit.take(() => calls.push("retired"), () => calls.push("failed"));
    await next();
    assert.equal(released.length, 1);
    assert.equal(released[0], actual);
    assert.deepEqual(calls, []);
  }
});

test("A failed painting cannot leak a parsed basin or lose the fallback before take", async () => {
  for (const late of [false, true]) {
    const paint = request<string>(), model = request<object>();
    const events: unknown[] = [], actual = {};
    const visit = prepareScene(model.promise, paint.promise, v => events.push(v));
    if (!late) model.finish(actual);
    paint.reject("lost painting");
    await next();
    if (late) model.finish(actual);
    await next();
    visit.take(() => events.push("bad install"), e => events.push(e));
    await next();
    visit.discard();
    assert.equal(events[0], actual);
    assert.deepEqual(events, [actual, "lost painting"]);
  }
});

test("The new owner handles its own attachment failure", async () => {
  const calls: unknown[] = [];
  const visit = prepareScene(Promise.resolve({}), Promise.resolve("lawn"), () => calls.push("released twice"));
  await next();
  visit.take(() => { throw "install failed"; }, e => calls.push(e));
  visit.discard();
  assert.deepEqual(calls, ["install failed"]);
});
