import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { mistFade, rolling, seas, span, streaming, swell } from "@/game/art/cloud-roll";
import { cirrus } from "@/game/art/observatory";
import { skyline } from "@/game/art/skyline";

const ring = buildIntegratedContext().levels.clouds!;

type Shader = { uniforms: Record<string, { value: T.Vector2 }>; vertexShader: string; fragmentShader: string };
function compile(material: T.Material) {
  const shader: Shader = { uniforms: {}, vertexShader: "#include <begin_vertex>\n#include <project_vertex>", fragmentShader: "#include <color_fragment>" };
  material.onBeforeCompile(shader as never, undefined as never);
  return shader;
}

test("Only the clouds of Ring and the Crown can roll. Their feet, the mountains and the crags stay put", () => {
  for (const area of ["keep", "meadow", "clouds", "ember", "crown"] as const) for (const rich of [false, true]) {
    const { group } = skyline(area, rich);
    const [sky, land] = group.children as T.Mesh<T.BufferGeometry>[];
    const { position: p, color: c, heave } = land.geometry.attributes, high = sky.geometry.attributes;
    if (area !== "clouds" && area !== "crown") { assert.equal(heave ?? high.heave, undefined, area); continue; }
    // Fine cirrus rides the drifting canopy as it is. The banks below it roll.
    for (let i = 0; i < high.position.count; i++) {
      const r = Math.hypot(high.position.getX(i), high.position.getZ(i));
      if (r < 140 || high.color.getW(i) === 0) assert.equal(high.heave.getX(i), 0);
    }
    assert.ok(Array.from(high.heave.array).filter(w => w > 240).length > 20, area + " sky is flat");
    let crest = 0, moving = 0;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i)), w = heave.getX(i);
      if (r > 104) assert.equal(w, 0, area + " mountain or crag moves at " + r);
      if (r < 80 || r > 102 && r < 104) {
        if (c.getW(i) === 0) assert.equal(w, 0, "A cloud's foot moves");
        if (r < 80) crest = Math.max(crest, w);
      }
      if (w) moving++;
    }
    assert.ok(crest > 0.95 && moving > 500, `${area} crest ${crest}, ${moving} moving`);
  }
});

test("A sea of cloud leans downwind, never upwind, and its crests travel with the wind", () => {
  for (const { wave } of Object.values(seas)) {
    const phase = new Function("x", "z", "air", "wave", "const { sin } = Math; return " + swell) as (x: number, z: number, air: number, wave: number) => number;
    // Follow one crest. A quarter second later it is further downwind.
    const here = phase(3, -7, 40, wave), step = 0.05;
    const along = (phase(3 + 0.83 * step, -7 + 0.42 * step, 40, wave) - here) / step;
    const speed = (phase(3, -7, 40.25, wave) - here) / 0.25 / -along;
    assert.ok(speed > 0.5 && speed < 12, "Crests travel at " + speed);
  }
  assert.ok(seas.dawn.lean <= 0.6 && seas.dawn.swell <= 0.5);
});

test("The seas share the breeze's clock, hold with it, and leave the earlier view's paint alone", () => {
  for (const make of [(m: T.Material) => rolling(m, "painted"), (m: T.Material) => rolling(m, "dawn"), streaming]) {
    const material = new T.MeshBasicMaterial({ transparent: true }), plain = new T.MeshBasicMaterial();
    const show = make(material);
    show(undefined);
    assert.equal(material.onBeforeCompile, plain.onBeforeCompile);
    show(0);
    const { roll } = compile(material).uniforms;
    assert.deepEqual(roll.value.toArray(), [0, 0]);
    show(61.5);
    assert.deepEqual(roll.value.toArray(), [61.5, 1]);
    const { version } = material;
    show(61.5);
    show(undefined);
    assert.equal(roll.value.y, 0);
    assert.equal(material.version, version, "The clouds were repainted while held");
  }
});

test("Each stroke of mist travels as one piece, and is invisible where its path starts again", () => {
  const fade = new Function("u", "smoothstep", "return " + mistFade) as (u: number, s: (a: number, b: number, x: number) => number) => number;
  const at = (u: number) => fade(u, (a, b, x) => T.MathUtils.smoothstep(x, a, b));
  assert.equal(at(0), 0);
  assert.equal(at(1), 0);
  assert.equal(at(0.5), 1);
  for (const low of [false, true]) {
    const { index, attributes: { stream } } = cirrus(ring, low);
    const starts = new Set<number>();
    for (let i = 0; i < index!.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => stream.getX(index!.getX(i + k)));
      assert.ok(a === b && b === c, "A stroke is torn");
      starts.add(a);
    }
    assert.ok(starts.size > 20, "The mist pulses together: " + starts.size);
    // None starts again in the first second, while the breeze is still rising.
    assert.ok(Math.max(...starts) < 0.91 && span > 8);
  }
});
