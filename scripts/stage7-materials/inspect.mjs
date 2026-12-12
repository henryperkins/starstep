// Single-world switch. PNGs are read immediately after render, before the
// browser can discard the drawing buffer. All diagnostics are separate layers.
import * as T from "three";
import { SAVE_KEY } from "@/game/sim.ts";
import { CASES, ROLES, check, confirmPair } from "./protocol.mjs";
import { checkSource, session, snapshot, trace } from "./scene.mjs";
import { sha, hashJson } from "./digest.mjs";
import { fetchInputs } from "./assets.mjs";
import { readFrame, mask, compare, wire } from "./readability.mjs";

const pack = JSON.stringify;
const bytes = (url) => Uint8Array.from(atob(url.split(",")[1]), (s) => s.charCodeAt(0));
function same(a, b, message) {
  check(pack(a) === pack(b), message);
}

// Hash actual uploaded attributes and transforms, including instance matrices.
// Signed structural checks intentionally exclude UVs. The pair check includes
// UVs, groups, paint, tints, all unrelated materials and the approved figure.
async function fingerprint(lab, structural, mode) {
  const { world, art } = lab;
  const geometry = [],
    metadata = [],
    roles = new Set();
  let length = 0;
  function push(data) {
    if (!data) return;
    const buf = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    geometry.push(buf);
    length += buf.length;
  }
  function material(m) {
    const p = m.userData.study;
    if (!p) return ["unchanged", m.id, m.map?.id, m.color?.getHex(), m.opacity, m.visible];
    const { role } = p;
    roles.add(role);
    check(
      mode === p.mode &&
        m.map === art.maps[role] &&
        m.color.getHex() === 0xffffff &&
        m.emissive.getHex() === 0,
      "Paint change " + role,
    );
    if (mode === "A")
      check(m.isMeshToonMaterial && m.gradientMap === world.grad, "Toon ramp " + role);
    else
      check(
        m.isMeshStandardMaterial && m.metalness === 0 && m.roughness === ROLES[role][1],
        "Matte constants " + role,
      );
    return [
      role,
      m.map.id,
      m.map.matrix.toArray(),
      m.vertexColors,
      m.side,
      m.opacity,
      m.transparent,
      m.depthWrite,
      m.depthTest,
      m.fog,
      m.toneMapped,
    ];
  }
  function visit(o) {
    if (!o.isMesh) return;
    const g = o.geometry;
    const record = [
      o.id,
      g.index?.count,
      g.attributes.position.count,
      o.matrixWorld.toArray(),
      o.visible,
      o.castShadow,
      o.receiveShadow,
      o.count,
      o.morphTargetInfluences,
    ];
    push(g.index?.array);
    for (const key of Object.keys(g.attributes).sort()) {
      if (structural && key === "uv") continue;
      record.push([key, g.attributes[key].count]);
      push(g.attributes[key].array);
    }
    push(o.instanceMatrix?.array);
    push(o.instanceColor?.array);
    if (!structural)
      record.push(g.groups, (Array.isArray(o.material) ? o.material : [o.material]).map(material));
    metadata.push(record);
  }
  if (structural) world.levelRoot.traverse(visit);
  else world.scene.traverseVisible(visit);
  const buf = new Uint8Array(length);
  let at = 0;
  for (const array of geometry) {
    buf.set(array, at);
    at += array.length;
  }
  return {
    hash: await hashJson([metadata, await sha(buf)]),
    roles: [...roles].sort(),
    meshCount: metadata.length,
    bytes: length,
  };
}

function measureFit(lab, sim) {
  const { pip, neutral } = lab.art;
  const { camera } = lab.world,
    point = new T.Vector3();
  const positions = pip.geometry.attributes.position;
  let min = Infinity,
    inside = 0,
    minOnSupport = Infinity,
    below = 0,
    wallPoints = 0;
  const support = sim.solids[sim.player.support],
    wall = sim.level.id === "meadow" ? sim.solids[1] : null;
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(pip.matrixWorld);
    min = Math.min(min, point.y);
    if (
      support &&
      point.x >= support.min[0] &&
      point.x <= support.max[0] &&
      point.z >= support.min[2] &&
      point.z <= support.max[2]
    ) {
      minOnSupport = Math.min(minOnSupport, point.y);
      if (point.y < support.max[1] - 1e-5) below++;
    }
    if (
      wall &&
      sim.player.support === 0 &&
      point.x > wall.min[0] &&
      point.x < wall.max[0] &&
      point.y < wall.max[1] &&
      point.z > wall.min[2] &&
      point.z < wall.max[2]
    )
      wallPoints++;
    point.project(camera);
    if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1) inside++;
  }
  const sole = new T.Vector3(0, neutral.min.y, 0).applyMatrix4(pip.matrixWorld);
  const gap = min - lab.world.landingAnchor().surfaceY;
  // The signed root adds a stride bob even on a touchdown tagged 'idle'.
  const p = sim.player;
  const expectedBob =
    p.grounded && Math.hypot(p.vel.x, p.vel.z) > 0.4 ? Math.abs(Math.sin(p.runPhase)) * 0.05 : 0;
  if (p.grounded && ["idle", "run"].includes(p.action))
    check(Math.abs(gap - expectedBob) < 1e-5, "Sole does not follow signed root " + gap);
  check(inside > 0, "Pip outside camera");
  return {
    min,
    vertices: positions.count,
    inside,
    sole: sole.toArray(),
    lowestVsSurface: gap,
    expectedBob,
    below,
    wallPoints,
    gapOnSupport: support && Number.isFinite(minOnSupport) ? minOnSupport - support.max[1] : null,
  };
}
export async function inspector(hud) {
  checkSource();
  const inputs = await fetchInputs();
  const lab = await session(inputs);
  const { world, canvas, art } = lab;
  const gl = world.renderer.getContext();
  function draw(sim, mode) {
    const before = trace(sim);
    lab.select(mode);
    world.render(sim);
    const png = canvas.toDataURL();
    check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL capture failed");
    check(before === trace(sim), "Capture changed state");
    return png;
  }
  let pending;
  async function pair(id, fit, first) {
    const def = CASES[id];
    check(def && (!fit || def.fit), "Case " + id);
    hud(false);
    const { sim, input, support, audit } = lab.pose(def, fit);
    const begin = trace(sim),
      save = localStorage.getItem(SAVE_KEY);
    const control = draw(sim, "native");
    const source = snapshot(world, sim);
    const signed = await fingerprint(lab, true);
    const controlHash = await sha(bytes(control));
    const evidence = {};
    const send = async (name, url) => {
      const key = await sha(bytes(url));
      evidence[name] = key;
      await window.stage7write(name, url, key);
      return key;
    };
    const frames = {},
      luma = {};
    for (const mode of first === "A" ? ["A", "B"] : ["B", "A"]) {
      const png = draw(sim, mode);
      const lift = readFrame(canvas);
      luma[mode] = lift.gray;
      const record = snapshot(world, sim);
      same(record, source, "Signed camera, lighting, pose or contact changed " + id);
      const structural = await fingerprint(lab, true);
      if (!fit) same(structural, signed, "Signed geometry drift " + id);
      const details = await fingerprint(lab, false, mode);
      const { calls, triangles } = world.renderCounts();
      const subject = measureFit(lab, sim);
      const color = await send(mode, png);
      const gray = await send(mode + "-gray", lift.grayUrl);
      check(
        begin === trace(sim) && localStorage.getItem(SAVE_KEY) === save,
        "Save or input changed",
      );
      frames[mode] = {
        mode,
        color,
        gray,
        scene: details.hash,
        roles: details.roles,
        meshes: details.meshCount,
        support: await hashJson(support),
        samples: structural.hash,
        state: await hashJson([begin, save]),
        input,
        profile: lab.profile,
        subject,
        draw: { calls, triangles },
        ...record,
      };
    }
    const ids = mask(world, sim);
    const result = compare(luma.A, luma.B, ids, canvas.width);
    await send("ids", ids.image);
    await send("bounds", wire(world, sim));
    const repeat = draw(sim, first);
    const again = {
      color: await sha(bytes(repeat)),
      mode: first,
      scene: (await fingerprint(lab, false, first)).hash,
    };
    confirmPair(frames.A, frames.B, again);
    same(snapshot(world, sim), source, "Re-render changed signed control");
    const restored = draw(sim, "native");
    check(restored === control, "Could not restore signed graybox " + id);
    check(
      trace(sim) === begin && localStorage.getItem(SAVE_KEY) === save,
      "State drift after switch",
    );
    if (!fit && id === "arrival") await send("control", restored);
    const cache = lab.verifyCache();
    pending = { id, sim };
    return {
      id,
      fit,
      first,
      controlHash,
      controlRestored: true,
      native: signed,
      source,
      frames,
      again,
      audit,
      result,
      palette: ids.colors,
      evidence,
      cache,
      input,
      support,
      save: save ? JSON.parse(save) : null,
    };
  }
  function withHud(id, mode) {
    check(pending?.id === id, "HUD pose");
    hud(true);
    draw(pending.sim, mode);
    const surfaces = [...document.querySelectorAll("[data-hud-surface]")]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const { left, top, right, bottom } = e.getBoundingClientRect();
        return [left, top, right, bottom];
      });
    check(document.querySelector('[aria-label="Pause"]') && surfaces.length, "Missing signed HUD");
    return {
      surfaces,
      touch: !!document.querySelector(".touch-controls")?.getClientRects().length,
    };
  }
  return {
    pair,
    withHud,
    info: {
      inputs: inputs.records,
      assets: art.mapSpecs,
      profile: lab.profile,
      metrics: art.metrics,
    },
    close() {
      hud(false);
      return { loads: lab.loads, disposed: lab.dispose() };
    },
  };
}
