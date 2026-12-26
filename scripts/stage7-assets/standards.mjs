import { createRequire } from "node:module";
const req = createRequire(import.meta.url);

// The Khronos package runs locally. Never resolve external buffers or textures.
export async function standardReport(bytes, format = "glb") {
  let validator;
  try {
    validator = req("gltf-validator");
  } catch {
    return {
      status: "unavailable",
      note: "Run npm ci --prefix scripts/stage7-assets --ignore-scripts to enable the Khronos validator.",
    };
  }
  const version = validator.version();
  try {
    const r = await validator.validateBytes(new Uint8Array(bytes), {
      format,
      writeTimestamp: false,
      maxIssues: 100,
      externalResourceFunction: async () => {
        throw Error("External resources are disabled");
      },
    });
    const { numErrors, numWarnings, numInfos, numHints, truncated, messages } = r.issues;
    return {
      status: numErrors || truncated ? "failed" : "passed",
      version,
      numErrors,
      numWarnings,
      numInfos,
      numHints,
      truncated,
      messages,
    };
  } catch (err) {
    return { status: "failed", version, note: String(err) };
  }
}
