import { createServer } from "node:net";

export const QA_DEV_PORT = 8090;
export const QA_PREVIEW_PORT = 8091;
export const QA_ID_PATH = "/__starstep-qa-id";

export function qaPort(mode) {
  return mode === "production" ? QA_PREVIEW_PORT : QA_DEV_PORT;
}

/** Bind and release. An existing listener is another program, not this candidate. */
export function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`QA port ${port} is already occupied. Refusing to treat another process as this candidate.`));
        return;
      }
      reject(error);
    });
    probe.listen(port, "127.0.0.1", () => {
      probe.close(() => resolve());
    });
  });
}

export function candidateMatches(body, id) {
  return typeof body === "string" && body === id;
}

async function main() {
  if (!process.argv.includes("--check")) return;
  await assertPortFree(QA_DEV_PORT);
  await assertPortFree(QA_PREVIEW_PORT);
  console.log(JSON.stringify({ qaPortsFree: [QA_DEV_PORT, QA_PREVIEW_PORT] }));
}

const calledDirectly = process.argv[1] && process.argv[1].endsWith("qa-port.mjs");
if (calledDirectly) await main();
