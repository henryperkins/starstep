import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { m3Environment, gameOutput, previewOutput } from "./game-build.mjs";
import { runM3, targetProject, verifyOutput } from "./m3-release.mjs";

const root = "/project";
const ember = {
  VITE_STARSTEP_REVIEW_STAGE: "ember",
  VITE_STARSTEP_REVIEW_ART: "illustrated",
};

test("named commands select illustrated Ember without mutating the parent or dropping platform flags", () => {
  const base = { VITE_AUTH_ENABLED: "false", PATH: "/bin" };
  assert.deepEqual(m3Environment(base), { ...base, ...ember });
  assert.deepEqual(base, { VITE_AUTH_ENABLED: "false", PATH: "/bin" });
  assert.deepEqual(m3Environment({ ...ember }), ember);
  for (const conflict of [
    { VITE_STARSTEP_REVIEW_STAGE: "ring" },
    { VITE_STARSTEP_REVIEW_ART: "graybox" },
    { VITE_STARSTEP_REVIEW_STAGE: "crown" },
  ])
    assert.throws(() => m3Environment(conflict), /conflicts/);
});

test("dev:m3 delegates to the standard dev server and forwards its options", async () => {
  const calls = [];
  await runM3(["dev", "--host", "127.0.0.1"], {
    root,
    env: {},
    run: (...call) => calls.push(call),
  });
  assert.deepEqual(calls, [
    ["run", ["dev", "--", "--host", "127.0.0.1"], { cwd: root, env: ember }],
  ]);
});

test("the upload directory is reserved for the named production build", () => {
  const regular = { NODE_ENV: "production" };
  const named = { ...ember, STARSTEP_M3_BUILD: "1" };
  assert.equal(gameOutput(root, regular, "production"), join(root, ".output"));
  assert.equal(
    gameOutput(root, { ...ember, VITE_STARSTEP_REVIEW_STAGE: "ring" }, "production"),
    join(root, ".output"),
  );
  assert.equal(gameOutput(root, named, "production"), join(root, ".vercel/output"));
  assert.throws(() => gameOutput(root, { STARSTEP_M3_BUILD: "1" }, "production"), /build:m3/);
  assert.throws(() => gameOutput(root, named, "development"), /build:m3/);
  assert.throws(
    () => gameOutput(root, { ...named, NODE_ENV: "development" }, "production"),
    /build:m3/,
  );
  for (const host of [
    { VERCEL_ENV: "production" },
    { VERCEL_TARGET_ENV: "production" },
    { VERCEL: "1" },
  ]) {
    for (const bad of [
      {},
      ember,
      { ...named, VITE_STARSTEP_REVIEW_STAGE: "ring" },
      { ...named, VITE_STARSTEP_REVIEW_ART: "graybox" },
    ]) {
      assert.throws(() => gameOutput(root, { ...host, ...bad }, "production"), /build:m3/);
    }
    assert.equal(
      gameOutput(root, { ...host, ...named }, "production"),
      join(root, ".vercel/output"),
    );
  }
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
  assert.equal(config.buildCommand, "npm run build:m3");
});

function checkout(t) {
  const path = mkdtempSync(join(tmpdir(), "starstep-m3-test-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

const link = { orgId: "team_starstep", projectId: "prj_starstep" };
const env = { VERCEL_ORG_ID: link.orgId, VERCEL_PROJECT_ID: link.projectId };

test("QA reads the same output as preview when switching builds or checking older candidates", (t) => {
  const path = checkout(t);
  const link = join(path, "node_modules/.nitro/last-build.json");
  mkdirSync(join(path, "node_modules/.nitro"), { recursive: true });
  assert.equal(previewOutput(path), join(path, ".output"));
  for (const dir of [".vercel/output", ".output", ".vercel/output"]) {
    const output = join(path, dir);
    writeFileSync(link, JSON.stringify({ outputDir: relative(link, output) }));
    assert.equal(previewOutput(path), output);
  }
  writeFileSync(link, JSON.stringify({ outputDir: "../../../../unrelated" }));
  assert.throws(() => previewOutput(path), /output/i);
});

test("deploy cannot infer a new project or silently change the linked target", (t) => {
  const path = checkout(t);
  assert.throws(() => targetProject(path, {}), /link/i);
  assert.throws(() => targetProject(path, { VERCEL_ORG_ID: link.orgId }), /both/i);
  assert.deepEqual(targetProject(path, env), link);
  mkdirSync(join(path, ".vercel"));
  const file = join(path, ".vercel/project.json");
  writeFileSync(file, JSON.stringify({ ...link, projectName: "starstep" }));
  assert.deepEqual(targetProject(path, {}), link);
  assert.deepEqual(targetProject(path, env), link);
  assert.throws(() => targetProject(path, { ...env, VERCEL_PROJECT_ID: "prj_other" }), /disagree/);
  writeFileSync(file, "{}");
  assert.throws(() => targetProject(path, {}), /invalid/i);
});

// Minimal Nitro output. The entry imports the actual route. Stray files from
// other builds must never be enough to qualify an M2 or Ring client.
function fixture(path, stage = "ember", art = "illustrated") {
  const output = join(path, ".vercel/output");
  const assets = join(output, "static/assets");
  const server = join(output, "functions/__server.func");
  mkdirSync(assets, { recursive: true });
  mkdirSync(server, { recursive: true });
  writeFileSync(
    join(output, "config.json"),
    JSON.stringify({ version: 3, routes: [{ src: "/(.*)", dest: "/__server" }] }),
  );
  writeFileSync(join(server, ".vc-config.json"), JSON.stringify({ handler: "index.mjs" }));
  writeFileSync(
    join(server, "index.mjs"),
    'export default {fetch: () => new Response(\'<script type="module" src="/assets/index-0.js"></script>\')}',
  );
  writeFileSync(join(assets, "index-0.js"), 'import("./routes-1.js")');
  const route = (stage, art) =>
    'import("./review-boot-2.js");boot({VITE_STARSTEP_REVIEW_STAGE:"' +
    stage +
    '",VITE_STARSTEP_REVIEW_ART:"' +
    art +
    '"})';
  writeFileSync(
    join(assets, "routes-1.js"),
    stage === "m2" ? 'boot("starstep-save-v1")' : route(stage, art),
  );
  writeFileSync(join(assets, "routes-stale.js"), route("ember", "illustrated"));
  writeFileSync(
    join(assets, "review-boot-2.js"),
    'save("starstep-save-v2","m3-16");import("./ring-study.js");import("./ember-study.js")',
  );
  for (const name of ["ring-study", "ember-study"])
    writeFileSync(join(assets, name + ".js"), "export default 1");
  return output;
}

test("read the entry actually served, reject wrong stage, art, save writer and missing chunks", async (t) => {
  for (const [stage, art] of [["m2"], ["ring"], ["ember", "graybox"], ["crown"]]) {
    await assert.rejects(verifyOutput(fixture(checkout(t), stage, art)), /Ember/);
  }
  const output = fixture(checkout(t));
  await verifyOutput(output);
  const index = join(output, "static/index.html");
  writeFileSync(index, "<html>Previous build</html>");
  await assert.rejects(verifyOutput(output), /entry/);
  rmSync(index);
  const boot = join(output, "static/assets/review-boot-2.js");
  const source = readFileSync(boot, "utf8");
  writeFileSync(boot, source.replace("m3-16", "m2"));
  await assert.rejects(verifyOutput(output), /campaign/);
  writeFileSync(boot, source.replace("save-v2", "save-v1"));
  await assert.rejects(verifyOutput(output), /V2/);
  writeFileSync(boot, source);
  rmSync(join(output, "static/assets/ember-study.js"));
  await assert.rejects(verifyOutput(output), /ember/i);
});

test("dry run builds and checks without an account, deployment builds again and uploads only those checked files", async (t) => {
  const path = checkout(t);
  const calls = [];
  let staging;
  const run = async (cmd, args, options) => {
    calls.push([cmd, ...args]);
    if (cmd === "run") {
      assert.equal(options.env.VITE_STARSTEP_REVIEW_STAGE, "ember");
      assert.equal(options.env.VITE_STARSTEP_REVIEW_ART, "illustrated");
      assert.equal(options.env.STARSTEP_M3_BUILD, "1");
      assert.equal(options.env.NODE_ENV, "production");
      if (calls.length === 1) assert.ok(!options.env.DATABASE_URL);
      fixture(path);
    } else {
      assert.equal(cmd, "exec");
      staging = options.cwd;
      assert.deepEqual(args.slice(-4), ["deploy", options.cwd, "--prebuilt", "--prod"]);
      assert.notEqual(options.cwd, path);
      assert.ok(!existsSync(join(options.cwd, "untested.txt")));
      assert.deepEqual(JSON.parse(readFileSync(join(options.cwd, ".vercel/project.json"))), link);
      fixture(path, "m2");
      await verifyOutput(join(options.cwd, ".vercel/output"));
    }
  };
  writeFileSync(join(path, "untested.txt"), "");
  await runM3(["deploy", "--dry-run"], { root: path, env: { DATABASE_URL: "unused" }, run });
  assert.deepEqual(calls, [["run", "build"]]);
  await runM3(["deploy"], { root: path, env, run });
  assert.deepEqual(
    calls.map(([cmd]) => cmd),
    ["run", "run", "exec"],
  );
  assert.ok(!existsSync(staging));
});

test("a rehearsal refuses conflicting project IDs before it builds", async (t) => {
  const path = checkout(t);
  mkdirSync(join(path, ".vercel"));
  writeFileSync(join(path, ".vercel/project.json"), JSON.stringify(link));
  await assert.rejects(
    runM3(["deploy", "--dry-run"], {
      root: path,
      env: { ...env, VERCEL_PROJECT_ID: "prj_wrong" },
      run: assert.fail,
    }),
    /disagree/,
  );
});

test("npm swallowing --dry-run cannot turn a rehearsal into an upload", async (t) => {
  const path = checkout(t);
  for (const setting of ["npm_config_dry_run", "npm_config_dryrun", "npm_config_dry"]) {
    const calls = [];
    await runM3(["deploy"], {
      root: path,
      env: { ...env, [setting]: "true" },
      run: async (cmd) => {
        calls.push(cmd);
        fixture(path);
      },
    });
    assert.deepEqual(calls, ["run"]);
  }
});

test("a failed, empty or wrong build cannot upload a stale artifact, and unknown arguments fail closed", async (t) => {
  const path = checkout(t);
  let uploads = 0;
  for (const kind of ["failed", "empty", "ring"]) {
    fixture(path);
    await assert.rejects(
      runM3(["deploy"], {
        root: path,
        env,
        run: async (cmd) => {
          if (cmd !== "run") {
            uploads++;
            return;
          }
          if (kind === "failed") throw Error("build failed");
          if (kind === "ring") fixture(path, "ring");
        },
      }),
    );
    assert.ok(!existsSync(join(path, ".vercel/output")));
  }
  for (const args of [
    ["deploy", "--prebuilt"],
    ["deploy", "--dryrun"],
    ["deploy", "--prod"],
    ["build", "--mode", "development"],
  ]) {
    await assert.rejects(
      runM3(args, {
        root: path,
        env,
        run: async () => {
          uploads++;
        },
      }),
      /usage/i,
    );
  }
  assert.equal(uploads, 0);
});
