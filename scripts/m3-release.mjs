#!/usr/bin/env node
import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { currentM3, m3Environment, releaseOutput } from "./game-build.mjs";
import { exitStatusFromChild, isMainModule, projectRoot } from "./with-app-env.mjs";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const linkFile = (root) => join(root, ".vercel", "project.json");

// Without a link the CLI can offer to create a new production project.
export function targetProject(root, env, { required = true } = {}) {
  const path = linkFile(root);
  const linked = existsSync(path) ? readJson(path) : undefined;
  const { VERCEL_ORG_ID: orgId, VERCEL_PROJECT_ID: projectId } = env;
  if (Boolean(orgId) !== Boolean(projectId)) {
    throw new Error("Set both VERCEL_ORG_ID and VERCEL_PROJECT_ID, or use the local Vercel link.");
  }
  const check = (project) => {
    for (const key of ["orgId", "projectId"]) {
      if (typeof project?.[key] !== "string" || !/^[\w-]+$/.test(project[key])) {
        throw new Error(`Invalid Vercel link (${key}).`);
      }
    }
    return { orgId: project.orgId, projectId: project.projectId };
  };
  if (linked !== undefined) {
    const target = check(linked);
    if (orgId && (orgId !== target.orgId || projectId !== target.projectId)) {
      throw new Error("Vercel environment IDs disagree with the local project link.");
    }
    return target;
  }
  if (!orgId && !required) return null;
  if (!orgId)
    throw new Error("Link the existing STARSTEP project first, or use deploy:m3 -- --dry-run.");
  return check({ orgId, projectId });
}

// Follow only the client chunks loaded by the built home page. A stale review
// chunk in static/assets or an environment variable cannot qualify a build.
export async function verifyOutput(output) {
  const config = readJson(join(output, "config.json"));
  const server = join(output, "functions/__server.func");
  if (
    config.version !== 3 ||
    existsSync(join(output, "static/index.html")) ||
    !config.routes?.some((r) => r.src === "/(.*)" && r.dest === "/__server") ||
    readJson(join(server, ".vc-config.json")).handler !== "index.mjs"
  ) {
    throw new Error("Missing Vercel game entry.");
  }
  const { default: app } = await import(pathToFileURL(join(server, "index.mjs")).href);
  const response = await app.fetch(new Request("http://127.0.0.1/"));
  if (response.status !== 200) throw new Error(`Game home returned ${response.status}.`);
  const html = await response.text();
  const assets = join(output, "static/assets");
  const readChunk = (file) => {
    if (!file) throw new Error("Missing illustrated Ember entry or import.");
    const source = readFileSync(join(assets, file), "utf8");
    if (!source.trim()) throw new Error(`Empty game chunk ${file}.`);
    return source;
  };
  const readImport = (source, name) => {
    const imports = [...source.matchAll(/\bimport\(\s*["'`]\.\/([\w-]+\.js)["'`]\s*\)/g)];
    const matches = imports.filter(([, file]) => file.startsWith(name + "-"));
    if (matches.length !== 1) throw new Error(`Expected one illustrated Ember import for ${name}.`);
    return readChunk(matches[0][1]);
  };
  const client = readChunk(
    html.match(/<script\b[^>]*\bsrc=["']\/assets\/(index-[\w-]+\.js)["']/)?.[1],
  );
  const route = readImport(client, "routes");
  for (const [flag, value] of Object.entries(currentM3)) {
    const matches = [...route.matchAll(new RegExp(flag + "\\s*:\\s*[\"'`]([\\w-]+)[\"'`]", "g"))];
    if (matches.length !== 1 || matches[0][1] !== value) {
      throw new Error(`Refusing this build. Expected illustrated Ember (${flag}=${value}).`);
    }
  }
  const boot = readImport(route, "review-boot");
  if (!route.includes("starstep-save-v2") && !boot.includes("starstep-save-v2")) {
    throw new Error("Refusing a game without Save V2.");
  }
  if (!route.includes("m3-16") && !boot.includes("m3-16")) {
    throw new Error("Refusing a game without the M3 campaign.");
  }
  for (const course of ["ring", "ember"]) readImport(boot, course);
}

function npm(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [process.env.npm_execpath, command, ...args], {
      ...options,
      stdio: "inherit",
    });
    const forward = (signal) => child.kill(signal);
    const signals = ["SIGHUP", "SIGINT", "SIGTERM"];
    for (const signal of signals) process.on(signal, forward);
    child.once("error", reject);
    child.once("close", (code, signal) => {
      for (const name of signals) process.off(name, forward);
      const status = exitStatusFromChild(code, signal);
      if (status !== 0) reject(new Error(`npm ${command} failed (${signal ?? status}).`));
      else resolve();
    });
  });
}

export async function runM3(argv, { root = projectRoot(), env = process.env, run = npm } = {}) {
  const [command, ...args] = argv;
  const buildEnv = m3Environment(env);
  if (command === "dev") {
    return run("run", ["dev", ...(args.length ? ["--", ...args] : [])], {
      cwd: root,
      env: buildEnv,
    });
  }
  const deploy = command === "deploy";
  const rehearsal = deploy && args.length === 1 && args[0] === "--dry-run";
  if ((!deploy && command !== "build") || (args.length && !rehearsal)) {
    throw new Error("Usage: npm run dev:m3 | build:m3 | deploy:m3 [-- --dry-run]");
  }
  // npm consumes flags before the separator in 'npm run deploy:m3 --dry-run'.
  const npmDryRun = env.npm_config_dry_run || env.npm_config_dryrun || env.npm_config_dry;
  const dryRun = rehearsal || (deploy && Boolean(npmDryRun));
  const project = deploy ? targetProject(root, env, { required: !dryRun }) : null;
  if (dryRun) delete buildEnv.DATABASE_URL;
  const output = releaseOutput(root);
  // Never reuse a prior build, including when the compiler exits without writing.
  rmSync(output, { recursive: true, force: true });
  try {
    await run("run", ["build"], {
      cwd: root,
      env: { ...buildEnv, NODE_ENV: "production", STARSTEP_M3_BUILD: "1" },
    });
    await verifyOutput(output);
  } catch (error) {
    rmSync(output, { recursive: true, force: true });
    throw error;
  }
  console.log("[STARSTEP] Verified illustrated Ember with Save V2.");
  if (command === "build") return;

  // Upload a private snapshot. A simultaneous local build cannot replace its files.
  const staging = mkdtempSync(join(tmpdir(), "starstep-m3-"));
  try {
    mkdirSync(join(staging, ".vercel"));
    cpSync(output, releaseOutput(staging), { recursive: true });
    await verifyOutput(releaseOutput(staging));
    if (dryRun) {
      console.log("[STARSTEP] Dry run passed. No upload attempted.");
      return;
    }
    writeFileSync(linkFile(staging), JSON.stringify(project));
    await run(
      "exec",
      [
        "--yes",
        "--package=vercel@69.5.1",
        "--",
        "vercel",
        "deploy",
        staging,
        "--prebuilt",
        "--prod",
      ],
      {
        cwd: staging,
        env,
      },
    );
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (isMainModule(import.meta.url)) {
  runM3(process.argv.slice(2)).catch((error) => {
    console.error("[STARSTEP]", error.message);
    process.exitCode = 1;
  });
}
