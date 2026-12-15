/** Report the browser's renderer string. Withheld or unfamiliar values are inconclusive. */
export function classifyRenderer(renderer) {
  if (!renderer || /unknown|withheld|redacted/i.test(renderer)) return null;
  if (/SwiftShader|llvmpipe|softpipe|Basic Render|WARP\b|software rasterizer/i.test(renderer)) return true;
  if (/GeForce|Quadro|RTX\b|Radeon|Intel.*(?:Iris|HD Graphics|Arc)|Apple (?:M|A)\d|Adreno|Mali-/i.test(renderer)) return false;
  return null;
}

export async function readRenderer(page) {
  const renderer = await page.evaluate(() => {
    const gl = document.querySelector("canvas")?.getContext("webgl2");
    const debug = gl?.getExtension("WEBGL_debug_renderer_info");
    return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null;
  });
  return { renderer, softwareWebGL: classifyRenderer(renderer) };
}
