import { load, fract, clamp, mix, smooth, oval, random, tau } from "./common.js";
export async function create() {
  const cabin = await load("tram");
  const flakes = Array.from({ length: 440 }, (_, i) => ({
    x: random(i * 5 + 1),
    y: random(i * 5 + 2),
    phase: tau * random(i * 5 + 3),
    rate: 0.6 + random(i * 5 + 4) * 0.75,
    z: 0.1 + random(i * 5 + 5) ** 2,
  }));
  return (c, w, h, t) => {
    const compact = w < 860,
      start = compact ? 0.27 : 0.31;
    const run = (p, k) => ({
      x: w * mix(start, 1.09, p),
      y: h * (mix(0.823, 0.018, p) + 0.25 * p * (1 - p) + k * (0.013 + 0.056 * p)),
    });
    for (let k = 0; k < 2; k++) {
      const cable = c.createLinearGradient(w * start, 0, w, 0);
      cable.addColorStop(0, "#2c456200");
      cable.addColorStop(0.3, "#38577546");
      cable.addColorStop(1, "#112d49c7");
      c.strokeStyle = cable;
      c.lineWidth = clamp(w * 0.00125, 0.86, 2.1);
      c.beginPath();
      for (let i = 0; i <= 70; i++) {
        const p = run(i / 70, k);
        c.lineTo(p.x, p.y);
      }
      c.stroke();
      // Constant speed along a cable projected in perspective.
      for (let i = 0; i < 3; i++) {
        const q = fract((k ? 0.807 : 0.654) + i / 3 + (t * (k ? 1 : -1)) / 45);
        const p = q / (2.45 - 1.45 * q);
        const { x, y } = run(p, k);
        const d = mix(0.016, 0.098, p) * (compact ? 1.25 : 1) * w;
        c.save();
        c.translate(x, y);
        c.globalAlpha = smooth(p / 0.24) * mix(0.43, 1, p * 1.6 > 1 ? 1 : p * 1.6);
        c.rotate(0.024 * Math.sin(t * 1.54 + i * 2.6 + k) + 0.009 * Math.sin(t * 3.1) + 0.014 * (k ? 1 : -1));
        c.drawImage(cabin, -d * 0.505, -d * 0.041, d, d);
        c.restore();
      }
    }
    const n = Math.min(flakes.length, Math.round(75 + w * 0.23));
    for (let i = 0; i < n; i++) {
      const { x, y, z, rate, phase } = flakes[i];
      const py = fract(y + t * rate * (0.048 + 0.077 * z));
      const px = fract(
        x + 0.012 * t + 0.016 * Math.sin(t * 0.78 * rate + phase) + 0.028 * Math.sin(4 * py + t * 0.39)
      );
      const r = (0.55 + z ** 1.8 * 2.15) * clamp(w / 1000, 0.7, 1.32);
      c.globalAlpha = (0.42 + 0.45 * z) * (0.8 + 0.2 * Math.sin(t + phase));
      oval(c, w * px, h * py, r * 0.94, r * 1.08, "#fff");
    }
  };
}
