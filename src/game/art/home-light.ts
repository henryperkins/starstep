import type { FacadeLayout } from "@/game/catalog";
import type { RestoredCourt, SealSurround } from "@/game/restoration";
import { Inlay, type Point } from "@/game/art/inlay";

// Chase the existing ten gems with pairs of leaves from the compass.
// All detail is outside the seal tile faces and the entry headings.
export function homeLight(layout: FacadeLayout, ring: SealSurround) {
  const { half, top, bottom } = ring;
  const b = new Inlay();
  const bronze = 0x76402c, gold = 0xefa737, white = 0xfff1b4;
  const deep = 0x243248, teal = 0x146361, jade = 0x5cc59a;
  const pitch = (half - 1.2) / 4;
  b.at("front", 0, 0, layout.facadeZ + 0.154);
  const bands = [0];
  for (let i = 0; i < 10; i++) {
    const y = top + 0.261, x = (i % 2 ? -1 : 1) * (0.8 + pitch * Math.floor(i / 2));
    for (const s of [-1, 1]) {
      // Keep these leaves below the golden wings and above the stone rail.
      const leaf = (u: number, v: number): Point => [x + u * s * 0.63, y + v * 0.63, 0];
      const a = leaf(0.034, -0.115), tip = leaf(0.348, 0.05);
      const up = leaf(0.183, 0.046), low = leaf(0.187, -0.105);
      b.tri(a, tip, up, bronze, gold, white);
      b.tri(a, low, tip, bronze, teal, gold);
      b.tri(leaf(0.092, -0.098), leaf(0.18, 0.018), tip, jade, white, white);
    }
    bands.push(b.indexCount);
  }
  // The paired laurel is the one embellishment reserved for all sixteen.
  // Keep the stone sockets, their border and the open gate below readable.
  for (const y of [top - 0.05, bottom - 0.034]) {
    b.rect(0, y, 2 * half, 0.114, 0, bronze, white);
    b.rect(0, y, 2 * half, 0.067, 0, teal, jade);
  }
  for (const s of [-1, 1]) {
    const x = s * (half - 0.03);
    b.rect(x, (top + bottom) * 0.5, 0.137, top - bottom, 0, bronze, white);
    b.rect(x, (top + bottom) * 0.5, 0.094, top - bottom, 0, deep, teal);
    for (const y of [top - 0.05, bottom - 0.034]) {
      b.jewel(x, y, 0.205, 0.204, 0, gold, bronze);
      b.jewel(x, y, 0.157, 0.158, 0, white, gold);
      b.jewel(x, y, 0.101, 0.112, 0, teal, deep);
      b.jewel(x, y, 0.065, 0.073, 0, white, jade);
    }
    const centre = (top + bottom) * 0.5;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; ++i) {
        const v = centre + dir * (0.137 + i * 0.235);
        const a: Point = [x, v, 0], mid: Point = [x + s * 0.206, v + dir * 0.127, 0];
        b.tri(a, mid, [x + s * 0.235, v + dir * 0.365, 0], teal, gold, white);
        b.tri(a, mid, [x + s * 0.201, v + dir * 0.02, 0], bronze, white, gold);
      }
    }
    b.jewel(x, centre, 0.129, 0.221, 0, white, gold);
    b.jewel(x, centre, 0.071, 0.126, 0, jade, teal);
  }
  const mesh = b.layer("home-laurel");
  const total = b.indexCount;
  const show = (court: Pick<RestoredCourt, "glow" | "complete" | "finale">, on: boolean) => {
    mesh.visible = on && court.glow > 0;
    const n = bands[Math.round(court.glow * 10)];
    mesh.geometry.setDrawRange(0, court.complete && court.finale ? total : n);
  };
  return { mesh, bands, total, show };
}
