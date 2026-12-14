import { clamp, random, tau, glints, fract, oval, gulls, glow, smooth, mix, change } from "./common.js";
export async function create(box, signal) {
  let start = -2,
    time = 0;
  change(box, signal, () => {
    start = time;
  });
  return (c, w, h, t) => {
    time = t;
    const i = Number(box.closest(".lab-front").dataset.choice || 0);
    c.save();
    c.beginPath();
    c.rect(w * 0.045, h * 0.099, w * 0.91, h * 0.84);
    c.clip();
    const s = t - start;
    c.globalAlpha = smooth(s / 0.55);
    const v = fract(s / 19);
    gulls(
      c,
      t,
      w * (-0.1 + 1.45 * v),
      h * (0.45 + 0.069 * Math.sin(s * 0.53)),
      Math.max(3, w * 0.014),
      5,
      "#153d46"
    );
    if (i === 2) {
      for (let j = 0; j < 29; j++) {
        const f = fract(random(j) + t * (0.103 + random(j + 70) * 0.119));
        const x = fract(0.013 + 0.24 * random(j + 61) + 0.65 * f + 0.044 * Math.sin(j + f * 8));
        const y = 0.32 + f * 0.7 + 0.06 * Math.sin(j * 3 + f * 8);
        c.save();
        c.translate(w * x, y * h);
        c.rotate(j + f * 10);
        c.globalAlpha *= Math.min(1, 5 * f, 8 - 8 * f);
        const r = w * (0.004 + 0.012 * random(j + 26));
        oval(c, 0, 0, r, r * (0.32 + 0.24 * Math.cos(t * 5 + j)), j % 3 ? "#ce5422" : "#ffbe36");
        c.restore();
      }
    } else {
      const water = [0.74, 0.794, 0, 0.71][i];
      glints(c, t, w * 0.304, h * water, w * 0.633, h * (0.937 - water), 79, "#fff5b1", 0.9);
      if (i === 1) {
        glow(c, w * 0.79, h * 0.154, w * 0.044, "#ffe381", 0.8 + 0.17 * Math.sin(t * 4));
        for (let side = 0; side < 2; side++) {
          c.save();
          c.translate(w * 0.79, h * 0.154);
          c.rotate(0.35 + Math.sin(t * 0.53) * 0.84 + Math.PI * side);
          const light = c.createLinearGradient(0, 0, w * 0.5, 0);
          light.addColorStop(0, "#fff7c179");
          light.addColorStop(1, "#ffef8c00");
          c.fillStyle = light;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(w * 0.5, -h * 0.047);
          c.lineTo(w * 0.5, h * 0.047);
          c.closePath();
          c.fill();
          c.restore();
        }
      }
    }
    // A folded letter makes a banking pass through the new card.
    const p = fract((s + 0.4) / 10) * 2.05;
    if (p < 1) {
      const flight = (u) => ({ x: w * (1.12 - u * 1.3), y: h * (0.595 - 0.315 * u - 0.121 * Math.sin(tau * u)) });
      c.save();
      c.setLineDash([w * 0.009, w * 0.013]);
      c.lineCap = "round";
      c.strokeStyle = "#fff6cfbe";
      c.lineWidth = w * 0.003;
      c.beginPath();
      for (let j = 0; j < 32; j++) {
        const q = flight(p - 0.012 * j);
        c.lineTo(q.x, q.y);
      }
      c.stroke();
      c.setLineDash([]);
      const at = flight(p),
        next = flight(p + 0.002);
      c.translate(at.x, at.y);
      c.rotate(Math.atan2(at.y - next.y, at.x - next.x));
      c.scale(w * 0.0011, w * 0.0011);
      for (const [tri, color] of [
        [[45, -27, 10, 4], "#fff7d1"],
        [[10, 4, 12, 25], "#bc5b39"],
        [[12, 25, 23, 10], "#8a3521"],
        [[13, 4, 32, 21], "#fffbec"],
      ]) {
        c.beginPath();
        c.moveTo(-48, 0);
        c.lineTo(...tri.slice(0, 2));
        c.lineTo(...tri.slice(2));
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.strokeStyle = "#493a2366";
        c.lineWidth = 1.3;
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  };
}
