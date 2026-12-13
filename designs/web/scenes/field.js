import { load, clamp, smooth, mix, random, tau, fract, oval, change } from "./common.js";
// A flight between dogwood blossoms. Each segment is a cubic Bézier path
// with the first and last control points tangent to the direction of flight.
const visits = [
  [
    [0.77, 0.3],
    [0.85, 0.05],
    [0.34, 0.02],
    [0.372, 0.208],
  ],
  [
    [0.372, 0.208],
    [0.22, 0.235],
    [0.024, 0.48],
    [0.22, 0.633],
  ],
  [
    [0.22, 0.633],
    [0.48, 0.24],
    [0.442, 0.954],
    [0.835, 0.794],
  ],
  [
    [0.835, 0.794],
    [0.964, 0.58],
    [0.48, 0.268],
    [0.77, 0.3],
  ],
];
function sample(n, t) {
  const [a, b, c, d] = visits[n],
    s = 1 - t;
  return [0, 1].map((i) => a[i] * s ** 3 + 3 * b[i] * s * s * t + 3 * c[i] * s * t * t + d[i] * t ** 3);
}
export async function create(box, signal) {
  const moth = await load("butterfly");
  const mw = moth.naturalWidth,
    mh = moth.naturalHeight,
    body = 12;
  let start = -1.53,
    time = 0,
    leg = 0;
  change(box, signal, () => {
    const age = time - start;
    start = time - (age % 4.7 > 2.65 ? 0 : age % 4.7);
    leg = (leg + Math.floor(age / 4.7) + (age % 4.7 > 2.65 ? 1 : 0)) % 4;
  });
  return (c, w, h, t) => {
    time = t;
    const clock = t - start,
      k = (leg + Math.floor(clock / 4.7)) % 4;
    const phase = clock % 4.7,
      f = smooth(phase / 2.8);
    const pos = sample(k, f),
      delta = sample(k, f + 0.002);
    const flying = Math.sin(f * Math.PI) ** 0.55;
    const flutter = phase * tau * 4.6;
    const tilt = Math.atan2(delta[0] - pos[0], pos[1] - delta[1]);
    const span = (0.132 + 0.035 * flying) * w;
    const beat = 0.5 + 0.5 * Math.sin(flutter);
    const angle = mix(0.19 + 0.43 * Math.sin(phase * 3), 0.19 + beat * 1.13, flying);
    // Keep the thorax at a fixed width. Both wing sets rotate around it.
    const wing = (mw - body) / 2;
    const width = Math.cos(angle) * wing;
    const y = pos[1] * h + Math.sin(flutter) * h * 0.0055 * flying;
    c.save();
    c.translate(pos[0] * w, y);
    c.rotate(tilt + 0.1 * Math.sin(t * 4));
    c.scale(span / mw, span / mw);
    c.drawImage(moth, 0, 0, wing, mh, -body / 2 - width, -mh / 2, width + 0.4, mh);
    c.drawImage(moth, wing + body, 0, wing, mh, body / 2 - 0.4, -mh / 2, width + 0.4, mh);
    c.drawImage(moth, wing, 0, body, mh, -body / 2, -mh / 2, body, mh);
    c.restore();
    // Drifting seeds, carried by the same light gust.
    for (let i = 0; i < 20; i++) {
      const f = fract(t * (0.039 + random(i + 1) * 0.054) + random(i + 24));
      const x = fract(random(i + 62) + f * 0.38 + 0.035 * Math.sin(t * 0.97 + i));
      const r = w * (0.003 + 0.006 * random(i + 13));
      c.globalAlpha = Math.sin(Math.PI * f) * 0.84;
      oval(c, x * w, f * h, r, r * 0.45, i % 3 ? "#d5a346" : "#7b9448", Math.sin(t * 1.15 + i) * 1.1);
    }
  };
}
