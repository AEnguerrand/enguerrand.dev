import {
  load,
  wake,
  glints,
  reflect,
  gulls,
  vapour,
  clamp,
  fract,
  smooth,
  oval,
  mix,
  tau,
  change,
} from "./common.js";

export async function create(box, signal) {
  const boat = await load("ferry");
  const piers = [0.164, 0.545, 0.814];
  const selected = () => piers[Number(box.closest(".lab-front").dataset.choice ?? 1)];
  const course = (a, b, start) => ({ a, b, start, dir: b < a ? -1 : 1, span: 2.4 + Math.abs(b - a) * 9 });
  let route = course(0.205, selected(), -2.08),
    clock = 0,
    prior = null;
  const progress = (r, s) => clamp((s - r.start) / r.span);
  const east = (r, s) => mix(r.a, r.b, smooth(progress(r, s)));
  change(box, signal, ({ index }) => {
    prior = route;
    const from = east(route, clock);
    route = course(from, piers[index], clock);
  });
  return (c, w, h, t, dt, still) => {
    clock = t;
    const sw = w * clamp(118 / w, 0.075, 0.128),
      sh = (sw * 2) / 3;
    function pos(s) {
      const r = s < route.start && prior ? prior : route;
      const u = progress(r, s),
        power = 4 * u * (1 - u);
      return {
        x: east(r, s) * w,
        y: h * (0.763 + power * 0.121) + Math.sin(s * 2.4) * sw * 0.011,
        power,
        sign: r.dir,
      };
    }
    glints(c, t, 0, h * 0.622, w, h * 0.38, 172, "#e5ffff", 0.82);
    gulls(
      c,
      t,
      w * (fract(0.382 + t / 26) * 1.24 - 0.095),
      h * (0.225 + Math.sin(t * 0.52) * 0.054),
      Math.max(3, w * 0.0063),
      4
    );
    const bell = w * 0.926,
      top = h * 0.148;
    c.save();
    for (let i = 0; i < 3; i++) {
      const u = fract(t * 0.42 + i * 0.26);
      c.beginPath();
      c.arc(bell, top, w * (0.007 + u * 0.045), -1.32, -0.27);
      c.strokeStyle = "#196680";
      c.globalAlpha = 0.76 * (1 - u);
      c.lineWidth = Math.max(1, w * 0.0018);
      c.stroke();
    }
    c.restore();
    const ship = pos(t);
    if (still && prior) {
      ship.x = selected() * w;
      ship.power = 0;
      ship.y = h * 0.776;
    }
    const { x, y, sign, power } = ship;
    if (power || !still)
      wake(
        c,
        t,
        (s) => {
          const q = pos(s);
          q.x -= q.sign * sw * 0.36;
          return q;
        },
        sw * 0.012,
        2.1
      );
    c.save();
    c.translate(x, y);
    c.scale(sign, 1);
    reflect(c, boat, 0, 0, sw, sh, t, 0.43);
    oval(c, 0, 0, 0.41 * sw, sw * 0.033, "#073d514c");
    c.rotate(0.025 * Math.sin(2.5 * t) - power * 0.038);
    vapour(c, t, -sw * 0.21, -sh * 0.83, sw * 0.65, -power * 0.7 - 0.14, "#fffef3", 0.56);
    c.drawImage(boat, -sw / 2, -sh * 0.936, sw, sh);
    c.restore();
  };
}
