import http from "node:http";
import { dirname, resolve, sep, extname, join } from "node:path";
import { readFile, stat, realpath } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { fileURLToPath } from "node:url";
const root = dirname(fileURLToPath(import.meta.url));
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Mountains } from "@phosphor-icons/react";
export const output = join(root, "../output/designs");
export const base = Number(process.env.DESIGN_PORT || 4870);
if (!Number.isInteger(base) || base < 1024 || base > 65512) throw new Error("Use a port between 1024 and 65512");
const locationMark =
  '<span class="lab-location">' +
  renderToStaticMarkup(React.createElement(Mountains, { size: 30, weight: "duotone", "aria-hidden": true })) +
  "Vancouver, BC</span>";
const address = "127.0.0.1";
const designs = JSON.parse(await readFile(join(root, "animated/editions.json"), "utf8"));
export const ids = ["gallery", ...designs.map((d) => d.id), "original", ...designs.map((d) => "first-" + d.id)];
const mime = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
};
const origin = "http://" + address + ":" + base;
async function handler(req, res, id, port) {
  const fail = (n) => {
    res.writeHead(n, { "Content-Type": "text/plain" });
    res.end(http.STATUS_CODES[n]);
  };
  if (req.headers.host !== address + ":" + port && req.headers.host !== "localhost:" + port) return fail(403);
  if (!["GET", "HEAD"].includes(req.method)) return fail(405);
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, origin).pathname);
  } catch {
    return fail(400);
  }
  if (
    !path.startsWith("/") ||
    path.includes("\\") ||
    path.includes("\0") ||
    path.split("/").some((x) => x.startsWith("."))
  )
    return fail(400);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Content-Security-Policy", "frame-ancestors 'self' " + origin + " http://localhost:" + base);
  res.setHeader("Cache-Control", "no-store");
  if (path === "/robots.txt") {
    res.setHeader("Content-Type", "text/plain");
    res.end("User-agent: *\nDisallow: /\n");
    return;
  }
  if (id === "gallery" && path === "/ideas.json") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(designs));
    return;
  }
  if (id === "gallery" && path === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }
  const earlier = id.startsWith("first-");
  if (earlier) id = id.slice(6);
  const themed = !["gallery", "original"].includes(id);
  const assets = themed && path.startsWith("/lab/");
  if (assets) path = path.slice(4);
  if (path.startsWith("/versions/")) return fail(404);
  if (themed && !assets && ["/", "/index.html"].includes(path))
    path = "/versions/" + (earlier ? "first-" : "") + id + "/";
  const folder = assets ? join(root, "web") : join(output, id === "gallery" ? "gallery" : "site");
  let file = resolve(folder, "." + path);
  if (file !== folder && !file.startsWith(folder + sep)) return fail(403);
  if (path.endsWith("/")) file = join(file, "index.html");
  let info;
  try {
    info = await stat(file);
    if (info.isDirectory()) {
      const requested = new URL(req.url, origin);
      res.writeHead(308, { Location: requested.pathname + "/" + requested.search });
      res.end();
      return;
    }
  } catch {
    if (id === "gallery" || assets || extname(path)) return fail(404);
    file = join(folder, "404.html");
    info = await stat(file);
    res.statusCode = 404;
  }
  if (!info.isFile() || !(await realpath(file)).startsWith((await realpath(folder)) + sep)) return fail(403);
  const ext = extname(file);
  res.setHeader("Content-Type", mime[ext] || "application/octet-stream");
  if (ext === ".html" && themed) {
    const html = (await readFile(file, "utf8"))
      .replace('<html lang="en"', '<html lang="en" data-design="' + id + '"')
      .replace('<a class="site-brand"', locationMark + '<a class="site-brand"')
      .replace(
        "</head>",
        '<link rel="stylesheet" href="/lab/screen.css"><link rel="stylesheet" href="/lab/' +
          (earlier ? "first" : "editions") +
          '.css"><script type="module" src="/lab/' +
          (earlier ? "first" : "interactions") +
          '.js"></script></head>'
      );
    res.end(req.method === "HEAD" ? undefined : html);
    return;
  }
  res.setHeader("Accept-Ranges", "bytes");
  const r = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  let start = 0,
    end = info.size - 1;
  if (r) {
    start = Number(r[1]);
    end = r[2] ? Math.min(Number(r[2]), end) : end;
    if (start > end || start >= info.size) return fail(416);
    res.statusCode = 206;
    res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + info.size);
  }
  if (info.size === 0) {
    res.end();
    return;
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = createReadStream(file, { start, end });
  res.once("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
}
export async function serve() {
  const servers = [];
  for (const [i, id] of ids.entries()) {
    const port = base + i;
    const server = http.createServer((req, res) =>
      handler(req, res, id, port).catch((e) => {
        console.error(e.code || e.name);
        if (!res.headersSent) res.writeHead(500);
        res.end();
      })
    );
    await new Promise((done, reject) => server.once("error", reject).listen(port, address, done));
    servers.push(server);
  }
  return () => servers.forEach((server) => server.close());
}
