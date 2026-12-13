// Source coordinates, LiDAR profile and illustration limits are in src/data/README.md.
import data from "../data/skyride.json";

const { view, landmarks, route, gauge } = data;
const radians = Math.PI / 180;
const round = (n: number) => +n.toFixed(5);
const horizontal = (bearing: number) => (bearing - view.left) / view.sweep;

// Local east and north distances on WGS84. All points are within 11 km.
function offset(point: { lat: number; lon: number }) {
  const latitude = ((point.lat + view.lat) * radians) / 2;
  const eccentricitySquared = 0.00669438;
  const k = 1 - eccentricitySquared * Math.sin(latitude) ** 2;
  const unit = (6378137 * radians) / Math.sqrt(k);
  const east = (point.lon - view.lon) * unit * Math.cos(latitude);
  const north = ((point.lat - view.lat) * unit * (1 - eccentricitySquared)) / k;
  return {
    metres: Math.hypot(east, north),
    bearing: (Math.atan2(east, north) / radians + 360) % 360,
  };
}

export const sights = landmarks.map((point) => {
  const { bearing, metres } = offset(point);
  return {
    name: point.name,
    km: Math.round(metres / 1000),
    x: round(100 * horizontal(bearing)),
    y: round(100 * point.y),
  };
});

const [valley, lower, upper, summit] = route;
const width = 1600;
// The right rope leaves the top of the picture beyond the normal crop.
export const drawingWidth = 1920;
const focal = width / (view.sweep * radians);
export const axis = width * horizontal(offset(valley).bearing);
export const cabinBox = { x: -92, y: 130, width: 177, height: 141.6 };
export const tripSeconds = 90;
const scaleRadius = 150;
// The tree line in front of the lower saddle hides the far span.
export const ridge = 503;

function project({ downhill, cable }: { downhill: number; cable: number }) {
  const depth = downhill - view.downhill;
  return {
    radius: (focal * gauge) / (2 * depth),
    y: view.horizon + focal * Math.atan2(view.elevation - cable, depth),
  };
}

// Trace the rounded upper saddle between the shallow approach and the
// steep descent. Sag is measured vertically from each section's chord.
const exit = { downhill: 94.5, cable: 1084.9 };
const entry = { downhill: 79, cable: 1091.7 };
// The terminal is behind the viewer. Fit the arrival into the part of
// the first span that keeps the entire cabin inside the painting.
const nearest = view.downhill + 24;
const sections = [
  { from: valley, to: lower, sag: 17, samples: 12 },
  { from: lower, to: exit, sag: 13.5, samples: 24 },
  { from: exit, to: upper, sag: -0.44, samples: 5 },
  { from: upper, to: entry, sag: -0.12, samples: 4 },
  { from: entry, to: summit, sag: 0.16, samples: 10 },
];

const centre = (cabinBox.y + cabinBox.height / 2) / scaleRadius;
const start = { ...project(valley), metres: 0, screen: 0 };
let last = start;
const curves = sections.flatMap(({ from, to, sag, samples }) => {
  const run = from.downhill - to.downhill;
  const rise = to.cable - from.cable;
  const visible = to === summit ? (from.downhill - nearest) / run : 1;
  const cableAt = (t: number) => from.cable + rise * t - 4 * sag * t * (1 - t);
  return Array.from({ length: samples }, (_, i) => {
    const a = last;
    const t = (i + 1) / samples;
    const b = project({ downhill: from.downhill - run * t * visible, cable: cableAt(t * visible) });
    // Fit each quadratic at its projected midpoint, not halfway along the ground.
    const radius = (a.radius + b.radius) / 2;
    const downhill = view.downhill + (focal * gauge) / (2 * radius);
    const middle = project({ downhill, cable: cableAt((from.downhill - downhill) / run) });
    const control = 2 * middle.y - (a.y + b.y) / 2;
    const metres = Math.hypot(run / samples, cableAt(t) - cableAt(i / samples));
    const dr = b.radius - a.radius;
    // Retain some weight for distance where the projected paths overlap.
    const screen = Math.hypot(dr, b.y - a.y + centre * dr, 0.06 * metres);
    last = { ...b, metres: a.metres + metres, screen: a.screen + screen };
    return { a, b: last, control, radius, end: i + 1 === samples ? to : null };
  });
});

const length = last.metres;
export const towers = [lower, upper].map((tower) => {
  const anchor = project(tower);
  const { b } = curves.find(({ end }) => end === tower)!;
  return {
    ...anchor,
    x: axis,
    foot: project({ ...tower, cable: tower.ground }).y,
    fraction: b.metres / length,
  };
});
const at = (metres: number) => curves.find(({ b }) => metres <= b.metres) ?? curves.at(-1)!;

// The same curves draw the cables and guide the rotating roller banks.
function skyrideTrack(side: -1 | 1) {
  const x = (radius: number) => round(axis + side * radius);
  const path =
    `M${x(start.radius)} ${round(start.y)}` +
    curves
      .map(({ b, control, radius }) => `Q${x(radius)} ${round(control)} ${x(b.radius)} ${round(b.y)}`)
      .join("");
  const { a, b, control } = curves.at(-1)!;
  const slope = (2 * (b.y - control)) / (b.radius - a.radius);
  const extension = `L${x(b.radius - b.y / slope)} 0`;

  function pose(t: number) {
    const { a, b, control } = at(t * length);
    const u = (t * length - a.metres) / (b.metres - a.metres);
    const radius = a.radius + (b.radius - a.radius) * u;
    const y = (1 - u) ** 2 * a.y + 2 * u * (1 - u) * control + u ** 2 * b.y;
    const dy = 2 * ((1 - u) * (control - a.y) + u * (b.y - control));
    // Hold the last visible tilt under the forest canopy.
    const angle = y >= ridge ? -76 : Math.atan2(dy, b.radius - a.radius) / radians;
    return {
      car: `translate(${x(radius)}px,${round(y)}px) scale(${(radius / scaleRadius).toFixed(5)})`,
      wheels: `rotate(${round(angle)}deg)`,
    };
  }
  return { path, extension, side, pose };
}

export const tracks = [skyrideTrack(1), skyrideTrack(-1)];

// Use apparent distance for the visible cabin so it eases into the terminal
// and keeps a steady speed over the saddle. The other travels the same number
// of metres on the other side of the midpoint, mostly behind the ridge.
const ease = 2.8;
function screenAt(metres: number) {
  const { a, b } = at(metres);
  return a.screen + ((b.screen - a.screen) * (metres - a.metres)) / (b.metres - a.metres);
}
const halfScreen = last.screen - screenAt(length / 2);

export function travel(t: number): number {
  if (t > 0.5) return 1 - travel(1 - t);
  if (t === 0 || t === 0.5) return t;
  const screen = last.screen - halfScreen * (2 * t) ** ease;
  const { a, b } = curves.find(({ b }) => screen <= b.screen)!;
  const u = (screen - a.screen) / (b.screen - a.screen);
  return 1 - (a.metres + u * (b.metres - a.metres)) / length;
}

// Invert travel to put keyframes at the actual saddles and curve boundaries.
function crossing(fraction: number): number {
  if (fraction < 0.5) return 100 - crossing(1 - fraction);
  return 100 - 50 * ((last.screen - screenAt(fraction * length)) / halfScreen) ** (1 / ease);
}

export function skyrideMotion() {
  const sample = Array.from({ length: 101 }, (_, i) => ({ percent: i, distance: travel(i / 100) }));
  const frames = [...sample];
  for (const { a, b, control } of curves) {
    // A CSS segment is straight. Subdivide until the maximum deviation at
    // the midpoint of the quadratic stays below a tenth of a viewBox unit.
    const error = Math.abs(a.y + b.y - 2 * control) / 4;
    const steps = Math.max(1, Math.ceil(Math.sqrt(error / 0.1)));
    for (let i = 1; i <= steps; i++) {
      const distance = (a.metres + ((b.metres - a.metres) * i) / steps) / length;
      if (distance < 1) frames.push({ percent: round(crossing(distance)), distance });
    }
  }
  frames.sort((a, b) => a.percent - b.percent);
  // The front and rear rollers reach the saddle at different times.
  const turn = crossing(towers[1].fraction);
  const wheels = sample.filter(({ percent }) => Math.abs(percent - turn) > 1.5);
  return tracks
    .map(({ pose }, lane) =>
      (["car", "wheels"] as const)
        .map(
          (part) =>
            `@keyframes skyride-${part}-${lane}{` +
            (part === "car" ? frames : wheels)
              .map(({ percent, distance }) => `${percent}%{transform:${pose(distance)[part]}}`)
              .join("") +
            "}"
        )
        .join("")
    )
    .join("");
}
