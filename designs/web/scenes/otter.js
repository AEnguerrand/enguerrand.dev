import { load, clamp, random, tau, glints, fract, oval, change } from "./common.js";
export async function create(box, signal) {
  const fish = await load("fish");
  let time = 0,
    start = -0.607,
    direction = 1;
  change(box, signal, ({ index }) => {
    start = time;
    direction = index === 1 ? 1 : -1;
  });
  return (c, w, h, t) => {
    time = t;
    const elapsed = Math.max(t - start, 0);
    glints(c, t, 0.1 * w, 0.765 * h, 0.57 * w, 0.111 * h, 38, "#fff", 0.89);
    glints(c, t, 0.76 * w, 0.614 * h, 0.18 * w, 0.097 * h, 15, "#fff", 0.95);
    function splash(x, y, u, size) {
      if (u < 0 || u > 1.42) return;
      c.save();
      c.translate(x, y);
      for (let j = 0; j < 3; j++) {
        const v = (u - j * 0.164) / 1.05;
        if (v <= 0 || v >= 1) continue;
        c.globalAlpha = 0.89 * (1 - v) ** 1.26;
        c.strokeStyle = j === 1 ? "#338d9e" : "#ffffff";
        c.lineWidth = w * 0.0048;
        c.beginPath();
        c.ellipse(0, 0, w * size * (0.014 + 0.15 * v), w * size * (0.005 + 0.023 * v), 0, 0, tau);
        c.stroke();
      }
      for (let i = 0; i < 21; i++) {
        const v = u * (1.38 + 0.94 * random(i + 171));
        if (v >= 1) continue;
        const dx = (random(i + 41) - 0.5) * 0.2 * w * v * size;
        const dy = -(0.046 + 0.128 * random(i + 7)) * 4 * v * (1 - v) * h * size;
        const r = (0.0027 + 0.0048 * random(68 + i)) * w * (1 - 0.53 * v) * size;
        c.globalAlpha = 0.9 * (1 - v ** 3);
        oval(c, dx, dy, r * 0.78, r * 1.38, i % 3 ? "#75c7d8" : "#f7ffff", Math.atan2(dx, dy));
      }
      c.restore();
    }
    function arc(age, a, b, keyY, amplitude, duration, size) {
      if (age < -0.08 || age > duration + 1.42) return;
      const u = age / duration;
      const y = keyY * h;
      if (u >= -0.08 && u <= 1.11) {
        const x = (a + (b - a) * u) * w;
        const altitude = 4 * u * (1 - u) * amplitude;
        const length = size * w;
        // Water shed from the tail follows a shorter ballistic path.
        for (let j = 0; j < 6; j++) {
          const p = u - (0.024 + j * 0.013);
          if (p <= 0 || p >= 0.61) continue;
          const dx = (a + (b - a) * p * 0.79) * w,
            dy = y - 4 * p * (0.75 - p) * amplitude * h * (0.75 + random(j + 104) * 0.87);
          const r = w * (0.003 + 0.0032 * random(16 + j));
          c.save();
          c.globalAlpha = Math.min(1, (0.61 - p) * 3);
          oval(c, dx, dy, r * 0.75, r * 1.26, "#69c6d4", Math.sign(a - b) * 0.49);
          c.restore();
        }
        c.save();
        c.beginPath();
        c.rect(0, 0, w, y + 0.006 * h);
        c.clip();
        c.translate(x, y - altitude * h);
        c.scale(Math.sign(b - a), 1);
        c.rotate(Math.atan2(4 * (2 * u - 1) * amplitude * h, Math.abs(b - a) * w));
        c.drawImage(fish, -length * 0.5, -length * 0.25, length, length * 0.5);
        c.restore();
      }
      splash(a * w, y, age, size * 6);
      splash(b * w, y, age - duration + 0.035, size * 7.6);
    }
    const lap = Math.floor(elapsed / 5.8);
    const k = elapsed - 5.8 * lap,
      forward = lap % 2 ? direction < 0 : direction > 0;
    arc(k, forward ? 0.058 : 0.263, forward ? 0.263 : 0.058, 0.705, 0.403, 1.32, 0.158);
    arc(k - 1.15, forward ? 0.317 : 0.603, forward ? 0.603 : 0.317, 0.824, 0.114, 0.87, 0.105);
    for (let i = 0; i < 13; i++) {
      const f = fract(t * (0.235 + random(i) * 0.11) + random(i + 45));
      const r = w * (0.004 + random(i + 119) * 0.011) * (0.55 + f * 0.7);
      const x = (i % 2 ? 0.07 : 0.928) + Math.sin(t * 1.55 + i * 1.72) * 0.036 + random(i + 96) * 0.012;
      const y = 0.61 - (0.32 + random(i + 52) * 0.21) * f;
      c.save();
      c.globalAlpha = 0.72 * Math.sin(f * Math.PI);
      c.strokeStyle = "#3994a2";
      c.lineWidth = Math.max(0.8, w * 0.0026);
      c.beginPath();
      c.arc(w * x, h * y, r, 0, tau);
      c.stroke();
      oval(c, x * w - 0.23 * r, h * y - 0.36 * r, 0.3 * r, 0.23 * r, "#8cdae0");
      c.restore();
    }
  };
}
