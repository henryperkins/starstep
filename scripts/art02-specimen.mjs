/**
 * Run the isolated ART-02 specimen in the live World renderer.
 * Does not modify gameplay sources. Software WebGL is correctness evidence.
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { findQaPort, qaServerCommand, QA_ID_PATH, stopProcessTree } from "./qa-port.mjs";
import { PALETTE, parseSpecimenObj, writeSpecimenFiles } from "../docs/preproduction/specimens/art-02/source/build-pip.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = join(root, "docs/preproduction/specimens/art-02/source");
const evidenceDir = join(root, "docs/preproduction/specimens/art-02/evidence");
const exportDir = join(root, "docs/preproduction/specimens/art-02/export");
mkdirSync(evidenceDir, { recursive: true });
mkdirSync(exportDir, { recursive: true });

writeSpecimenFiles(sourceDir);
const objText = readFileSync(join(sourceDir, "pip-specimen.obj"), "utf8");
const meshes = parseSpecimenObj(objText);
if (!meshes.length) throw new Error("specimen OBJ produced no groups");

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

const entry = { course: "meadow", x: 0, y: 0.58, z: 18, grounded: true, background: "course", showHero: true };
function withTreatment(base, treatment) {
  return base.map((shot) => ({ ...shot, id: `${shot.id}-${treatment}`, treatment }));
}

const desktopShots = [
  { ...entry, id: "GEOM-MR-V01-arrival", width: 1920, height: 1080, grayscale: true },
  { ...entry, id: "GEOM-MR-V01-overlay", width: 1920, height: 1080, overlay: true },
  { ...entry, id: "GEOM-MR-V02-airborne", width: 1920, height: 1080, y: 1.9, z: 4, grounded: false },
  { ...entry, id: "near-wall", width: 1280, height: 800, x: -6.32, y: 0.58, z: -2, camYaw: -Math.PI / 2 },
  { ...entry, id: "dark-arrival", width: 1280, height: 800, background: "dark" },
  { ...entry, id: "bright-arrival", width: 1280, height: 800, background: "bright" },
  { ...entry, id: "GEOM-MR-V06-launch", width: 1920, height: 1080, x: 15.3, y: 2.83, z: 11 },
  { ...entry, id: "GEOM-MR-V06-landing", width: 1920, height: 1080, x: 15.3, y: 2.83, z: 7.4 },
  { ...entry, id: "GEOM-MR-V06-brake", width: 1920, height: 1080, x: 15.3, y: 2.83, z: 4.8 },
  { ...entry, id: "GEOM-MR-V06-miss", width: 1920, height: 1080, x: 15.3, y: 3.3, z: 8.8, grounded: false },
  { ...entry, id: "proxy-grass-M00-M01", width: 1280, height: 800, x: 0, y: 1.63, z: -2, showGrass: true, hideTerrain: true },
  { ...entry, id: "proxy-timber-M07", width: 1280, height: 800, x: -8, y: 2.08, z: 14, showTimber: true, hideTerrain: true, grayscale: true },
  { id: "proxy-arch-G1", course: "keep", width: 1280, height: 800, x: -8, y: 0.58, z: -6, grounded: true, background: "course", showHero: true, showArch: true, hideArchProps: true },
  { ...entry, id: "ortho-front", width: 900, height: 1100, background: "bright", ortho: "front", hideTerrain: true },
  { ...entry, id: "ortho-profile", width: 900, height: 1100, background: "bright", ortho: "profile", hideTerrain: true },
  { ...entry, id: "ortho-rear", width: 900, height: 1100, background: "bright", ortho: "rear", hideTerrain: true },
  { ...entry, id: "ortho-three-quarter", width: 900, height: 1100, background: "bright", ortho: "three-quarter", hideTerrain: true },
  ...["neutral", "focused", "hurt", "celebrate"].map((expression) => ({
    ...entry, id: `expression-${expression}`, width: 700, height: 900, background: "bright", ortho: "front", expression, hideTerrain: true,
  })),
  ...[48, 72, 96].flatMap((pixels) => ["bright", "dark"].map((background) => ({
    ...entry, id: `readability-${pixels}-${background}`, width: 320, height: 320, background, stressPixels: pixels, hideTerrain: true,
  }))),
  { ...entry, id: "readability-96-meadow", width: 320, height: 320, stressPixels: 96 },
];

const mobileShots = [
  { ...entry, id: "GEOM-MR-V01-portrait", width: 390, height: 844 },
  { ...entry, id: "GEOM-MR-V01-landscape", width: 844, height: 390 },
  { ...entry, id: "proxy-grass-portrait", width: 390, height: 844, x: 0, y: 1.63, z: -2, showGrass: true, hideTerrain: true },
];

function html() {
  return "<!doctype html><html><body style=\"margin:0;background:#000\"><main id=\"fixture\"></main></body></html>";
}

let desktopGlb;
async function runProfile(page, origin, shots, desktop) {
  const target = `${origin}/__starstep-art02?diag=1`;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route(target, (route) => route.fulfill({ status: 200, contentType: "text/html", body: html() }));
  page.setDefaultTimeout(300000);
  await page.goto(target, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.exposeFunction("starstepSaveShot", async (name, payload) => {
    if (name.endsWith(".png")) writeFileSync(join(evidenceDir, name), Buffer.from(payload, "base64"));
    else if (name === "pip-specimen.glb.b64") {
      const bytes = Buffer.from(payload, "base64");
      if (desktop) desktopGlb = bytes;
      else if (!desktopGlb?.equals(bytes)) throw new Error("desktop and mobile exports differ");
    }
  });
  const report = await page.evaluate(async ({ palette, meshes: meshData, shots: shotData, captureApron }) => {
    const mod = await import("/src/specimen/art02-mount.ts");
    return mod.capture({ palette, meshes: meshData, shots: shotData, sampleFrames: true, captureApron });
  }, { palette: PALETTE, meshes, shots, captureApron: desktop });
  if (errors.length) throw new Error(errors.join("\n"));
  return { ...report, errors };
}

async function captureHud(browser, origin) {
  const saved = [];
  async function shoot(name, contextOptions) {
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    await page.goto(origin, { waitUntil: "networkidle", timeout: 90000 });
    await page.waitForSelector("canvas", { timeout: 30000 });
    await page.screenshot({ path: join(evidenceDir, name), fullPage: false });
    const start = page.getByRole("button", { name: "Start" });
    if (await start.count()) {
      await start.click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: join(evidenceDir, name.replace("title", "play")), fullPage: false });
    }
    saved.push(name);
    await context.close();
  }
  await shoot("HUD-title-desktop.png", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await shoot("HUD-title-portrait.png", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await shoot("HUD-title-landscape.png", { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  return saved;
}

const port = await findQaPort();
const origin = `http://127.0.0.1:${port}`;
const launch = qaServerCommand("dev", port);
const qaId = randomUUID();
const server = spawn(launch.command, launch.args, {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  detached: process.platform !== "win32",
  env: { ...process.env, STARSTEP_QA_ID: qaId },
});
const serverLog = createWriteStream(join(evidenceDir, "dev-server.log"));
server.stdout?.pipe(serverLog, { end: false });
server.stderr?.pipe(serverLog, { end: false });
let browser;
let stopping;
function stop() {
  // A signal can interrupt startup, capture or the normal cleanup below.
  return stopping ??= stopProcessTree(server).finally(async () => {
    serverLog.end();
    await browser?.close();
  });
}
process.on("SIGHUP", () => stop().finally(() => process.exit(129)));
process.on("SIGINT", () => stop().finally(() => process.exit(130)));
process.on("SIGTERM", () => stop().finally(() => process.exit(143)));

try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    if (server.exitCode !== null) throw new Error(`dev server exited ${server.exitCode}`);
    try {
      const response = await fetch(origin + QA_ID_PATH, { signal: AbortSignal.timeout(2000) });
      if (response.ok && await response.text() === qaId) { ready = true; break; }
    } catch { /* still booting */ }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!ready) throw new Error("specimen dev server did not start");
  browser = await chromium.launch({
    // Let our handlers finish stopping the detached server before exiting.
    handleSIGHUP: false,
    handleSIGINT: false,
    handleSIGTERM: false,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const desktop = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const desktopPage = await desktop.newPage();
  const desktopReport = await runProfile(desktopPage, origin, [...withTreatment(desktopShots, "A"), ...withTreatment(desktopShots, "B")], true);
  await desktop.close();
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mobilePage = await mobile.newPage();
  const mobileReport = await runProfile(mobilePage, origin, [...withTreatment(mobileShots, "A"), ...withTreatment(mobileShots, "B")], false);
  await mobile.close();
  const glbPath = join(exportDir, "pip-specimen.glb");
  writeFileSync(glbPath, desktopGlb);
  const hud = await captureHud(browser, origin);
  const report = {
    status: "Revised working-tree Pip awaits ART-01 review. Toon A retained. Hardware comparison pending. D8 open.",
    commit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    origin,
    softwareWebGL: true,
    hashes: {
      generator: sha256(join(sourceDir, "build-pip.mjs")),
      harness: sha256(join(root, "src/specimen/art02-mount.ts")),
      obj: sha256(join(sourceDir, "pip-specimen.obj")),
      mtl: sha256(join(sourceDir, "pip-specimen.mtl")),
      glb: sha256(glbPath),
    },
    glbBytes: readFileSync(glbPath).length,
    objBytes: readFileSync(join(sourceDir, "pip-specimen.obj")).length,
    desktop: desktopReport,
    mobile: mobileReport,
    hud,
    unavoidableDifferences: [
      "Treatment B uses MeshStandardMaterial and does not sample the shared toon gradientMap.",
      "The glTF export stores the matte material factors because glTF has no MeshToonMaterial. The same geometry receives toon in treatment A.",
      "Grayscale files are a review transform of the rendered pixels, not a renderer pass.",
      "Collision lines are a specimen overlay, not a shipped feature.",
      "Orthographic views use a specimen camera after the runtime hero placement. Chase views use the runtime yaw+pi and clip.",
      "Environment specimen meshes hide the runtime terrain caps for those frames so the exact footprint can be seen. Provisional Meadow frames use candidate terrain.",
      "Frame times are SwiftShader samples, not physical-device measurements.",
    ],
  };
  writeFileSync(join(evidenceDir, "specimen-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    shots: desktopReport.shots.length + mobileReport.shots.length,
    gpu: desktopReport.renderer.gpu,
    glbBytes: report.glbBytes,
    arrivalEye: desktopReport.shots.find((shot) => shot.id.endsWith("GEOM-MR-V01-arrival-A"))?.eye ?? desktopReport.shots[0].eye,
    frames: desktopReport.frames,
  }, null, 2));
} finally {
  await stop();
}
