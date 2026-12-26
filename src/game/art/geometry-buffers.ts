import { BufferAttribute, BufferGeometry } from "three";

// For static, non-interleaved artwork. Surface shading edits colours in place
// and adds UVs, so each visit owns its colours, attributes and draw range.
export function mountGeometry(attributes: BufferGeometry["attributes"], index?: BufferAttribute | null) {
  const geometry = new BufferGeometry();
  for (const [key, { array, itemSize, normalized }] of Object.entries(attributes)) {
    geometry.setAttribute(key, new BufferAttribute(key === "color" ? array.slice() : array, itemSize, normalized));
  }
  if (index) geometry.setIndex(new BufferAttribute(index.array, 1));
  return geometry;
}
