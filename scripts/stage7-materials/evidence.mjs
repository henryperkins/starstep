// An offline check of the handoff. Does not need a renderer or a network.
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { PIP, CASES, PROFILES, ROLES, check, confirmPair } from "./protocol.mjs";

export const sha256 = (x) => createHash("sha256").update(x).digest("hex");
export const grayboxes = {
  desktop: "eebee90473e46b17d0eb312baeb9851621b5002a1660df12698a0283326ae843",
  portrait: "ee5cf5a4fe678631e1a4cd803dfac200c4035f5f0f17d00f70dd93ae608615af",
  landscape: "9e9944d7b32d202c71e83764e030d84b6fed0270e249b250fb4dad46a145f495",
};
export function equal(a, b, what) {
  check(isDeepStrictEqual(a, b), "Mismatch in " + what);
}
const scopeOf = (c) => (c.fit ? "fit" : "signed");
export const rootOf = (profile, c) => [profile, scopeOf(c), c.id].join("/");
export function verifyVisualCase(c, profile, info, signed) {
  const tag = rootOf(profile, c);
  const def = CASES[c.id];
  const a = c.frames.A,
    b = c.frames.B;
  check(def && (!c.fit || def.fit), "Unexpected pose " + tag);
  confirmPair(a, b, c.again);
  equal(c.again.mode, c.first, "first pass");
  check(c.controlRestored && /^[a-f0-9]{64}$/.test(c.controlHash), "Lost graybox " + tag);
  const { pose, camera, lights } = c.source;
  equal(
    { pose: a.pose, camera: a.camera, lights: a.lights, contact: a.contact },
    c.source,
    "signed frame " + tag,
  );
  check(
    camera.heroVisible && camera.landingVisible && camera.fov === 52 && camera.near === 0.12,
    "Camera " + tag,
  );
  check(
    lights.lighting.length === 2 &&
      lights.lighting[0].type === "HemisphereLight" &&
      lights.lighting[1].type === "DirectionalLight",
    "Light count " + tag,
  );
  equal([lights.lighting[0].intensity, lights.lighting[1].intensity], [1.15, 2.35], "lighting");
  equal(lights.lighting[1].shadow.size, info.profile.shadowMap, "shadow size");
  equal(pose.level, def.course, "course " + tag);
  equal(pose.player.support, def.support, "support index " + tag);
  equal(a.input, c.input, "input " + tag);
  if (def.route) {
    equal([c.input.route, c.input.tick], [def.route, def.tick], "replay " + tag);
  } else {
    equal(c.input.fixture, def.at, "fixture " + tag);
    equal([pose.player.x, pose.player.y, pose.player.z], def.at, "player position " + tag);
    equal([pose.yaw, pose.pitch], [def.yaw ?? 0, def.pitch ?? 0.32], "camera pose " + tag);
  }
  equal(a.profile, info.profile, "renderer " + tag);
  equal(a.support, sha256(JSON.stringify(c.support)), "support digest " + tag);
  if (c.fit) {
    for (const k of ["source", "support", "save", "input", "controlHash"])
      equal(c[k], signed[k], "study " + k + " " + tag);
    check(c.audit.studies?.length > 0, "Missing study " + tag);
    if (def.course === "meadow") {
      equal(
        c.audit.bounds.map((b) => b.index),
        [0, 1, 7],
        "study coverage",
      );
      for (const box of c.audit.bounds) {
        const support = c.support[box.index];
        equal([box.min, box.max], [support.min, support.max], "study extents");
      }
    } else {
      const roles = c.audit.studies.map((s) => s.role);
      check(roles.includes("limestone") && roles.includes("tablet"), "Missing G1 seal");
    }
  } else {
    equal(a.samples, c.native.hash, "signed level buffers " + tag);
    check(!c.audit.studies?.length, "Study in signed comparison");
    if (def.course === "meadow") {
      equal(
        c.audit.tiles.map((t) => [t.index, t.kind]),
        [
          [0, "grass"],
          [1, "grass"],
          [0, "dirt"],
          [1, "dirt"],
          [7, "plank"],
          [7, "bark"],
        ],
        "terrain slots",
      );
      check(
        c.audit.tiles.every((t) => t.match === "shared buffers"),
        "Original surfaces changed",
      );
    } else check(c.audit.gate?.length === 5, "Missing signed G1");
  }
  const roleIDs =
    def.course === "meadow"
      ? ["bank", "grain", "meadow", "pip", "sod", "timber"]
      : ["limestone", "pip", "tablet"];
  equal(a.roles, roleIDs, "painted roles " + tag);
  check(c.cache.cacheHit && c.cache.tintKeepsMap, "Material cache " + tag);
  equal(c.cache.roles, Object.keys(ROLES).sort(), "cached roles " + tag);
  const hit = a.subject;
  check(hit.inside === hit.vertices && hit.vertices === 5649, "Frustum " + tag);
  if (!def.route) check(Math.abs(hit.lowestVsSurface) < 1e-5, "Sole drift " + tag);
  if (pose.player.grounded && ["idle", "run"].includes(pose.player.action))
    check(Math.abs(hit.lowestVsSurface - hit.expectedBob) < 1e-5, "Stride drift " + tag);
  const expected = ["A", "B", "A-gray", "B-gray", "bounds", "ids"];
  if (c.id === "arrival") {
    expected.push("control");
    equal(c.controlHash, grayboxes[profile], "archived control " + tag);
    equal(c.evidence.control, c.controlHash, "control evidence");
  }
  if (def.hud) {
    expected.push("A-HUD", "B-HUD");
    equal(c.hud.A, c.hud.B, "HUD placement");
    equal(c.hud.A.touch, profile !== "desktop", "touch controls");
    check(c.hud.A.surfaces.length, "Empty HUD");
  }
  equal(Object.keys(c.evidence).sort(), expected.sort(), "image coverage " + tag);
  for (const f of [a, b]) {
    equal(f.color, c.evidence[f.mode], "color evidence");
    equal(f.gray, c.evidence[f.mode + "-gray"], "grayscale evidence");
  }
  const counts = Object.values(c.result.byRole);
  check(
    counts.every((r) => r.A.n === r.B.n && r.A.n === r.absolute.n && r.A.n > 0),
    "Role sample mismatch " + tag,
  );
  equal(
    counts.reduce((s, r) => s + r.A.n, 0),
    c.result.pixels,
    "pixel total",
  );
  check(c.result.byRole.pip.A.n > 0 && c.result.edge.A.n > 0, "Invisible figure " + tag);
  return expected;
}

export function verifyProfile(name, p) {
  const [w, h, dpr] = PROFILES[name];
  const touch = name !== "desktop";
  const ratio = touch ? 1.35 : 1;
  equal(p.viewport, [w, h], "CSS viewport");
  equal([p.dpr, p.ratio, p.touch], [dpr, ratio, touch], "render profile");
  equal(p.buffer, [Math.floor(w * ratio), Math.floor(h * ratio)], "framebuffer");
  equal(p.shadowMap, touch ? [1024, 1024] : [2048, 2048], "PCF size");
  equal(
    [p.shadowType, p.shadows, p.toneMapping, p.output, p.three],
    [1, true, 0, "srgb", "187"],
    "renderer quality",
  );
  equal(p.ramp, [62, 62, 108, 148, 196, 228, 255, 255], "toon ramp");
}

export function verifyPng(bytes, size, hash) {
  check(bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", "Not a PNG");
  equal([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], size, "image dimensions");
  equal(sha256(bytes), hash, "image bytes");
}

// This parser is deliberately specific to the reviewed ART-01 file. Part
// names follow the triangle ranges in its own sculpt report, not a color ID.
export function readFigure(bytes, report) {
  equal(sha256(bytes), PIP, "accepted Pip");
  const jsonEnd = 20 + bytes.readUInt32LE(12);
  const g = JSON.parse(bytes.subarray(20, jsonEnd));
  const start = jsonEnd + 8;
  const prim = g.meshes[0].primitives[0];
  const pos = g.accessors[prim.attributes.POSITION],
    idx = g.accessors[prim.indices];
  equal(
    [prim.mode, pos.componentType, pos.count, idx.componentType, idx.count],
    [4, 5126, 5649, 5123, 31128],
    "Pip layout",
  );
  const xyz = g.bufferViews[pos.bufferView],
    faces = g.bufferViews[idx.bufferView];
  const points = Array.from({ length: pos.count }, (_, i) => ({
    local: [0, 1, 2].map((d) =>
      bytes.readFloatLE(start + xyz.byteOffset + i * xyz.byteStride + 4 * d),
    ),
  }));
  let n = 0;
  for (const part of report.parts) {
    for (let i = 0; i < 3 * part.triangles; i++) {
      const point = points[bytes.readUInt16LE(start + faces.byteOffset + 2 * n++)];
      check(point && (!point.part || point.part === part.name), "Invalid part range");
      point.part = part.name;
    }
  }
  check(n === idx.count && points.every((p) => p.part), "Unassigned Pip geometry");
  return points;
}
export function contacts(points, matrix, solids, tolerance = 1e-5) {
  const hits = new Map();
  const transformed = points.map(({ part, local: [x, y, z] }) => ({
    part,
    world: [0, 1, 2].map(
      (d) => x * matrix[d] + y * matrix[d + 4] + z * matrix[d + 8] + matrix[d + 12],
    ),
  }));
  const low = transformed.reduce((a, b) => (a.world[1] < b.world[1] ? a : b));
  for (const { index, min, max } of solids) {
    const counts = {};
    let depth = 0,
      deepest = null,
      total = 0;
    for (const { part, world } of transformed) {
      if (
        world[0] <= min[0] + tolerance ||
        world[0] >= max[0] - tolerance ||
        world[1] <= min[1] + tolerance ||
        world[1] >= max[1] - tolerance ||
        world[2] <= min[2] + tolerance ||
        world[2] >= max[2] - tolerance
      )
        continue;
      counts[part] = (counts[part] || 0) + 1;
      total++;
      const d = Math.min(...world.map((q, k) => Math.min(q - min[k], max[k] - q)));
      if (d > depth) {
        depth = d;
        deepest = part;
      }
    }
    if (total) hits.set(index, { index, total, counts, depth, deepest });
  }
  return { low, hits: [...hits.values()] };
}
export function verifyPose(c, points) {
  const f = c.frames.A,
    result = contacts(points, c.source.pose.hero, c.support);
  check(Math.abs(result.low.world[1] - f.subject.min) < 1e-5, "Pip world transform " + c.id);
  const count = (i) => result.hits.find((h) => h.index === i)?.total ?? 0;
  if (c.source.pose.player.support >= 0)
    equal(count(c.source.pose.player.support), f.subject.below, "platform penetration");
  if (c.source.pose.level === "meadow" && c.source.pose.player.support === 0)
    equal(count(1), f.subject.wallPoints, "wall contact");
  return result;
}
