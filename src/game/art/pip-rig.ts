import * as THREE from "three";
import targets from "../../../docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json" with { type: "json" };

// The approved neutral sculpt includes a single indexed surface and no skin.
// Its authoring order is recorded in pip-craft/report.json. Bind it in memory
// so that the reference, atlas, measuring units and triangle layout stay intact.
export const PIP_SHA256 = "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81";

export function rigPip(geometry: THREE.BufferGeometry, material: THREE.MeshToonMaterial) {
  const position = geometry.getAttribute("position");
  if (position.count !== 5649 || geometry.index?.count !== 31128) throw new Error("Pip sculpt layout changed");

  const bones = targets.joints.map(({ name, rest_local_model }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.fromArray(rest_local_model);
    return bone;
  });
  const byName = new Map(bones.map((b, i) => [b.name, i]));
  function index(name: string) {
    const i = byName.get(name);
    if (i === undefined) throw new Error("Missing Pip joint: " + name);
    return i;
  }
  // The joint file describes absolute targets in model space. Convert children
  // first so each subtraction uses its parent's unmodified rest position.
  for (let i = bones.length - 1; i > 0; i--) {
    const parent = bones[index(targets.joints[i].parent!)];
    bones[i].position.sub(parent.position);
    parent.add(bones[i]);
  }
  const joints = new THREE.Uint16BufferAttribute(new Uint16Array(position.count * 4), 4);
  const weights = new THREE.Float32BufferAttribute(new Float32Array(position.count * 4), 4);
  const smooth = THREE.MathUtils.smoothstep;
  function bind(i: number, a: string, b: string = a, t = 0) {
    joints.setXYZW(i, index(a), index(b), 0, 0);
    weights.setXYZW(i, 1 - t, t, 0, 0);
  }
  // Ranges below are inclusive vertices in the SHA-pinned GLB. Never select
  // just by position: the tail and coat, or sleeves and body, can overlap.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const side = x > 0 ? ".L" : ".R";
    if ((i >= 947 && i <= 1146) || (i >= 1272 && i <= 1471)) {
      bind(i, "head", "ear" + side, smooth(y, 0.42, 0.56));
    } else if (i <= 3085) {
      bind(i, "head");
    } else if (i <= 3519) {
      bind(i, "pelvis", "spine", smooth(y, -0.21, 0.02));
    } else if (i <= 4895) {
      // Mirrored sleeves, paws, leg, sole, boot and gaiter have the same layout.
      const offset = (i - 3520) % 688;
      if (offset < 186) {
        bind(i, "upperArm" + side, "forearm" + side, smooth(-y, 0.085, 0.19));
      } else if (offset < 313) {
        bind(i, "forearm" + side, "hand" + side, smooth(-y, 0.21, 0.255));
      } else if (offset < 393) {
        bind(i, "thigh" + side, "shin" + side, smooth(-y, 0.305, 0.403));
      } else {
        bind(i, "shin" + side, "foot" + side, smooth(-y, 0.395, 0.48));
      }
    } else if (i <= 5161) {
      bind(i, "spine", "scarf.front.01", smooth(z, 0.05, 0.17));
    } else if (i <= 5347) {
      bind(i, "scarf.back" + side + ".01", "scarf.back" + side + ".02", smooth(-y, -0.04, 0.06));
    } else if (i <= 5425) {
      bind(i, "scarf.front.02");
    } else if (z > -0.32) {
      bind(i, "tail.01", "tail.02", smooth(-z, 0.21, 0.32));
    } else {
      bind(i, "tail.02", "tail.03", smooth(-z, 0.32, 0.49));
    }
  }
  geometry.setAttribute("skinIndex", joints);
  geometry.setAttribute("skinWeight", weights);
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.name = "Pip";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(bones[index("root")]);
  mesh.bind(new THREE.Skeleton(bones));
  // Keep a conservative sphere through arm lifts, wall kicks and the tail arc.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.35);

  const bone = (name: string) => bones[index(name)];
  const limb = (side: ".L" | ".R") => ({
    sign: side === ".L" ? 1 : -1,
    ear: bone("ear" + side), upper: bone("upperArm" + side), elbow: bone("forearm" + side),
    paw: bone("hand" + side), hip: bone("thigh" + side), knee: bone("shin" + side),
    ankle: bone("foot" + side), scarf: bone("scarf.back" + side + ".01"), tip: bone("scarf.back" + side + ".02"),
  });
  return {
    mesh, pelvis: bone("pelvis"), spine: bone("spine"), head: bone("head"),
    tail: [bone("tail.01"), bone("tail.02"), bone("tail.03")],
    collar: bone("scarf.front.01"), clasp: bone("scarf.front.02"),
    limbs: [limb(".L"), limb(".R")],
  };
}
export type PipRig = ReturnType<typeof rigPip>;
