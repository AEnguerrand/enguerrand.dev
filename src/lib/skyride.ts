// The source coordinates and the artistic projection are documented in src/data/README.md.
import data from "../data/skyride.json";

type Location = { lat: number; lon: number };
const radians = Math.PI / 180;
const round = (n: number) => +n.toFixed(2);

function offset(from: Location, to: Location) {
  const east = (to.lon - from.lon) * Math.cos(((to.lat + from.lat) * radians) / 2);
  const north = to.lat - from.lat;
  return {
    metres: 6371000 * radians * Math.hypot(east, north),
    bearing: (Math.atan2(east, north) / radians + 360) % 360,
  };
}

const { view, landmarks, route } = data;
export const sights = landmarks.map((point) => {
  const { bearing, metres } = offset(view, point);
  return {
    name: point.name,
    km: Math.round(metres / 1000),
    x: round((100 * (bearing - view.left)) / view.sweep),
    y: round(100 * point.y),
  };
});

// Use ground distance along the mapped line for the timing of both cars.
// The foreground is enlarged and turned towards the viewer to show the side of the tram.
const distances = [0];
for (let i = 1; i < route.length; i++) {
  distances.push(distances[i - 1] + offset(route[i - 1], route[i]).metres);
}
const perspective = (t: number) => t / (1 + 1.45 * (1 - t));
const rise = route.at(-1)!.ground - route[0].ground;
const supports = route.map((point, i) => {
  const fraction = distances[i] / distances.at(-1)!;
  const depth = perspective(fraction);
  const height = perspective((point.ground - route[0].ground) / rise);
  return { fraction, x: 945 + 855 * depth, y: 506 - 633 * height, depth };
});

export const towers = supports.slice(1, -1).map(({ x, y, depth }) => ({
  x: round(x),
  y: round(y),
  scale: round(0.42 + 1.32 * depth),
}));

// A quadratic per span. Both the visible wires and the rollers use this same curve.
function skyrideTrack(side: -1 | 1) {
  const anchors = supports.map(({ x, y, depth, fraction }) => ({
    x: x + side * (14 + 44 * depth),
    y: y + side * (5 + 19 * depth),
    fraction,
    depth,
  }));
  const spans = anchors.slice(1).map((end, i) => {
    const start = anchors[i];
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const sag = dx * 0.064;
    return {
      end,
      path: `Q${round(start.x + dx / 2)} ${round(start.y + dy / 2 + 2 * sag)} ${round(end.x)} ${round(end.y)}`,
      at(t: number) {
        const u = (perspective(t) - start.depth) / (end.depth - start.depth);
        return {
          x: start.x + u * dx,
          y: start.y + u * dy + 4 * sag * u * (1 - u),
          angle: Math.atan2(dy + 4 * sag * (1 - 2 * u), dx) / radians,
        };
      },
    };
  });
  const path = `M${anchors[0].x} ${anchors[0].y}` + spans.map((span) => span.path).join("");
  const pose = (t: number) => {
    const { x, y, angle } = spans.find((span) => t <= span.end.fraction)!.at(t);
    const scale = (0.225 + perspective(t) * 0.95) * (side === 1 ? 1 : 0.91);
    return {
      car: `translate(${round(x)}px,${round(y)}px) scale(${scale.toFixed(3)})`,
      wheels: `rotate(${round(angle)}deg)`,
    };
  };
  return { path, pose };
}

export const tracks = [skyrideTrack(-1), skyrideTrack(1)];

// Both cabins slow for the stations and reverse together. No per-frame script.
export function skyrideMotion() {
  return tracks
    .map(({ pose }, lane) => {
      const frames = Array.from({ length: 61 }, (_, i) => {
        const t = i / 60;
        const travel = t < 0.1 ? (t * t) / 0.18 : t > 0.9 ? 1 - (1 - t) ** 2 / 0.18 : (t - 0.05) / 0.9;
        return { percent: round(t * 100), ...pose(travel) };
      });
      return (["car", "wheels"] as const)
        .map(
          (part) =>
            `@keyframes skyride-${part}-${lane}{` +
            frames.map((f) => `${f.percent}%{transform:${f[part]}}`).join("") +
            "}"
        )
        .join("");
    })
    .join("");
}
