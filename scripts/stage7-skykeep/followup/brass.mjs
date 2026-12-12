// Draw a single saved finish. Unearned and pending tiles keep their first study maps.
export async function installBrass() {
  const { world } = window.__camQa;
  const src = performance
    .getEntriesByType("resource")
    .find((e) => new URL(e.name).pathname.endsWith("/deps/three.js"));
  const T = await import(src.name);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 128, 128);
  const poly = (fill, ...pts) => {
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const plate = (r, k, fill) =>
    poly(
      fill,
      [-r + k, -r],
      [r - k, -r],
      [r, -r + k],
      [r, r - k],
      [r - k, r],
      [-r + k, r],
      [-r, r - k],
      [-r, -r + k],
    );
  // The lip is continuous through the corners. Leave the broken corners to pending.
  plate(65, 0, "#75421f");
  plate(61, 9, "#fff8bd");
  poly("#a95c1e", [-61, 47], [61, -50], [61, 52], [52, 61], [-52, 61], [-61, 52]);
  plate(56, 7, "#e6a11e");
  plate(52, 6, "#ffdf6c");
  poly("#ffeb8c", [-52, 22], [-52, -46], [-46, -52], [46, -52], [52, -46], [52, -22]);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    poly("#a96720", [-44, -39], [-39, -44], [-34, -39], [-39, -34]);
    poly("#fff6ab", [-43, -40], [-39, -44], [-35, -40], [-39, -36]);
  }
  const rose = [
    [0, -48],
    [15, -15],
    [48, 0],
    [15, 15],
    [0, 48],
    [-15, 15],
    [-48, 0],
    [-15, -15],
  ];
  poly("#9a5721", ...rose);
  ctx.scale(0.81, 0.81);
  const cuts = [
    "#fffdeb",
    "#fff5b7",
    "#fffef3",
    "#ffe794",
    "#fffbe0",
    "#ffeda3",
    "#fffef2",
    "#fff6be",
  ];
  rose.forEach((p, i) => poly(cuts[i], [0, 0], p, rose[(i + 1) % 8]));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  // The first study switches materials only during render. Borrow just that
  // draw call, restore every map and the renderer before leaving the frame.
  const draw = window.renderInlay;
  window.brassFrame = (data, hold = false) => {
    const { renderer, restoration } = world;
    const render = renderer.render;
    const ids = data.seals.filter((s) => s.state === "lit").map((s) => s.id);
    const replaced = [];
    let frame;
    try {
      renderer.render = function (scene, camera) {
        if (restoration.beacon.visible) {
          // Retain the art frame for a screenshot with the real in-page HUD.
          // The caller redraws the signed world before releasing the frame hold.
          if (!hold) return render.call(this, scene, camera);
          return;
        }
        const originals = new Map();
        try {
          for (const { face } of restoration.tiles) {
            if (!ids.includes(face.name)) continue;
            const mat = face.material;
            if (!mat.map) throw Error("Missing study map");
            if (!originals.has(mat)) originals.set(mat, mat.map);
            mat.map = texture;
            replaced.push(face.name);
          }
          return render.call(this, scene, camera);
        } finally {
          for (const [material, map] of originals) material.map = map;
        }
      };
      frame = draw(data);
    } finally {
      renderer.render = render;
    }
    if (JSON.stringify(replaced) !== JSON.stringify(ids)) throw Error("Saved ID mismatch");
    return { ...frame, replaced };
  };
  window.disposeBrass = () => texture.dispose();
  return canvas.toDataURL();
}
