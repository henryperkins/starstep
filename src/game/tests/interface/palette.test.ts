import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const styles = readFileSync(new URL("../../../styles.css", import.meta.url), "utf8");

function luminance(hex: string) {
  const linear = hex.match(/.{2}/g)?.map((pair) => {
    const s = Number.parseInt(pair, 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  if (!linear || linear.length !== 3) throw new Error(`Invalid RGB color: ${hex}`);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

test("game text and focus indicators meet the contrast floors of their surfaces", () => {
  const token = (name: string) => {
    const hex = new RegExp(`--color-keep-${name}: #([\\da-f]{6});`).exec(styles)?.[1];
    if (!hex) throw new Error(`Missing game palette token ${name}`);
    return luminance(hex);
  };
  const pairs = [
    ["ink", "paper", 4.5], ["muted", "paper", 4.5], ["bronze", "paper", 4.5],
    ["paper", "coral-deep", 4.5], ["teal", "paper", 4.5], ["gold", "ink", 4.5],
    ["ink", "sky", 3],
  ] as const;
  for (const [a, b, floor] of pairs) {
    const l = [token(a), token(b)].sort((x, y) => y - x);
    const ratio = (l[0] + 0.05) / (l[1] + 0.05);
    assert.ok(ratio >= floor, `${a} on ${b}: ${ratio.toFixed(2)} < ${floor}`);
  }
});
