// Clip the rendered trunk base, not its bounding box, against the signed shelf.
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkedInput, runtime } from "../stage7-arrival/checks.mjs";
import { archive, json } from "./sources.mjs";

// Signed x,z coordinates. Subtract an origin before measuring small footprints.
function area(poly) {
  let sum = 0;
  for (let i = 1; i + 1 < poly.length; i++) {
    const [[x, z], [a, b], [c, d]] = [poly[0], poly[i], poly[i + 1]];
    sum += (a - x) * (d - z) - (b - z) * (c - x);
  }
  return Math.abs(sum) / 2;
}

export function shareInside(outline, { min, max }, factor = 1) {
  const total = area(outline);
  assert.ok(Number.isFinite(total) && total > 0, "Degenerate trunk base");
  let polygon = outline;
  for (const [axis, slot] of [
    [0, 0],
    [1, 2],
  ]) {
    const center = (max[slot] + min[slot]) / 2;
    const half = ((max[slot] - min[slot]) * factor) / 2;
    for (const sign of [-1, 1]) {
      const distance = (p) => half - sign * (p[axis] - center);
      const next = [];
      for (const [i, end] of polygon.entries()) {
        const start = polygon.at(i - 1);
        const a = distance(start),
          b = distance(end);
        if (a < 0 !== b < 0) next.push(start.map((v, k) => v + ((end[k] - v) * a) / (a - b)));
        if (b >= 0) next.push(end);
      }
      polygon = next;
    }
  }
  return area(polygon) / total;
}

export function footing(root) {
  const source = "Meadow/manifest.json";
  const m = JSON.parse(checkedInput(root, source, archive[source]));
  assert.equal(m.runtime, runtime);
  let bases;
  const inputs = {};
  for (const profile of ["desktop", "portrait", "landscape"]) {
    const f = "runs/" + profile + "-summit.json";
    inputs[f] = m.outputs[f];
    const r = JSON.parse(checkedInput(join(root, "Meadow"), f, inputs[f]));
    if (!bases) bases = r.bases;
    assert.deepEqual(r.bases, bases);
  }
  assert.deepEqual(
    bases.map((b) => b.shelf),
    [5, 5, 3],
  );
  const details = bases.map(({ shelf, anchor, outline, edge }) => {
    const box = m.course.solids[shelf];
    const { min, max } = box;
    assert.deepEqual([outline.length, anchor.y, edge], [7, max[1], min[0]]);
    const xs = outline.map((p) => p[0]);
    const capEdge = edge - (max[0] - min[0]) * 0.006;
    return {
      anchor,
      outline,
      box,
      capEdge,
      area: area(outline),
      supportedFraction: shareInside(outline, box),
      insideVisibleCapFraction: shareInside(outline, box, 1.012),
      westOverhang: Math.max(0, edge - Math.min(...xs)),
      westOverhangBeyondCap: Math.max(0, capEdge - Math.min(...xs)),
      separation: Math.max(0, edge - Math.max(...xs)),
    };
  });
  return { runtime, inputs, capScale: 1.012, details };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.ok(process.argv[2], "Supply the extracted Stage 7 evidence root");
  process.stdout.write(json(footing(resolve(process.argv[2]))));
}
