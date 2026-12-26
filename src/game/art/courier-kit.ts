import * as T from "three";
import { Inlay, turn, type Point } from "./inlay";
import type { PiecePrint } from "./courier-cuts";

const white = 0xffffff;
export const brass = 0xf5b444, shine = 0xffed9d, bronze = 0xa95a23, ink = 0x06434a, deep = 0x03242c;
export const bark = 0x57291d, walnut = 0xa8512c, honey = 0xe69c57;
const sides = ["front", "right", "back", "left"] as const;

export class SchoolBrush extends Inlay {
  private readonly coords: number[] = [];

  private uv(i: number, x: number, y: number) {
    this.coords[2 * i] = Math.round(65535 * x / 1024);
    this.coords[2 * i + 1] = Math.round(65535 * (1 - y / 1024));
  }

  // Follow the four corners of the last quad, including bevels and arches.
  paper([x, y, w, h]: PiecePrint, vertical = false, slope = 0) {
    const first = this.vertexCount - 4;
    this.uv(first, x, vertical ? y : y + h);
    this.uv(first + 1, vertical ? x : x + w, y + h + slope);
    this.uv(first + 2, x + w, vertical ? y + h : y + slope);
    this.uv(first + 3, vertical ? x + w : x, y);
  }

  print(cut: PiecePrint, x: number, y: number, w: number, h: number, z: number,
    low = white, high = low, vertical = false) {
    this.rect(x, y, w, h, z, low, high);
    this.paper(cut, vertical);
  }

  disc(x: number, y: number, radius: number, slot: number) {
    const cx = 56 + slot * 112, cy = 168;
    const p = (a: number): Point => [x + radius * Math.cos(a), y + radius * Math.sin(a), -0.015];
    for (let i = 0; i < 24; i++) {
      const a = turn * i / 24, b = turn * (i + 1) / 24;
      this.tri([x, y, -0.015], p(a), p(b), white);
      this.uv(this.vertexCount - 3, cx, cy);
      this.uv(this.vertexCount - 2, cx + 54 * Math.cos(a), cy - 54 * Math.sin(a));
      this.uv(this.vertexCount - 1, cx + 54 * Math.cos(b), cy - 54 * Math.sin(b));
    }
  }

  stud(x: number, y: number, z: number, size: number) {
    this.rim(x, y, 0, size, z + size * 0.48, shine, 8, 0, turn, z, bronze);
  }

  // Wide courses and tall posts get separate bevels. Keep their cap flat.
  block(x: number, y: number, z: number, w: number, h: number, d: number, low: number,
    high: number, cap: number, bevel = 0) {
    this.at("top", x, y + h, z).rect(0, 0, w - 2 * bevel, d - 2 * bevel, 0, cap);
    this.at("bottom", x, y, z).rect(0, 0, w, d, 0, low);
    this.around(x, y, z, w, d, (len) => {
      const r = len / 2;
      this.rect(0, (h - bevel) / 2, len, h - bevel, 0, low, high);
      if (bevel) this.quad([-r, h - bevel, 0], [r, h - bevel, 0], [r - bevel, h, -bevel],
        [bevel - r, h, -bevel], high, cap);
    });
  }

  around(x: number, y: number, z: number, w: number, d: number, draw: (len: number, side: typeof sides[number]) => void) {
    for (const side of sides) {
      const i = side === "left" ? -1 : side === "right" ? 1 : 0;
      const j = side === "back" ? -1 : side === "front" ? 1 : 0;
      this.at(side, x + i * w / 2, y, z + j * d / 2);
      draw(i ? d : w, side);
    }
  }

  // Turn a profile from the low ring to the high ring. A dark underside
  // and a picked-out facet down one edge keep small brasswork legible.
  lathe(x: number, y: number, z: number, n: number, profile: readonly [number, number, number][]) {
    this.at("front", x, y, z);
    for (let i = 0; i < n; i++) {
      const p = (j: number, [h, r]: number[]): Point => [Math.sin(j * turn / n) * r, h, Math.cos(j * turn / n) * r];
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1], b = profile[k];
        const flash = i === n - 2 && b[2] === brass;
        if (!b[1]) this.tri(p(i, a), p(i + 1, a), p(i, b), a[2], a[2], b[2]);
        else this.quad(p(i, a), p(i + 1, a), p(i + 1, b), p(i, b), a[2], flash ? shine : b[2]);
      }
    }
  }

  override geometry() {
    const g = super.geometry();
    // Solid colours sample the clean white strip beside the stamp rows.
    for (let i = 0; i < this.vertexCount; i++) if (this.coords[2 * i] === undefined) this.uv(i, 1016, 80);
    g.setAttribute("uv", new T.Uint16BufferAttribute(this.coords, 2, true));
    return g;
  }
}
