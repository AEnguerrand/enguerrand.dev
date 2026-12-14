import { clamp, load, wake, reflect, glints, oval, random, smooth } from "./common.js";
// Times, ground positions, height and tangent speeds in the 2022 × 778 painting.
// A cubic with specified tangents keeps the aircraft moving through touchdown.
const legs = [
  [0, 2175, 590, 323, -102, 0, -32],
  [7.8, 1370, 590, 24, -100, 0, -31],
  [9.3, 1224, 590, 0, -94, 0, 0],
  [12.2, 1008, 590, 0, -52, 0, 0],
  [17, 826, 606, 0, -21, 4, 0],
  [21, 702, 634, 0, -26, 3, 0],
  [23.5, 659, 641, 0, 0, 0, 0],
  [26, 659, 641, 0, 0, 0, 0],
  [29, 614, 649, 0, -12, 6, 0],
  [30.5, 612, 662, 0, 11, 7, 0],
  [32, 654, 672, 0, 35, 1, 0],
  [35, 820, 666, 0, 79, 0, 0],
  [38, 1160, 666, 0, 129, 0, 0],
  [39.7, 1396, 666, 25, 150, 0, 34],
  [45.6, 2280, 666, 304, 163, 0, 48],
];
function at(t) {
  const clock = (((t + 5.4) % 45.6) + 45.6) % 45.6;
  const i = legs.findIndex((p) => p[0] > clock);
  const a = legs[i - 1],
    b = legs[i],
    length = b[0] - a[0],
    u = (clock - a[0]) / length;
  const component = (j) => {
    const v0 = a[j + 3] * length,
      v1 = b[j + 3] * length,
      p = a[j],
      q = b[j];
    const third = 2 * p - 2 * q + v0 + v1,
      second = 3 * (q - p) - 2 * v0 - v1;
    return [p + u * (v0 + u * (second + third * u)), (v0 + u * (2 * second + 3 * third * u)) / length];
  };
  const [x, dx] = component(1),
    [y, dy] = component(2),
    [z, dz] = component(3);
  const speed = Math.hypot(dx, dy * 3);
  const angle = speed < 1 ? 180 : (Math.atan2(dy / 0.29, dx) * 180) / Math.PI;
  const sign = dx < 0 ? -1 : 1;
  const power = (1 - smooth(z / 5)) * Math.min(1, speed / 60);
  return { x, y, z, dx, dz, speed, sign, angle, power, clock };
}
export async function create() {
  const plane = await load("/lab/art/inlet-poses.webp");
  return (c, w, h, t) => {
    c.scale(w / 2022, h / 778);
    glints(c, t, 782, 445, 1222, 310, 185, "#fdf9e9", 0.73);
    glints(c, t, 374, 440, 400, 72, 32, "#fff0c8", 0.8);
    const p = at(t);
    const { x, y, z, sign, angle, power, dz, clock } = p;
    const k = (w < 900 ? 3.25 : 2.58) * (0.97 + (y - 590) / 600);
    const index = z > 16 ? (sign === 1 ? 121 : 120) : (Math.round(angle / 3) + 120) % 120;
    const rect = [(index % 10) * 192, Math.floor(index / 10) * 120, 192, 120];
    if (x > 260 && y > 425) {
      const fade = 1 - smooth(z / 210);
      oval(c, x + z * 0.25, y + 3, 29 * k + z * 0.085, 6 * k + z * 0.02, "rgba(13,57,78," + 0.24 * fade + ")");
      if (z < 2) reflect(c, plane, x, y, 96 * k, 40 * k, t, 0.24, [rect[0], rect[1], 192, 80]);
    }
    wake(c, t, at, 2.35, 4.6, "#efffff");
    if (power > 0.2) {
      c.save();
      for (let i = 0; i < 70; i++) {
        const u = (t * (0.9 + random(i) * 1.3) + random(i + 506)) % 1;
        const r = random(i + 23);
        const splash = (clock > 9.17 && clock < 10.45 ? 1.6 : 1) * power * (6 + r * 14);
        const xx = x - sign * (26 + u * 56 + r * 19);
        const yy = y + (i % 2 ? -1 : 1) * k * 2 - 4 * u * (1 - u) * splash;
        c.globalAlpha = power * 0.87 * (1 - u);
        oval(c, xx, yy, 1.4 + 2.5 * (1 - r), 1.1 + 1.6 * r, "white");
      }
      c.restore();
    }
    c.save();
    c.translate(x, y - z + (z < 2 ? Math.sin(t * 3.12) * 1.16 : 0));
    c.rotate(-sign * (clamp(dz / 100, -0.55, 1) * 0.14 + Math.sin(t * 2.2) * 0.008));
    c.scale(k, k);
    c.drawImage(plane, ...rect, -48, -40, 96, 60);
    if (Math.abs(Math.cos((angle * Math.PI) / 180)) > 0.94 && (p.speed > 16 || z > 2)) {
      oval(c, sign * 22, -13.7, 0.95 + Math.sin(38 * t) * 0.6, 9, "#d5dfe6bf");
    }
    c.restore();
  };
}
