// One procedural plane for both the visible pool and the optional heat
// distortion. Fixed strata keep the silhouette legible with a frozen clock.
// No screen sampling, additional textures or extra passes.
export const currentPaint = /* glsl */ `
  uniform bool magma;
  float fracture(vec2 p) {
    vec2 i=floor(p),u=fract(p);
    vec4 t=dot(i,vec2(.1031,.11369))+vec4(0.,.1031,.11369,.21679);
    t=fract(t);
    t*=t+33.33;
    t=fract(t*(t+18.17));
    u=u*u*(3.-2.*u);
    return mix(mix(t.x,t.y,u.x),mix(t.z,t.w,u.x),u.y);
  }
  vec3 calderaFlow(vec2 uv, float time) {
    vec2 p=(uv-.5)*90.;
    // The long flow follows the rift. A second, colder direction breaks
    // the rock across the current rather than repeating round spots.
    vec2 bank=p+vec2(1.18*sin(.61*p.y+.39*sin(.85*p.x)),.98*sin(.68*p.x-.24*p.y));
    float rough=fracture(bank*1.56);
    float deep=fracture(.44*bank);
    float axis=dot(bank,vec2(.671,.377))+.773*sin(.493*bank.y+deep)+.76*(deep-.5);
    float along=dot(bank,vec2(-.542,1.048))+.21*sin(axis*2.);
    float stream=axis+.261*(rough-.5);
    float flow=.5+.5*sin(3.07*along+1.93*sin(3.42*axis)-time*.92);
    float crack=abs(sin(stream));
    float score=abs(sin(3.31*stream+1.96*rough+deep+.58*sin(along*3.1)));
    float lod=1.-smoothstep(.14,.581,fwidth(axis));
    float vein=1.-smoothstep(.016,.137,score);
    float edge=.068+.263*deep+.067*rough;
    float skin=smoothstep(edge+.117,.882,crack);
    float bright=1.-smoothstep(.028,edge,crack);
    float line=1.-smoothstep(.021,.082,abs(crack-edge-.131-.18*rough));
    vec3 cooled=mix(vec3(.204,.071,.136),vec3(.484,.127,.122),rough);
    vec3 low=mix(cooled,vec3(.675,.177,.119),smoothstep(.04,.62,deep)*.587);
    vec3 orange=mix(vec3(.797,.204,.073),vec3(1.,.481,.083),.096+flow*.28+rough*.42);
    vec3 bed=mix(orange,low,skin);
    bed=mix(bed,vec3(1.,.461,.103),.644*vein*skin*lod);
    bed=mix(bed,vec3(1.,.648,.156),(.321+.461*flow)*line*lod);
    // Small moving edges are confined to the bright channel. Their
    // contribution falls away before it can break up a far landing.
    float core=1.-smoothstep(.015,.135,abs(crack-.067*flow));
    float ribbon=flow*flow*core;
    vec3 current=mix(vec3(1.,.55,.116),vec3(1.,.855,.427),.142+.826*ribbon);
    vec3 finalColor=mix(bed,current,bright*lod);
    return mix(vec3(.614,.169,.135),finalColor,.121+.879*lod);
  }
`;
