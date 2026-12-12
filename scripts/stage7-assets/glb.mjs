import { Finding, unpack, streams, requireThat as check } from "./binary.mjs";
import { skeleton } from "./skeleton.mjs";
import { textureInfo } from "./textures.mjs";
import { geometry } from "./geometry.mjs";
import { animationTracks } from "./tracks.mjs";

const list = (a) => (Array.isArray(a) ? a : []);
// The earlier import rehearsal identified its test meshes only by generator.
const diagnosticGenerators = new Set(["Starstep importer test only", "Starstep contract fixture"]);

// Count physical buffer-view ranges once. Animation time arrays are often shared.
// Include headers, JSON, padding and unassigned data in the remaining container bytes.
function rawAllocation(g, bytes, plan) {
  const images = new Set(g.images.map((image) => image.bufferView));
  const tracks = new Set();
  for (const clip of g.animations) {
    for (const { input, output } of clip.samplers) {
      tracks.add(g.accessors[input].bufferView);
      tracks.add(g.accessors[output].bufferView);
    }
  }
  const measure = (ids) => {
    let end = 0,
      total = 0;
    const ranges = [...ids].map((id) => g.bufferViews[id]);
    ranges.sort((a, b) => (a.byteOffset ?? 0) - (b.byteOffset ?? 0));
    for (const { byteOffset = 0, byteLength } of ranges) {
      const next = byteOffset + byteLength;
      total += Math.max(0, next - Math.max(byteOffset, end));
      end = Math.max(end, next);
    }
    return total;
  };
  const embeddedImages = measure(images),
    animationTracks = measure(tracks);
  check(
    measure(new Set([...images, ...tracks])) === embeddedImages + animationTracks,
    "buffer",
    "bufferViews",
    "Animation samples overlap encoded image bytes",
  );
  const geometrySkinAndContainer = bytes - embeddedImages - animationTracks;
  const planningOverages = [];
  for (const [group, value] of [
    ["geometry_skin_and_container", geometrySkinAndContainer],
    ["atlas_and_optional_data_textures", embeddedImages],
    ["animation_tracks", animationTracks],
  ]) {
    const targetBytes = plan?.[group] * 1000;
    if (value > targetBytes) planningOverages.push({ group, targetBytes, rawBytes: value });
  }
  return {
    geometrySkinAndContainer,
    embeddedImages,
    animationTracks,
    planningOverages,
    networkTransferBytes: null,
  };
}

// Keep declaration totals for diagnostics even if the file has no usable binary data.
function declarations(g, bytes, pipAsset, pipRig, add) {
  const nodes = list(g.nodes),
    joints = new Set(),
    clips = new Set(),
    names = new Set(nodes.map((n) => n?.name));
  for (const skin of list(g.skins))
    for (const idx of list(skin?.joints)) {
      const name = nodes[idx]?.name;
      if (typeof name === "string" && name) joints.add(name);
    }
  for (const animation of list(g.animations))
    if (typeof animation?.name === "string" && animation.name) clips.add(animation.name);
  const missingJoints = pipRig.joints
    .map((j) => j.name)
    .filter((n) => !(n === "root" ? names : joints).has(n));
  const missingClips = pipAsset.required_clips.filter((n) => !clips.has(n));
  const maxBytes = pipAsset.total_ceiling_decimal_kB * 1000,
    maxTriangles = pipAsset.triangles.ceiling,
    maxMaterials = pipAsset.material_slots.ceiling;
  const materials = list(g.materials).length;
  let triangles = 0;
  for (const m of list(g.meshes))
    for (const p of list(m?.primitives)) {
      const count = g.accessors?.[p?.indices ?? p?.attributes?.POSITION]?.count;
      const mode = p?.mode ?? 4;
      if (Number.isSafeInteger(count) && count > 0)
        triangles +=
          mode === 4
            ? Math.floor(count / 3)
            : mode === 5 || mode === 6
              ? Math.max(count - 2, 0)
              : 0;
    }
  if (bytes > maxBytes)
    add("budget", "glb/size", "GLB size " + bytes + " bytes exceeds " + maxBytes + "-byte ceiling");
  if (triangles > maxTriangles)
    add(
      "budget",
      "glb/triangles",
      "triangle count " + triangles + " exceeds " + maxTriangles + " ceiling",
    );
  if (materials > maxMaterials)
    add(
      "budget",
      "glb/materials",
      "material slots " + materials + " exceed " + maxMaterials + " ceiling",
    );
  if (missingJoints.length)
    add("joint", "glb/joints", "missing required joints: " + missingJoints.join(", "));
  if (missingClips.length)
    add("clip", "glb/clips", "missing required clips: " + missingClips.join(", "));
  return {
    bytes,
    maxBytes,
    triangles,
    maxTriangles,
    materials,
    maxMaterials,
    joints: joints.size,
    expectedJoints: joints.has("root") ? 27 : 26,
    missingJoints,
    clips: clips.size,
    expectedClips: pipAsset.required_clips.length,
    missingClips,
    purpose: diagnosticGenerators.has(g.asset?.generator)
      ? "test-only"
      : (g.asset?.extras?.purpose ?? null),
  };
}

export function inspectGlbContract(buffer, { pipAsset, pipRig } = {}) {
  const findings = [];
  const add = (code, location, message) =>
    findings.push({ severity: "error", code, location, message });
  let measurements = null;
  try {
    const { json: g, bin } = unpack(buffer);
    check(
      pipRig?.joints?.length === 27 && pipAsset?.required_clips?.length === 18,
      "contract",
      "contract",
      "Need the complete Pip v0.3 rig and clip contract",
    );
    measurements = declarations(g, buffer.length, pipAsset, pipRig, add);
    if (!findings.some((f) => f.code === "budget")) {
      const data = streams(g, bin);
      const skel = skeleton(g, data, pipRig);
      Object.assign(measurements, skel.report);
      const texture = textureInfo(g, data, pipAsset);
      measurements.textures = texture.textures;
      const mesh = geometry(g, data, skel, texture, pipRig, pipAsset);
      for (const node of skel.deform) {
        if (!mesh.weighted.has(node)) {
          add(
            "influence",
            "glb/nodes/" + node,
            g.nodes[node].name + " has no weight on referenced vertices",
          );
        }
      }
      Object.assign(
        measurements,
        mesh.report,
        animationTracks(g, data, skel, mesh.active, pipAsset.required_clips),
      );
      measurements.rawAllocation = rawAllocation(
        g,
        buffer.length,
        pipAsset.initial_transfer_budget_decimal_kB,
      );
    }
  } catch (err) {
    if (err instanceof Finding) add(err.code, err.location, err.message);
    else add("structure", "glb", "Invalid object or contract structure: " + err.message);
  }
  return { ok: findings.length === 0, measurements, findings };
}
