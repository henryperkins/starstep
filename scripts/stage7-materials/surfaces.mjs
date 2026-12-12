// The signed pass keeps every native position, normal, index and world transform.
// Only UVs and group-to-material assignments on the specified faces are changed.
import * as T from "three";
import { buildStudy } from "./field-study/forms.mjs";
import { meadowTop } from "./meadow-pass/materials.mjs";
import { check } from "./protocol.mjs";

const target = new Set([0, 1, 7]);
function remapBatch(mesh, solids, kind, art, fit, owned) {
  const grass = kind === "grass" || kind === "dirt",
    cap = kind === "grass" || kind === "plank";
  const order = solids
    .map((s, i) => [s, i])
    .filter(([s]) => s.mat === (grass ? "grass" : "wood") && !s.move);
  const src = mesh.geometry,
    original = mesh.material;
  const { position: p, normal: n, uv: base } = src.attributes;
  check(
    p.count === 24 * order.length && src.index.count === 36 * order.length,
    "Signed material batching " + kind,
  );
  const uv = base.clone(),
    g = new T.BufferGeometry();
  owned.add(g);
  g.setAttribute("position", p);
  g.setAttribute("normal", n);
  g.setIndex(src.index);
  g.setAttribute("uv", uv);
  const slots = [original],
    audit = [];
  for (let j = 0; j < order.length; j++) {
    const [solid, index] = order[j],
      selected = target.has(index);
    if (selected) {
      const [w, h, d] = solid.max.map((x, i) => x - solid.min[i]);
      const box = new T.Box3();
      for (let v = 24 * j; v < 24 * (j + 1); v++)
        box.expandByPoint(new T.Vector3().fromBufferAttribute(p, v));
      const size = box.getSize(new T.Vector3());
      const corner = (i) =>
        Math.abs(
          box.max.getComponent(i) + box.min.getComponent(i) - (solid.max[i] + solid.min[i]),
        ) < 1e-5;
      check(
        corner(0) &&
          corner(2) &&
          Math.abs(size.x - w * (cap ? 1.012 : 1)) < 1e-5 &&
          Math.abs(size.z - d * (cap ? 1.012 : 1)) < 1e-5 &&
          Math.abs(box.max.y - (solid.max[1] - (cap ? 0 : Math.min(0.22, h / 2)))) < 1e-5,
        "Unexpected tile " + index,
      );
      audit.push({
        index,
        kind,
        box: [box.min.toArray(), box.max.toArray()],
        match: "shared buffers",
      });
    }
    if (fit && selected) continue;
    for (let f = 0; f < 6; f++) {
      const start = j * 24 + 4 * f,
        offset = j * 36 + f * 6;
      let which = 0;
      if (selected) {
        const role =
          kind === "grass"
            ? f === 2
              ? "meadow"
              : "sod"
            : kind === "dirt"
              ? "bank"
              : f <= 1
                ? "grain"
                : "timber";
        if (!slots.includes(role)) slots.push(role);
        which = slots.indexOf(role);
        const get = (i) => new T.Vector3().fromBufferAttribute(p, start + i);
        const across = get(0).distanceTo(get(1)),
          down = get(0).distanceTo(get(2));
        for (let v = start; v < start + 4; v++) {
          const u = Number(base.getX(v) > 0),
            t = Number(base.getY(v) > 0);
          const x = p.getX(v),
            z = p.getZ(v);
          if (role === "meadow")
            uv.setXY(v, (x * 0.944 + z * 0.33) / 11.4, (x * 0.33 - z * 0.944) / 11.4);
          if (role === "sod") uv.setXY(v, (u * across) / 2.2, t);
          if (role === "bank") uv.setXY(v, (u * across) / 3, 1 - ((1 - t) * down) / 3);
          if (role === "grain") uv.setXY(v, (u * Math.round(across / 0.6)) / 4, t);
          if (role === "timber")
            uv.setXY(v, u, 1 - ((1 - t) * Math.max(1, Math.round(down / 0.6))) / 4);
        }
      }
      const last = g.groups.at(-1);
      if (last && last.materialIndex === which && last.start + last.count === offset)
        last.count += 6;
      else g.addGroup(offset, 6, which);
    }
  }
  const faces = g.groups.reduce((n, group) => n + group.count, 0);
  check(faces === src.index.count - (fit ? 36 * audit.length : 0), "Tile count " + kind);
  const versions = Object.fromEntries(
    ["A", "B"].map((mode) => [
      mode,
      slots.map((slot) => (typeof slot === "string" ? art.mat(slot, mode) : slot)),
    ]),
  );
  return {
    audit,
    apply(mode) {
      mesh.geometry = mode === "native" ? src : g;
      mesh.material = mode === "native" ? original : versions[mode];
      check(
        mesh.geometry.index === src.index &&
          mesh.geometry.attributes.position === p &&
          mesh.geometry.attributes.normal === n,
        "Native buffer drift",
      );
    },
  };
}
function gatePieces(world, sim) {
  const anchor = sim.level.props.find((p) => p.k === "arch" && p.label === "Meadow");
  const parts = world.levelRoot.children.filter(
    (o) => Math.abs(o.position.x - anchor.x) < 1.4 && Math.abs(o.position.z - anchor.z) < 0.2,
  );
  check(
    parts.length === 5 && parts.every((o) => o.isMesh && o.geometry.type === "BoxGeometry"),
    "G1 layout",
  );
  check(
    parts[0].position.x === anchor.x - 1.15 &&
      parts[1].position.x === anchor.x + 1.15 &&
      parts[2].position.y === 2.55 &&
      parts[3].position.y === 2.05 &&
      parts[4].position.y === 3.05,
    "G1 order",
  );
  return parts;
}
export function attach(world, sim, art, fit = false) {
  const owned = new Set(),
    added = [],
    sync = [],
    audit = { course: sim.level.id, fit, tiles: [] };
  const keep = sim.level.id === "keep";
  check(keep || sim.level.id === "meadow", "Study course");
  if (keep) {
    const parts = gatePieces(world, sim),
      mats = parts.map((o) => o.material);
    audit.gate = parts.map((o) => o.position.toArray());
    // Use just the leaf and terrace on the short signed banner. Its label
    // already says Meadow. The separate sealed tablet uses the whole map.
    const source = parts[3].geometry,
      banner = new T.BufferGeometry();
    for (const [k, v] of Object.entries(source.attributes))
      banner.setAttribute(k, k === "uv" ? v.clone() : v);
    banner.setIndex(source.index);
    owned.add(banner);
    const uv = banner.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, 0.5 + (uv.getX(j) - 0.5) * 1.3, (512 - 316 + 274 * uv.getY(j)) / 512);
    sync.push((mode) =>
      parts.forEach((o, i) => {
        const active = mode !== "native";
        o.visible = !active || !fit;
        if (i === 3) o.geometry = active && !fit ? banner : source;
        // Preserve the original label exactly on the signed frame.
        o.material =
          active && !fit && i < 4 ? art.mat(i === 3 ? "tablet" : "limestone", mode) : mats[i];
      }),
    );
  } else {
    for (const kind of ["grass", "dirt", "plank", "bark"]) {
      const matches = world.levelRoot.children.filter(
        (o) =>
          o.isMesh &&
          o.geometry.type === "BufferGeometry" &&
          o.material.map === world.paintCache.get(kind),
      );
      check(matches.length === 1, "Signed batch " + kind);
      const binding = remapBatch(matches[0], sim.solids, kind, art, fit, owned);
      audit.tiles.push(...binding.audit);
      sync.push(binding.apply);
    }
    check(audit.tiles.length === 6, "Expected caps and sides of M00/M01/M07 only");
  }
  if (fit) {
    // Supply a read-only facade with separate visibility flags. The archived
    // helper normally hides whole batches. Restrict it to the three studied
    // solid IDs, leaving every other signed surface and every collider alone.
    const facade = {
      paintCache: world.paintCache,
      levelRoot: {
        children: world.levelRoot.children.map((o) => ({
          isMesh: o.isMesh,
          position: o.position,
          material: o.material,
          geometry: o.geometry,
          visible: o.visible,
        })),
      },
    };
    const restricted = sim.solids.map((s, i) =>
      !keep && target.has(i) ? s : { ...s, mat: "skip" },
    );
    const { groups, bounds } = buildStudy(facade, { level: sim.level, solids: restricted });
    check(
      JSON.stringify(bounds.map((b) => b.index)) === JSON.stringify(keep ? [] : [0, 1, 7]),
      "Fit coverage",
    );
    audit.bounds = bounds;
    audit.studies = groups.map(({ geometry, role }) => {
      let display = geometry;
      if (role === "meadow") {
        display = meadowTop(geometry);
        geometry.dispose();
      }
      owned.add(display);
      const obj = new T.Mesh(display, art.mat(role, "A", true));
      obj.name = "Fit " + role;
      obj.castShadow = obj.receiveShadow = true;
      obj.visible = false;
      added.push(obj);
      world.scene.add(obj);
      sync.push((mode) => {
        obj.visible = mode !== "native";
        if (obj.visible) obj.material = art.mat(role, mode, true);
      });
      display.computeBoundingBox();
      return {
        role,
        triangles: display.attributes.position.count / 3,
        min: display.boundingBox.min.toArray(),
        max: display.boundingBox.max.toArray(),
      };
    });
    if (keep) {
      const board = added.find((o) => o.name === "Fit tablet");
      check(
        board && board.geometry.boundingBox.getSize(new T.Vector3()).x > 1.9,
        "Missing closed backplate",
      );
    }
  }
  function select(mode) {
    check(["native", "A", "B"].includes(mode), "Invalid material");
    art.selectHero(mode);
    for (const f of sync) f(mode);
  }
  select("native");
  return {
    select,
    audit,
    detach() {
      select("native");
      for (const m of added) m.removeFromParent();
      for (const resource of owned) resource.dispose();
    },
  };
}
