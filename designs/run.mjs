import assert from "node:assert/strict";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { base, ids, output, serve } from "./serve.mjs";
import { gallery } from "./gallery.mjs";

const origin = "http://127.0.0.1:";
const root = join(output, "gallery");
const widths = [
  [1440, 933],
  [768, 1024],
  [390, 844],
];

async function capture() {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const [width, height] of widths) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      for (const [i, id] of ids.entries()) {
        if (!i) continue;
        const result = await page.goto(origin + (base + i) + "/");
        assert.equal(result.status(), 200, id);
        if (id !== "original" && !id.startsWith("first-")) {
          await page.locator("[data-paint-ready]").waitFor({ state: "attached", timeout: 8000 });
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images]
              .filter((img) => !img.closest("[hidden]"))
              .map((img) => {
                img.loading = "eager";
                return img.decode();
              })
          );
        });
        assert.equal(await page.locator("h1").count(), 1, id);
        assert.equal(await page.locator(".harbour-footer").count(), 1, id);
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          id + " overflows at " + width
        );
        const image = await page.screenshot({ fullPage: true, animations: "disabled" });
        const file = id + "-" + width + ".webp";
        await sharp(image)
          .extract({ left: 0, top: 0, width, height })
          .resize(Math.min(width, 900))
          .webp({ quality: 88 })
          .toFile(join(root, "thumbs", file));
        await sharp(image)
          .resize(Math.min(width, 1330))
          .webp({ quality: 86 })
          .toFile(join(root, "phones", file));
      }
      await page.close();
      console.log("Checked " + (ids.length - 1) + " homepages at " + width + "px");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function run() {
  await Promise.all(["thumbs", "phones"].map((name) => mkdir(join(root, name), { recursive: true })));
  for (const family of ["fraunces", "space-grotesk"]) {
    const font = family + "-latin-wght-normal.woff2";
    await copyFile(join("node_modules", "@fontsource-variable", family, "files", font), join(root, font));
  }
  const stop = await serve();
  try {
    await capture();
    await gallery();
    if (process.argv.includes("--check")) {
      const html = await readFile(join(root, "index.html"), "utf8");
      assert.equal(await (await fetch(origin + base + "/")).text(), html);
      stop();
    } else {
      console.log("Open " + origin + base + "/ in your browser. Press Control-C to stop.");
    }
  } catch (error) {
    stop();
    throw error;
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
