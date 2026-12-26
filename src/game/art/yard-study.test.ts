import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshToonMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
} from "three";
import { LEVELS } from "@/game/levels";
import { castleSupport } from "@/game/content/castle";
import { studyYard, yardChoice } from "@/game/art/yard-study";

test("the yard is an explicit comparison and the Keep sand batch is only piece 21", () => {
  const choice = (s: string) => yardChoice(new URLSearchParams(s));
  assert.equal(yardChoice(null), undefined);
  for (const query of ["", "yard=today", "yard", "yard=other", "yard=code&yard=painted"])
    assert.equal(choice(query), undefined);
  assert.equal(choice("diag=1&yard=code"), "code");
  assert.equal(choice("yard=painted"), "painted");
  const sand = LEVELS.keep.solids.flatMap((s, i) => (s.mat === "sand" ? [i] : []));
  assert.deepEqual(sand, [castleSupport(21)]);
  assert.ok(LEVELS.meadow.solids.some((s) => s.mat === "sand"));
});

function visit() {
  const root = new Group();
  const before = new CanvasTexture({ width: 512, height: 512 } as HTMLCanvasElement);
  before.colorSpace = SRGBColorSpace;
  before.wrapS = before.wrapT = RepeatWrapping;
  before.anisotropy = 4;
  const mesh = new Mesh(new BoxGeometry(), new MeshToonMaterial({ map: before }));
  mesh.name = "terrain-sand";
  root.add(mesh);
  return { root, mesh, before, abort: new AbortController() };
}

test("a yard trial keeps the batch, Toon A material and input pixels, and reuses the canvas on return", async () => {
  const ramp = new Texture();
  const first = visit(),
    next = visit();
  const { mesh, before } = first;
  const { geometry, material } = mesh;
  const sheet = new EventTarget() as HTMLCanvasElement;
  let copies = 0,
    releases = 0;
  before.addEventListener("dispose", () => releases++);
  const bake = () => {
    copies++;
    return sheet;
  };
  await studyYard(first.root, ramp, "code", first.abort.signal, bake);
  assert.deepEqual(first.root.children, [mesh]);
  assert.equal(mesh.geometry, geometry);
  assert.equal(mesh.material, material);
  assert.equal(material.map!.image, sheet);
  assert.notEqual(material.map, before);
  assert.notEqual(before.image, sheet);
  assert.equal(material.map!.colorSpace, SRGBColorSpace);
  assert.equal(material.map!.wrapS, RepeatWrapping);
  assert.equal(material.map!.anisotropy, 4);
  assert.equal(material.map!.repeat.x, 4 / 9.5);
  assert.equal(material.map!.repeat.y, material.map!.repeat.x);
  assert.equal(releases, 1);
  await studyYard(next.root, ramp, "code", next.abort.signal, bake);
  assert.equal(copies, 1);
  assert.equal(next.mesh.material.map!.image, sheet);
  assert.notEqual(next.mesh.material.map, material.map);
  sheet.dispatchEvent(new Event("contextlost"));
  const third = visit();
  await studyYard(third.root, ramp, "code", third.abort.signal, bake);
  assert.equal(copies, 2);
});

test("a late or unavailable painting cannot replace sand on a later visit", async () => {
  const { root, abort, mesh, before } = visit();
  const ramp = new Texture();
  const delayed = studyYard(root, ramp, "painted", abort.signal, async () => {
    abort.abort();
    return {} as HTMLCanvasElement;
  });
  await delayed;
  assert.equal(mesh.material.map, before);
  const again = visit();
  await assert.rejects(
    studyYard(again.root, ramp, "painted", again.abort.signal, async () => {
      throw Error("no painting");
    }),
    /no painting/,
  );
  assert.equal(again.mesh.material.map, again.before);
});

test("an in-flight trial cannot dispose a replacement assigned during loading", async () => {
  const { root, mesh, abort } = visit();
  const nextMap = new Texture();
  let disposed = false;
  nextMap.addEventListener("dispose", () => {
    disposed = true;
  });
  await studyYard(root, new Texture(), "painted", abort.signal, async () => {
    mesh.material.map = nextMap;
    return {} as HTMLCanvasElement;
  });
  assert.equal(mesh.material.map, nextMap);
  assert.equal(disposed, false);
});
