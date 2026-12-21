import { test } from "node:test";
import assert from "node:assert/strict";
import { MeshToonMaterial, ShaderLib, Texture, type WebGLRenderer } from "three";
import { tailor } from "./tailor.ts";
import { productionHero } from "./production-hero.ts";

test("Pip keeps a shared atlas and Toon A ramp through repeated light and shade comparisons", () => {
  const map = new Texture(), gradientMap = new Texture();
  const material = new MeshToonMaterial({ map, gradientMap });
  const update = tailor(material);
  const version = material.version;
  const compile = () => {
    const shader = { ...ShaderLib.toon, uniforms: { ...ShaderLib.toon.uniforms } };
    material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
    assert.equal(shader.vertexShader, ShaderLib.toon.vertexShader);
    assert.equal(shader.fragmentShader.split("#include <map_fragment>").length, 2);
    assert.equal(shader.fragmentShader.split("#include <opaque_fragment>").length, 2);
    assert.match(shader.fragmentShader, /pipDye\(diffuseColor.rgb/);
    assert.match(shader.fragmentShader, /max\(outgoingLight,/);
    assert(!shader.fragmentShader.includes("sampler2D"));
    return shader.uniforms.cutCloth;
  };
  const body = compile(), face = compile();
  assert.equal(body, face);
  for (const value of [false, true, true, false, true]) {
    update(value);
    assert.equal(body.value, value);
    assert.equal(material.map, map);
    assert.equal(material.gradientMap, gradientMap);
    assert.equal(material.version, version);
  }
  assert.equal(productionHero.width, 672);
  assert.equal(productionHero.bytes, 348208);
  assert(productionHero.bytes <= 350000);
  material.dispose();
  map.dispose();
  gradientMap.dispose();
});
