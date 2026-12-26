import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

// Resolve Vite's asset URLs and extensionless game imports in this test process.
export function gameImports() {
  return registerHooks({
    resolve(id, context, next) {
      if (id.endsWith(".webp?inline")) {
        const file = new URL(id.split("?")[0], context.parentURL);
        const image = "data:image/webp;base64," + readFileSync(file).toString("base64");
        return {
          url: "data:text/javascript,export default " + JSON.stringify(image),
          shortCircuit: true,
        };
      }
      if (id.endsWith("?url")) {
        const url = new URL(id.slice(0, -4), context.parentURL).href;
        return {
          url: "data:text/javascript,export default " + JSON.stringify(url),
          shortCircuit: true,
        };
      }
      if (id.startsWith("@/")) id = new URL("../../src/" + id.slice(2) + ".ts", import.meta.url).href;
      if (id.startsWith(".") && existsSync(new URL(id + ".ts", context.parentURL))) id += ".ts";
      return next(id, context);
    },
  });
}
