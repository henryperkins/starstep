// Exercise the unchanged campaign and silhouette assertions with the QA
// projection installed on the same disposable World as the stock check.
import { chromium } from "playwright";
import { mountCameraFixture } from "../alpha-camera-check.mjs";
import { smartFollowCheck } from "../smart-follow-check.mjs";
import { browserOptions, claimOutput, reviewOrigin, verifyServer } from "./review.mjs";

const dir = claimOutput(process.argv[2]);
const browser = await chromium.launch(browserOptions);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await mountCameraFixture(page, reviewOrigin);
  console.log(await verifyServer(page));
  await page.evaluate(async () => {
    const { installSideRoom } = await import("/scripts/skykeep/ring-framing.mjs");
    const qa = window.__camQa;
    qa.uninstall = installSideRoom(qa.world.constructor, await import("/src/game/view-clip.ts"));
  });
  await smartFollowCheck(page, dir);
  await page.evaluate(() => window.__camQa.uninstall());
} finally {
  await browser.close();
}
