import { glow, glints, random, tau, clamp, smooth, oval, fract, line, sparkle, wake, change } from "./common.js";

export async function create(box, signal) {
  let start = -0.91,
    clock = 0;
  change(box, signal, () => (start = clock));
  return (c, w, h, t) => {
    clock = t;
    c.scale(w / 960, h / 410);
    for (let i = 0; i < 101; i++) {
      const x = random(i + 17) * 764,
        y = random(i + 210) * 172;
      if (x > 700 && y < 86) continue;
      const f = 0.18 + 0.76 * (0.5 + 0.5 * Math.cos(t * (1.64 + random(i) * 1.34) + random(300 + i) * tau)) ** 2;
      c.globalAlpha = f;
      if (i % 9 === 0) sparkle(c, x, y, 1.4 + f * 1.85, "#ffefc8");
      else oval(c, x, y, 0.79, 0.79, i % 3 ? "#ecf8ff" : "#ffebbc");
    }
    c.globalAlpha = 1;
    glow(c, 674, 114, 49, "#fff0c0", 0.117 + 0.037 * Math.cos(t * 1.17));
    // Staggered meteor trails. Each change of recording starts another pass.
    for (let j = 0; j < 3; j++) {
      const u = fract((t - start - j * 1.47) / 11) * 5;
      if (u > 1) continue;
      const x = 673 - 255 * u + 32 * j,
        y = 3 + 143 * u + 12 * j;
      const tail = Math.min(0.42, u) * 0.95;
      const g = c.createLinearGradient(x, y, x + 255 * tail, y - 143 * tail);
      g.addColorStop(0, "#fffadb");
      g.addColorStop(1, "#fff9e000");
      c.globalAlpha = Math.sin(Math.PI * u) ** 0.62;
      line(c, x, y, x + 255 * tail, y - 143 * tail, g, 1.55);
      glow(c, x, y, 6, "#fffdd2", 0.67);
      sparkle(c, x, y, 2.4, "#ffffed");
      c.globalAlpha = 1;
    }
    // Warm lights shimmer on the inlet.
    glints(c, t, 438, 278, 190, 38, 81, "#95dfff", 0.55);
    glints(c, t, 502, 254, 160, 27, 66, "#ffecba", 0.85);
    for (let i = 0; i < 33; i++) {
      const x = 510 + random(600 + i) * 169,
        y = 246 - random(434 + i) * (x > 588 ? 21 : 7);
      const strength = (0.5 + 0.5 * Math.sin(i * 8 + t * (0.72 + random(400 + i)))) ** 3;
      glow(c, x, y, 1.5 + strength * 2.2, "#ffdd82", strength);
      c.globalAlpha = strength * 0.75;
      oval(c, x, 258 + (246 - y) * 1.45, 1, 0.84, "#ffe196");
      c.globalAlpha = 1;
    }
    for (const [x, y, r] of [
      [741, 293, 23],
      [846, 220, 47],
      [782, 274, 14],
    ]) {
      glow(
        c,
        x,
        y,
        r * (0.93 + 0.06 * Math.sin(t * 3.1)),
        "#ffd571",
        0.34 + 0.16 * Math.sin(3 * t + 0.1 * x) + 0.074 * Math.cos(10 * t)
      );
    }
    const move = (s) => ({
      x: 564 + 97 * Math.sin(s * 0.215),
      y: 285 - 13 * Math.cos(0.215 * s),
      sign: Math.sign(Math.cos(s * 0.215)),
      power: Math.abs(Math.cos(0.215 * s)),
    });
    const { x, y, sign } = move(t);
    wake(c, t, move, 0.31, 3.57, "#b4dfff");
    c.save();
    c.translate(x, y);
    c.scale(sign, 1);
    c.fillStyle = "#061932";
    c.beginPath();
    c.moveTo(-13, -4);
    c.lineTo(14, -4);
    c.lineTo(10, 0);
    c.lineTo(-11, 0);
    c.fill();
    c.fillRect(-8, -8, 14, 5);
    for (let j = -6; j < 6; j += 3.2) ((c.fillStyle = "#fff2b9"), c.fillRect(j, -7, 2.5, 2.2));
    line(c, -4, -9, -4, -13, "#091c2f", 1);
    const pulse = Math.sin(3.2 * t) ** 8;
    oval(c, -4, -13, 1.15, 1.15, "#ff7352");
    glow(c, -4, -13, 5, "#ff8151", pulse);
    glow(c, 0, -5, 10, "#fff7bb", 0.39);
    for (let j = 0; j < 7; j++) {
      c.globalAlpha = 0.8 - j * 0.11;
      oval(c, Math.sin(t * 3 + j * 2) * 2, j * 1.75 + 1, 5 - j * 0.55, 0.44, "#ffdf91");
    }
    c.restore();
  };
}
