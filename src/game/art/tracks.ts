import * as T from "three";
import type { Contact } from "@/game/contact";
import type { Preset } from "@/game/graphics";
import { density } from "@/game/presentation";
import type { Sim } from "@/game/sim";

export type Debris = "grass" | "dust" | "stone" | "mist" | "droplet";
export function debris(hit: Contact, wet: boolean): Debris | null {
  const impact = hit.kind === "impact";
  const speed = -hit.relative.y;
  if (wet) return impact && speed > 6 ? "droplet" : null;
  switch (hit.surface) {
    case "sand": return "dust";
    case "grass": return impact && speed > 2 ? "grass" : null;
    case "cloud": return hit.kind !== "footstep" ? "mist" : null;
    case "wood":
    case "crate": return impact ? "dust" : null;
    default: return impact && speed > 8 ? "stone" : null;
  }
}

// All marks use a single draw. Shrink their complete footprint to remain
// on the solid top even when the player leaves over a corner.
export function imprintScale(hit: Contact, box: Sim["colliders"][number]) {
  const room = Math.min(hit.x - box.minX, box.maxX - hit.x, hit.z - box.minZ, box.maxZ - hit.z);
  const width = hit.surface === "sand" ? 0.22 : 0.5;
  return Math.min(width, Math.max(0, room / Math.SQRT2));
}

export function terrainTracks(root: T.Group, preset: Preset) {
  const cap = density[preset].marks;
  const geometry = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ink = new T.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
  geometry.setAttribute("stamp", ink);
  const shade = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec2 stamp;
      varying vec2 point;
      varying vec2 kind;
      void main(){
        point=uv*2.-1.;
        kind=stamp;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      varying vec2 kind;
      void main(){
        if(kind.x<.5){
          float toe=length((point-vec2(.0,.32))*vec2(2.3,2.0));
          float heel=length((point+vec2(.0,.42))*vec2(2.65,3.3));
          float dist=min(toe,heel);
          float coverage=1.-smoothstep(.72,1.,dist);
          gl_FragColor=vec4(mix(vec3(.38,.21,.1),vec3(.96,.82,.51),smoothstep(.53,.9,dist)),coverage*kind.y*.48);
        }else{
          float d=length(vec2(point.x,point.y*1.38));
          float arc=smoothstep(.0,.06,d-.7)*(1.-smoothstep(.76,.83,d))*smoothstep(.34,.6,abs(point.x));
          gl_FragColor=vec4(1.,.92,.68,arc*kind.y*.73);
        }
      }`,
  });
  const stamps = new T.InstancedMesh(geometry, shade, cap);
  stamps.name = "contact-marks";
  stamps.frustumCulled = false;
  stamps.count = 0;
  root.add(stamps);
  const pose = new T.Object3D();
  const entries: { at: number; timber: boolean; x: number; y: number; z: number; yaw: number; size: number }[] = [];
  let foot = 1;
  return {
    clear() { entries.length = 0; stamps.count = 0; foot = 1; },
    add(event: Contact, sim: Sim, time: number) {
      const timber = event.surface === "wood" || event.surface === "crate";
      if (timber ? event.kind !== "impact" : event.surface !== "sand") return;
      const offset = timber ? 0 : (foot *= -1) * 0.117;
      const hit = { ...event, x: event.x + offset * Math.cos(event.yaw), z: event.z - offset * Math.sin(event.yaw) };
      const size = imprintScale(hit, sim.colliders[event.support]);
      if (size < 0.06) return;
      if (entries.length === cap) entries.shift();
      entries.push({ ...hit, size, timber, at: time });
    },
    show(time: number) {
      let n = 0;
      for (const hit of entries) {
        const age = (time - hit.at) / (hit.timber ? 0.19 : 2.25);
        if (age < 0 || age >= 1) continue;
        pose.position.set(hit.x, hit.y + 0.013, hit.z);
        pose.rotation.y = hit.yaw;
        pose.scale.setScalar(hit.size * (hit.timber ? 0.6 + 0.4 * age : 1));
        pose.updateMatrix();
        stamps.setMatrixAt(n, pose.matrix);
        ink.setXY(n++, hit.timber ? 1 : 0, 1 - T.MathUtils.smoothstep(age, hit.timber ? 0 : 0.4, 1));
      }
      stamps.count = n;
      if (n) stamps.instanceMatrix.needsUpdate = ink.needsUpdate = true;
    },
  };
}
