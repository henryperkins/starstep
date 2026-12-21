import * as T from "three";
import { Inlay, turn, type Point } from "@/game/art/inlay";
import type { Sim } from "@/game/sim";

// Mint two faces on the same blank. The coin is still 0.52 across, 0.07
// thick and instanced. The ray cut and milled edge survive a glancing view.
export function goldPiece() {
  const cut = new Inlay();
  const n = 20;
  cut.rim(0, 0, 0.26, 0.26, -0.02, 0x9a4118, n, 0, turn, 0.02, 0xe48b28);
  for (const face of ["front", "back"] as const) {
    cut.at(face, 0, 0, 0);
    cut.rim(0, 0, 0.24, 0.26, 0.035, 0xffe07d, n, 0, turn, 0.02, 0x914116);
    cut.rim(0, 0, 0.208, 0.24, 0.035, 0xfff2a0, n, 0, turn, 0.035, 0xffbe3c);
    cut.rim(0, 0, 0.186, 0.208, 0.024, 0xffc338, n, 0, turn, 0.035, 0x9a4118);
    cut.rim(0, 0, 0, 0.186, 0.024, 0xffe780, n, 0, turn, 0.024, 0xffb42c);
    // The raised, tapered numeral is a dark cut and a lip catching light.
    cut.quad([-0.052, -0.146, 0.027], [0.039, -0.146, 0.027], [0.06, 0.143, 0.027], [-0.031, 0.143, 0.027], 0xfff9b0);
    cut.quad([-0.036, -0.132, 0.03], [0.037, -0.132, 0.03], [0.056, 0.145, 0.03], [-0.018, 0.145, 0.03], 0xc56a1a, 0x873516);
    cut.tri([-0.077, 0.084, 0.03], [0.009, 0.084, 0.03], [-0.018, 0.145, 0.03], 0x9b4717);
    cut.rim(0, 0, 0.21, 0.243, 0.035, 0xfff8d1, 4, 1.32, 1.06);
  }
  return cut.geometry().rotateX(-Math.PI / 2);
}

// Keep an octagonal perimeter and an open diamond through the middle.
// Its reverse is also cut. No sampling a flat back during a quick orbit.
export function rubyPiece() {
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
      cut.quad(a, b, d, c, 0x6b1431, i < 4 ? 0xffb579 : 0xc53940);
      cut.tri(c, d, e, i < 3 ? 0xff7454 : 0xcf1d38, 0xfc4344, 0xf4282c);
      cut.tri(d, f, e, i % 2 ? 0xbf1732 : 0xf63236, 0x9b1231, 0xdb1931);
      cut.quad(e, f, h, g, 0xffdc8c, 0xfff5d8);
      cut.quad(g, h, edge(i + 1, 0.113, 0, true), edge(i, 0.113, 0, true), 0x871430, 0x6c0f25);
    }
  }
  return cut.geometry();
}

function crestCradle() {
  const b = new Inlay();
  b.rim(0, 0, 0.33, 0.425, 0, 0x87451e, 24, 0, turn, 0.002, 0xffdd77);
  b.rim(0, 0, 0.35, 0.4, 0.012, 0xffed8d, 24, 0, turn, 0.012, 0xe98823);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    b.jewel(0.368 * Math.cos(a), 0.368 * Math.sin(a), 0.068, 0.068, 0.015, 0xfff9d6, 0xffb641, 0.027);
  }
  return b.geometry();
}

export function mint(
  coins: T.InstancedMesh, reds: T.InstancedMesh, cradles: T.Mesh[],
) {
  const gold = goldPiece(), ruby = rubyPiece(), mount = crestCradle();
  const enamel = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const pieces = [
    [coins, gold] as const, [reds, ruby] as const, ...cradles.map(m => [m, mount] as const),
  ].map(([mesh, geometry]) => ({ mesh, geometry, previous: mesh.geometry, paint: mesh.material }));
  let displayed = false;
  function show(enabled: boolean) {
    if (enabled === displayed) return;
    displayed = enabled;
    for (const { mesh, geometry, previous, paint } of pieces) {
      mesh.geometry = enabled ? geometry : previous;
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
      enamel.dispose();
    },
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
  return (enabled: boolean, sim: Sim, time: number) => {
    for (let i = 0; i < leaves.length; i++) {
      const sprout = leaves[i], body = roots[i].children[0];
      sprout.visible = enabled;
      const tilt = enabled && !sim.reducedMotion && sim.enemies[i].alive ? Math.sin(time * 7 + i) : 0;
      sprout.rotation.z = tilt * 0.15;
      body.rotation.z = tilt * 0.047;
    }
  };
}
