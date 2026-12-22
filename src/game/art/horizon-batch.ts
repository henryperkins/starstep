import * as T from "three";

// The horizon wraps all the way around the course. Preserve the exact
// back-to-front brush order, but submit only contiguous groups of strokes
// whose local bounds meet the current projection. No sorting or new draws.
// `stir` is how far the breeze may carry a vertex while the scenery is alive.
export function horizonBatch(mesh: T.Mesh, sweeps: readonly { first: number; end: number; travel: number }[] = [],
  stir?: (vertex: number) => number) {
  const { geometry } = mesh;
  const index = geometry.index!;
  const vertices = geometry.getAttribute("position");
  const original = index.array.slice();
  const earlier = geometry.drawRange.count;
  const span = 48 * 3;
  const blocks: T.Box3[] = [], roomy: T.Box3[] = [];
  const corner = new T.Vector3();
  for (let i = 0; i < original.length; i += span) {
    const box = new T.Box3();
    let margin = 0, extra = 0;
    for (let n = i, end = Math.min(original.length, i + span); n < end; n++) {
      const id = original[n];
      box.expandByPoint(corner.fromBufferAttribute(vertices, id));
      for (const sweep of sweeps)
        if (id >= sweep.first && id < sweep.end) margin = Math.max(margin, sweep.travel);
      if (stir) extra = Math.max(extra, stir(id));
    }
    // A margin absorbs roundoff at grazing angles and portrait edges.
    blocks.push(box.expandByScalar(.25 + margin));
    roomy.push(extra ? box.clone().expandByScalar(extra) : box);
  }
  index.setUsage(T.DynamicDrawUsage);
  const visible = new Uint8Array(blocks.length).fill(1);
  const projection = new T.Matrix4();
  const frustum = new T.Frustum();

  let limited = false;
  function prepare(camera: T.Camera, active = true, alive = false) {
    const bounds = alive ? roomy : blocks;
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    frustum.setFromProjectionMatrix(projection);
    let dirty = limited !== active;
    limited = active;
    for (let n = 0; n < blocks.length; n++) {
      const draw = Number(!active || frustum.intersectsBox(bounds[n]));
      if (draw !== visible[n]) {
        visible[n] = draw;
        dirty = true;
      }
    }
    if (!dirty) return;
    let count = 0;
    for (let n = 0; n < blocks.length; ++n) {
      if (!visible[n]) continue;
      const end = Math.min((n + 1) * span, original.length);
      for (let i = n * span; i < end; ++i) index.array[count++] = original[i];
    }
    geometry.setDrawRange(0, active ? count : earlier);
    if (count) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
  }
  return prepare;
}
