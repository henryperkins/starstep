// Reproduce one repository study in memory. No changes to either renderer or the artwork.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { pins, repo } from "./catalog.mjs";
import { digest, repositoryFile } from "./manifest.mjs";

export async function skyAudit({ art = repo } = {}) {
  const modules = new Map();
  for (const name of ["landscape.mjs", "atlas.mjs"]) {
    const file = "docs/preproduction/specimens/moss-study/" + name;
    const js = readFileSync(repositoryFile(art, file), "utf8").replace(/\r\n/g, "\n");
    assert.equal(digest(js), pins.references[file], "Use the merged 91dd8e9 art sources");
    modules.set("/" + name, js);
  }
  let gzip;
  const server = createServer((req, res) => {
    if (req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end('<!doctype html><link rel="icon" href="data:,">');
    } else if (modules.has(req.url)) {
      res.writeHead(200, { "Content-Type": "text/javascript" });
      res.end(modules.get(req.url));
    } else if (req.url === "/sky.png" && gzip) {
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Content-Encoding": "gzip",
        "Content-Length": gzip.length,
        "Cache-Control": "no-store",
      });
      res.end(gzip);
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({
      executablePath: process.env.STARSTEP_CHROMIUM || undefined,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(origin);
    const wanted = "5386d8d7ac6f6303536e478c608c4a036c71b48d0ed5b5a1b1157e5821f721f9";
    let bytes;
    const attempts = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const png = await page.evaluate(async () => {
        const module = await import("/landscape.mjs");
        return module.sky().toDataURL().split(",")[1];
      });
      bytes = Buffer.from(png, "base64");
      attempts.push(digest(bytes));
      if (digest(bytes) === wanted) break;
    }
    assert.equal(digest(bytes), wanted, "This Chromium raster differs from the recorded study");
    await page.close();
    // The detached ART-02 server uses gzip at level 9 when smaller.
    gzip = gzipSync(bytes, { level: 9 });
    const runs = [];
    for (const [width, height] of [
      [1920, 1080],
      [390, 844],
      [844, 390],
    ]) {
      const p = await browser.newPage({ viewport: { width, height } });
      await p.goto(origin);
      const run = await p.evaluate(async () => {
        const response = await fetch("/sky.png", { cache: "no-store" });
        const blob = await response.blob();
        const bitmap = await createImageBitmap(blob);
        const [sample] = performance.getEntriesByName(response.url);
        const dimensions = [bitmap.width, bitmap.height];
        bitmap.close();
        return {
          dimensions,
          encoded: sample.encodedBodySize,
          decoded: sample.decodedBodySize,
          transfer: sample.transferSize,
        };
      });
      assert.deepEqual(run.dimensions, [2048, 1024]);
      assert.equal(run.encoded, gzip.length);
      assert.equal(run.decoded, bytes.length);
      runs.push({ viewport: [width, height], ...run });
      await p.close();
    }
    return {
      revision: pins.art,
      browser: browser.version(),
      source: "specimens/moss-study/landscape.mjs",
      attempts,
      sha256: wanted,
      dimensions: runs[0].dimensions,
      rawBytes: bytes.length,
      gzip6: gzipSync(bytes).length,
      gzip9: gzip.length,
      rgba8Bytes: 2048 * 1024 * 4,
      runs,
      scope:
        "Three fresh contexts and loopback HTTP. No gameplay integration or physical-device result.",
    };
  } finally {
    await browser?.close();
    server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { art: { type: "string" } } });
  console.log(JSON.stringify(await skyAudit(values), null, 2));
}
