import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { m3Campaign } from "@/game/content/campaign";
import { sealSurround } from "@/game/restoration";
import { addGateGarden } from "./skykeep-garden.ts";

test("the gate garden keeps its full lit relief and casts only the raised foliage", t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  const brush = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
  const createElement = () => ({ getContext: () => brush });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "document", original);
    else Reflect.deleteProperty(globalThis, "document");
  });
  const root = new T.Group(), arches = new T.Mesh(new T.BufferGeometry(), new T.MeshToonMaterial());
  arches.name = "skykeep-arches";
  root.add(arches);
  const frame = sealSurround(m3Campaign.objectives.length, m3Campaign.facade);
  const curtain = addGateGarden(root, new T.Texture(), frame);
  assert.equal(root.children.length, 6);
  assert.equal(root.getObjectByName("garden-ivy-wall"), curtain);
  const patina = root.getObjectByName("garden-patina");
  assert(patina instanceof T.Mesh && patina.material instanceof T.MeshBasicMaterial);
  assert(patina.material.transparent && !patina.material.depthWrite);
  assert(!patina.castShadow && patina.geometry.attributes.position.count > 0);

  let shadowTriangles = 0;
  for (const [name, triangles] of [
    ["garden-coping", 8754], ["garden-inlay", 4122], ["garden-ivy", 4280], ["garden-ivy-wall", 3280],
  ] as const) {
    const mesh = root.getObjectByName(name);
    assert(mesh instanceof T.Mesh && mesh.receiveShadow, name);
    const geo = mesh.geometry, vertices = geo.attributes.position.count;
    assert.equal(vertices / 3, triangles, name);
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity }, name);
    const foliage = name.startsWith("garden-ivy");
    assert.equal(geo.hasAttribute("ivyFlex"), foliage);
    assert.equal(mesh.castShadow, foliage, name);
    if (!mesh.castShadow) continue;
    (mesh.onBeforeShadow as () => void)();
    const { start, count } = geo.drawRange;
    const cast = Math.min(count, vertices - start);
    shadowTriangles += cast / 3;
    (mesh.onAfterShadow as () => void)();
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity }, name);
    if (mesh === curtain) assert.equal(cast, vertices);
    if (name === "garden-ivy") {
      const p = geo.attributes.position;
      const heights = Array.from({ length: cast }, (_, i) => p.getY(start + i));
      assert(Math.min(...heights) < 0.01 && Math.max(...heights) > 10, "from Meadow palms to tower ivy");
    }
  }
  assert(shadowTriangles <= 6000, `${shadowTriangles} garden shadow triangles`);
});
