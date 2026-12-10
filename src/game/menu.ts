export function stepMenu(index: number, count: number, dir: -1 | 1) {
  if (count <= 0) return 0;
  return (index + dir + count) % count;
}
