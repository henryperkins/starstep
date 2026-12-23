export type Box = { left: number; top: number; right: number; bottom: number };

const gap = 8;
/** Standing still, Pip starts 39% of the way down the picture on every screen. */
const cap = 0.385;

/**
 * Where words can go at the top of a touch screen: between the status cards,
 * under them, or under or beside a card that hangs lower. `cards` is everything already there.
 * One can be too narrow or too short to use, so the caller tries them in order.
 */
export function clearings(screen: Box, cards: readonly Box[]): Box[] {
  const middle = (screen.left + screen.right) / 2, floor = screen.top + (screen.bottom - screen.top) * cap;
  const top = Math.min(screen.top + 12, ...cards.map(card => card.top));
  const row = cards.filter(card => card.top < top + 40);
  const left = Math.min(screen.left + 12, ...row.map(card => card.left));
  const right = Math.max(screen.right - 12, ...row.map(card => card.right));
  const inner = {
    left: Math.max(left, ...row.filter(card => card.right <= middle + gap).map(card => card.right + gap)),
    right: Math.min(right, ...row.filter(card => card.right > middle + gap).map(card => card.left - gap)),
  };
  const under = Math.max(top, ...row.map(card => card.bottom + gap));
  /** As far down as Pip's cap, or the first card in the way. */
  const open = (left: number, right: number, top: number): Box => ({ left, right, top,
    bottom: Math.min(floor, ...cards.filter(card => card.bottom > top && card.left < right && card.right > left).map(card => card.top - gap)) });
  const hanging = cards.filter(card => card.bottom > under && card.top < floor);
  const lower = Math.max(under, ...hanging.map(card => card.bottom + gap));
  const beside = Math.min(right, ...hanging.filter(card => card.left > middle).map(card => card.left - gap));
  return [open(inner.left, inner.right, top), open(left, right, under), open(left, right, lower), open(left, beside, under)];
}
