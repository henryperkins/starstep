// Three things a still scene must not break: the finale's light, a banner
// earned while everything is held, and leaving a course and coming back.
//   node ceremony.mjs <server url> <out.json>
import { writeFileSync } from "node:fs";
import { enter, open } from "./stage.mjs";

const [url, out] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset: "balanced" });
const result = {};

await enter(page, "crown");
result.finale = await page.evaluate(() => {
  const s = window.stage, rows = {};
  const glaze = s.meshes(/^crown-belfries$/)[0].material;
  const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  glaze.onBeforeCompile(shader, s.world.renderer);
  const read = () => ({ light: +shader.uniforms.sunPass.value.toFixed(3), flags: +shader.uniforms.flagTime.value.toFixed(2) });
  for (const [name, still] of [["wind on", () => {}], ["wind off", () => s.wind(false)], ["reduced motion", () => s.calm(true)]]) {
    s.wind(true); s.calm(false); s.crests(15);
    s.at(20); s.shot(); still(); s.step(1); s.shot();
    const open = read();
    s.crests(16);
    s.step(1); s.shot();
    const saved = read();
    s.step(30); s.shot();
    rows[name] = { "before saving": open, "first frame after": saved, "1.5 s later": read() };
  }
  return rows;
});

await enter(page, "keep");
result.banner = await page.evaluate(() => {
  const s = window.stage, rows = {};
  const M = s.world.scene.matrix.constructor, one = new M();
  const lengths = () => {
    const cloth = s.meshes(/^courtyard-pennants$/)[0];
    return cloth ? Array.from({ length: cloth.count }, (_, i) => { cloth.getMatrixAt(i, one); return +(one.elements[5] / one.elements[0]).toFixed(3); }) : [];
  };
  for (const [name, still] of [["wind on", () => {}], ["wind off", () => s.wind(false)], ["reduced motion", () => s.calm(true)]]) {
    s.wind(true); s.calm(false); s.crests(6); s.at(20); s.step(20); s.shot(); still(); s.step(1); s.shot();
    s.crests(11); s.step(1); s.shot();
    const first = lengths();
    s.step(20); s.shot();
    rows[name] = { "first frame": first, "1 s later": lengths() };
  }
  return rows;
});

// Four visits. The second and later ones must cost nothing new.
result.visits = [];
for (let i = 0; i < 4; i++) {
  await enter(page, "meadow");
  await enter(page, "keep");
  result.visits.push(await page.evaluate(() => {
    const s = window.stage, { memory, programs } = s.world.renderer.info;
    const flag = s.meshes(/^skykeep-pennant$/)[0], p = flag.geometry.attributes.position;
    s.at(5.7); s.shot();
    return { geometries: memory.geometries, textures: memory.textures, programs: programs.length,
      flag: Array.from(p.array).reduce((n, v, i) => n + (i % 3 === 2 ? Math.abs(v) : 0), 0).toFixed(5) };
  }));
}
result.problems = problems;
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result, null, 1));
await browser.close();
