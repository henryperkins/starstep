import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { bellows, tallSmoke } from "@/game/art/bellows";
import { forgeEdge } from "@/game/art/forge-finish";
import { hearthFire, kindle } from "@/game/art/hearth-fire";
import { Inlay } from "@/game/art/inlay";
import { heatStains } from "@/game/art/metalwork";

const level = buildIntegratedContext().levels.ember!;
const towers = new Set(level.props.flatMap(p => p.k === "marker" && p.kind === "wall-cue" ? p.walls ?? [] : []));

function ironwork() {
  const b = new Inlay();
  level.solids.forEach((s, i) => forgeEdge(b, s, i, towers.has(i), true));
  const wrought = b.vertexCount;
  heatStains(b, level);
  return { geometry: b.geometry(), wrought };
}

test("Only the flames painted in furnace mouths and grates are lit, never a tread, a rail or the lava line", () => {
  const { geometry, wrought } = ironwork();
  const count = kindle(geometry, wrought);
  const { position: p, flame } = geometry.attributes;
  const lit = level.solids.map(() => 0);
  let burning = 0;
  for (let i = 0; i < p.count; i++) {
    if (!flame.getX(i)) continue;
    burning++;
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    assert.ok(i < wrought, "A stain at the lava line is lit");
    const at = level.solids.findIndex(({ min, max }) => [x, y, z].every((v, k) => v >= min[k] - 1e-4 && v <= max[k] + 1e-4) && y < max[1] - 0.3);
    assert.ok(at >= 0, "Lit outside a wall or too close to a tread: " + [x, y, z]);
    lit[at]++;
  }
  assert.equal(burning, count);
  assert.ok(count > 500 && count < p.count / 4, "lit " + count + " of " + p.count);
  for (const i of [1, 2, 7, 8, 17, 18]) assert.ok(lit[i] > 30, "Furnace " + i + " is out");
  // The grates below Pip's feet, on solids that hold no furnace.
  assert.ok(lit.filter((n, i) => n > 30 && !towers.has(i)).length >= 4, lit.join());
});

type Shader = { uniforms: Record<string, { value: T.Vector2 }>; vertexShader: string; fragmentShader: string };

function compile(material: T.Material) {
  const shader: Shader = { uniforms: {}, vertexShader: "#include <begin_vertex>", fragmentShader: "#include <opaque_fragment>" };
  material.onBeforeCompile(shader as never, undefined as never);
  return shader;
}

test("The fires share the breeze's clock, hold with it, and start from today's picture", () => {
  const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
  const plain = new T.MeshToonMaterial();
  const burn = hearthFire(mesh);
  burn(undefined);
  assert.equal(mesh.material.onBeforeCompile, plain.onBeforeCompile, "The earlier view was repainted");
  burn(0);
  const { hearth } = compile(mesh.material).uniforms;
  assert.deepEqual(hearth.value.toArray(), [0, 0]);
  burn(7.5);
  assert.deepEqual(hearth.value.toArray(), [7.5, 1]);
  burn(7.5);
  assert.deepEqual(hearth.value.toArray(), [7.5, 1]);
  burn(undefined);
  assert.equal(hearth.value.y, 0);
});

test("A see-through copy of the wall burns too, and no wall is repainted twice", () => {
  const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
  let base = 0;
  mesh.material.onBeforeCompile = () => { base++; };
  const burn = hearthFire(mesh), wall = mesh.material;
  for (let i = 1; i < 5; i++) burn(i);
  const once = compile(wall);
  assert.equal(base, 1, "The wall's own paint was lost");
  assert.equal(once.fragmentShader.split("vFlame*").length, compile(wall).fragmentShader.split("vFlame*").length);
  assert.equal(once.vertexShader.match(/attribute float flame/g)?.length, 1);
  const glass = new T.MeshToonMaterial();
  mesh.material = glass;
  burn(5);
  assert.equal(compile(glass).uniforms.hearth, once.uniforms.hearth);
});

test("Tall smoke hangs together as one plume, with no gaps between its puffs", () => {
  const { smoothstep } = T.MathUtils;
  const at = (rule: string, u: number) => new Function("u", "smoothstep", "return " + rule)(u, (a: number, b: number, x: number) => smoothstep(x, a, b)) as number;
  const place = (u: number) => [at(tallSmoke.reach, u), at(tallSmoke.rise, u)];
  const { puffs } = tallSmoke;
  // How much of the sky the plume hides at a point on its own path. Every puff
  // is taken as the smallest one, which leaves the widest gaps.
  const dark = (u: number, shift: number) => {
    const [x, y] = place(u);
    let clear = 1;
    for (let k = 0; k < puffs; k++) {
      const age = (k + shift) / puffs, [px, py] = place(age);
      const soft = 1 - Math.hypot(x - px, y - py) / (0.543 * at(tallSmoke.size, age));
      clear *= 1 - at(tallSmoke.ink, age) * smoothstep(soft, 0, 1);
    }
    return 1 - clear;
  };
  for (const shift of [0, 0.25, 0.5, 0.75]) for (let k = 1; k < puffs * 0.8; k++) {
    const [puff, next] = [k, k + 1].map(n => dark((n + shift) / puffs, shift));
    const between = dark((k + 0.5 + shift) / puffs, shift) / Math.min(puff, next);
    assert.ok(between > 0.85, `The plume thins to ${between.toFixed(2)} between puffs ${k} and ${k + 1}`);
  }
  // Thick enough to see over the chimney, never a black column.
  for (const u of [0.1, 0.2, 0.3]) assert.ok(dark(u, 0) > 0.35 && dark(u, 0) < 0.6, "Darkness " + dark(u, 0).toFixed(2));
  // Flat puffs shrink to slivers from the side, and the gaps come back.
  const shader = compile(smokeOf(true).material as T.Material).vertexShader;
  assert.match(shader, /mat3 seen=mat3\(modelViewMatrix\)\*mat3\(instanceMatrix\);/);
  assert.match(shader, /transformed=normalize\(vec3\(seen\[0\]\.x,seen\[1\]\.x,seen\[2\]\.x\)\)\*q\.x\s*\+normalize\(vec3\(seen\[0\]\.y,seen\[1\]\.y,seen\[2\]\.y\)\)\*q\.y;/);
});

test("The earlier view draws its own nine puffs and none of the new ones", () => {
  const plume = smokeOf(false), { geometry } = plume, drawn = geometry.drawRange.count;
  const ages = new Set(Array.from({ length: drawn }, (_, i) => geometry.attributes.offset.getX(geometry.index!.getX(i)).toFixed(4)));
  assert.deepEqual([...ages], Array.from({ length: 9 }, (_, i) => (i / 9).toFixed(4)));
  assert.equal(drawn, 9 * 9 * 3);
  const tall = smokeOf(true).geometry;
  assert.equal(new Set(tall.attributes.offset.array).size, tallSmoke.puffs);
  assert.ok(tall.drawRange.count >= tall.index!.count);
});

function smokeOf(tall: boolean) {
  const root = new T.Group();
  bellows(root, false)(true, 3, tall);
  return root.getObjectByName("works-exhaust") as T.InstancedMesh;
}

test("Tall smoke is a new setting. Without it every chimney keeps today's plume", () => {
  const root = new T.Group(), drive = bellows(root, false);
  const plume = root.getObjectByName("works-exhaust") as T.InstancedMesh;
  const shader = compile(plume.material as T.Material);
  drive(true, 3);
  assert.equal(shader.uniforms.tall.value, 0);
  drive(true, 3, true);
  assert.equal(shader.uniforms.tall.value, 1);
  assert.equal(shader.uniforms.drift.value, 3);
  drive(true, null, true);
  assert.equal(plume.visible, false);
  // The view must not drop a plume that now reaches far past its chimney.
  assert.ok(plume.geometry.boundingSphere!.radius > 20);
});
