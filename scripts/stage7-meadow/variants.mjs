// Study-only presentation switches. Reuse the Arrival paint, GLB instances and signed terrain.
import * as T from "three";
import { coinFace } from "./meadow-pass/materials.mjs";
import { requireThat as check } from "./look.mjs";

export async function trials(world, sim, art, parts, digest, coinDigest) {
  const rim = coinFace();
  const raw = Uint8Array.from(atob(rim.toDataURL().split(",")[1]), (c) => c.charCodeAt(0));
  check((await digest(raw)) === coinDigest, "Coin paint differs from the archived Meadow study");
  const map = new T.CanvasTexture(rim);
  map.colorSpace = T.SRGBColorSpace;
  const stamped = new T.MeshToonMaterial({ map, gradientMap: world.grad, emissive: 0x39210a });
  const original = world.coins.material;
  const post = sim.level.props.find((p) => p.k === "post");
  check(post.x === 0 && post.y === 0 && post.z === 16.2, "Post anchor");
  const pieces = world.levelRoot.children.filter(
    (o) =>
      o.isMesh &&
      o.position.x === post.x &&
      o.position.z === post.z &&
      ["CylinderGeometry", "BoxGeometry"].includes(o.geometry.type),
  );
  check(
    pieces.length === 2 && pieces[0].position.y === 0.45 && pieces[1].position.y === 0.92,
    "Post meshes",
  );
  const y = pieces.map((o) => o.position.y);
  const shapes = new Map(),
    instances = new Map(),
    matrix = new T.Matrix4();
  for (const batch of world.scene.children.filter((o) => o.isInstancedMesh)) {
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      const [x, h, z] = matrix.elements.slice(12, 15);
      const place = art.anchors.find((a) => Math.hypot(a.x - x, a.y - h, a.z - z) < 1e-5);
      check(place && place.support !== null, "Unidentified foliage");
      shapes.set(place.name, batch);
      instances.set(place, { batch, i });
    }
  }
  check(instances.size === 8, "Supported foliage count");
  const extra = art.anchors
    .filter((a) => a.support === null)
    .map((a) => {
      const source = shapes.get(a.name);
      const obj = new T.Mesh(source.geometry, source.material);
      obj.position.set(a.x, a.y, a.z);
      obj.scale.setScalar(a.s);
      obj.castShadow = obj.receiveShadow = true;
      obj.visible = false;
      world.scene.add(obj);
      return obj;
    });
  check(extra.length === 2, "Held trees changed");
  const bases = art.anchors
    .filter((a) => a.k === "tree" && (a.support === null || a.support === 3))
    .map((a) => {
      const positions = shapes.get(a.name).geometry.attributes.position;
      const ring = new Map();
      for (let i = 0; i < positions.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(positions, i);
        if (Math.abs(p.y) > 1e-6 || Math.hypot(p.x, p.z) < 1e-6) continue;
        const point = [a.x + p.x * a.s, a.z + p.z * a.s];
        ring.set(point.map((n) => n.toFixed(6)).join(","), point);
      }
      const outline = [...ring.values()].sort(
        ([x, z], [u, v]) => Math.atan2(z - a.z, x - a.x) - Math.atan2(v - a.z, u - a.x),
      );
      check(outline.length === 7, "Tree base changed");
      const shelf = a.support ?? 5,
        edge = sim.solids[shelf].min[0];
      return {
        anchor: a,
        shelf,
        edge,
        outline,
        centerMargin: a.x - edge,
        west: Math.min(...outline.map((p) => p[0])),
        east: Math.max(...outline.map((p) => p[0])),
      };
    });
  const pom = { start: 0, end: 0 };
  let triangles = 0;
  for (const part of parts) {
    if (part.role === "pom") {
      pom.start = triangles;
      pom.end = triangles + part.triangles;
    }
    triangles += part.triangles;
  }
  check(triangles === 10376 && pom.end - pom.start === 400, "Pip face order");
  function select(variant) {
    check(
      ["native", "held", "trees", "original", "short", "rim"].includes(variant),
      "Unknown presentation",
    );
    art.select(variant === "native" ? "graybox" : "A");
    extra.forEach((o) => (o.visible = variant === "trees"));
    const scale = ["short", "rim"].includes(variant) ? 0.58 / 0.96 : 1;
    pieces.forEach((o, i) => {
      o.scale.y = scale;
      o.position.y = post.y + (y[i] - post.y) * scale;
    });
    world.coins.material = variant === "rim" ? stamped : original;
    const height = pieces[1].position.y + 0.04 * pieces[1].scale.y - post.y;
    check(Math.abs(height - 0.96 * scale) < 1e-7, "Post height");
    return {
      postHeight: height,
      rim: world.coins.material === stamped,
      addedTrees: extra.filter((o) => o.visible).length,
    };
  }
  function dispose() {
    select("native");
    extra.forEach((o) => o.removeFromParent());
    stamped.dispose();
    map.dispose();
  }
  return { select, dispose, pieces, extra, bases, pom, instances };
}
