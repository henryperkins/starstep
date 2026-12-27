// The keep sits above two sides of the same valley. Overlap the edges of
// the painting, with the poles and the last band of mist left to the sky.
// Taking derivatives before the wrap keeps a vertical mip seam out of the
// eastern view. The garden and other courses use their own sky unchanged.
export const valleySky = `
  uniform bool overValley;
  uniform sampler2D valleyInk;

  vec3 overTheHills(vec3 col, float glow) {
    vec3 ray = normalize(vP - cameraPosition * .92);
    float v = .49 + asin(clamp(ray.y, -.99, .99));
    float u = atan(ray.x, -ray.z) * .318309886 + .5;
    vec2 uv = vec2(u, v);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    if (v <= .0 || v >= 1.) return col;
    // Keep the snow line fixed. Only crossfade into the moving layer
    // in the strip of clear air above the tallest peak on the sheet.
    float sky = smoothstep(.708, .745, v);
    float high = u + uTime * .00052;
    dx.x -= round(dx.x);
    dy.x -= round(dy.x);
    vec3 ink = vec3(0.);
    for (int j = 0; j < 2; ++j) {
      float weight = j == 0 ? 1. - sky : sky;
      if (weight <= 0.) continue;
      float s = .055 + .945 * fract(j == 0 ? u : high);
      vec3 layer = textureGrad(valleyInk, vec2(s, v), dx, dy).rgb;
      if (s > .945) {
        vec3 edge = textureGrad(valleyInk, vec2(s - .945, v), dx, dy).rgb;
        layer = mix(layer, edge, smoothstep(.945, 1., s));
      }
      ink += layer * weight;
    }
    // A touch of air between the golden roofs and their painted cousins.
    ink = mix(ink, vec3(.60, .78, .98), .055 * (1. - sky));
    ink += vec3(.23, .165, .10) * glow;
    return mix(col, ink, smoothstep(.0, .14, v) * (1. - smoothstep(.94, 1., v)));
  }
`;
