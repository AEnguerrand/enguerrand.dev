export const tau = Math.PI * 2;
export const mix = (a, b, u) => a + (b - a) * u;
export const clamp = (u, min = 0, max = 1) => Math.min(max, Math.max(min, u));
export const fract = (u) => u - Math.floor(u);
export const random = (i) => fract(Math.sin(i * 63.793 + 13.65) * 5186.315);
export const smooth = (u) => {
  u = clamp(u);
  return u * u * (3 - 2 * u);
};
export const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
export async function load(name) {
  const img = new Image();
  img.src = name.startsWith("/") ? name : "/lab/art/" + name + ".webp";
  await img.decode();
  return img;
}
export function glow(ctx, x, y, r, color, intensity = 1) {
  const a = ctx.globalAlpha;
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = light;
  ctx.globalAlpha = a * intensity;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
export function oval(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rotation, 0, tau);
  ctx.fill();
}
export function line(c, x1, y1, x2, y2, color, weight = 1) {
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
export function sparkle(c, x, y, s, fill) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.28 * s : s,
      a = (i * tau) / 8;
    c.lineTo(x + Math.cos(a) * r * 0.77, y + Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
// Light skips across the wave crests. Frequency and width vary with perceived depth.
export function glints(c, t, x, y, w, h, amount = 86, shade = "#ffffff", strength = 0.63) {
  c.save();
  for (let i = 0; i < amount; i++) {
    const d = random(i + 1);
    const u = random(i + 550);
    const period = t * (0.53 + u * 0.66) + random(i + 55) * 5;
    const intensity = Math.sin(period) ** 6;
    if (intensity < 0.06) continue;
    const dx = x + random(i + 250) * w + Math.sin(period * 0.45) * w * 0.008,
      dy = y + d * h + Math.sin(period) * 0.6;
    c.globalAlpha = strength * intensity * (0.58 + 0.42 * u);
    const size = (0.025 + u) * w * 0.014 * (0.45 + d * 0.65);
    oval(c, dx, dy, Math.max(1, size), Math.min(1.4, 0.45 + size * 0.04), shade);
    if (i % 7 === 0 && intensity > 0.8) sparkle(c, dx, dy, (intensity - 0.8) * 15 + 1, shade);
  }
  c.restore();
}
export function vapour(c, t, x, y, r, drift = 0, color = "#fffeef", strength = 0.55) {
  c.save();
  for (let i = 0; i < 20; i++) {
    const age = fract(i / 20 + t * 0.36);
    const px =
      x +
      r * (drift * age + 0.2 * Math.sin(4 * age - t * 1.7) + 0.17 * Math.sin(8 * age - t * 0.3)) * Math.sqrt(age);
    const py = y - r * age;
    glow(c, px, py, r * (0.07 + 0.18 * age), color, strength * (1 - age) ** 1.8);
  }
  c.restore();
}
// V-shaped disturbances spread and dissipate behind the hull. The sample is the
// physical vessel position at t seconds. Stops and turns stay visible in the wake.
export function wake(c, t, sample, scale = 1, life = 2.8, bright = "#ffffff") {
  const n = 45;
  c.save();
  for (let k = 1; k <= n; k++) {
    const u = k / n,
      now = sample(t - u * life);
    if (now.power <= 0.01) continue;
    const { x, y, power } = now,
      side = now.sign || 1;
    c.globalAlpha = 0.7 * (1 - u) ** 1.46 * power;
    const size = (1 + u * 5) * scale;
    for (const dir of [-1, 1]) {
      const spread = (4 + u * 13 + Math.sin(2.3 * t + u * 12) * u * 2) * scale * dir;
      oval(c, x - side * 5 * scale, y + spread, size + 0.5, scale * (0.45 + 0.7 * power), bright);
      if (k % 3 === 0) oval(c, x, y + spread * (0.34 + random(k) * 0.5), size * 1.35, 0.7 * scale, bright);
    }
  }
  c.restore();
}
// A mirror reflection broken up by wavelets, sharing the object's waterline.
export function reflect(c, image, x, y, w, h, t, strength = 0.28, clip = null) {
  c.save();
  c.globalAlpha = strength;
  for (let row = 0; row < 13; row++) {
    const f = row / 13;
    const dx = Math.sin(t * 3.5 + row * 2.2) * (0.5 + f * 4);
    c.globalAlpha = strength * (1 - f);
    const [sx, sy, sw, sh] = clip || [0, 0, image.naturalWidth, image.naturalHeight];
    c.drawImage(
      image,
      sx,
      sy + (1 - (row + 1) / 13) * sh,
      sw,
      sh / 13,
      x - w * 0.5 + dx,
      y + f * h * 0.55,
      w,
      h * 0.035
    );
  }
  c.restore();
}
export function change(box, signal, fn) {
  const owner = box.closest(".lab-front") || document;
  owner.addEventListener("scenechange", (event) => fn(event.detail), { signal });
}

// The shoulder moves slowly and the wing tip trails it during the downstroke.
export function gulls(c, t, x, y, scale, count = 4, ink = "#17455a") {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const size = (0.8 + 0.32 * random(i + 61)) * scale;
    const f = t * (4 + random(i + 75) * 1.1) + i * 6.7;
    const flap = 0.48 + 0.52 * smooth(Math.sin(t * 1.4 + i * 0.78) * 1.8);
    const lift = flap * Math.sin(f) * 0.75 - 0.32;
    c.save();
    c.translate(
      x - size * 2.3 * i,
      y + size * (Math.sin(0.95 * t - i * 0.39) * 0.52 + (i % 2 ? 1.2 : -1.2) * i * 0.56)
    );
    c.rotate(0.14 * Math.sin(t * 0.82 + i));
    c.strokeStyle = ink;
    c.lineWidth = Math.max(1, size * 0.115);
    c.beginPath();
    c.moveTo(-size, lift * size);
    c.quadraticCurveTo(-0.39 * size, Math.min(0, lift - 0.25) * size, 0, 0);
    c.quadraticCurveTo(0.43 * size, Math.min(0, lift - 0.25) * size, size, lift * size);
    c.stroke();
    c.restore();
  }
  c.restore();
}
