import { facingCss, flightViews, type Heading } from "./floatplane-view";
import { view } from "../data/skyride.json";

// One westbound flyby every two bird passes. Use the panorama's bearing
// scale, including the extra 72 degrees of sky on each wide-screen edge.
const name = "inlet-plane";
const duration = 2 * 23;
const delay = -3;
const radians = Math.PI / 180;
const focal = 1600 / (view.sweep * radians);

// A coordinated right turn seen from the mountain. Use the distance at
// closest approach as one unit. The plane moves at constant speed along
// the arc, so its apparent size and speed peak together above the inlet.
function flight() {
  const headings: Heading[] = [];
  const movement: string[] = [];
  const radius = 2.25;
  for (let time = 0; time <= duration; time += 0.5) {
    const turn = (time - 16) * 0.05;
    const across = radius * Math.sin(turn);
    const ahead = 1 - radius * (1 - Math.cos(turn));
    const bearing = Math.atan2(across, ahead);
    const scale = 1 / Math.hypot(across, ahead);
    // Hold altitude above the skyline, then climb gently over the western ridge.
    const height = (16 + 41 * Math.max(0, turn) ** 2) * scale;
    const x = 1260 + bearing * focal;
    const y = view.horizon - height;
    headings.push({ time, angle: (turn - bearing) / radians, height, bank: 14 });

    const key = (100 * time / duration).toFixed(4) + "%";
    const position = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${scale.toFixed(4)})`;
    // Reset out of sight. Become opaque while still behind the eastern firs.
    const opacity = Math.max(0, Math.min(1, time * 2, (2400 - x) / 100));
    movement.push(`${key}{transform:${position};opacity:${opacity.toFixed(2)}}`);
  }
  const css = `@keyframes ${name}-move{${movement.join("")}}\n` + facingCss(name, "inlet", headings, duration);
  return { name, duration, delay, css, poses: flightViews("inlet", headings).poses };
}

export const inletFlight = flight();
