export type Box = { left: number; top: number; right: number; bottom: number };

const gap = 8;

/**
 * Where words can go in `space`, the top of a touch screen: between the status cards,
 * under them, or under or beside a card that hangs lower. `all` is everything on the screen.
 * One can be too narrow or too short to use, so the caller tries them in order.
 */
export function clearings(space: Box, all: readonly Box[]): Box[] {
  const middle = (space.left + space.right) / 2;
  const cards = all.filter(card => card.top < space.bottom), highest = Math.min(...cards.map(card => card.top));
  const row = cards.filter(card => card.top < highest + 40);
  // The cards can sit a little nearer the sides.
  const left = Math.min(space.left, ...row.map(card => card.left));
  const right = Math.max(space.right, ...row.map(card => card.right));
  const inner = {
    left: Math.max(left, ...row.filter(card => card.right <= middle + gap).map(card => card.right + gap)),
    right: Math.min(right, ...row.filter(card => card.right > middle + gap).map(card => card.left - gap)),
  };
  const under = Math.max(space.top, ...row.map(card => card.bottom + gap));
  /** As far down as the space goes, or the first card in the way. */
  const open = (left: number, right: number, top: number): Box => ({ left, right, top,
    bottom: Math.min(space.bottom, ...cards.filter(card => card.bottom > top && card.left < right && card.right > left).map(card => card.top - gap)) });
  const places = [open(inner.left, inner.right, space.top), open(left, right, under)];
  const hanging = cards.filter(card => card.bottom > under);
  if (hanging.length) {
    const lower = Math.max(...hanging.map(card => card.bottom + gap));
    const beside = Math.min(right, ...hanging.filter(card => card.left > middle).map(card => card.left - gap));
    places.push(open(left, right, lower), open(left, beside, under));
  }
  return places;
}
