import * as T from "three";
import type { Level } from "@/game/levels";
import { seedStream } from "@/game/presentation";

// The only sampled color is the existing procedural lava. Safe treads,
// foreground actors and the HUD never enter a refraction texture.
export const lavaPaint = `
  vec3 lavaAt(vec2 uv, float time) {
    vec2 p=uv*88.;
    vec2 flow=p+vec2(sin(.56*p.y+time*.36),cos(.77*p.x-time*.29));
    float seam=abs(sin(flow.x+flow.y*.37)+.73*cos(flow.y*1.7)+.22*sin(p.y*3.-time*.45));
    vec3 crust=mix(vec3(.57,.13,.12),vec3(.94,.31,.092),1.-smoothstep(.08,1.55,seam));
    // Fade the fine seams into a broad wash at grazing angles.
    float hot=(1.-smoothstep(.024,.24,seam))*(1.-smoothstep(.08,.56,fwidth(seam)));
    return mix(crust,vec3(1.,.67,.19),hot);
  }
`;

export function lavaFragment(paint = lavaPaint) {
  return `varying vec2 vUv; uniform float uTime;
    ${paint}
    void main(){ gl_FragColor=vec4(lavaAt(vUv, uTime),1.0); }`;
}

export function lavaCenterZ(level: Level) {
  const lava = level.props.find((prop) => prop.k === "lava");
  return lava?.k === "lava" ? (lava.centerZ ?? 0) : 0;
}

export function heat(root: T.Group, level: Level, paint = lavaPaint, centerZ = lavaCenterZ(level),
  furnace: T.IUniform<boolean> = { value: false }, magma: T.IUniform<boolean> = { value: false }) {
  const count = 46, rng = seedStream(844);
  const geom = new T.PlaneGeometry(1, 1);
  const t = { value: 0 };
  const air = new T.InstancedMesh(geom, new T.ShaderMaterial({
    depthWrite: false, transparent: true, uniforms: { clock: t, furnace, magma, centerZ: { value: centerZ } },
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
      uniform float clock, centerZ;
      ${paint}
      void main() {
        vec3 v=at-cameraPosition;
        // Keep derivatives in both paint recipes defined across the
        // entire fragment quad, then reject rays above the lava plane.
        vec3 below=cameraPosition+v*(.08-cameraPosition.y)/min(v.y,-.04);
        vec2 base=.5+vec2(below.x,centerZ-below.z)/90.;
        float wave=sin(25.*arc.y+4.*sin(arc.x*7.+clock)-4.*clock+seed);
        float visible=(1.-smoothstep(.0,.5,abs(arc.x-.5)))*(1.-smoothstep(.0,.9,arc.y));
        vec3 color=lavaAt(base+vec2(.014*wave,.009*wave),clock);
        if(v.y>=-.04)discard;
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
