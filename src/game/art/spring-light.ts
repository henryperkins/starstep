import * as T from "three";
import { SPRING, overWater, type Contact } from "@/game/contact";
import type { Preset } from "@/game/graphics";

export function springRadius(art?: string) {
  return art === "illustrated" ? SPRING.illustrated :
    art === "fallback" || art === "loading" ? SPRING.fallback : 0;
}

// A single transparent layer, clipped by the disk itself. Coordinates are
// in world units, so a stationary contact doesn't turn with the painted foam.
export function springLight(root: T.Group, preset: Preset) {
  const rings = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -2, 0));
  const surface = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      time: { value: 0 }, radius: { value: 1.2 }, rings: { value: rings },
      ripple: { value: false }, mirror: { value: false }, moving: { value: true },
    },
    defines: { REFINE: preset === "high" ? 1 : 0, PATTERNS: preset === "performance" ? 0 : 1 },
    vertexShader: `
      varying vec3 sampleAt;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        sampleAt=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 sampleAt;
      uniform vec4 rings[4];
      uniform float time, radius;
      uniform bool ripple, mirror, moving;
      void main(){
        vec2 at=sampleAt.xz-vec2(0.,10.);
        float d=length(at)/radius;
        float wet=smoothstep(.92,.995,d);
        vec3 tint=vec3(.8,1.,.96);
        float opacity=0.;
        float t=moving?time:0.;
        vec2 drift=vec2(sin(13.*at.x+2.*t+sin(9.*at.y)),cos(14.*at.y+1.8*t+sin(8.*at.x)));
        if(mirror){
          vec3 reflected=reflect(normalize(sampleAt-cameraPosition),normalize(vec3(.028*drift.x,1.,.046*drift.y)));
          float band=reflected.y+.03*drift.y;
          tint=mix(vec3(1.,.95,.75),vec3(.33,.73,1.),smoothstep(.0,1.,band));
          #if REFINE
            float skyline=.43+.075*sign(cos(22.*reflected.x))+.05*sin(7.*reflected.x);
            float stone=(1.-smoothstep(skyline,skyline+.035,band))*smoothstep(.48,.77,-reflected.z);
            tint=mix(tint,vec3(.16,.38,.48),stone);
          #endif
          opacity=.12+.17*(1.-smoothstep(.1,.9,band));
        }
        if(ripple){
          float catchLight=0.;
          #if PATTERNS
            float vein=abs(drift.x+.63*drift.y);
            catchLight=.17*(1.-smoothstep(.01,.14,vein));
          #endif
          if(moving) for(int i=0;i<4;i++){
            vec4 contact=rings[i];
            float age=time-contact.z;
            if(age<0.||age>.92)continue;
            float r=length(at-contact.xy);
            float arc=r-(.055+age*(.9+.42*contact.w));
            float foam=1.-smoothstep(.003,.027,abs(arc));
            foam+=.48*(1.-smoothstep(.001,.017,abs(arc+.103)));
            catchLight+=foam*(1.-smoothstep(.06,.92,age))*contact.w;
          }
          tint=mix(tint,vec3(.88,1.,1.),smoothstep(.03,.24,catchLight));
          opacity+=catchLight;
          tint=mix(tint,vec3(.05,.34,.36),wet);
          opacity+=wet*.32;
        }
        gl_FragColor=vec4(tint,min(.91,opacity));
      }`,
  });
  const disk = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2), surface);
  disk.name = "spring-light";
  disk.renderOrder = 1;
  root.add(disk);
  let index = 0;
  function clear() {
    for (const ring of rings) ring.set(0, 0, -2, 0);
  }
  return {
    clear,
    add(hit: Contact, radius: number, time: number) {
      if (!overWater(hit, radius)) return;
      const speed = Math.max(0, -hit.relative.y);
      const strength = hit.kind === "impact" ? Math.min(1, 0.44 + speed * 0.055) : 0.6;
      rings[index++ % rings.length].set(hit.x - SPRING.x, hit.z - SPRING.z, time, strength);
    },
    show(time: number, radius: number, ripple: boolean, mirror: boolean, still: boolean) {
      disk.visible = radius > 0 && (ripple || mirror);
      if (still || !ripple) clear();
      disk.scale.setScalar(radius);
      disk.position.set(SPRING.x, radius === SPRING.illustrated ? 0.952 : 1.013, SPRING.z);
      surface.uniforms.time.value = time;
      surface.uniforms.radius.value = radius;
      surface.uniforms.ripple.value = ripple;
      surface.uniforms.mirror.value = mirror;
      surface.uniforms.moving.value = !still;
    },
  };
}
