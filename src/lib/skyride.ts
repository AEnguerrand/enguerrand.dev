// The source coordinates and the artistic projection are documented in src/data/README.md.
import data from "../data/skyride.json";

type Location = { lat: number; lon: number };
const radians = Math.PI / 180;
// The converging ropes get steep at the tower. Keep subpixel precision at the rollers.
const round = (n: number) => +n.toFixed(4);

function offset(from: Location, to: Location) {
  const east = (to.lon - from.lon) * Math.cos(((to.lat + from.lat) * radians) / 2);
  const north = to.lat - from.lat;
  return {
    metres: 6371000 * radians * Math.hypot(east, north),
    bearing: (Math.atan2(east, north) / radians + 360) % 360,
  };
}

const { view, landmarks, route } = data;
const station = route.at(-1)!;
const horizontal = (bearing: number) => (bearing - view.left) / view.sweep;

export const sights = landmarks.map((point) => {
  const { bearing, metres } = offset(station, point);
  return {
    name: point.name,
    km: Math.round(metres / 1000),
    x: round(100 * horizontal(bearing)),
    y: round(100 * point.y),
  };
});

// Look downhill between the lanes. The skyline and the two supports
// share the same projection. The ropes converge toward the valley.
const width = 1600;
const focal = width / (view.sweep * radians);
export const axis = width * horizontal(offset(station, route[0]).bearing);
const distances = [0];
for (let i = 1; i < route.length; i++) {
  distances.push(distances[i - 1] + offset(route[i - 1], route[i]).metres);
}
const length = distances.at(-1)!;

// Illustration parameters, not surveyed dimensions. Allow space for the
// upper platform and keep the two distant ropes distinguishable on phones.
const cableHeights = [12, 30, 20, 9];
const cameraOffset = 40;
const perspective = (t: number) => focal / (cameraOffset + length * (1 - t));
const supports = route.map((point, i) => {
  const fraction = distances[i] / length;
  const depth = perspective(fraction);
  const drop = station.ground + 2 - (point.ground + cableHeights[i]);
  return {
    x: point === station ? axis : width * horizontal(offset(station, point).bearing),
    y: 157 + drop * depth,
    radius: 17 + 7 * depth,
    depth,
    fraction,
  };
});

export const towers = supports.slice(1, -1);
// Enlarge the passenger compartment about its roof mount. Keep the suspension
// and rollers at their original scale so they stay seated on the ropes.
export const cabinBox = { x: -92, y: 130, width: 177, height: 141.6 };
export const tripSeconds = 90;
const scaleRadius = 150;
const sagRatio = 0.018;

// Each span is a quadratic. Both roller banks follow the same curves
// that draw the ropes, including the small change of slope at each tower.
function skyrideTrack(side: -1 | 1) {
  const anchors = supports.map(({ x, y, radius, fraction, depth }) => ({
    x: x + side * radius,
    y,
    radius,
    fraction,
    depth,
  }));
  const spans = anchors.slice(1).map((end, i) => {
    const start = anchors[i];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const sag = Math.hypot(dx, dy) * sagRatio;
    return {
      end,
      slope: (dy - 4 * sag) / dx,
      path: `Q${round(start.x + dx / 2)} ${round(start.y + dy / 2 + 2 * sag)} ${round(end.x)} ${round(end.y)}`,
      at(t: number) {
        const u = (perspective(t) - start.depth) / (end.depth - start.depth);
        const radius = start.radius + u * (end.radius - start.radius);
        const x = start.x + u * dx;
        const y = start.y + u * dy + 4 * sag * u * (1 - u);
        const angle = Math.atan2(dy + 4 * sag * (1 - 2 * u), Math.abs(dx)) / radians;
        return {
          car: `translate(${round(x)}px,${round(y)}px) scale(${(radius / scaleRadius).toFixed(4)})`,
          wheels: `rotate(${round(angle)}deg)`,
        };
      },
    };
  });

  const path = `M${round(anchors[0].x)} ${round(anchors[0].y)}` + spans.map((span) => span.path).join("");
  const pose = (t: number) => spans.find((span) => t <= span.end.fraction)!.at(t);
  // Carry the rope up past the stopped rollers to the top edge of the painting.
  const { end, slope } = spans.at(-1)!;
  const extension = `L${round(end.x - end.y / slope)} 0`;
  return { path, extension, side, pose };
}

export const tracks = [skyrideTrack(1), skyrideTrack(-1)];

// At the upper support the rope gets steeper, and the cabin shrinks more
// slowly. Match the apparent speed of the cabin centre across that bend.
// From the tower, the control point on each side adds four times the sag to the slope.
const [lowerTower, upperTower] = towers;
function tangentAtTower(other: (typeof supports)[number]) {
  const dx = other.radius - upperTower.radius;
  const dy = other.y - upperTower.y;
  const sag = Math.hypot(dx, dy) * sagRatio;
  const centre = cabinBox.y + cabinBox.height / 2;
  return Math.hypot(dx, dy + 4 * sag + (centre * dx) / scaleRadius);
}
const upper = supports.at(-1)!;
const approach = tangentAtTower(upper);
const descent = tangentAtTower(lowerTower);
const crossingProgress = approach / (approach + descent);
const middleDepth = perspective(0.5);

// Ease into each turnaround, then invert the perspective projection to get
// distance along the mapped route. The two cabins share a single clock.
export function travel(t: number): number {
  if (t > 0.5) return 1 - travel(1 - t);
  if (t === 0 || t === 0.5) return t;
  // Keep the cabin near its original depth a quarter of the way into the trip.
  const progress = (2 * t) ** 3.15;
  const depth =
    progress < crossingProgress
      ? upper.depth + ((upperTower.depth - upper.depth) * progress) / crossingProgress
      : upperTower.depth +
        ((middleDepth - upperTower.depth) * (progress - crossingProgress)) / (1 - crossingProgress);
  return (focal / depth - cameraOffset) / length;
}

// Include each support in the generated keyframes. Otherwise the browser
// interpolates across the corner between two spans and cuts inside the rope.
function crossing(fraction: number) {
  let start = 0;
  let end = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (start + end) / 2;
    if (travel(mid) < fraction) start = mid;
    else end = mid;
  }
  return round(100 * end);
}

export function skyrideMotion() {
  const sample = Array.from({ length: 101 }, (_, i) => ({ percent: i, distance: travel(i / 100) }));
  const crossings = towers.map(({ fraction }) => ({ percent: crossing(fraction), distance: fraction }));
  sample.push(...crossings);
  sample.sort((a, b) => a.percent - b.percent);
  return tracks
    .map(({ pose }, lane) => {
      const frames = sample.map(({ percent, distance }) => ({ percent, ...pose(distance) }));
      return (["car", "wheels"] as const)
        .map(
          (part) =>
            `@keyframes skyride-${part}-${lane}{` +
            // The front and rear rollers reach the saddle at different times.
            // Let the bank turn between the frames on either side of it.
            frames
              .filter((f) => part === "car" || crossings.every((c) => Math.abs(c.percent - f.percent) >= 0.5))
              .map((f) => `${f.percent}%{transform:${f[part]}}`)
              .join("") +
            "}"
        )
        .join("");
    })
    .join("");
}
