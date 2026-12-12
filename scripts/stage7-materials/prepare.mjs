// Offline, pinned sources. Nothing is written into the signed checkout or the art packages.
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { GAME, ART, FREEZE, PIP, MAPS, check } from "./protocol.mjs";

const { values: arg } = parseArgs({
  options: {
    game: { type: "string" },
    art: { type: "string" },
    out: { type: "string" },
    maps: { type: "string" },
    fonts: { type: "string" },
    paintOnly: { type: "boolean" },
  },
});
check(
  arg.game && arg.art && arg.out,
  "--game <signed> --art <studies> --out <new folder> [--maps <baked>] [--fonts <type>]",
);
const game = resolve(arg.game),
  art = resolve(arg.art),
  out = resolve(arg.out);
const src = join(art, "docs/preproduction/specimens"),
  here = dirname(fileURLToPath(import.meta.url));
const hash = (b) => createHash("sha256").update(b).digest("hex");
const git = (at, ...args) => execFileSync("git", args, { cwd: at, encoding: "utf8" }).trim();
const json = (name) => JSON.parse(readFileSync(name, "utf8"));
function verify() {
  for (const [dir, sha] of [
    [game, GAME],
    [art, ART],
  ]) {
    check(
      git(dir, "rev-parse", "HEAD") === sha && !git(dir, "status", "--porcelain"),
      "Expected clean " + sha,
    );
  }
  check(
    git(game, "rev-parse", "HEAD^{tree}") === git(art, "rev-parse", GAME + "^{tree}"),
    "Different historical game",
  );
}
verify();
const req = createRequire(join(game, "package.json"));
const { build } = await import(pathToFileURL(req.resolve("vite")));
const { chromium } = req("playwright");
const freeze = readFileSync(join(game, "docs/verification/m2-graybox-freeze.json"));
check(hash(freeze) === FREEZE, "Signed freeze changed");
const versions = { node: process.version };
const lock = json(join(game, "package-lock.json"));
for (const p of ["three", "react", "react-dom", "@tailwindcss/vite", "vite", "playwright"]) {
  const version = json(join(game, "node_modules", p, "package.json")).version;
  check(version === lock.packages["node_modules/" + p].version, "Lock mismatch " + p);
  versions[p] = version;
}
const pip = readFileSync(join(src, "pip-craft/pip-craft.glb"));
check(hash(pip) === PIP, "Pip changed");
const signoff = readFileSync(join(src, "pip-craft/README.md"), "utf8");
const artFiles = [
  "pip-craft/pip-craft.glb",
  "pip-craft/Pip.pdf",
  "pip-craft/report.json",
  "pip-craft/gltf-validation.json",
  "field-study/report.json",
  "meadow-pass/report.json",
  "moss-study/report.json",
  "meadow-pass/studio.mjs",
];
const files = [
  "field-study/forms.mjs",
  "field-study/paint.mjs",
  "meadow-pass/materials.mjs",
  "moss-study/landscape.mjs",
  "moss-study/atlas.mjs",
];
const digests = (dir, names) =>
  Object.fromEntries(names.map((n) => [n, hash(readFileSync(join(dir, n)))]));
const inputs = digests(src, [...artFiles, ...files]);
for (const rel of artFiles.slice(0, 3))
  check(signoff.includes(inputs[rel]), "Reference not in acceptance record " + rel);
const gameFiles = git(
  game,
  "ls-files",
  "src/game",
  "src/components/game",
  "src/components/game-overlay.tsx",
  "src/styles.css",
  "package-lock.json",
)
  .split("\n")
  .filter((n) => !n.includes(".test."));
const tools = digests(
  here,
  readdirSync(here)
    .filter((f) => /\.(mjs|html|css)$/.test(f))
    .sort(),
);
const expected = Object.fromEntries(
  Object.entries(MAPS).map(([k, [dir, p]]) => [k, json(join(src, dir, "report.json")).outputs[p]]),
);
check(!existsSync(out), "Use a fresh output path");
mkdirSync(out, { recursive: true });
mkdirSync(join(out, "assets"));
const log = {
  game: GAME,
  art: ART,
  freezeHash: FREEZE,
  pip: PIP,
  versions,
  inputs,
  expected,
  tools,
  gameFiles: digests(game, gameFiles),
  attempts: {},
};
const save = (name, data) => writeFileSync(join(out, name), data);
save("assets/Pip.glb", pip);
const virtual = join(game, "__stage7_lab__");
const modules = new Map([
  ...files.map((f) => [join(virtual, f), readFileSync(join(src, f), "utf8")]),
  ...Object.keys(tools)
    .filter((f) => f.endsWith(".mjs"))
    .map((f) => [join(virtual, f), readFileSync(join(here, f), "utf8")]),
]);
modules.set(
  join(virtual, "pinned.mjs"),
  "export const expected=" +
    JSON.stringify({ pip: PIP, ...expected }) +
    "; export const freeze=" +
    freeze.toString("utf8") +
    ";",
);
const normalize = (id) => id.replaceAll("\\", "/");
const registry = new Map([...modules].map(([k, v]) => [normalize(k), v]));
const plugin = {
  name: "material-study",
  enforce: "pre",
  resolveId(id, from) {
    const name = normalize(from && id.startsWith(".") ? resolve(dirname(from), id) : id);
    if (registry.has(name)) return name;
  },
  load(id) {
    return registry.get(normalize(id));
  },
};
async function bundle(name, plugins = [], minify = true) {
  const result = await build({
    configFile: false,
    root: game,
    publicDir: false,
    logLevel: "error",
    resolve: { alias: { "@": join(game, "src") } },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [plugin, ...plugins],
    build: {
      write: false,
      target: "es2022",
      minify,
      lib: { entry: join(virtual, name), formats: ["iife"], name: "StarstepTrial" },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const chunks = (Array.isArray(result) ? result[0] : result).output;
  check(
    chunks.length === 1 && chunks[0].code,
    "Unexpected JS output " + chunks.map((c) => c.fileName),
  );
  return chunks[0].code;
}
if (!arg.maps) {
  registry.set(
    normalize(join(virtual, "bake.mjs")),
    [
      'import {revised} from "./meadow-pass/materials.mjs";',
      'import {sod,bank} from "./moss-study/landscape.mjs";',
      'window.makeTile=name=>({sod,bank}[name]??revised[name])("Meadow Rise").toDataURL("image/png");',
    ].join("\n"),
  );
  const code = await bundle("bake.mjs", [], false);
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
  });
  try {
    log.baker = browser.version();
    const page = await browser.newPage();
    await page.addScriptTag({ content: code });
    for (const [role, sha] of Object.entries(expected)) {
      let content;
      log.attempts[role] = [];
      for (let n = 0; n < 4; n++) {
        const result = await page.evaluate((k) => window.makeTile(k), role);
        content = Buffer.from(result.split(",")[1], "base64");
        const got = hash(content);
        log.attempts[role].push(got);
        if (got === sha) break;
      }
      check(
        hash(content) === sha,
        role + " differs from approved study report " + JSON.stringify(log.attempts[role]),
      );
      save("assets/" + role + ".png", content);
      console.log(role, sha.slice(0, 12), content.length);
    }
  } finally {
    await browser.close();
  }
} else {
  for (const [role, sha] of Object.entries(expected)) {
    const content = readFileSync(join(arg.maps, role + ".png"));
    check(hash(content) === sha, "Bad " + role);
    save("assets/" + role + ".png", content);
  }
}
save("build.json", JSON.stringify(log, null, 2) + "\n");
if (!arg.paintOnly) {
  const { default: css } = await import(pathToFileURL(req.resolve("@tailwindcss/vite")));
  const code = await bundle("app.mjs", [css()]);
  save("lab.js", code);
  for (const f of ["index.html", "trial.css", "serve.mjs"]) save(f, readFileSync(join(here, f)));
  for (const [family, sha] of [
    ["baloo2", "26fb4610d4bc976d2584ca15e66c11465dbc1f267a10dca668fcb3080dfe59c1"],
    ["outfit", "6c18d579fd87c3776be068b762cbc83fde3acb543d49eabd3ade842eb987e887"],
  ]) {
    for (const ext of ["woff2", "txt"]) {
      const f = family + "." + ext,
        buf = readFileSync(join(arg.fonts, f));
      check(
        ext === "txt" ? buf.toString().includes("SIL OPEN FONT LICENSE") : hash(buf) === sha,
        "Font or license mismatch " + f,
      );
      save("assets/" + f, buf);
    }
  }
}
verify();
console.log("Verified", GAME, ART);
