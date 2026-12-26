import * as T from "three";
import type { Preset } from "@/game/graphics";
import type { Level } from "@/game/levels";
import type { Vec3 } from "@/game/view-clip";
import { breezeAt, density, seedStream } from "@/game/presentation";
import { beds } from "@/game/art/courtyard-blooms";

function swarm(count: number) {
  // One pair of folding wings. The long, dark silhouette belongs to a bird,
  // the smaller opaque blue wings to a butterfly and pale wings to a bee.
  const g = new T.BufferGeometry(), points: number[] = [], inks: number[] = [];
  function face(tint: number, ...coords: number[]) {
    points.push(...coords);
    const c = new T.Color(tint);
    for (let i = 0; i < 3; i++) inks.push(c.r, c.g, c.b);
  }
  for (const s of [-1, 1]) {
    face(0xffffff, 0, 0, -0.05, s, 0.15, -0.5, 0.72 * s, 0.12, 0.36);
    face(0xaccde2, 0, 0, -0.05, 0.72 * s, 0.12, 0.36, s * 0.19, 0, 0.58);
    face(0x445061, 0.8 * s, 0.13, -0.4, s, 0.15, -0.5, 0.72 * s, 0.12, 0.36);
    face(0x273753, 0, 0.07, -0.52, 0, 0.03, 0.66, s * 0.16, 0.07, 0);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(inks, 3));
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const beat = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flight = beat;
    shader.vertexShader = "uniform float flight;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      float span=length(instanceMatrix[0].xyz);
      float rate=span>.3 ? 6. : span<.12 ? 43. : 15.;
      float lift=sin(flight*rate+float(gl_InstanceID)*1.5);
      transformed.y+=abs(position.x)*(.34+.58*lift);
      transformed.x*=1.-.31*max(.0,lift);
      #ifdef USE_INSTANCING_COLOR
        if(span<.12 && abs(position.x)<.17)vColor.rgb=vec3(.97,.56,.17);
      #endif
    `);
  };
  const mesh = new T.InstancedMesh(g, mat, count);
  mesh.name = "garden-visitors";
  mesh.frustumCulled = false;
  mesh.count = 0;
  return { mesh, beat };
}

// Reuse the actual flowers rather than planting new landmarks past the gap.
function flowerSites(root: T.Group, level: Level) {
  if (level.id === "keep") return beds.map(([x, z]) => new T.Vector3(x, 0.22, z));
  const meadow = root.getObjectByName("meadow-wildflowers");
  const sites = [];
  if (meadow instanceof T.InstancedMesh) {
    const pose = new T.Matrix4();
    for (let i = 1; i < meadow.count; i += 3) {
      meadow.getMatrixAt(i, pose);
      sites.push(new T.Vector3().setFromMatrixPosition(pose));
    }
  }
  return sites;
}

function driftingLeaves(root: T.Group, level: Level, limit: number) {
  const rng = seedStream(431);
  const positions = [-1, 0, 0, 0, 0.4, -0.37, 0.85, 0, 0, 0.85, 0, 0, 0, 0.4, -0.37, 0, 0.18, 0.54];
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ side: T.DoubleSide }), limit);
  mesh.name = "wind-seeds";
  mesh.frustumCulled = false;
  const plants = level.props.filter(p => p.k === "tree" || p.k === "bush");
  const seeds = Array.from({ length: plants.length ? limit : 0 }, (_, i) => {
    const plant = plants[i % plants.length];
    const leaf = i % 3 === 0;
    mesh.setColorAt(i, new T.Color(leaf ? 0x8eb450 : 0xe5f4d1));
    return { x: plant.x + rng() * 0.8, z: plant.z + rng() * 2 - 1, y: plant.y + (plant.k === "tree" ? 2.15 : 0.9),
      leaf, start: rng(), duration: 3.4 + 2.5 * rng() };
  });
  root.add(mesh);
  const pose = new T.Object3D();
  mesh.count = seeds.length;
  return (time: number, visible: boolean, pip: Vec3) => {
    mesh.visible = visible;
    if (!visible) return;
    for (const [i, p] of seeds.entries()) {
      const age = (time / p.duration + p.start) % 1;
      const push = breezeAt(p.x, p.z, time);
      pose.position.set(p.x + 2.25 * age + 0.33 * push, p.y - age * (p.leaf ? 1.8 : 0.27) + 0.24 * push,
        p.z + age + 0.13 * Math.sin(i + 4 * time));
      pose.rotation.set(i + time * 2.8, time + 3 * push, age * 4);
      const clear = Math.hypot(pip.x - pose.position.x, pip.z - pose.position.z) > 1.1 && pose.position.y > 0.12;
      pose.scale.setScalar(clear ? (p.leaf ? 0.096 : 0.045) * Math.sin(Math.PI * age) : 0);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export function wildlife(root: T.Group, level: Level, preset: Preset) {
  const sites = flowerSites(root, level);
  const pose = new T.Object3D(), ink = new T.Color();
  const { visitors, motes } = density[preset];
  // The castle fills the old circle, so there the birds fly behind it, higher than its flags
  // and past the lens's reach. They're drawn larger to look the same from further off.
  // At the bottom of the orbit (26.8), keep clear of the 26.24 finial.
  const [high, far, grown] = level.castle ? [28, -50, 1.65] : [12.8, -27, 1];
  let flock: ReturnType<typeof swarm> | undefined;
  let drift: ReturnType<typeof driftingLeaves> | undefined;
  return (time: number, active: boolean, wind: boolean, stage: number, pip: Vec3, eye: T.Vector3, air = time) => {
    if (wind) drift ??= driftingLeaves(root, level, motes);
    drift?.(air, wind, pip);
    const garden = level.id === "keep";
    const open = garden ? Math.min(sites.length, stage) : sites.length;
    const count = !active || !open ? 0 : garden ? Math.min(visitors, open + 1) : visitors;
    if (count && !flock) {
      flock = swarm(visitors);
      root.add(flock.mesh);
    }
    if (!flock) return;
    const { mesh, beat } = flock;
    mesh.visible = count > 0;
    mesh.count = count;
    if (!count) return;
    beat.value = time;
    for (let i = 0; i < count; i++) {
      const bird = (i === 2 || i === 5 || i === 8) && (!garden || stage >= 3);
      const bee = i % 2 === 1;
      const a = i * 2.53 + time * (bee ? 2.16 : 1.06);
      if (bird) {
        const flight = time * 0.19 + i * 0.08;
        pose.position.set(31 * Math.sin(flight), high + 1.2 * Math.sin(a), far + 6 * Math.cos(flight));
        pose.rotation.set(0.28, Math.cos(flight) > 0 ? 1.55 : -1.55, 0.2 * Math.cos(a));
        pose.scale.set(0.69, 0.42, 0.35).multiplyScalar(grown);
        ink.setHex(0x485c77);
      } else {
        const site = (i * 5) % open;
        const hop = bee ? 0 : 0.5 - 0.5 * Math.cos(time * 0.66 + i);
        // Never lead players across the spring or onto the next terrace.
        const next = !garden && site % 2 === 0 && site + 1 < open ? site + 1 : site;
        pose.position.lerpVectors(sites[site], sites[next], hop);
        pose.position.x += (bee ? 0.32 : 0.62) * Math.cos(a);
        pose.position.z += 0.46 * Math.sin(a);
        pose.position.y += (bee ? 0.54 : 0.72) + 0.15 * Math.sin(a * 1.45);
        pose.rotation.set(0.26 * Math.sin(a), -a, 0.13);
        const near = Math.hypot(pip.x - pose.position.x, pip.z - pose.position.z);
        const size = near < 1.15 || pose.position.distanceToSquared(eye) < 4 ? 0 : (bee ? 0.087 : 0.185);
        pose.scale.setScalar(size);
        ink.setHex(bee ? 0xfff6df : i % 4 ? 0x99caff : 0x53dadc);
      }
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, ink);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}
