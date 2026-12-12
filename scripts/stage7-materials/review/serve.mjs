// Optional local reader for managed browsers. Separate from the measurement host.
import { createServer } from "node:http";
import { createReadStream, realpathSync, statSync, existsSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const types = {
  ".html": "text/html; charset=utf-8",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const publicFiles = new Set([
  "Review.html",
  "Portable.html",
  "Trial.pdf",
  "Results.md",
  "Comparison.png",
  "Study.png",
  "Contact.png",
  "START-HERE.txt",
  "Device/README.txt",
  "Device/assets/outfit.woff2",
  "Device/assets/baloo2.woff2",
  "sources/Art-Guide.html",
  "sources/pip-craft/Pip.pdf",
  "reports/visual.csv",
  "reports/frame-times.csv",
  "reports/pip-parts.csv",
]);
const png =
  /^visual\/(desktop|portrait|landscape)\/(signed|fit)\/[a-z]+\/([AB](-gray|-HUD)?|control|ids|bounds)\.png$/;
export function serveReview(directory) {
  const root = realpathSync(directory);
  const server = createServer((req, res) => {
    const path = req.url.split("?")[0];
    const file = path === "/" ? "Review.html" : path.slice(1);
    if (
      req.headers.host !== "127.0.0.1:" + server.address().port ||
      !["GET", "HEAD"].includes(req.method) ||
      !path.startsWith("/") ||
      !(publicFiles.has(file) || png.test(file))
    ) {
      res.writeHead(404).end();
      return;
    }
    const resource = join(root, file);
    let size;
    try {
      const info = statSync(resource);
      if (!info.isFile() || realpathSync(resource) !== resource) throw Error();
      size = info.size;
    } catch {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[extname(file)],
      "Content-Length": size,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    });
    if (req.method === "HEAD") return res.end();
    const data = createReadStream(resource);
    res.once("close", () => data.destroy());
    data.once("error", () => res.destroy()).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  if (!existsSync(join(root, "Review.html")))
    throw Error("Run this command from the extracted proof archive.");
  const server = await serveReview(root);
  console.log(
    "Open http://127.0.0.1:" + server.address().port + "/ on this computer. Press Ctrl+C to stop.",
  );
}
