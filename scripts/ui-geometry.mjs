export function unionArea(rects) {
  const edges = [...new Set(rects.flatMap(({ x, width }) => [x, x + width]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < edges.length; i++) {
    const right = edges[i];
    const left = edges[i - 1];
    const spans = rects.filter((r) => r.x < right && r.x + r.width > left)
      .map(({ y, height }) => [y, y + height]).sort(([a], [b]) => a - b);
    let end = -Infinity;
    let height = 0;
    for (const [from, to] of spans) {
      height += Math.max(0, to - Math.max(from, end));
      end = Math.max(end, to);
    }
    area += (right - left) * height;
  }
  return area;
}

export function overlapping(rects) {
  const pairs = [];
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i];
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j];
      if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) pairs.push([i, j]);
    }
  }
  return pairs;
}

export function undersized(rects, min = 44) {
  return rects.flatMap(({ width, height }, i) => width < min || height < min ? [i] : []);
}
