import { facingCss, flightViews, groundProjection, type Heading } from "./floatplane-view";
import { track } from "./harbour-motion";
import views from "./floatplane-views.json";

// Choreography in the painting's 1600 × 620 coordinates. The wide crop extends
// to x=2400. Start two seconds into the glide, below the flock in Flight.astro.
// Repeating every three bird passes preserves their separation on every loop.
const name = "inlet-plane";
const duration = 3 * 23;
const delay = -2;
const landing = 28;
const rollout = 25;
const waterline = 292;
const touchdown = 1080;
const landingSpeed = 14;
const projection = groundProjection("inlet");
const approach = track({
  duration: landing,
  points: [[2000, 352], [1640, 316], [1260, waterline], [touchdown, waterline]],
  speed: [60, landingSpeed],
}, projection);
const taxi = track({
  duration: rollout,
  points: [[touchdown, waterline], [1000, waterline], [925, waterline], [855, waterline]],
  speed: [landingSpeed, 4],
}, projection);

function flight() {
  const headings: Heading[] = [];
  const movement: string[] = [];
  const surface: string[] = [];
  const wake: string[] = [];
  for (let time = 0; time <= landing + rollout; time += 0.5) {
    const u = Math.min(1, time / landing);
    const onWater = time - landing;
    const state = onWater < 0 ? approach(u) : taxi(onWater / rollout);
    const [x, y] = state.point;

    // Scale follows the ground track. The bank and descent both ease out as
    // the floats meet the water. The two legs share their heading and speed.
    const height = views.inlet.heightAtEntry * (1 - u * u * (3 - 2 * u));
    const scale = 0.31 + (y - waterline) * 0.035;
    const bank = -11 * Math.sin(Math.PI * u) ** 2;
    const angle = ((state.angle ?? 180) + 360) % 360;
    headings.push({ time, angle, height, bank });

    const key = (100 * time / duration).toFixed(4) + "%";
    const opacity = Math.min(1, time / 3) * Math.min(1, 0.85 + height / 500);
    const position = `translate(${x.toFixed(2)}px,${(y - height).toFixed(2)}px) scale(${scale.toFixed(4)})`;
    movement.push(`${key}{transform:${position};opacity:${opacity.toFixed(2)}}`);

    // The last two seconds of the glide are over open water. Offset the
    // shadow in the plane's local coordinates to hold it on the surface.
    if (onWater >= -2 && onWater <= 0) {
      const offset = (height / scale).toFixed(2);
      surface.push(`${key}{transform:translateY(${offset}px);opacity:${1 + onWater / 2}}`);
    }
    if (onWater >= 0) {
      const spray = Math.min(1, onWater / 1.5) * state.speed / landingSpeed;
      wake.push(`${key}{transform:scaleX(${spray.toFixed(3)});opacity:${Math.sqrt(spray).toFixed(2)}}`);
    }
  }
  const css = [
    `@keyframes ${name}-move{${movement.join("")}100%{opacity:0}}`,
    `@keyframes ${name}-water{0%{opacity:0}${surface.join("")}100%{opacity:1}}`,
    `@keyframes ${name}-wake{0%{opacity:0}${wake.join("")}}`,
    facingCss(name, "inlet", headings, duration),
  ].join("\n");
  return { name, duration, delay, css, poses: flightViews("inlet", headings).poses };
}

export const inletFlight = flight();
