import { glow, smooth, clamp, fract, random, line, oval, change } from "./common.js";
export async function create(box, signal) {
  let clock = 0,
    start = -1.67;
  change(box, signal, () => {
    start = clock;
  });
  return (c, w, h, t) => {
    clock = t;
    const index = Number(box.closest(".lab-front").dataset.choice || 0);
    c.scale(w / 625, h / 500);
    // Type onto the plane of the laptop display.
    c.save();
    c.transform(0.97, -0.21, 0.165, 1, 194, 106);
    const screen = c.createLinearGradient(0, 0, 112, 79);
    screen.addColorStop(0, "#192e58");
    screen.addColorStop(1, "#142855");
    c.fillStyle = screen;
    c.fillRect(1, 1, 121, 76);
    const local = t - start;
    const phase = local % 6.4;
    if (index === 2) {
      const pts = Array.from({ length: 19 }, (_, i) => [
        10 + 5.57 * i,
        46 + 13 * Math.sin(i * 0.5 - t * 0.8) + 6 * Math.cos(i * 1.25 + 0.24 * t),
      ]);
      for (let y = 17; y < 70; y += 14) line(c, 10, y, 113, y, "#2e4470", 1);
      for (let i = 0; i < pts.length - 1; i++) line(c, ...pts[i], ...pts[i + 1], "#ffaf5e", 2.8);
      for (let i = 0; i < pts.length; i += 4) oval(c, ...pts[i], 2.6, 2.6, "#ffefb3");
      oval(c, 96, 15, 8, 8, "#ffcc60");
      glow(c, 96, 15, 17, "#ffcc60", 0.46);
    } else {
      const bars = [
        [11, 34, "#ffaa7e"],
        [25, 51, "#ffdb64"],
        [25, 32, "#86beff"],
        [41, 53, "#86beff"],
        [25, 43, "#ffaa7e"],
        [11, 19, "#ffdb64"],
      ];
      const step = clamp(phase * 1.57, 0, 6);
      bars.forEach(([a, length, color], i) => {
        const y = i * 10.2 + 12;
        const f = clamp(step - i);
        if (!f) return;
        line(
          c,
          a,
          y,
          a + Math.round((length * f) / 3) * 3,
          y,
          index === 1 ? ["#fbb678", "#ffd68b", "#78b5f5"][i % 3] : color,
          4.8
        );
        if (f < 1 || (i === 5 && Math.sin(t * 5) > 0))
          line(c, a + length * f + 6, y - 3, a + length * f + 6, y + 4, "#effaff", 1.75);
      });
    }
    c.restore();
    // Advance the sheet along the roller. Map strokes to the paper's local axes.
    if (index === 0) {
      const f = smooth((phase - 0.34) / 2.35) * (1 - smooth((phase - 3.6) / 1.8));
      c.save();
      c.transform(1, 0.304, -0.95, 1, 383, 178);
      const depth = 41 + 22 * f;
      c.shadowBlur = 3;
      c.shadowColor = "#3f241b62";
      c.shadowOffsetY = 2;
      const g = c.createLinearGradient(0, 0, 0, depth);
      g.addColorStop(0, "#bca68d");
      g.addColorStop(0.22, "#fff2d5");
      g.addColorStop(1, "#fffef2");
      c.fillStyle = g;
      c.fillRect(0, 0, 68, depth);
      c.shadowColor = "#0000";
      for (let j = 0; j < 6; j++) {
        const y = depth - 10 - j * 8.9;
        if (y < 4) break;
        line(c, 11, y, 43 + random(33 + j) * 14, y, "#7f98bc", 1.14);
      }
      const scan = 4 + fract(local * 0.43) * (depth - 6);
      line(c, 0, scan, 68, scan, "#35aef2ba", 2.1);
      glow(c, 29, scan, 31, "#47e0ff", 0.32);
      c.restore();
      glow(c, 461, 175, 13, "#97fdf1", 0.58 + 0.33 * Math.sin(t * 4));
    }
    if (index === 1) {
      const k = fract(local / 4.2),
        height = 109 * Math.sin(k * Math.PI) ** 3;
      c.save();
      c.translate(377, 355 - height);
      c.rotate(-0.15 + 0.16 * Math.cos(t * 1.49));
      c.beginPath();
      c.rect(-75, -60, 155, 85 + height);
      c.clip();
      c.fillStyle = "#fff6da";
      c.strokeStyle = "#bc9872";
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(-53, -29, 106, 58, 5);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-51, -27);
      c.lineTo(0, 9);
      c.lineTo(51, -27);
      c.stroke();
      oval(c, 0, 9, 8, 8, "#c95739");
      oval(c, 0, 9, 5, 5, "#e58154");
      c.restore();
    }
    // Floating dust in the reading lamp, and a sleeping desk companion.
    glow(c, 399, 85, 66, "#ffd77b", 0.45 + 0.065 * Math.sin(t * 2.4));
    for (let i = 0; i < 17; i++) {
      const f = fract(t * 0.17 + random(i));
      const x = 374 - random(i + 133) * 47 + Math.sin(t + i) * 8 + f * 36;
      const y = 158 - 69 * f;
      c.globalAlpha = Math.sin(Math.PI * f) * 0.95;
      oval(c, x, y, random(i + 72) * 2 + 0.8, 1.52, "#f6ba34");
    }
    for (let i = 0; i < 3; i++) {
      const f = fract(t * 0.234 + i / 3);
      c.save();
      c.translate(250 + 22 * f + 6 * Math.sin(f * 6), 363 - 72 * f);
      c.rotate(0.23 * Math.cos(f * 6));
      c.fillStyle = "#425e8c";
      c.font = "bold " + (14 + f * 13) + "px Georgia,serif";
      c.globalAlpha = 0.89 * Math.sin(Math.PI * f) ** 0.64;
      c.fillText("z", 0, 0);
      c.restore();
    }
  };
}
