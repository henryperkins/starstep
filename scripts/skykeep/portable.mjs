// Build a local single-file review copy. Carry over the production shell's
// fonts and branding. Game modules, both models and all paint travel inline.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = resolve(import.meta.dirname, "../..");
const destination = join(root, "artifacts/game-qa/skykeep");
const output = join(root, ".vercel/output");
const app = (await import(pathToFileURL(join(output, "functions/__server.func/index.mjs")).href))
  .default;
const page = await app.fetch(new Request("http://127.0.0.1/"));
assert.equal(page.status, 200);
const source = await page.text();
const originalHead = source.slice(0, source.indexOf("</head>"));
assert(
  originalHead.includes("https://grok.com/grok-app-builder/extensions.js"),
  "Expected production branding",
);
const stylesheet = originalHead.match(
  /<link rel="stylesheet" href="\/(assets\/styles-[\w-]+\.css)"[^>]*>/,
);
assert(stylesheet, "Run the project production build first.");
const css = readFileSync(join(output, "static", stylesheet[1]), "utf8");
const head = originalHead
  .replace(stylesheet[0], () => "<style>" + css + "</style>")
  .replace(/<link rel="(?:modulepreload|manifest|icon|apple-touch-icon)"[^>]*>/g, "");
const entry = join(root, "src/portable-review.jsx");
const result = await build({
  root,
  configFile: false,
  envDir: false,
  publicDir: false,
  resolve: { alias: { "@": join(root, "src") } },
  plugins: [
    {
      name: "starstep-local-review",
      resolveId(id) {
        if (id === entry) return entry;
      },
      load(id) {
        if (id === entry)
          return `
      import {createRoot} from "react-dom/client";
      import {createMemoryHistory, createRouter, createRootRoute, RouterProvider, Outlet} from "@tanstack/react-router";
      import {PreviewHostBridge} from "@/components/preview-host-bridge";
      import {AuthProvider} from "@/lib/auth/provider";
      import {Route} from "@/routes/index";
      const root=createRootRoute({component:()=><><PreviewHostBridge/><AuthProvider><Outlet/></AuthProvider></>});
      const game=Route.update({id:"/",path:"/",getParentRoute:()=>root});
      const router=createRouter({history:createMemoryHistory({initialEntries:["/"]}),routeTree:root.addChildren([game])});
      createRoot(document.getElementById("review")).render(<RouterProvider router={router}/>);
      `;
      },
    },
    react(),
  ],
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    rolldownOptions: { input: entry, output: { codeSplitting: false } },
  },
});
const chunks = result.output.filter((asset) => asset.type === "chunk");
assert.equal(chunks.length, 1);
const script = chunks[0].code.replace(/<\/script/gi, "<\\/script");
for (const file of [
  "src/game/art/assets/greensward.webp",
  "src/game/art/assets/stonework.webp",
  "src/game/art/assets/basin.glb",
  "src/game/music/skykeep.mp3",
  "src/game/music/meadow.mp3",
  "src/game/music/foley.mp3",
  "docs/preproduction/specimens/pip-craft/pip-craft.glb",
]) {
  assert(
    script.includes(readFileSync(join(root, file)).toString("base64")),
    "Missing inline asset " + file,
  );
}
const html =
  head +
  '</head><body><div id="review"></div><script type="module">' +
  script +
  "</script></body></html>";
assert(!/C:[/\\]Users|BEGIN PRIVATE KEY|sk-proj-|sourceMappingURL=/.test(html));
mkdirSync(destination, { recursive: true });
const path = join(destination, "STARSTEP-Skykeep.html");
writeFileSync(path, html);
console.log(path, Buffer.byteLength(html));
