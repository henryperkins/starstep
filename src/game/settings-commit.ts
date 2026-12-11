export function createSliderCommit(commit: (value: number) => void) {
  let pending: number | null = null;
  return {
    input(value: number, dragging: boolean) {
      pending = dragging ? value : null;
      if (!dragging) commit(value);
    },
    finish() {
      const value = pending;
      pending = null;
      if (value !== null) commit(value);
    },
  };
}
