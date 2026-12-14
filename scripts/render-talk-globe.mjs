// Capture the actual Talks renderer, without a server, screen background or city labels.
import assert from "node:assert/strict";
import { realpath, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const dist = await realpath(process.argv[2] ?? "dist");
const origin = "https://globe.invalid";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const [profile, width, name] of [["desktop", 829, "polar"], ["phone", 560, "polar-small"]]) {
    const page = await browser.newPage({
      viewport: { width: profile === "desktop" ? 1440 : 390, height: 900 },
      deviceScaleFactor: 2, reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = await realpath(resolve(dist, "." + url.pathname));
      if (!file.startsWith(dist + sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/talks/index.html");
    await page.addStyleTag({ content: `.talk-globe-stage { width: ${width / 2}px !important; }` });
    const globe = page.locator("geographic-globe[data-orientation]");
    await globe.dispatchEvent("globe-drag");
    await page.locator("geographic-globe[data-ready]").waitFor();
    const png = await globe.evaluate((element) => {
      // Read in the same frame as the draw. WebGL discards the buffer after presentation.
      const detail = JSON.parse(element.dataset.orientation);
      element.dispatchEvent(new CustomEvent("globe-orientation", { detail }));
      return element.querySelector("canvas").toDataURL();
    });
    assert.deepEqual(errors, []);
    assert.equal(await globe.getAttribute("data-texture-profile"), profile);
    const frame = sharp(Buffer.from(png.split(",")[1], "base64"));
    const { data, info } = await frame.clone().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width);
    assert.equal(info.height, width);
    assert.equal(data[0], 0);
    assert.equal(data[Math.floor(width / 2) * width + Math.floor(width / 2)], 255);
    const webp = await frame.webp({ quality: 82, alphaQuality: 96, smartSubsample: true, effort: 6 }).toBuffer();
    await writeFile(`public/images/earth/${name}.webp`, webp);
    console.log(`${profile} globe, ${width}px, ${webp.length} bytes`);
    await page.close();
  }
} finally {
  await browser.close();
}
