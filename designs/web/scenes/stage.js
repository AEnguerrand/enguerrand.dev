import { glow, random, clamp, fract, sparkle, tau, line, change } from "./common.js";
// A stage wash, drifting dust, and a decorative sound ribbon. No audio playback.
export async function create(box, signal) {
  let cue = -1,
    clock = 0;
  change(box, signal, () => {
    cue = clock;
  });
  return (c, w, h, t) => {
    clock = t;
    const beat = Math.pow(Math.max(0, 1 - (t - cue)), 2);
    const lights = ["#a1e9ff", "#fff0a6"];
    c.save();
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1;
      const x = w * (i ? 0.97 : 0.03),
        angle = sign * (0.24 + 0.22 * Math.sin(t * 0.96 + i * 2.1) + 0.23 * beat);
      c.save();
      c.translate(x, -0.09 * h);
      c.rotate(angle);
      const g = c.createLinearGradient(0, 0, 0, h * 1.1);
      g.addColorStop(0, lights[i]);
      g.addColorStop(1, "#fff0b400");
      c.globalCompositeOperation = "screen";
      for (let j = 0; j < 12; j++) {
        c.beginPath();
        c.moveTo(-0.03 * w, 0);
        c.lineTo(0.03 * w, 0);
        const k = w * (0.115 + j * 0.014);
        c.lineTo(k, h * 1.1);
        c.lineTo(-k, h * 1.1);
        c.closePath();
        c.globalAlpha = 0.037 + beat * 0.017;
        c.fillStyle = g;
        c.fill();
      }
      c.restore();
    }
    for (let i = 0; i < 70; i++) {
      const u = fract(t * (0.03 + random(i + 72) * 0.072) + random(i + 123));
      const x = fract(random(i + 70) + 0.025 * Math.sin(i * 0.45 + u * 10));
      if (x > 0.31 && x < 0.63 && u < 0.58) continue;
      c.globalAlpha = (0.38 + 0.33 * Math.sin(t * 3 + i)) * Math.sin(u * Math.PI);
      sparkle(c, x * w, u * h, w * (0.003 + random(272 + i) ** 3 * 0.006), "#fff1b8");
    }
    c.restore();
    const shadow = c.createLinearGradient(0, 0.64 * h, 0, h);
    shadow.addColorStop(0, "#081d6700");
    shadow.addColorStop(1, "#061452ee");
    c.fillStyle = shadow;
    c.fillRect(0, h * 0.64, w, h * 0.36);
    const size = w < 400 ? 53 : 76;
    for (let i = 0; i < size; i++) {
      const j = i / size;
      const swell = Math.pow(Math.cos(j * 11 - t * 2.88), 4) * 0.56 + 0.3 + 0.25 * Math.sin(j * 33 - t * 1.4);
      const amp = Math.abs(Math.sin(j * 124 + t * 4.47) + 0.52 * Math.cos(t * 5.24 + j * 18));
      const energy = 0.06 + (swell + 0.42 * beat) * amp * 0.49;
      const x = w * (0.04 + j * 0.925);
      line(
        c,
        x,
        h * (0.925 - 0.068 * energy),
        x,
        h * (0.925 + 0.068 * energy),
        i % 10 < 4 ? "#ffdb76" : "#fffcf2",
        clamp(0.005 * w, 1.55, 3.7)
      );
    }
  };
}
