import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CROWN } from "@/game/content/crown";
import { chapters, coronation, heraldry } from "@/game/art/crown-finish";
import { Inlay } from "@/game/art/inlay";

const { levels, campaign } = buildIntegratedContext();
const level = levels.crown!, finale = campaign.finale!;

test("Each Crown ornament stays flush on its own face and clears the kick paintings, glass and jump cues", () => {
  let count = 0;
  level.solids.forEach((s, index) => {
    const b = new Inlay();
    heraldry(b, index, s);
    if (index === CROWN.shaft) return assert.ok(b.empty);
    const g = b.geometry(), p = g.attributes.position;
    count += g.index!.count / 3;
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i).toArray();
      const near = (j: number, r: number) => Math.abs(v[j] - r) < 1e-5;
      assert.ok(v.every((u, j) => u >= s.min[j] - 1e-5 && u <= s.max[j] + 1e-5));
      assert.ok(v.some((u, j) => near(j, s.min[j]) || near(j, s.max[j])));
      if (near(1, s.max[1])) {
        assert.ok(Math.abs(v[0] - (s.max[0] + s.min[0]) / 2) > 0.9);
      } else if (index === CROWN.left && near(0, s.max[0]) || index === CROWN.right && near(0, s.min[0])) {
        assert.ok(near(2, s.min[2]) || near(2, s.max[2]));
      } else if (index === CROWN.summit && near(2, s.max[2])) {
        assert.ok(Math.abs(v[0]) > 5);
      }
    }
  });
  assert.ok(count > 0 && count < 3500);
});

test("Minute strokes fit the existing cobalt ring without a second surface inside its opening", () => {
  const s = level.solids[CROWN.summit], m = chapters(s);
  const p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i) - (s.max[1] - 0.38 * 0.86)) / 0.774;
    assert.ok(r > 2.64 && r < 3.13);
    assert.ok(p.getZ(i) < s.min[2] - 5.1);
  }
});

test("Only Sunwing and belfry cloth waves, each carriage follows its own deck, and only the saved finale lights the ring", async () => {
  const bytes = readFileSync("src/game/art/assets/crown-sunwing.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(bytes).buffer, "");
  const clock = scene.getObjectByName("CrownBeacon") as T.Mesh;
  const tower = scene.getObjectByName("CrownBelfry") as T.Mesh;
  const glaze = new T.MeshToonMaterial({ vertexColors: true });
  clock.material = glaze;
  let original = false;
  glaze.onBeforeCompile = () => { original = true; };
  const bells = new T.InstancedMesh(tower.geometry, glaze, 12);
  bells.name = "crown-belfries";
  const root = new T.Group(), art = new T.Group();
  art.add(clock, bells);
  const supports = [CROWN.west, CROWN.east].map(index => {
    const m = new T.Mesh();
    m.name = "crown-shuttle-" + index;
    return m;
  });
  const cover: T.Mesh[] = [];
  const show = coronation(root, level, new T.Texture(), art, supports, (...ms) => cover.push(...ms), finale);
  const get = (key: string) => root.getObjectByName(key) as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  const dial = get("sunwing-chapters");
  assert.equal(cover.length, 3);
  assert.ok(!cover.includes(dial));
  for (const mesh of [clock, bells]) {
    const { position, color, bannerWave: wave } = mesh.geometry.attributes;
    assert.equal(wave.count, mesh === clock ? 11446 : 2446);
    let cloth = 0, loose = 0, anchors = 0;
    for (let i = 0; i < wave.count; i++) {
      const c = new T.Color().fromBufferAttribute(color, i).getHexString();
      const flag = (mesh === clock ? ["ee6545", "ff9566", "c64038", "992e35"] : ["8b354b", "e56356"]).includes(c);
      const k = wave.getX(i);
      if (!flag) {
        assert.equal(k, 0);
      } else {
        cloth++;
        if (k === 0) anchors++;
        if (k > 0.9) loose++;
        const x = position.getX(i) * (mesh === clock ? 16.3395 : 19.06);
        if (mesh === clock ? Math.abs(Math.abs(x) - 3.573) < 0.002 : x < 0.042) assert.equal(k, 0);
      }
    }
    assert.equal(cloth, mesh === clock ? 136 : 30);
    assert.ok(anchors > 0 && loose > 0);
  }
  const shader = { uniforms: {} as Record<string, { value: number }>, vertexShader: "#include <begin_vertex>" };
  glaze.onBeforeCompile(shader as Parameters<typeof glaze.onBeforeCompile>[0], {} as T.WebGLRenderer);
  assert.ok(original && shader.vertexShader.includes("bannerWave"));
  const durable = new Set(campaign.objectives.map(o => o.id).filter(id => id !== finale));
  for (const x of [-2.45, 0, 2.45]) {
    supports[0].position.x = x;
    supports[1].position.x = -x;
    show(true, true, true, true, durable, 11);
    assert.equal(dial.material.color.getHex(), 0xaa8192);
    assert.equal(shader.uniforms.flagTime.value, 11);
    assert.ok(root.children.every(m => m.visible));
    for (const [i, deck] of supports.entries()) {
      assert.deepEqual(get("crown-brace-" + (CROWN.west + i)).position, deck.position);
    }
  }
  durable.add(finale);
  show(true, false, true, true, durable, null);
  assert.equal(shader.uniforms.flagTime.value, -1);
  assert.equal(dial.material.color.getHex(), 0xfffbeb);
  assert.equal(get("crown-brace-" + CROWN.east).visible, false);
  // Held flags keep the shape they had, through any number of frames.
  for (let i = 0; i < 2; i++) show(true, true, true, true, durable, 40, true, false);
  assert.equal(shader.uniforms.flagTime.value, 40);
  // Alive, the shared gust replaces the pennants' own beat. It opens from
  // the flat cloth, holds with the breeze and hands the old beat back.
  const breeze = shader.uniforms.breeze as unknown as { value: T.Vector2 };
  assert.deepEqual(breeze.value.toArray(), [0, 0]);
  show(true, true, true, true, durable, 0, true, true, 0);
  assert.deepEqual([shader.uniforms.flagTime.value, ...breeze.value.toArray()], [-1, 0, 0]);
  for (let i = 0; i < 2; i++) show(true, true, true, true, durable, 52, true, false, 52);
  assert.deepEqual([shader.uniforms.flagTime.value, ...breeze.value.toArray()], [-1, 52, 1]);
  show(true, true, true, false, durable, 52, true, false, 52);
  assert.deepEqual([shader.uniforms.flagTime.value, breeze.value.y], [-1, 0]);
  show(true, true, true, true, durable, 52);
  assert.deepEqual([shader.uniforms.flagTime.value, breeze.value.y], [52, 0]);
  show(false, false, false, false, durable, 13);
  assert.ok(root.children.every(m => !m.visible));
  assert.equal(shader.uniforms.flagTime.value, -1);
  assert.equal(durable.size, 16);
});
