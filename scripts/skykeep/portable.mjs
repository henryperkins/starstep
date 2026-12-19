// Build a local single-file review copy. Carry over the production shell's
// fonts and branding. Game modules, both models and all paint travel inline.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { previewOutput } from "../game-build.mjs";

const root = resolve(import.meta.dirname, "../..");
const ring = process.argv.includes("--ring-framing");
const horizon = process.argv.includes("--horizon");
const graphics = process.argv.includes("--graphics");
assert([ring, horizon, graphics].filter(Boolean).length <= 1, "Choose one review build");
const destination = graphics ? join(root, "artifacts/game-qa", process.argv.includes("--scenery") ? "living-skykeep" : "graphics-phase1")
  : join(root, "artifacts/game-qa/skykeep", horizon ? "horizon" : "");
const skies = horizon ? ["horizon.webp", "clouds.webp"] : [];
if (horizon) {
  const openingBytes = ["basin.glb", "greensward.webp", "stonework.webp"].reduce(
    (sum, name) => sum + readFileSync(join(root, "src/game/art/assets", name)).length,
    0,
  );
  const [islands, clouds] = skies.map((file) => readFileSync(join(destination, file)).length);
  console.log({ openingBytes, islands, clouds, withClouds: openingBytes + clouds });
  assert(openingBytes + clouds <= 500000, "Clouds exceed the opening asset budget");
}
const output = previewOutput(root);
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
// The body and the game route can emit separate stylesheets. Preserve
// cascade order and keep the original remote font and branding links.
const stylesheet = /<link rel="stylesheet" href="\/(assets\/[\w-]+\.css)"[^>]*>/g;
const head = originalHead
  .replace(stylesheet, (_, file) => {
    const css = readFileSync(join(output, "static", file), "utf8");
    return "<style>" + css + "</style>";
  })
  .replace(/<link rel="(?:modulepreload|manifest|icon|apple-touch-icon)"[^>]*>/g, "");
assert(head.includes("[data-keep-hud]") && head.includes(".touch-actions"), "Rebuild the game CSS first.");
assert(!/<link [^>]*href="\/assets\//.test(head), "Local stylesheet or asset left in review head");
const entry = join(root, "src/portable-review.jsx");
const result = await build({
  root,
  configFile: false,
  envDir: false,
  publicDir: false,
  define: graphics ? { "import.meta.env.VITE_STARSTEP_GRAPHICS_DEFAULT": JSON.stringify("high") } : {},
  resolve: {
    alias: {
      ...(horizon ? { "@/game/render": join(import.meta.dirname, "horizon-review.mjs") } : {}),
      "@": join(root, "src"),
    },
  },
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
      ${ring ? `
      import {World} from "@/game/render";
      import * as clip from "@/game/view-clip";
      import {installSideRoom} from "../scripts/skykeep/ring-framing.mjs";
      installSideRoom(World,clip);` : ""}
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
  ...skies.map((file) => "artifacts/game-qa/skykeep/horizon/" + file),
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
const path = join(destination, ring ? "STARSTEP-Ring-Isles.html" : graphics ? "STARSTEP-Graphics.html" : horizon ? "Skykeep-Horizon.html" : "STARSTEP-Skykeep.html");
writeFileSync(path, html);
console.log(path, Buffer.byteLength(html));
