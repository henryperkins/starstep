import type { MeshToonMaterial } from "three";

// Paint in the 1024-square working coordinates of assets/source/hero/atlas.mjs.
// The very same UVs, filtered atlas, skinned surfaces and Toon A ramp drive
// both views. Width in atlas pixels limits the fine stitching at a distance.
const tailoring = /* glsl */ `
uniform bool cutCloth;

float pipStroke(float x, float thickness, float aa) {
  return 1.0 - smoothstep(thickness, thickness + aa, abs(x));
}

vec3 pipDye(vec3 ink, vec2 p) {
  vec2 footprint = fwidth(p);
  float d = max(footprint.x, footprint.y);
  float fine = 1.0 - smoothstep(3.4, 13.0, d);
  const vec3 straw = vec3(.99, .703, .293);
  const vec3 cream = vec3(.966, .851, .565);

  if (p.y < 280.0 && p.x < 600.0) {
    // Broader, staggered guard hairs starting behind the whisker pad.
    vec2 face = (p - vec2(6., 6.)) / vec2(588., 268.);
    float cheek = abs(face.x - .5);
    float side = smoothstep(.089, .238, cheek) * smoothstep(.045, .218, face.y);
    float row = face.y * 8.0 + .36 * cos(12.56 * cheek) + .21 * cos(77.45 * face.x + 28. * face.y);
    float shear = .24 * sin(57.0 * cheek + 1.74 * row);
    vec2 tuft = fract(vec2(cheek * 36.0 + shear + row * .346, row)) - .5;
    float nib = 1. - smoothstep(.28, .52, 1.9 * abs(tuft.x + .31 * tuft.y) + abs(tuft.y));
    float strand = .74 + .26 * cos(91. * cheek - 8. * row);
    ink *= 1.0 - .055 * side;
    ink = mix(ink, cream, .151 * nib * fine * side * strand);
  } else if (p.x < 640. && p.y >= 280. && p.y < 516.) {
    // Roll the brim toward the light and chase the original knit lines.
    bool brim = p.y >= 438.;
    float v = brim ? (510. - p.y) / 66. : (432. - p.y) / 146.;
    float ribs = ((p.x - 6.) / 628. + (brim ? 0. : .008 * sin(v * 3.141593))) * (brim ? 36. : 20.);
    float rib = fract(ribs);
    float seam = pipStroke(rib - .51, .068, .137);
    float roll = pipStroke(rib - .22, .065, .14);
    ink *= 1.0 + fine * (.181 * roll - .246 * seam);
    if (brim) {
      float line = pipStroke(abs(v - .5) - .362, .022, .045);
      ink *= 1.0 - .3 * line;
    } else {
      ink.r *= 1.09;
      ink.gb *= .93;
      ink += vec3(.052, .013, .004) * fine * roll * smoothstep(.15, .57, v);
    }
  } else if (p.y >= 388. && p.y < 516. && p.x >= 640.) {
    vec2 tail = (p - vec2(646., 394.)) / vec2(372., 116.);
    float sweep = 6.283185 * (tail.x * 13. + .31 * sin(6.283185 * (tail.x * 3. + tail.y)));
    ink *= 1.0 + .141 * fine * cos(sweep);
  } else if (p.y >= 516. && p.y < 726. && p.x < 624.) {
    vec2 coat = vec2((p.x - 6.) / 612., (720. - p.y) / 198.);
    float panel = abs(abs(coat.x - .5) - .345);
    float hem = pipStroke(coat.y - .15, .019, .019);
    float weave = pipStroke(fract(coat.x * 34.) - .5, .261, .092);
    ink *= vec3(.94, 1.09, 1.07) * (1. - .235 * pipStroke(panel, .004, .011));
    ink = mix(ink, cream, hem * (.19 + weave * .67 * fine));
  } else if (p.y >= 726. && p.y < 896. && p.x < 350.) {
    // Separate the boot welt from its dark contact patch.
    vec2 shoe = vec2((p.x - 6.) / 338., (890. - p.y) / 158.);
    float welt = .34 + .055 * cos(18.8495 * (shoe.x - .5));
    ink += vec3(.063, .028, .011) * smoothstep(.035, .47, shoe.y);
    float stitching = .17 + fine * .15 * pipStroke(fract(shoe.x * 21.) - .5, .18, .15);
    ink = mix(ink, straw, stitching * pipStroke(shoe.y - welt, .01, .03));
  } else if (p.y >= 726. && p.y < 896. && p.x >= 796.) {
    vec2 end = vec2((p.x - 802.) / 216., (890. - p.y) / 158.);
    ink *= 1.04 + .21 * cos(12.5664 * end.x) * fine;
    ink = mix(ink, cream, .68 * pipStroke(end.y - .41, .027, .042));
  } else if (p.y >= 896.) {
    // The clasp uses the four-point sculpture's two swatches. Leave the
    // black line, nose and the sole island dark.
    float swatch = floor(p.x / 64.);
    if (swatch == 5.) ink = mix(ink, straw, .55);
    else if (swatch == 4.) ink = mix(ink, cream, .49);
    else if (swatch == 9.) ink *= .735;
  }
  return ink;
}
`;

export function tailor(material: MeshToonMaterial) {
  const cutCloth = { value: false };
  material.onBeforeCompile = shader => {
    shader.uniforms.cutCloth = cutCloth;
    shader.fragmentShader = tailoring + shader.fragmentShader.replace(
      "#include <map_fragment>", /* glsl */ `
        #include <map_fragment>
        if (cutCloth) diffuseColor.rgb = pipDye(diffuseColor.rgb, vMapUv * 1024.);
      `).replace("#include <opaque_fragment>", /* glsl */ `
        if (cutCloth) {
          vec3 sight = normalize(vViewPosition);
          float rim = 1.0 - smoothstep(.085, .49, abs(dot(normal, sight)));
          float sun = smoothstep(-.45, .67, normal.y - .36 * normal.x);
          // A cool reflected edge on the underside and a warm edge on
          // the shoulders separate Pip from brick, grass and deep shadow.
          vec3 silk = mix(vec3(.143, .269, .36), vec3(.93, .684, .351), sun);
          outgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(.392, .371, .387));
          outgoingLight += rim * (.117 + .124 * sun) * silk;
          outgoingLight += diffuseColor.rgb * (.037 + .078 * sun);
        }
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey = () => "pip-hems-v1";
  return (on: boolean) => { cutCloth.value = on; };
}
