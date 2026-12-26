// Small adapter for the installed agent-browser CLI. Every run owns its Chrome
// profile. A restart reuses just that directory, never the user's browser.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// A profile matters only while its run lasts. Evidence records the name, not the
// files, so remove them on the way out, including after a failed run.
const profiles = new Map();
process.once("exit", () => {
  for (const [profile, close] of profiles) {
    try { close(); } catch { /* The run has already reported its own failure. */ }
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
    catch (error) { console.error("Browser profile left behind:", profile, error.message); }
  }
});

export function browser({ origin, out, cli = process.env.AGENT_BROWSER || "agent-browser",
  chrome = process.env.STARSTEP_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  clock = true, mobile = false, extra = "" }) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  const id = "starstep-integrated-" + randomBytes(8).toString("hex");
  const profile = join(tmpdir(), id);
  assert.ok(!existsSync(profile));
  const init = resolve(out, "init.js");
  const shots = resolve(out, "screenshots");
  mkdirSync(shots, { recursive: true });
  const probe = readFileSync(new URL("./probe.js", import.meta.url), "utf8");
  writeFileSync(init, `if(location.origin === ${JSON.stringify(origin)}) {\nconst fixedFrames = ${clock};\n${probe}\n${extra}\n}`, { flag: "wx" });
  let opened = false;
  function run(...args) {
    const evalInput = args[0] === "eval" ? args[1] : undefined;
    const command = evalInput === undefined ? args : ["eval", "--stdin"];
    const result = spawnSync(cli, ["--session", id, "--json", ...command], {
      windowsHide: true, encoding: "utf8", input: evalInput, timeout: 125000, maxBuffer: 48 * 1024 * 1024,
      env: { ...process.env, AGENT_BROWSER_DEFAULT_TIMEOUT: "105000" },
    });
    if (result.stderr) appendFileSync(join(out, "cli.log"), result.stderr);
    const message = command.join(" ") + ": " + (result.error?.message || result.stdout || result.stderr);
    if (result.status !== 0) throw Error(message);
    const reply = JSON.parse(result.stdout);
    if (args[0] === "batch") {
      assert.ok(Array.isArray(reply) && reply.length === args.length - 2, message);
      assert.ok(reply.every(step => step.success), message);
      return reply;
    }
    if (!reply.success) throw Error(message);
    return reply.data;
  }
  const page = expression => run("eval", expression).result;
  const call = (name, ...args) => page(`window.study.${name}(...${JSON.stringify(args)})`);
  const wait = expression => run("wait", "--fn", expression, "--timeout", "60000");
  function click(action) {
    const result = run("click", '[data-pause-action="' + action + '"]:not(:disabled)');
    if (["start", "return", "continue", "hub", "confirm"].includes(action)) call("readLetter");
    return result;
  }
  const screen = name => run("screenshot", join(shots, name + ".png"));
  const close = () => { if (opened) run("close"); opened = false; };
  profiles.set(profile, close);
  function launch() {
    // OptimizationHints makes Chrome put about 45 MB of models in every new profile.
    // Only the last --disable-features counts, so repeat the CLI's own Translate.
    const flags = ["--executable-path", chrome, "--profile", profile, "--init-script", init,
      "--args", "--enable-gpu,--use-angle=d3d11,--no-first-run,--no-default-browser-check,--disable-features=Translate,OptimizationHints"];
    run(...flags, "open", "about:blank");
    opened = true;
    if (mobile) run("set", "device", "iPhone 14");
    else run("set", "viewport", "1280", "800");
  }
  function open(path = "/") {
    const target = new URL(path, origin);
    assert.equal(target.origin, origin);
    run("open", target.href);
    wait("window.study?.ready()");
    return call("read");
  }
  function evidence(name, value) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
  }
  const snapshot = () => page("window.__controlsTest.snapshot()");
  const diagnostics = () => ({ observed: call("report"), errors: run("errors"), console: run("console") });
  return { run, page, call, wait, click, screen, close, launch, open, evidence, snapshot, diagnostics, profile };
}
