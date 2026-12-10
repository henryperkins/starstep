export function stepMenu(index: number, count: number, dir: -1 | 1) {
  if (count <= 0) return 0;
  return (index + dir + count) % count;
}

export type PadMenuState = { up: boolean; down: boolean; use: boolean };

// A first sample is a baseline, never a newly pressed command.
export function menuEdges(previous: PadMenuState | null, current: PadMenuState): PadMenuState {
  return {
    up: previous !== null && current.up && !previous.up,
    down: previous !== null && current.down && !previous.down,
    use: previous !== null && current.use && !previous.use,
  };
}
