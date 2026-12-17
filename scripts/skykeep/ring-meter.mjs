// This function runs inside a held diagnostic page. The last draw is always
// the real game with the normal material, before the full-page screenshot.
export function installMeter() {
  const { world, canvas } = window.__camQa;
  const { camera } = world;
  const w = canvas.width,
    h = canvas.height;
  if (devicePixelRatio !== 1 || w !== innerWidth || h !== innerHeight)
    throw Error("The trace requires a one-to-one canvas and CSS viewport");
  const buffer = document.createElement("canvas");
  buffer.width = w;
  buffer.height = h;
  const ctx = buffer.getContext("2d", { willReadFrequently: true });
  const v = camera.position.clone();
  function screen() {
    v.project(camera);
    return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2];
  }
  function bounds(points) {
    const x = points.map((p) => p[0]),
      y = points.map((p) => p[1]);
    return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
  }
  function regions(mesh) {
    const attr = mesh.geometry.attributes.position;
    const points = Array.from({ length: attr.count }, (_, i) => {
      v.fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
      return screen();
    });
    // Invert addTablet's UVs. These rectangles contain paint, including
    // background between letters. They are not OCR or glyph masks.
    const patch = (x1, y1, x2, y2) =>
      [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ].map(([x, y]) => {
        v.set((x / 512 - 0.5) * 1.91, 0.51 + (1 - y / 640) * 2.419, 0).applyMatrix4(
          mesh.matrixWorld,
        );
        return screen();
      });
    return {
      tablet: points,
      name: patch(35, 400, 477, 496),
      mark: patch(76, 502, 152, 589),
      cost: patch(163, 502, 430, 589),
      symbol: patch(46, 160, 466, 388),
    };
  }
  function meter(points, normal, dark, hud, left, top, stride) {
    const box = bounds(points),
      [l, t, r, b] = box;
    const width = Math.max(0, Math.min(w, r) - Math.max(0, l)) / (r - l);
    // Sample the interior of the projected polygon at pixel centres. A black
    // material override at submission retains the real depth and cover pass.
    let area = 0,
      pixels = 0,
      outsideHud = 0;
    for (let y = Math.max(0, Math.ceil(t - 0.5)); y < Math.min(b - 0.5, h); y++) {
      const row = y + 0.5;
      let min = w,
        max = 0;
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i],
          [x2, y2] = points[(i + 1) % points.length];
        if (y1 > row === y2 > row) continue;
        const x = x1 + ((x2 - x1) * (row - y1)) / (y2 - y1);
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
      const blocks = hud.filter((rect) => rect[1] <= row && row < rect[3]);
      for (let x = Math.max(0, Math.ceil(min - 0.5)); x < Math.min(max - 0.5, w); x++) {
        area++;
        const j = 4 * ((y - top) * stride + x - left);
        if (normal[j] === dark[j] && normal[j + 1] === dark[j + 1] && normal[j + 2] === dark[j + 2])
          continue;
        pixels++;
        if (!blocks.some((rect) => x + 0.5 >= rect[0] && x + 0.5 < rect[2])) outsideHud++;
      }
    }
    return {
      box,
      width,
      contained: l >= 0 && t >= 0 && r <= w && b <= h,
      area,
      pixels,
      outsideHud,
    };
  }
  window.__camQa.measure = (sim, course) => {
    const mesh = world.scene.getObjectByName("gate-" + course);
    const hud = [...document.querySelectorAll("[data-hud-surface],button")]
      .filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
      .map((el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        return [left, top, right, bottom];
      })
      .filter(([l, t, r, b]) => l < r && t < b);
    const { pos } = sim.player;
    const body = [-0.58, 0, 0.58].map((dy) => {
      v.set(pos.x, pos.y + dy, pos.z);
      return screen();
    });
    const landing = world.landingAnchor();
    const disc = landing && (v.fromArray(landing.point), screen());
    mesh.updateWorldMatrix(true, false);
    const patches = regions(mesh);
    const [l, t, r, b] = bounds(patches.tablet);
    const x = Math.max(0, Math.floor(l)),
      y = Math.max(0, Math.floor(t));
    const sw = Math.min(w, Math.ceil(r)) - x,
      sh = Math.min(h, Math.ceil(b)) - y;
    const read = () => {
      ctx.drawImage(canvas, x, y, sw, sh, x, y, sw, sh);
      return ctx.getImageData(x, y, sw, sh).data;
    };
    let normal, dark;
    if (sw > 0 && sh > 0) {
      const render = world.renderer.render;
      try {
        world.renderer.render = function (...args) {
          const color = mesh.material.color,
            saved = color.clone();
          try {
            color.setRGB(0, 0, 0);
            return render.apply(this, args);
          } finally {
            color.copy(saved);
          }
        };
        world.render(sim);
        dark = read();
      } finally {
        world.renderer.render = render;
      }
    }
    world.render(sim);
    if (dark) normal = read();
    const result = { hud, body, disc };
    for (const [name, poly] of Object.entries(patches))
      result[name] = meter(poly, normal, dark, hud, x, y, sw);
    return result;
  };
}
