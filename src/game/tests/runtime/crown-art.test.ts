import assert from "node:assert/strict";
import test from "node:test";
import { Group, Texture } from "three";
import { mountCourseIllustration, type CourseArt } from "@/game/art/course-illustration";
import { buildCrown } from "@/game/content/crown";
import { reviewArtKits } from "@/game/content/review-context";

const nextTurn = () => new Promise<void>(resolve => setImmediate(resolve));

test("leaving Crown during the skyline fetch aborts the visit and disposes a late decode", async () => {
  const { level } = buildCrown();
  const ramp = new Texture(), calls: string[] = [];
  let resolve!: (art: CourseArt) => void;
  const decoded = new Promise<CourseArt>(accept => { resolve = accept; });
  const visit = mountCourseIllustration({
    ...reviewArtKits.crown,
    load: async () => (course, shared, signal) => {
      assert.equal(course, level);
      assert.equal(shared, ramp);
      signal.addEventListener("abort", () => calls.push("abort"));
      calls.push("fetch");
      return decoded;
    },
  }, level, ramp, () => calls.push("mount"), () => calls.push("fallback"));
  await nextTurn();
  visit.dispose();
  resolve({ root: new Group(), supports: [], sync() {}, dispose: () => calls.push("dispose") });
  await nextTurn();
  visit.dispose();
  assert.deepEqual(calls, ["fetch", "abort", "dispose"]);
  ramp.dispose();
});

test("a failed Crown model decode keeps the playable fallback and allows a later visit", async () => {
  const { level } = buildCrown(), ramp = new Texture(), calls: string[] = [];
  const fault = new Error("invalid Crown skyline");
  const mount = (broken: boolean) => mountCourseIllustration({
    ...reviewArtKits.crown,
    load: async () => async () => {
      if (broken) throw fault;
      return { root: new Group(), supports: [], sync() {}, dispose: () => calls.push("release") };
    },
  }, level, ramp, () => calls.push("mount"), error => {
    assert.equal(error, fault);
    calls.push("fallback");
  });
  const first = mount(true);
  await nextTurn();
  first.dispose();
  const second = mount(false);
  await nextTurn();
  second.dispose();
  assert.deepEqual(calls, ["fallback", "mount", "release"]);
  ramp.dispose();
});
