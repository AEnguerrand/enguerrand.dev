import { readFile, readdir } from "node:fs/promises";
import { parse } from "parse5";

// Run only on a trusted local build. Keep network access out of the site tests.
const hosts = new Set(process.argv.slice(2));
const talks = new URL("../dist/talks/", import.meta.url);
const links = new Map();

function collect(node, page, inMain = false) {
  if (inMain && node.tagName === "a") {
    const href = node.attrs.find(attr => attr.name === "href")?.value;
    if (href?.startsWith("https://")) {
      const url = new URL(href);
      if (url.username || url.password || url.hostname === "enguerrand.dev") return;
      if (hosts.size && !hosts.has(url.hostname)) return;
      url.hash = "";
      if (!links.has(url.href)) links.set(url.href, new Set());
      links.get(url.href).add(page);
    }
  }
  for (const child of node.childNodes ?? []) collect(child, page, inMain || node.tagName === "main");
}

for (const entry of await readdir(talks, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const html = await readFile(new URL(`${entry.name}/index.html`, talks), "utf8");
  collect(parse(html), entry.name);
}
if (!links.size) throw new Error("No matching talk links. Check the build and host names.");

async function check(href) {
  const pdf = new URL(href).pathname.toLowerCase().endsWith(".pdf");
  const response = await fetch(href, {
    signal: AbortSignal.timeout(12000),
    redirect: "manual",
    headers: pdf ? { Range: "bytes=0-1023" } : {},
  });
  const { status, body } = response;
  if (response.ok && pdf && body) {
    let prefix = "";
    for await (const chunk of body) {
      prefix += Buffer.from(chunk.subarray(0, 5)).toString("latin1");
      if (prefix.length >= 5) break;
    }
    return prefix.startsWith("%PDF-") ? "OK" : "Review PDF response";
  }
  await body?.cancel();
  if (status === 404 || status === 410) return `Missing (${status})`;
  return response.ok && body ? "OK" : `Review HTTP ${status}`;
}

let flagged = 0;
for (const [href, pages] of links) {
  const result = await check(href).catch(error => `Review request (${error.name})`);
  if (result !== "OK") flagged++;
  console.log(result, [...pages].join(", "), href);
}
console.log(`${links.size} destinations checked. ${flagged} need manual review.`);
