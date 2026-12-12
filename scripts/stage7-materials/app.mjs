import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "@/components/game-overlay.tsx";
import sheet from "@/styles.css?inline";
import { measure } from "./measure.mjs";
import { inspector } from "./inspect.mjs";
import { check } from "./protocol.mjs";

document.head.appendChild(document.createElement("style")).textContent = sheet;
const overlay = createRoot(document.getElementById("hud"));
function hud(on) {
  flushSync(() => overlay.render(on ? createElement(GameOverlay) : null));
}
const fonts = async () => {
  const list = await Promise.all([
    document.fonts.load('700 24px "Baloo 2"'),
    document.fonts.load("400 17px Outfit"),
    document.fonts.load("600 14px Outfit"),
  ]);
  check(
    list.every((l) => l.length > 0),
    "Fonts unavailable",
  );
  await document.fonts.ready;
};
const panel = document.getElementById("panel");
const automated = location.hash === "#capture" && location.hostname === "127.0.0.1";
if (automated) {
  window.review = {
    async init() {
      await fonts();
      window.rig = await inspector(hud);
      return window.rig.info;
    },
    async time(options) {
      await fonts();
      return measure({ ...options, progress: (evt) => window.telemetry?.(evt) });
    },
  };
} else {
  const box = document.createElement("article");
  panel.appendChild(box);
  box.innerHTML =
    '<header>STARSTEP &nbsp; / &nbsp; STAGE 7 &nbsp; / &nbsp; 61adf95</header><h1>Material trial</h1><p>Compare toon A and matte B with the same signed replays. Keep this tab visible, leave the controls untouched and hold one orientation for the full run.</p><form><label>Device and browser<input id="device" required placeholder="Model, OS, browser and version" maxlength="145"></label><label>Geometry<select id="scope"><option value="native">Signed surfaces · main trial</option><option value="fit">Flush surfaces and sealed G1 · separate study</option></select></label><button>Run A · B · B · A</button></form><p id="size"></p><p id="info">Each finish runs twice with cold and warm passes. Results stay on this device until you choose Download. Run portrait and landscape separately on phones.</p><div id="results"></div>';
  const q = (s) => box.querySelector(s);
  const update = () =>
    (q("#size").textContent =
      innerWidth + " × " + innerHeight + " CSS px · DPR " + devicePixelRatio);
  update();
  window.addEventListener("resize", update);
  let link;
  q("form").onsubmit = async (e) => {
    e.preventDefault();
    const device = q("#device").value.trim();
    if (!device) return;
    const fit = q("#scope").value === "fit";
    q("button").disabled = true;
    if (link) URL.revokeObjectURL(link);
    q("#results").replaceChildren();
    try {
      await fonts();
      panel.hidden = true;
      const report = await measure({ device, fit });
      q("#info").textContent =
        "Run complete. Verify the device and orientation before comparing results." +
        (report.software ? " Software renderer detected. This run cannot qualify hardware." : "");
      const output = q("#results");
      const a = document.createElement("a");
      link = URL.createObjectURL(
        new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
      );
      a.href = link;
      a.download =
        "Starstep-" +
        (fit ? "fit" : "signed") +
        "-" +
        report.profile.viewport.join("x") +
        "-" +
        Date.now() +
        ".json";
      a.textContent = "Download measurements";
      output.append(a);
      const p = document.createElement("p");
      p.textContent = report.profile.gpu;
      output.append(p);
      const table = document.createElement("table");
      table.innerHTML =
        "<thead><tr><th>Pass</th><th>p50 ms</th><th>p95 ms</th><th>p99 ms</th><th>fps</th></tr></thead>";
      for (const t of report.trials)
        for (const s of t.passes) {
          const row = table.insertRow();
          for (const cell of [
            t.mode + " · " + s.name,
            s.intervals.p50,
            s.intervals.p95,
            s.intervals.p99,
            s.fps,
          ])
            row.insertCell().textContent = typeof cell === "string" ? cell : cell.toFixed(1);
        }
      output.append(table);
    } catch (err) {
      q("#info").textContent = "Run stopped. " + err.message;
    } finally {
      q("button").disabled = false;
      panel.hidden = false;
    }
  };
}
