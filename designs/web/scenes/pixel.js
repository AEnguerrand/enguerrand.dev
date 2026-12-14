import { clamp, fract, random, tau } from "./common.js";
function desktop(box, signal) {
  const root = box.closest(".mac"),
    frame = box.querySelector(".retro-window"),
    title = box.querySelector("[data-handle]");
  const hide = box.querySelector(".window-toggle"),
    restore = box.querySelector(".restore");
  let x = 0,
    y = 0,
    drag = null;
  function move(dx, dy) {
    const a = frame.getBoundingClientRect(),
      b = box.getBoundingClientRect();
    x += clamp(dx, b.left - a.left + 6, b.right - a.right - 13);
    y += clamp(dy, b.top - a.top + 6, box.querySelector(".retro-bar").getBoundingClientRect().top - a.bottom - 10);
    frame.style.setProperty("--dx", Math.round(x) + "px");
    frame.style.setProperty("--dy", Math.round(y) + "px");
  }
  function reset() {
    x = y = 0;
    frame.style.removeProperty("--dx");
    frame.style.removeProperty("--dy");
  }
  function minimize(v, focus = false) {
    frame.hidden = v;
    restore.hidden = !v;
    hide.setAttribute("aria-expanded", String(!v));
    if (focus) (v ? restore : hide).focus({ preventScroll: true });
  }
  title.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.target.closest("button") || innerWidth <= 700) return;
      drag = { x: e.clientX, y: e.clientY };
      title.setPointerCapture(e.pointerId);
    },
    { signal }
  );
  title.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || !title.hasPointerCapture(e.pointerId)) return;
      move(e.clientX - drag.x, e.clientY - drag.y);
      drag = { x: e.clientX, y: e.clientY };
    },
    { signal }
  );
  title.addEventListener(
    "lostpointercapture",
    () => {
      drag = null;
    },
    { signal }
  );
  hide.addEventListener("click", () => minimize(true, true), { signal });
  restore.addEventListener("click", () => minimize(false, true), { signal });
  title.querySelector(".window-reset").addEventListener("click", reset, { signal });
  root.addEventListener(
    "scenechange",
    () => {
      minimize(false);
      reset();
    },
    { signal }
  );
  for (const tab of root.querySelectorAll("[data-tab]"))
    tab.addEventListener(
      "click",
      () => {
        if (frame.hidden) minimize(false);
      },
      { signal }
    );
  window.addEventListener("resize", reset, { signal });
  window.addEventListener(
    "hashchange",
    () => {
      if (location.hash && document.getElementById(location.hash.slice(1))?.closest(".retro-window"))
        minimize(false);
    },
    { signal }
  );
}
export async function create(box, signal) {
  desktop(box, signal);
  const layer = document.createElement("canvas");
  layer.width = 470;
  layer.height = 209;
  const g = layer.getContext("2d");
  function rect(x, y, width, height, color) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }
  const white = "#fff2cf",
    ink = "#42346e",
    blue = "#36739a",
    red = "#e64d46",
    yellow = "#ffcc4d";
  const plane = [
    "      RR                ",
    "       RRR           R  ",
    "      IIRRRRR       IRR ",
    "   IIIIIIIRRRRR     IRR ",
    " IIWWWBBBBWWWWWWWWWWRRR ",
    "IRWWWWWWWWWWWWWWWWWWWII ",
    "IRRRRRRRRRRRRRIIIIII    ",
    "   IIIIWIWWII           ",
    "      I   IW            ",
    "   IIIIIIIIII           ",
    "    WWWWWWWWW           ",
  ];
  const ferry = [
    "        I            ",
    "        Y   RR       ",
    "    WWWWWWWWWW       ",
    "    IBBBBBIBBBI      ",
    " WWWWWWWWWWWWWWWWWI  ",
    " IBBIBBIBBIBBIBBIBBI ",
    "IWWWWWWWWWWWWWWWWWWWI",
    " IRRRRRRRRRRRRRRRRRI ",
    "  IIIIIIIIIIIIIIIII  ",
  ];
  const palette = { W: white, I: ink, B: blue, R: red, Y: yellow };
  function sprite(x, y, shape) {
    shape.forEach((row, j) => {
      for (let k = 0; k < row.length; k++) if (row[k] !== " ") rect(x + k, y + j, 1, 1, palette[row[k]]);
    });
  }
  return (c, w, h, s) => {
    const t = Math.floor(s * 14) / 14;
    g.clearRect(0, 0, 470, 209);
    // A buoyant ferry and the expanding broken reflection of its wake.
    const boatX = fract(t / 33 + 0.435) * 341 - 32,
      boatY = 145 + Math.sin(t * 2) * 0.58;
    for (let j = 0; j < 27; j++) {
      g.globalAlpha = (1 - j / 29) * 0.83;
      rect(boatX + 1 - j, boatY + 8 + Math.sin(t * 4 + j) * 1.15 + j * 0.13, 1 + random(j) * 3, 1, white);
      rect(boatX + 2 - j, boatY + 7 - j * 0.11, 2, 1, "#a7dbff");
    }
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = 0.34 - i * 0.086;
      rect(boatX + 2 + Math.sin(t * 3 + i) * 2, boatY + 9 + i * 2, 17 - i * 3, 1, ink);
    }
    g.globalAlpha = 1;
    sprite(boatX, boatY, ferry);
    for (let i = 0; i < 57; i++) {
      const u = random(i + 20),
        x = 46 + u * 220;
      g.globalAlpha = Math.sin(t * 1.67 + i) ** 6 * 0.88;
      rect(x, 129 + random(149 + i) * (x > 245 ? 14 : 36), 1 + u * 3, 1, "#fffcdb");
    }
    const x = 483 - fract(t / 17 + 0.325) * 529,
      y = 22 + 7 * Math.sin(1.19 + t * 0.66) + 2 * Math.sin(t * 1.76);
    g.globalAlpha = 1;
    sprite(x, y, plane);
    const rotor = Math.round(3.6 * Math.cos(21 * t));
    rect(x - 1, y + 5 - rotor, 1, rotor * 2, "#5b446c");
    // Steam drifts from the cup in individual pixel wisps.
    for (let j = 0; j < 24; j++) {
      const u = fract(t * 0.31 + j / 24);
      g.globalAlpha = 0.91 * (1 - u);
      rect(369 + Math.sin(u * 9 - t * 2.4) * (1.5 + u * 2), 157 - 24 * u, 2, 1, white);
    }
    g.font = "bold 8px monospace";
    for (let j = 0; j < 3; j++) {
      const u = fract(t * 0.25 + j / 3);
      g.globalAlpha = Math.sin(Math.PI * u);
      g.fillStyle = ink;
      g.fillText(j ? "z" : "Z", Math.round(308 + 13 * u), Math.round(158 - 23 * u));
    }
    const blink = Math.sin(t * 3) ** 8;
    g.globalAlpha = 0.25 + 0.75 * blink;
    const heart = [" PP PP ", "PPPPPPP", "PPPPPPP", " PPPPP ", "  PPP  ", "   P   "];
    heart.forEach((row, j) => {
      for (let k = 0; k < row.length; k++) if (row[k] === "P") rect(408 + k, 122 + j, 1, 1, "#ff8370");
    });
    g.globalAlpha = 1;
    c.imageSmoothingEnabled = false;
    c.drawImage(layer, 0, 0, w, h);
  };
}
