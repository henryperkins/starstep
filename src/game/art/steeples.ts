import * as T from "three";
import type { Ink } from "@/game/art/skyline";
import { panoramaBrush } from "@/game/art/hilltown";

// Match the three concentric cuts of CrownBelfry in scripts/skykeep/crown.py.
// Store millimetre offsets in its author's axes after meshopt quantization.
// The shader can restore all twelve original copies with one uniform.
export function belfryCuts(geometry: T.BufferGeometry) {
  const { color, position: p, bannerWave: wave } = geometry.attributes;
  const relief = new Int16Array(p.count * 4), tint = new T.Color();
  const inset = new Int8Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 19.06, y = p.getY(i) * 19.06 - 12.94, z = p.getZ(i) * 19.06;
    const ink = tint.fromBufferAttribute(color, i).getHex();
    const put = (id: number, dx = 0, dy = 0, dz = 0) =>
      relief.set([Math.round(dx * 1000), Math.round(dy * 1000), Math.round(dz * 1000), id], i * 4);
    if (ink === 0x8b354b || ink === 0xe56356) {
      const w = wave.getX(i);
      // Cut the tail back toward the flying centreline. No motion or
      // reshaping at the point sewn to the pole, even with wind enabled.
      put(1, 0.206 * w * w, (5.48 - y) * w * 0.43 + 0.093 * w);
    } else if (y > 0.08 && y < 4.2) {
      put(2);
    } else if (y < -2 && y > -5.5) {
      const az = Math.round(Math.atan2(z, x) * 4 / Math.PI) * Math.PI / 4;
      const u = Math.cos(az), v = Math.sin(az);
      const along = z * u - x * v;
      if (ink === 0xfff0cd) put(3, -0.051 * u, 0, -0.051 * v);
      if (ink === 0x95554b) put(4, -0.048 * u, 0, -0.048 * v);
      if (ink === 0x222645) put(5, 0.038 * u, 0, 0.038 * v);
      if (ink === 0xffdc81 || ink === 0xa45132) {
        // Recut each gilt slit as a hanging bell inside the deep blue recess.
        const flare = along * (y < -4.1 ? 0.37 : -0.19);
        put(ink === 0xffdc81 ? 6 : 7, 0.04 * u - flare * v, 0.31 * (-3.62 - y), 0.04 * v + flare * u);
        // The same tiny enamel image in each of the eight embrasures.
        inset[i * 2] = Math.round(127 * along / .22);
        inset[i * 2 + 1] = Math.round(127 * (y + 3.89) / .75);
      }
    } else if (ink === 0xffed9b && y < -0.45) {
      put(8);
    }
  }
  geometry.setAttribute("crownCut", new T.Int16BufferAttribute(relief, 4));
  geometry.setAttribute("bellInset", new T.Int8BufferAttribute(inset, 2, true));
}

// The trim shifts by instance and octant around the belfry. Each roof
// mixes blue slate with lapis. Short copper accents alternate with jade.
export const belfryPaint = /* glsl */ `
  #ifdef USE_INSTANCING
    if (spireFinish) {
      float k = crownCut.w;
      float ink = .5+.5*sin(dot(instanceMatrix[3].xz,vec2(.37,.58)));
      if (k == 1.) vColor.rgb *= vec3(1.39,.82,.77);
      if (k == 2.) {
        float stepY = (19.06 * position.y - 13.04) / .82;
        float rim = 1.-smoothstep(.12,.19,abs(fract(stepY+.05)-.182));
        float gilt = rim * step(2.35,mod(floor(stepY+.05)+floor(ink*3.),3.9));
        vColor.rgb *= mix(vec3(.69,1.07,1.22),vec3(1.47,.57,1.01),ink);
        vColor.rgb = mix(vColor.rgb,vec3(.63,.368,.184),.73*gilt);
      }
      if (k == 3.) vColor.rgb *= vec3(.88,.82,.86);
      if (k == 4.) vColor.rgb *= .54;
      if (k == 5.) vColor.rgb *= vec3(.49,.62,.8);
      if (k == 6. || k == 7.) {
        vColor.rgb *= mix(vec3(.58,.46,.38),vec3(.98,.79,.58),ink);
        sunWash = vec3(bellInset,-1.);
      }
      if (k == 8. && cos(4.*atan(position.z,position.x)+ink*3.14)<0.) vColor.rgb=vec3(.011,.096,.106);
    }
  #endif
`;

// Only the beacon needs the sun sweep. On the separate belfry draw the
// negative third component marks the painted bells. Feather the linework
// over a pixel at chase distance to keep the clapper and lip from flashing.
export const bellLight = /* glsl */ `
  if (sunWash.z < -.5) {
    vec2 uv = sunWash.xy;
    float x = abs(uv.x), h = uv.y;
    float w = clamp(fwidth(uv.x) * .56, .032, .25);
    float fall = 1.-smoothstep(-.68,-.12,h);
    float top = 1.-smoothstep(.28,.73,h);
    float r = (.46 + .42*fall) * top + .1;
    float body = 1.-smoothstep(-w,w,max(x-r,-.543-h));
    float clapper = 1.-smoothstep(.155-w,.155+w,length(vec2(uv.x,(h+.606)*1.72)));
    float bell = max(body,clapper);
    float shine = 1.-smoothstep(.035,.186+w,abs(uv.x-.215));
    float hem = 1.-smoothstep(.025,.068+.48*w,abs(h+.428));
    vec3 bronze = outgoingLight * (.55 + .338*uv.x + .243*top);
    bronze += vec3(.359,.197,.046) * (.38*shine+hem+.28*clapper);
    outgoingLight = mix(vec3(.012,.02,.058),bronze,bell);
  } else outgoingLight += sunWash;
`;

// Choir towers echo the Sunwing cupolas and the folded slate of the near
// belfries. All strokes share the same cylindrical sheet. Leave the axis
// behind the open wheel free from silhouette, including the cloth tips.
export function distantAbbeys(ink: Ink, rich: boolean, low = false) {
  const { tri, quad, wash } = panoramaBrush(ink, 98);
  const { sin, cos } = Math;
  function tower(x: number, y: number, h: number, w: number, dome: boolean, far: boolean, flag = false) {
    const cornice = y + (dome ? .73 : .643) * h;
    const wall = far ? 0xd5a6b2 : 0xb484a7, stone = far ? 0xf9cec1 : 0xe9b2b2;
    const shade = far ? 0xc298ae : 0x986e96, light = far ? 0xffddc1 : 0xffcfad;
    const roof = far ? 0xd59fad : 0x916e97, glaze = far ? 0xf4bab0 : 0xd49ab0;
    const toe = Math.min(.018, w * 1.18), lip = cornice - .28 * toe;
    const seam = x + w * .26;
    // Fade the shafts into the base of the cloud. The forward limestone
    // buttress takes the morning light along one narrow blade.
    quad([x - w, y], [seam, y], [seam, lip], [x - w * .89, lip], 0xf1bdb8, wall, 0);
    quad([seam, y], [x + w, y], [x + w * .89, lip], [seam, lip], stone, light, 0);
    if (!far) {
      const sill = lip - w * 1.73;
      for (const side of [-1, 1]) {
        const u = x + side * w * .51, r = w * (side < 0 ? .207 : .152);
        wash(u, sill, r, w, shade, side < 0 ? roof : wall);
        tri([u - r, sill + w], [u + r, sill + w], [u, sill + 1.42 * w], shade, wall);
      }
      wash(x, sill - .28 * w, w * 1.01, .21 * w, shade, stone);
      quad([x - 1.35 * w, y], [x - w * .7, y], [x - w * .68, sill], [x - w, sill], wall, shade, 0);
      tri([x - w * 1.1, sill], [x - w * .58, sill], [x - w * .83, sill + w * .481], shade, light);
    }
    wash(x, lip, 1.145 * w, cornice - lip, shade, light);
    // A short glazed lantern and a pointed, double-flared roof. Alternate
    // the profiles within the pair so no two eaves line up as a platform.
    const peak = y + h, crest = dome ? peak - .078 * h : peak;
    if (dome) {
      const r = 1.16 * w, rim = cornice + .048 * h, eye = crest - .046 * h;
      for (const s of [-1, 1]) {
        const c = s < 0 ? roof : glaze, c1 = s < 0 ? glaze : light;
        quad([x, cornice], [x + s * r, cornice], [x + s * r * .961, rim], [x, rim], c, c);
        quad([x, rim], [x + s * r * .961, rim], [x + s * r * .56, eye], [x, eye], c, c1);
        tri([x, eye], [x + s * r * .56, eye], [x, crest], c1, light);
      }
      wash(x, crest - .18 * w, .19 * w, peak - crest + .18 * w, shade, light);
    } else {
      const shoulder = cornice + .112 * h;
      for (const s of [-1, 1]) {
        const c = s < 0 ? roof : glaze;
        quad([x, cornice], [x + s * 1.26 * w, cornice], [x + s * .57 * w, shoulder], [x, shoulder], c, c);
        tri([x, shoulder], [x + s * .74 * w, shoulder], [x, peak], c, s < 0 ? glaze : light);
      }
    }
    if (!far) {
      const tip = peak + (flag ? .127 : .081) * h;
      wash(x, peak - .19 * w, w * .063, tip - peak + .19 * w, wall, light);
      if (flag && !low) {
        quad([x, tip - w * .797], [x + w * 1.1, tip - w * .61],
          [x + w * 1.19, tip - .09 * w], [x, tip], 0xcc8394, 0xec9b9c);
        tri([x + 1.02 * w, tip - .57 * w], [x + 1.15 * w, tip - .12 * w],
          [x + w * 1.96, tip - .83 * w], 0xd28591, 0xf8ad9f);
      }
    }
  }
  // Spring two uneven shoulders across the negative space between towers.
  function arch(x0: number, x1: number, base: number, h: number) {
    const n = low ? 4 : 7;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * i / n;
      const x = x0 + .5 * (x1 - x0) * (1 - cos(a));
      const y = base + sin(a) * h - i * .0008;
      const p = ink.point(x, 98, y, 0xb88ba8, .78);
      ink.point(x, 98, y + .0063, 0xe0aab0);
      ink.point(x, 98, y + .009, 0xffd4bd);
      if (i) ink.link(p, 3);
    }
  }
  function strand(x: number, y: number, width: number, taper: number, n: number) {
    for (let j = 0; j <= n; j++) {
      const t = j * 2 / n - 1, u = x + width * t, a = 1 - t ** 4;
      const crest = y + a * taper * (1 + .24 * sin(t * 12 + x * 7)) + t * .008;
      const p = ink.point(u, 98, crest, 0xffe0c5, a * .95);
      ink.point(u, 98, crest - .007, 0xfac6b8, a * .86);
      ink.point(u, 98, crest - .045, 0xc396bc, 0);
      if (j) ink.link(p, 3);
    }
  }
  for (const sign of [-1, 1]) {
    for (const [i, a] of [.323, .633, 1.12, 1.78, 2.61].entries()) {
      const x = sign * a, y = .002 + .032 * sin(x * 7);
      const size = (i === 0 ? .14 : .194) * (1 + .083 * sin(8 * x));
      const dome = (i + sign) % 3 === 0, w = size * .086;
      const left = x - .019, right = x + .048 + .014 * sin(3 * x);
      strand(x, y + .057, .231, .026, low ? 5 : 9);
      tower(x - .065, y, size * .87, .61 * w, !dome, true);
      tower(x - .038, y, size * 1.138, .94 * w, dome, true);
      if (rich) tower(x + .014, y, size * .905, .73 * w, true, true);
      if (!low) strand(x - .023, y + .034, .176, .02, 6);
      arch(left, right, y - .012, size * .178);
      tower(left, y - .055, size * 1.159, w, !dome, false, sign === 1);
      tower(right, y - .046, size * (.93 + .12 * cos(x * 6)), .82 * w, dome, false, sign < 0);
      strand(x, y - .031, .153, .034, low ? 6 : 10);
    }
  }
}
