import * as T from "three";
import type { Level } from "@/game/levels";
import { seedStream } from "@/game/presentation";

// The only sampled color is the existing procedural lava. Safe treads,
// foreground actors and the HUD never enter a refraction texture.
export const lavaPaint = `
  vec3 lavaAt(vec2 uv, float time) {
    float w=sin(uv.x*16.0+time*1.3)*0.5+0.5;
    float w2=sin(uv.y*12.0-time+uv.x*5.0)*0.5+0.5;
    return mix(vec3(0.75,0.16,0.04), vec3(1.0,0.72,0.18), w*w2);
  }
`;

export function heat(root: T.Group, level: Level) {
  const count = 46, rng = seedStream(844);
  const geom = new T.PlaneGeometry(1, 1);
  const t = { value: 0 };
  const air = new T.InstancedMesh(geom, new T.ShaderMaterial({
    depthWrite: false, transparent: true, uniforms: { clock: t },
    vertexShader: `
      varying vec2 arc;
      varying vec3 at;
      varying float seed;
      uniform float clock;
      void main() {
        seed=instanceMatrix[3].x;
        arc=uv;
        vec3 center=instanceMatrix[3].xyz;
        vec3 right=vec3(viewMatrix[0].x, 0., viewMatrix[2].x);
        at=center+right*(position.x*1.45+.12*uv.y*sin(4.*uv.y-2.*clock+seed));
        at.y+=uv.y*.68;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader: `
      varying vec2 arc;
      varying vec3 at;
      varying float seed;
      uniform float clock;
      ${lavaPaint}
      void main() {
        vec3 v=at-cameraPosition;
        if(v.y>=-.04)discard;
        vec3 below=cameraPosition+v*(.08-cameraPosition.y)/v.y;
        vec2 base=.5+vec2(below.x,-below.z)/90.;
        float wave=sin(25.*arc.y+4.*sin(arc.x*7.+clock)-4.*clock+seed);
        float visible=(1.-smoothstep(.0,.5,abs(arc.x-.5)))*(1.-smoothstep(.0,.9,arc.y));
        vec3 color=lavaAt(base+vec2(.014*wave,.009*wave),clock);
        vec2 spark=vec2(.5+.104*wave,fract(.71*clock+seed*12.));
        float particle=1.-smoothstep(.01,.047,length((arc-spark)*vec2(1.2,.55)));
        gl_FragColor=vec4(mix(color,vec3(1.,.94,.53),particle),visible*(.55+.65*particle));
      }`,
  }), count);
  air.name = "ember-heat";
  const pose = new T.Matrix4();
  let n = 0;
  for (let i = 0; i < count * 4 && n < count; i++) {
    const x = (rng() * 2 - 1) * 10, z = 7 - rng() * 49;
    if (level.solids.some(s => x > s.min[0] - 1 && x < s.max[0] + 1 &&
        z > s.min[2] - 1 && z < s.max[2] + 1)) continue;
    air.setMatrixAt(n++, pose.makeTranslation(x, 0.081, z));
  }
  air.count = n;
  air.frustumCulled = false;
  root.add(air);
  return (time: number, active: boolean) => {
    air.visible = active;
    t.value = time;
  };
}
