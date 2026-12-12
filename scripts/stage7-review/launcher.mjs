// Runs at the root of the exported kit. Keep the timed and HUD trials on separate origins.
import { isIPv4 } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = dirname(fileURLToPath(import.meta.url));
const device = join(root, "Device"),
  touch = join(root, "Touch");
const [command, ...rest] = process.argv.slice(2);
async function start() {
  const { checkKits, main } = await import(
    new URL("./scripts/stage7-review/devices.mjs", import.meta.url)
  );
  if (command === "check") return main(device, touch, rest);
  const {
    values: { host, port },
  } = parseArgs({
    options: {
      host: { type: "string", default: "127.0.0.1" },
      port: { type: "string", default: "7327" },
    },
  });
  if (!isIPv4(host) || !/^(127\.0\.0\.1$|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host))
    throw Error("Use loopback or the computer’s private Wi-Fi IPv4 address.");
  const n = Number(port);
  if (!Number.isInteger(n) || n < 1024 || n > 65534)
    throw Error("Choose a port from 1024 to 65534.");
  checkKits(device, touch);
  const { serve } = await import(new URL("./scripts/stage7-materials/serve.mjs", import.meta.url));
  const timed = await serve(device, host, n);
  try {
    await serve(touch, host, n + 1);
  } catch (e) {
    timed.close();
    throw e;
  }
  console.log("Materials       http://" + host + ":" + n + "/");
  console.log("Timber Trail    http://" + host + ":" + (n + 1) + "/");
  console.log("The two studies run separately. Press Ctrl+C to stop both.");
}
start().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
