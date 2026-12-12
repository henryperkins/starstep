// Static server for the detached trial only. No uploads or save endpoint.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { parseArgs } from "node:util";

export function serve(root, host = "127.0.0.1", port = 0) {
  const mime = {
    html: "text/html; charset=utf-8",
    js: "text/javascript; charset=utf-8",
    css: "text/css; charset=utf-8",
    png: "image/png",
    woff2: "font/woff2",
    glb: "model/gltf-binary",
  };
  const payloads = new Map();
  const srv = createServer((req, res) => {
    const path = req.url.split("?")[0],
      name = path === "/" ? "index.html" : path.slice(1);
    const type = mime[name.split(".").pop()];
    if (
      !["GET", "HEAD"].includes(req.method) ||
      !type ||
      !/^((index\.html|lab\.js|trial\.css)|assets\/[a-zA-Z0-9]+\.(png|woff2|glb))$/.test(name) ||
      !existsSync(join(root, name))
    ) {
      res.writeHead(404).end();
      return;
    }
    if (!payloads.has(name)) {
      const raw = readFileSync(join(root, name));
      payloads.set(name, { raw, gzip: gzipSync(raw, { level: 9 }) });
    }
    const { raw, gzip } = payloads.get(name);
    const zip = /\bgzip\b/.test(req.headers["accept-encoding"] || "") && gzip.length < raw.length;
    const bytes = zip ? gzip : raw;
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": bytes.length,
      ...(zip ? { "Content-Encoding": "gzip" } : {}),
      Vary: "Accept-Encoding",
      "Cache-Control": name.startsWith("assets/") ? "private, max-age=3600" : "no-store",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  });
  return new Promise((resolve, reject) => {
    srv.once("error", reject);
    srv.listen(port, host, () => resolve(srv));
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      host: { type: "string", default: "127.0.0.1" },
      port: { type: "string", default: "7327" },
    },
  });
  const root = dirname(fileURLToPath(import.meta.url));
  if (!existsSync(join(root, "lab.js"))) throw Error("Run the server in the prepared device kit.");
  const srv = await serve(root, values.host, Number(values.port));
  console.log(
    "Open http://" +
      values.host +
      ":" +
      srv.address().port +
      "/ in your browser. Press Ctrl+C to stop.",
  );
}
