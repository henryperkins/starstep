// Detached finish study. The inlay atlas is drawn from the approved craft vocabulary.
// Run inside the signed Vite camera fixture, never imported by the game.
export async function mountInlay(model) {
  const entry = performance
    .getEntriesByType("resource")
    .find((r) => new URL(r.name).pathname.endsWith("/deps/three.js"));
  if (!entry) throw Error("Run against the signed Vite development server");
  const T = await import(entry.name);
  const { GLTFLoader } = await import("/node_modules/three/examples/jsm/loaders/GLTFLoader.js");
  const { world, canvas } = window.__camQa;
  const gltf = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(model), (c) => c.charCodeAt(0)).buffer,
    "",
  );
  const pip = gltf.scene.getObjectByName("Pip");
  if (pip.geometry.index.count !== 31128) throw Error("Unexpected reference geometry");
  const original = pip.material;
  const toon = (map) => new T.MeshToonMaterial({ map, gradientMap: world.grad });
  pip.material = toon(original.map);
  pip.castShadow = true;
  const maps = {};
  const finishes = {};
  // Common recess. Split perimeter on unsaved tiles, solid raised brass on saved tiles.
  function panel(state) {
    const paper = document.createElement("canvas");
    paper.width = paper.height = 256;
    const c = paper.getContext("2d");
    c.scale(2, 2);
    c.translate(64, 64);
    c.lineJoin = "round";
    const lit = state === "lit",
      pending = state === "pending";
    function path(pts, color) {
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    function cut(r, k, color) {
      path(
        [
          [-r + k, -r],
          [r - k, -r],
          [r, -r + k],
          [r, r - k],
          [r - k, r],
          [-r + k, r],
          [-r, r - k],
          [-r, -r + k],
        ],
        color,
      );
    }
    const dark = lit ? "#794324" : "#4B4141",
      gold = "#D9A548";
    cut(65, 0, dark);
    cut(61, 8, lit ? "#FFE8A0" : "#B5A087");
    path(
      [
        [-61, 52],
        [61, -50],
        [61, 53],
        [53, 61],
        [-53, 61],
      ],
      lit ? "#8F5124" : "#71604F",
    );
    cut(55, 7, lit ? gold : "#887667");
    cut(48, 6, lit ? "#CD892B" : "#665955");
    cut(44, 5, lit ? "#EDB941" : "#807167");
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      if (pending) {
        path(
          [
            [-62, -20],
            [-62, -53],
            [-53, -62],
            [-20, -62],
            [-20, -38],
            [-36, -38],
            [-38, -36],
            [-38, -20],
          ],
          "#432F29",
        );
        path(
          [
            [-61, -23],
            [-61, -53],
            [-53, -61],
            [-23, -61],
            [-23, -43],
            [-40, -43],
            [-43, -40],
            [-43, -23],
          ],
          "#FFDB84",
        );
      } else
        path(
          [
            [-39, -36],
            [-36, -39],
            [-33, -36],
            [-36, -33],
          ],
          lit ? "#FFF2B4" : "#B4A08A",
        );
    }
    const pts = [
      [0, -40],
      [11, -11],
      [39, 0],
      [11, 11],
      [0, 40],
      [-11, 11],
      [-39, 0],
      [-11, -11],
    ];
    path(pts, lit ? "#96581B" : "#C2AA8A");
    c.translate(0, lit ? 0 : -2);
    c.scale(0.88, 0.88);
    const facets = lit
      ? ["#FFFABC", "#FDE792", "#FFEAA3", "#FFF9B5", "#FDDF77", "#FFF9CB", "#FFF5AB", "#FFFFD0"]
      : ["#5D4C46", "#483F3C", "#554B47", "#A7957D", "#73665C", "#A7957D", "#5B5049", "#493F3B"];
    pts.forEach((p, i) => path([[0, 0], p, pts[(i + 1) % 8]], facets[i]));
    maps[state] = paper.toDataURL();
    const texture = new T.CanvasTexture(paper);
    texture.colorSpace = T.SRGBColorSpace;
    return toon(texture);
  }
  for (const state of ["inactive", "pending", "lit"]) finishes[state] = panel(state);
  const glyph = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 0.424 : 0.178,
      a = (Math.PI * i) / 4;
    glyph[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  glyph.closePath();
  const geometry = new T.ExtrudeGeometry(glyph, {
    depth: 0.052,
    bevelSegments: 1,
    bevelThickness: 0.018,
    bevelSize: 0.021,
    steps: 1,
  });
  const enamel = (color) => new T.MeshToonMaterial({ color, gradientMap: world.grad });
  const brass = enamel("#D9A548"),
    stone = enamel("#635650"),
    honey = enamel("#FFE4A2"),
    shade = enamel("#453D39");
  const socket = new T.Mesh(
    new T.CylinderGeometry(0.486, 0.49, 0.041, 12).rotateX(Math.PI / 2),
    shade,
  );
  const star = new T.Mesh(geometry, brass),
    inset = new T.Mesh(geometry, stone);
  star.position.z = 0.036;
  inset.position.z = 0.127;
  inset.scale.set(0.57, 0.57, 0.5);
  socket.add(star, inset);
  window.renderInlay = ({ seals, beacon }) => {
    const { hero, restoration } = world;
    const old = hero.children.map((obj) => [obj, obj.visible]);
    const tileState = restoration.tiles.map((t) => [t.face.material, t.outline.visible]);
    const oldBeacon = restoration.beacon;
    const lights = [];
    world.scene.traverse((o) => {
      if (o.isLight) lights.push(o.id);
    });
    const camera = world.camera.matrixWorldInverse.clone();
    const projection = world.camera.projectionMatrix.clone();
    let result;
    try {
      old.forEach(([obj]) => {
        obj.visible = false;
      });
      hero.add(pip);
      for (const [i, t] of restoration.tiles.entries()) {
        if (t.face.name !== seals[i].id) throw Error("Manifest order changed");
        t.face.material = finishes[seals[i].state];
        t.outline.visible = false;
      }
      oldBeacon.visible = false;
      socket.position.copy(oldBeacon.position);
      oldBeacon.parent.add(socket);
      star.material = { inactive: stone, pending: honey, lit: brass }[beacon.expected];
      inset.material = { inactive: shade, pending: stone, lit: honey }[beacon.expected];
      world.render(window.__camQa.sim);
      const png = canvas.toDataURL();
      const now = [];
      world.scene.traverse((o) => {
        if (o.isLight) now.push(o.id);
      });
      const sole = new T.Box3().setFromObject(pip, true).min.y;
      if (
        Math.abs(sole) > 0.00001 ||
        !camera.equals(world.camera.matrixWorldInverse) ||
        !projection.equals(world.camera.projectionMatrix) ||
        String(now) !== String(lights)
      )
        throw Error("Study drift");
      result = { png, sole, counts: world.renderCounts(), three: T.REVISION, lights: now.length };
    } finally {
      pip.removeFromParent();
      old.forEach(([obj, vis]) => {
        obj.visible = vis;
      });
      restoration.tiles.forEach((t, i) => {
        [t.face.material, t.outline.visible] = tileState[i];
      });
      socket.removeFromParent();
      oldBeacon.visible = true;
    }
    world.render(window.__camQa.sim);
    result.restored = canvas.toDataURL();
    return result;
  };
  window.disposeInlay = () => {
    for (const m of [...Object.values(finishes), pip.material]) {
      m.map.dispose();
      m.dispose();
    }
    for (const resource of [
      geometry,
      socket.geometry,
      pip.geometry,
      brass,
      stone,
      honey,
      shade,
      original,
    ])
      resource.dispose();
  };
  return maps;
}
