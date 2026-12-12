// Plain HTTP on a phone may not expose SubtleCrypto. Use the same SHA-256 in both paths.
const K = [];
const initial = [];
for (let i = 2; K.length < 64; i++) {
  let prime = true;
  for (let j = 2; j * j <= i; j++)
    if (i % j === 0) {
      prime = false;
      break;
    }
  if (prime) {
    if (initial.length < 8) initial.push(((Math.sqrt(i) % 1) * 4294967296) >>> 0);
    K.push(((Math.cbrt(i) % 1) * 4294967296) >>> 0);
  }
}
const rotr = (a, b) => (a >>> b) | (a << (32 - b));
const hex = (data) => Array.from(data, (x) => x.toString(16).padStart(2, "0")).join("");
export function portableSha(data) {
  const len = data.byteLength,
    block = new Uint8Array(Math.ceil((len + 9) / 64) * 64),
    view = new DataView(block.buffer);
  block.set(data);
  block[len] = 128;
  view.setUint32(block.length - 8, Math.floor(len / 536870912));
  view.setUint32(block.length - 4, len * 8);
  const state = initial.slice(),
    w = new Uint32Array(64);
  for (let at = 0; at < block.length; at += 64) {
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getUint32(at + 4 * i);
      else {
        const x = w[i - 15],
          y = w[i - 2];
        w[i] =
          w[i - 16] +
          (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) +
          w[i - 7] +
          (rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10));
      }
      const t = h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i];
      const u = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c));
      h = g;
      g = f;
      f = e;
      e = (d + t) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t + u) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => (state[i] = (state[i] + v) >>> 0));
  }
  return state.map((v) => v.toString(16).padStart(8, "0")).join("");
}
export async function sha(source) {
  const bytes =
    typeof source === "string"
      ? new TextEncoder().encode(source)
      : source instanceof ArrayBuffer
        ? new Uint8Array(source)
        : new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
  return crypto.subtle
    ? hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))
    : portableSha(bytes);
}
export const hashJson = (value) => sha(JSON.stringify(value));
