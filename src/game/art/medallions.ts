import * as T from "three";
import { Inlay, turn, type Point } from "@/game/art/inlay";
import type { Sim } from "@/game/sim";

// Mint two faces on the same blank. The coin is still 0.52 across, 0.07
// thick and instanced. The ray cut and milled edge survive a glancing view.
export function goldPiece(milled = false) {
  const cut = new Inlay();
  const n = 20;
  cut.rim(0, 0, 0.26, 0.26, -0.02, 0x9a4118, n, 0, turn, 0.02, 0xe48b28);
  for (const face of ["front", "back"] as const) {
    cut.at(face, 0, 0, 0);
    cut.rim(0, 0, 0.24, 0.26, 0.035, milled ? 0x682c1a : 0xffe07d, n, 0, turn, 0.02, milled ? 0x532632 : 0x914116);
    cut.rim(0, 0, 0.208, 0.24, 0.035, 0xfff2a0, n, 0, turn, 0.035, 0xffbe3c);
    cut.rim(0, 0, 0.186, 0.208, 0.024, 0xffc338, n, 0, turn, 0.035, 0x9a4118);
    cut.rim(0, 0, 0, 0.186, 0.024, 0xffe780, n, 0, turn, 0.024, 0xffb42c);
    // The raised, tapered numeral is a dark cut and a lip catching light.
    cut.quad([-0.052, -0.146, 0.027], [0.039, -0.146, 0.027], [0.06, 0.143, 0.027], [-0.031, 0.143, 0.027], 0xfff9b0);
    cut.quad([-0.036, -0.132, 0.03], [0.037, -0.132, 0.03], [0.056, 0.145, 0.03], [-0.018, 0.145, 0.03], 0xc56a1a, 0x873516);
    cut.tri([-0.077, 0.084, 0.03], [0.009, 0.084, 0.03], [-0.018, 0.145, 0.03], 0x9b4717);
    cut.rim(0, 0, 0.21, 0.243, 0.035, 0xfff8d1, 4, 1.32, 1.06);
    if (milled) {
      for (let i = 0; i < 16; i++)
        cut.rim(0, 0, 0.211, 0.233, 0.035, i % 4 ? 0xb35a23 : 0x642b20, 1, i * turn / 16 - 0.05, 0.1);
      cut.rect(0, -0.114, 0.155, 0.037, 0.032, 0x843816, 0xac4919);
      cut.rect(0, -0.14, 0.155, 0.013, 0.032, 0xfffcb0);
    }
  }
  return cut.geometry().rotateX(-Math.PI / 2);
}

// Keep an octagonal perimeter and an open diamond through the middle.
// Its reverse is also cut. No sampling a flat back during a quick orbit.
export function rubyPiece(faceted = false) {
  const cut = new Inlay();
  const edge = (i: number, radius: number, z: number, diamond = false): Point => {
    const a = turn * i / 8, r = radius * (diamond && i % 2 ? Math.SQRT1_2 : 1);
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  for (const face of ["front", "back"] as const) {
    cut.at(face, 0, 0, 0.005);
    for (let i = 0; i < 8; ++i) {
      const a = edge(i, 0.3, 0), b = edge(i + 1, 0.3, 0);
      const c = edge(i, 0.268, 0.036), d = edge(i + 1, 0.268, 0.036);
      const e = edge(i, 0.165, 0.04, true), f = edge(i + 1, 0.165, 0.04, true);
      const g = edge(i, 0.113, 0.04, true), h = edge(i + 1, 0.113, 0.04, true);
      cut.quad(a, b, d, c, faceted ? 0x250f32 : 0x6b1431, faceted ? 0x660f33 : i < 4 ? 0xffb579 : 0xc53940);
      cut.tri(c, d, e, i < 3 ? 0xff7454 : 0xcf1d38, 0xfc4344, 0xf4282c);
      cut.tri(d, f, e, i % 2 ? 0xbf1732 : 0xf63236, 0x9b1231, 0xdb1931);
      cut.quad(e, f, h, g, 0xffdc8c, 0xfff5d8);
      if (faceted) {
        const tip = edge(i + 1, 0.212, 0.039);
        cut.tri(edge(i, 0.268, 0.0365), tip, edge(i, 0.165, 0.0405, true),
          i < 4 ? 0xfff5da : 0x7d0c3f, i < 4 ? 0xff7950 : 0xc01e4a, 0xf73149);
      }
      cut.quad(g, h, edge(i + 1, 0.113, 0, true), edge(i, 0.113, 0, true), 0x871430, 0x6c0f25);
    }
  }
  return cut.geometry();
}

function crestCradle(etched = false) {
  const b = new Inlay();
  b.rim(0, 0, 0.33, 0.425, 0, 0x87451e, 24, 0, turn, 0.002, 0xffdd77);
  b.rim(0, 0, 0.35, 0.4, 0.012, 0xffed8d, 24, 0, turn, 0.012, 0xe98823);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    b.jewel(0.368 * Math.cos(a), 0.368 * Math.sin(a), 0.068, 0.068, 0.015, 0xfff9d6, 0xffb641, 0.027);
    if (etched) b.rim(0, 0, 0.378, 0.4, 0.013, 0x703441, 5, a + 0.24, 1.09);
  }
  return b.geometry();
}

export function mint(
  coins: T.InstancedMesh, reds: T.InstancedMesh, cradles: T.Mesh[],
) {
  const gold = goldPiece(), ruby = rubyPiece(), mount = crestCradle();
  const milled = [goldPiece(true), rubyPiece(true), crestCradle(true)];
  const enamel = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const pieces = [
    [coins, gold] as const, [reds, ruby] as const, ...cradles.map(m => [m, mount] as const),
  ].map(([mesh, geometry], i) => ({ mesh, geometry, relief: milled[Math.min(i, 2)], previous: mesh.geometry, paint: mesh.material }));
  let displayed = 0;
  function show(enabled: boolean, etched = false) {
    const view = enabled ? (etched ? 2 : 1) : 0;
    if (view === displayed) return;
    displayed = view;
    for (const { mesh, geometry, relief, previous, paint } of pieces) {
      mesh.geometry = enabled ? (etched ? relief : geometry) : previous;
      mesh.material = enabled ? enamel : paint;
    }
  }
  return {
    show,
    dispose() {
      // Return the original resources to the world for ordinary teardown.
      show(false);
      gold.dispose();
      ruby.dispose();
      mount.dispose();
      for (const model of milled) model.dispose();
      enamel.dispose();
    },
  };
}

// All patrols in one level share the local clone. Swap the tint of the
// painted bib, pale eye surrounds and soles once, leaving the atlas intact.
function bib(body: T.Object3D) {
  if (!(body instanceof T.Mesh) || body.name !== "MossCritter") return;
  const { color, position, uv } = (body.geometry as T.BufferGeometry).attributes;
  const base = color.array.slice(), brush = base.slice();
  for (let i = 0; i < color.count; i++) {
    const y = position.getY(i), z = position.getZ(i);
    if (uv.getY(i) < 0.38) {
      const light = T.MathUtils.smoothstep(z, 0.116, 0.259);
      const chest = light * (1 - T.MathUtils.smoothstep(y, -0.09, 0.034));
      brush[3 * i] *= 0.63 + 0.43 * light + 0.26 * chest;
      brush[3 * i + 1] *= 0.75 + 0.25 * light + 0.14 * chest;
      brush[3 * i + 2] *= 1.09 - 0.21 * chest;
    } else if (uv.getX(i) < 0.25) {
      for (let j = 0; j < 3; j++) brush[3 * i + j] *= y > 0.06 ? 1.43 : 1.04;
    } else {
      brush[3 * i] *= y > -0.31 ? 1.84 : 0.61;
      brush[3 * i + 1] *= y > -0.31 ? 1.22 : 0.84;
    }
  }
  let showing = false;
  return (active: boolean) => {
    if (showing === active) return;
    color.array.set(active ? brush : base);
    color.needsUpdate = true;
    showing = active;
  };
}

// The original model has two foot poses and a painted bib.
// Fold three little leaf blades over the existing moss, staying inside its
// lateral bounds. A tilt follows each foot plant, with a still pose available.
export function sprigs(roots: T.Group[], ramp: T.Texture) {
  if (!roots.length) return;
  const b = new Inlay();
  for (const side of [-1, 0, 1]) {
    const end: Point = [side * 0.236, side ? 0.328 : 0.378, side ? 0.033 : -0.116];
    const root: Point = [0.03 * side, 0.28, 0.044];
    const rib: Point = [side * 0.137, side ? 0.365 : 0.367, side ? 0.031 : -0.015];
    const left: Point = [rib[0] - 0.061, rib[1] - 0.033, rib[2] - 0.045];
    const right: Point = [rib[0] + 0.061, rib[1] - 0.026, rib[2] + 0.042];
    b.tri(root, left, rib, 0x3b652c, 0x82ae35, 0xdce756);
    b.tri(left, end, rib, 0x82ae35, 0xffeb68, 0xb9cf41);
    b.tri(root, rib, right, 0x2a431f, 0x8fad31, 0x568236);
    b.tri(rib, end, right, 0x8fad31, 0xe4d65b, 0x568236);
  }
  const model = b.mesh("moss-sprout", ramp);
  const leaves = roots.map(root => {
    const pair = model.clone();
    root.add(pair);
    return pair;
  });
  const paint = bib(roots[0].children[0]);
  const last = new Float64Array(roots.length);
  return (enabled: boolean, sim: Sim, time: number, patrol = false) => {
    paint?.(patrol);
    for (let i = 0; i < leaves.length; i++) {
      const sprout = leaves[i], root = roots[i], body = root.children[0];
      const e = sim.enemies[i];
      sprout.visible = enabled;
      const tilt = enabled && !sim.reducedMotion && e.alive ? Math.sin(time * 7 + i) : 0;
      sprout.rotation.z = tilt * 0.15;
      sprout.rotation.x = body.rotation.x = 0;
      body.rotation.z = tilt * 0.047;
      if (e.alive) last[i] = root.rotation.y;
      else root.rotation.y = last[i];
      if (!enabled || !patrol || sim.reducedMotion) continue;
      // Derive both turns and the footfall from the same patrol clock.
      // A still portrait and a replay at the same tick have the same gait.
      const phase = (sim.time - e.deadT) * e.speed;
      const lead = Math.tanh(4 * Math.cos(phase + 0.118 * e.speed));
      root.rotation.y = e.axis === "x" ? 0.78 * lead : 0.22 * Math.sin(phase);
      if (!e.alive) {
        const pop = Math.max(0, Math.sin(Math.min(1, e.deadT / 0.205) * Math.PI));
        root.scale.x *= 1 + 0.36 * pop;
        root.scale.z *= 1 + 0.19 * pop;
        root.scale.y *= 1 - 0.48 * pop;
        sprout.rotation.x = 0.39 * pop;
        continue;
      }
      const step = sim.time * 7 + i;
      const lean = e.axis === "x" ? -lead * 0.073 : 0;
      body.rotation.z = lean + Math.sin(step) * 0.076;
      body.rotation.x = e.axis === "z" ? lead * 0.096 : 0.025 * Math.sin(2 * step);
      sprout.rotation.z = lean + 0.225 * Math.sin(step - 0.53);
      sprout.rotation.x = body.rotation.x + 0.068 * Math.cos(2 * step);
      const spring = Math.abs(Math.sin(sim.time * 7));
      root.scale.set(1.026 - 0.047 * spring, 0.985 + 0.058 * spring, 1.012 - 0.018 * spring);
    }
  };
}
