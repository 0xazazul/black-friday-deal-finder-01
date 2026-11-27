// Friday Verdict — a tiny local server for testing the site.
// Serves app/ at http://localhost:8080 (or --port <n>).
// Static files only; nothing is fetched from the network.

import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const portIndex = process.argv.indexOf("--port");
const port = portIndex === -1 ? 8080 : Number(process.argv[portIndex + 1]);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  const file = join(here, "app", path === "/" ? "index.html" : path);
  if (!file.startsWith(join(here, "app")) || !existsSync(file)) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});

server.listen(port, () => {
  console.log(`Friday Verdict at http://localhost:${port}`);
});
