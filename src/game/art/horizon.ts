import * as T from "three";

// One translucent mesh, built from the back ridge forward. Use full turns
// and stitch the last strip to the first column so an orbit has no seam.
export function skykeepHorizon() {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const mist = new T.Color(0xf3f5d0);
  const sunlit = new T.Color(0xffe7bb);
  const shade = new T.Color();
  const count = 384;
  function ridge(radius: number, ink: number, opacity: number, height: (a: number) => number) {
    const base = positions.length / 3;
    const tint = new T.Color(ink);
    const step = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const a = i * step;
      const h = height(a);
      const x = Math.sin(a) * radius;
      const z = -Math.cos(a) * radius;
      // Broken sloping highlights. No horizontal caps, repeated platforms
      // or dark rims against the playable grass or the stone steps.
      const slope = T.MathUtils.clamp((height(a + step) - height(a - step)) * 6, -1, 1);
      const light = Math.max(0, 0.5 + slope * Math.cos(a) * 0.5);
      shade.copy(tint).lerp(sunlit, light * 0.22);
      positions.push(x, h * radius, z, x, (h - 0.025 - light * 0.03) * radius, z, x, -radius * 0.32, z);
      colors.push(shade.r, shade.g, shade.b, opacity, tint.r, tint.g, tint.b, opacity,
        mist.r, mist.g, mist.b, 0);
      const col = base + i * 3;
      const next = base + ((i + 1) % count) * 3;
      for (let j = 0; j < 2; j++) {
        indices.push(col + j, col + j + 1, next + j, next + j, col + j + 1, next + j + 1);
      }
    }
  }
  const { sin, cos } = Math;
  ridge(152, 0xa5bddd, 0.57, a =>
    0.09 + 0.047 * sin(5 * a) + 0.045 * cos(9 * a) + 0.026 * sin(18 * a) + 0.011 * cos(38 * a));
  ridge(125, 0x769dbd, 0.6, a =>
    0.018 + 0.046 * sin(4 * a + 2) + 0.025 * cos(12 * a) + 0.011 * sin(36 * a));
  ridge(103, 0x4c909e, 0.64, a =>
    -0.043 + 0.027 * cos(8 * a) + 0.018 * sin(14 * a) + 0.004 * cos(107 * a));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    transparent: true, side: T.DoubleSide, vertexColors: true, depthWrite: false, fog: false,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = -10;
  mesh.name = "skykeep-distant-ridges";
  return mesh;
}
