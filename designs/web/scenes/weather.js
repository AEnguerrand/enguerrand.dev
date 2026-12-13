import { mix, tau, fract, clamp, oval, line, glow, sparkle, gulls, random } from "./common.js";
function kite(c, s) {
  // The line is anchored at the cloud's mitten. The string and ribbons trail the kite.
  function path(t) {
    return {
      x: 87 + 42 * Math.sin(t * 0.77) + 22 * Math.sin(t * 1.38),
      y: 78 + 38 * Math.sin(t * 0.94) + 13 * Math.cos(t * 2.33),
    };
  }
  const { x, y } = path(s);
  const lean = -0.18 + 0.34 * Math.cos(s * 0.77);
  c.beginPath();
  c.moveTo(232, 329);
  c.bezierCurveTo(97, 335, x + 32, y + 109, x, y);
  c.lineWidth = 1.48;
  c.strokeStyle = "#2a5686c4";
  c.stroke();
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  for (const [x1, y1, x2, y2, color] of [
    [0, -35, 34, -4, "#ffca51"],
    [34, -4, 0, 48, "#de4a35"],
    [0, 48, -34, -4, "#f3a72e"],
    [-34, -4, 0, -35, "#ff7051"],
  ]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(x1, y1);
    c.lineTo(x2, y2);
    c.closePath();
    c.fill();
  }
  line(c, 0, -35, 0, 48, "#ac4434", 1.2);
  line(c, -34, -4, 34, -4, "#bd4c2c", 1.4);
  let prev = 0;
  for (let j = 1; j <= 25; j++) {
    const u = j / 25;
    const dx = u * (17 * Math.sin(8 * u - 4.7 * s) + 6) + Math.sin(6 * u - s * 4) * u * 8;
    line(c, prev, 45 + 3 * j, dx, 48 + 3 * j, "#c45840", 1.76);
    if (j % 6 === 0) {
      c.save();
      c.translate(dx, 48 + 3 * j);
      c.rotate(Math.atan2(prev - dx, 3));
      c.beginPath();
      c.moveTo(-9, -5);
      c.lineTo(9, 5);
      c.lineTo(9, -5);
      c.lineTo(-9, 5);
      c.closePath();
      c.fillStyle = j % 12 ? "#e04d33" : "#f6ac1c";
      c.fill();
      c.restore();
    }
    prev = dx;
  }
  c.restore();
}
export async function create(box) {
  return (c, w, h, t) => {
    const i = Number(box.closest(".lab-front").dataset.choice || 0);
    c.scale(w / 640, h / 480);
    if (i === 1) {
      for (let k = 0; k < 11; k++) {
        const p = fract(t * (0.19 + random(197 + k) * 0.18) + random(400 + k));
        const x = mix(749, -113, p),
          y = 41 + random(k + 17) * 365;
        if (x > 159 && x < 510 && y > 120 && y < 367) continue;
        c.save();
        c.translate(x, y);
        c.scale(0.55 + random(k + 113) * 0.72, 1);
        c.beginPath();
        c.moveTo(60, -6);
        c.quadraticCurveTo(-28, 4, -42, 0);
        c.bezierCurveTo(-66, -4, -44, -28, -34, -17);
        c.lineCap = "round";
        c.lineWidth = 2.3;
        c.strokeStyle = "#4c8abc99";
        c.stroke();
        line(c, -20, 7, 86, 4, "#ffffffd9", 3);
        c.restore();
      }
      kite(c, t);
    } else if (i === 0) {
      const x = 198,
        y = 155;
      glow(c, x, y, 116, "#ffcf48", 0.43 + 0.14 * Math.cos(t * 2));
      for (let j = 0; j < 9; j++) {
        const a = (j / 8 - 1.08) * 1.91 - 0.92;
        const r = 76 + 9 * Math.sin(t * 3 + j);
        line(
          c,
          x + Math.cos(a) * r,
          y + Math.sin(a) * r,
          x + Math.cos(a) * (r + 22),
          y + Math.sin(a) * (r + 22),
          "#ec9526",
          5.5
        );
      }
      gulls(c, t, -32 + fract(t / 13 + 0.8) * 791, 78 + 43 * Math.sin(0.75 * t), 12, 4, "#225693");
      for (let j = 0; j < 19; j++) {
        const a = Math.sin(t * 2.36 + random(62 + j) * tau) ** 6;
        sparkle(
          c,
          random(601 + j) * 545 + 56,
          57 + random(410 + j) * 346,
          a * (5 + random(66 + j) * 5),
          "#fff5ae"
        );
      }
    } else {
      for (let j = 0; j < 132; j++) {
        const p = fract(t * (0.56 + random(78 + j) * 0.63) + random(j + 1));
        const bottom = 396 + random(197 + j) * 75;
        const x = 48 + random(590 + j) * 574 - 36 * p,
          y = p * bottom;
        const z = Math.hypot((x - 320) / 210, (y - 241) / 140);
        c.globalAlpha = (z < 1 ? 0.15 : 0.66) * (0.45 + random(235 + j) * 0.55);
        if (p < 0.87) {
          const l = 9 + random(132 + j) * 15;
          line(c, x, y, x - l * 0.11, y + l, "#0b6ab5", 1.22 + random(j + 201) * 1.65);
        } else {
          const u = (p - 0.87) / 0.13;
          c.globalAlpha *= 1 - u;
          c.strokeStyle = "#176bbe";
          c.lineWidth = 1.6;
          c.beginPath();
          c.ellipse(x, bottom - 14, u * 28, 5.4 * u, 0, 0, tau);
          c.stroke();
          for (const side of [-1, 1])
            oval(c, x + side * u * 11, bottom - 15 - 35 * u * (1 - u), 1.9, 3, "#3188c7");
        }
      }
    }
  };
}
