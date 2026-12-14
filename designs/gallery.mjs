import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as Icon from "@phosphor-icons/react";
import { readFile, writeFile } from "node:fs/promises";
import { output } from "./serve.mjs";
import { join } from "node:path";
const source = (file) => readFile(new URL(file, import.meta.url), "utf8");
export async function gallery() {
  const designs = JSON.parse(await source("animated/editions.json"));
  const ideas = [
    ...designs,
    {
      id: "original",
      name: "Current site",
      tag: "Original",
      tone: "#e3edf9",
      ink: "#205a95",
      pitch: "The current site as built from this checkout.",
      try: "Compare this layout with any proposal.",
    },
  ].map((d, i) => ({ ...d, n: d.id === "original" ? "00" : String(i + 1).padStart(2, "0"), offset: i + 1 }));
  const first = JSON.parse(await source("first/editions.json")).map((d, i) => ({
    ...d,
    id: "first-" + d.id,
    name: "First · " + d.name,
    old: true,
    n: String(i + 1).padStart(2, "0"),
    offset: i + 13,
  }));
  const icons = {};
  for (const name of [
    "Mountains",
    "Heart",
    "SquaresFour",
    "SquareHalf",
    "ArrowsOutSimple",
    "ArrowUpRight",
    "ArrowRight",
    "ArrowLeft",
    "CaretLeft",
    "CaretRight",
    "Snowflake",
    "Monitor",
    "DeviceMobile",
    "DeviceTablet",
    "CaretDown",
    "Check",
    "X",
    "Swap",
    "List",
    "ArrowBendUpLeft",
    "ArrowCounterClockwise",
    "FolderOpen",
    "HeartFill",
    "Pause",
    "Play",
    "ArrowsClockwise",
  ]) {
    const filled = name.endsWith("Fill");
    icons[name] = renderToStaticMarkup(
      React.createElement(Icon[filled ? name.slice(0, -4) : name], {
        size: 20,
        weight: filled ? "fill" : name === "Mountains" ? "duotone" : "regular",
        "aria-hidden": true,
        focusable: "false",
      })
    );
  }
  const app = await source("gallery-ui.js");
  const css = await source("gallery.css");
  const encoded = async (file, mime = "image/webp") =>
    "data:" + mime + ";base64," + (await readFile(join(output, "gallery", file))).toString("base64");
  for (const live of [true, false]) {
    const images = {};
    for (const d of [...ideas, ...first])
      for (const w of [390, 768, 1440])
        for (const kind of ["thumbs", "phones"]) {
          const filename = kind + "/" + d.id + "-" + w + ".webp";
          images[filename] = live ? filename : await encoded(filename);
        }
    let styles = css;
    if (!live)
      for (const family of ["fraunces", "space-grotesk"]) {
        const file = family + "-latin-wght-normal.woff2";
        styles = styles.replaceAll(file, await encoded(file, "font/woff2"));
      }
    const html =
      '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#f5f7f9"><title>11 animated designs · Enguerrand Allamel</title><style>' +
      styles +
      '</style></head><body><div id="app"></div><div role="status" aria-live="polite" class="sr" id="status"></div><noscript>Enable JavaScript for the interactive comparison.</noscript><script>const galleryData=' +
      JSON.stringify({ live, ideas, first, icons, images }).replaceAll("<", "\\u003c") +
      ";\n" +
      app +
      "</script></body></html>";
    const destination = live ? "gallery/index.html" : "Design gallery.html";
    await writeFile(join(output, destination), html);
    console.log(destination, Math.round(html.length / 1024) + " KiB");
  }
}
