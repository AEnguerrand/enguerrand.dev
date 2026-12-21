// All geometry and animation CSS are generated at build time. See src/data/README.md.
import data from "../data/skyride.json";

const { view, landmarks, route, gauge, blue } = data;
const [valley, lower, upper, summit] = route;
const radians = Math.PI / 180;
const round = (n: number) => +n.toFixed(5);
const horizontal = (bearing: number) => (1600 * (bearing - view.left)) / view.sweep;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Location = { lat: number; lon: number };

// Local east and north distances on WGS84.
function offset(point: Location, origin: Location = view) {
  const latitude = ((point.lat + origin.lat) * radians) / 2;
  const eccentricitySquared = 0.00669438;
  const k = 1 - eccentricitySquared * Math.sin(latitude) ** 2;
  const unit = (6378137 * radians) / Math.sqrt(k);
  const east = (point.lon - origin.lon) * unit * Math.cos(latitude);
  const north = ((point.lat - origin.lat) * unit * (1 - eccentricitySquared)) / k;
  return {
    metres: Math.hypot(east, north),
    bearing: (Math.atan2(east, north) / radians + 360) % 360,
  };
}

// Apply the same cylindrical panorama to the skyline, the tree crowns,
// both lifts and their towers. Stretch the horizon to keep the city legible.
const focal = 1600 / (view.sweep * radians);

function vertical(metres: number, elevation: number) {
  const pitch = (view.elevation - elevation) / metres + metres / 12742000;
  const stretch = Math.tanh((pitch - view.focus) / view.spread) + Math.tanh(view.focus / view.spread);
  return view.horizon + view.verticalScale * Math.atan(pitch) + view.horizonStretch * stretch;
}

function project(bearing: number, metres: number, elevation: number) {
  return { x: horizontal(bearing), y: vertical(metres, elevation), metres };
}

export const sights = landmarks.map((point) => {
  const { bearing, metres } = offset(point);
  const { x, y } = project(bearing, metres, point.elevation);
  return { name: point.name, km: Math.round(metres / 1000), x: round(x / 16), y: round(y / 6.2) };
});

type Point = { x: number; y: number; scale: number };
type Support = { downhill: number; cable: number };
type Lane = -1 | 1;

// Sample sag between supports. Short sections at the upper saddle preserve its
// rounded change of grade. Each point has a distance along the rope in metres.
function profile(first: Support, spans: { to: Support; sag: number; steps: number; denserAtEnd?: boolean }[]) {
  const points = [{ downhill: first.downhill, cable: first.cable, metres: 0 }];
  let from = first;
  for (const { to, sag, steps, denserAtEnd } of spans) {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = denserAtEnd ? 1 - (1 - t) ** 2 : t;
      const downhill = i === steps ? to.downhill : mix(from.downhill, to.downhill, u);
      const cable = i === steps ? to.cable : mix(from.cable, to.cable, u) - 4 * sag * u * (1 - u);
      const last = points.at(-1)!;
      const metres = last.metres + Math.hypot(downhill - last.downhill, cable - last.cable);
      points.push({ downhill, cable, metres });
    }
    from = to;
  }
  return points;
}

export const cable = profile(valley, [
  { to: lower, sag: 17, steps: 28 },
  { to: { downhill: 94.5, cable: 1084.9 }, sag: 13.5, steps: 84, denserAtEnd: true },
  { to: upper, sag: -0.48, steps: 24 },
  { to: { downhill: 79, cable: 1091.7 }, sag: -0.138, steps: 14 },
  { to: summit, sag: 0.16, steps: 36 },
]);
export const length = cable.at(-1)!.metres;
export const lineBearing = offset(valley, summit).bearing;

// Local survey coordinates. Positive across is to the northwest of the red line.
export function mountainPoint(downhill: number, across: number, elevation: number) {
  const x = downhill - view.downhill;
  const y = across - view.across;
  return project(lineBearing + Math.atan2(y, x) / radians, Math.hypot(x, y), elevation);
}

const sides: Lane[] = [1, -1];
export const towers = [lower, upper].map((support) => ({
  ...support,
  centre: mountainPoint(support.downhill, 0, support.cable),
  lanes: sides.map((side) => mountainPoint(support.downhill, (side * gauge) / 2, support.cable)),
  fraction: cable.find((p) => p.downhill === support.downhill)!.metres / length,
}));

// Project a rigid cabin in the local view of the panorama. The hanger
// supports the roof about four metres below the track rope.
const bodyLength = 168;
const bodyWidth = 78;
const roofOffset = 4;
export const faces = ["back", "end", "side", "roof", "yoke"] as const;
export function cabinFaces(side: Lane, t: number) {
  const distance = t * length;
  const i = Math.max(
    1,
    cable.findIndex((p) => p.metres >= distance)
  );
  const a = cable[i - 1],
    b = cable[i];
  const u = (distance - a.metres) / (b.metres - a.metres);
  const x = mix(a.downhill, b.downhill, u) - view.downhill;
  const y = view.across - (side * gauge) / 2;
  const r = Math.hypot(x, y);
  const roof = mix(a.cable, b.cable, u) - roofOffset;
  // Compare one level metre away from the camera with one metre across
  // the view. This includes the same horizon stretch as the tower and ropes.
  const depth = (vertical(r - 0.5, roof) - vertical(r + 0.5, roof)) / (focal / r);
  const alongX = y / r,
    acrossX = x / r;
  const alongY = -acrossX * depth,
    acrossY = alongX * depth;
  const down = Math.sqrt(1 - depth * depth);
  const ox = -(bodyLength * alongX + bodyWidth * acrossX) / 2;
  const oy = 75 - (bodyLength * alongY + bodyWidth * acrossY) / 2;
  const matrix = (...values: number[]) => `matrix(${values.map((n) => +n.toFixed(4)).join(",")})`;
  return {
    back:
      acrossX >= 0
        ? "scale(0)"
        : matrix(acrossX, acrossY, 0, down, ox + bodyLength * alongX, oy + bodyLength * alongY),
    end: acrossX <= 0 ? "scale(0)" : matrix(acrossX, acrossY, 0, down, ox, oy),
    side: matrix(alongX, alongY, 0, down, ox + bodyWidth * acrossX, oy + bodyWidth * acrossY),
    roof: matrix(alongX, alongY, acrossX, acrossY, ox, oy),
    // Both feet sit on the centre line of the roof, along the car's length.
    yoke: matrix(alongX, alongY, 0, down, 0, 75),
  };
}

// Start just below the upper saddle, with the near car descending.
export const startPhase = 0.119;
export const tripSeconds = 300;
export const cruise = 6;
const ramp = tripSeconds - length / cruise;
const dwell = 12;
export const legSeconds = tripSeconds + dwell;

// Integrate a linear speed ramp, then cruise at a constant speed on the rope.
// Split the pause across the end and start of consecutive legs.
export function travel(t: number): number {
  if (t === 0.5) return 0.5;
  if (t > 0.5) return 1 - travel(1 - t);
  const elapsed = Math.max(t * legSeconds - dwell / 2, 0);
  const seconds = elapsed < ramp ? (elapsed * elapsed) / (2 * ramp) : elapsed - ramp / 2;
  return (seconds * cruise) / length;
}

function crossing(metres: number): number {
  if (metres > length / 2) return 1 - crossing(length - metres);
  const seconds = metres / cruise;
  const elapsed = seconds < ramp / 2 ? Math.sqrt(2 * ramp * seconds) : seconds + ramp / 2;
  return (elapsed + dwell / 2) / legSeconds;
}

// Draw and animate the same polyline. The attachment and the roller bank
// follow the rope. The hanger stays vertical when the grade changes.
function track(points: (Point & { metres: number })[]) {
  function at(distance: number) {
    const u = Math.max(0, Math.min(points.at(-1)!.metres, distance));
    const i = Math.max(
      1,
      points.findIndex((p) => p.metres >= u)
    );
    const a = points[i - 1],
      b = points[i];
    const t = (u - a.metres) / (b.metres - a.metres);
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), scale: mix(a.scale, b.scale, t) };
  }
  function pose(metres: number) {
    const { x, y, scale } = at(metres);
    // From a distance the wheel assembly is almost end-on. Average the
    // tangent over its minimum screen width as it rounds the lower saddle.
    const reach = Math.max(4, 2.1 / scale);
    const a = at(metres - reach);
    const b = at(metres + reach);
    const angle = Math.atan2(a.y - b.y, a.x - b.x) / radians;
    return {
      car: `translate(${round(x)}px,${round(y)}px) scale(${round(scale)})`,
      wheels: `rotate(${round(angle)}deg)`,
    };
  }
  return { path: "M" + points.map(({ x, y }) => `${round(x)} ${round(y)}`).join("L"), pose };
}

export const tracks = sides.map((side) => {
  const points = cable.map((p) => {
    const { x, y, metres } = mountainPoint(p.downhill, (side * gauge) / 2, p.cable);
    // Preserve the painted cabin's aspect ratio, with a minimum size at long range.
    const scale = Math.hypot((10.1 * focal) / (182 * metres), 0.045);
    return { x, y, scale, metres: p.metres };
  });
  const { path, pose } = track(points);
  return { side, path, pose: (t: number) => pose(t * length) };
});

// Blue Grouse has its own line. Use the surveyed ground and the estimated
// cable heights at the mapped towers, with a crossarm perpendicular to the line.
const blueStart = blue.route[0];
const blueBearing = offset(blue.route.at(-1)!, blueStart).bearing;
const supports = blue.route.map((point) => {
  const { metres, bearing } = offset(point);
  const angle = (bearing - blueBearing) * radians;
  return {
    ...point,
    downhill: offset(point, blueStart).metres,
    along: metres * Math.cos(angle),
    across: metres * Math.sin(angle),
  };
});

function bluePoint(along: number, across: number, height: number) {
  const bearing = blueBearing + Math.atan2(across, along) / radians;
  return project(bearing, Math.hypot(along, across), height);
}

// The two station entrances are distinct, even at the far end of the panorama.
const blueBase = supports.at(-1)!;
export const valleyStations = {
  red: mountainPoint(valley.downhill, 0, valley.cable),
  blue: bluePoint(blueBase.along, blueBase.across, blueBase.cable),
};

// Include one support beyond each end of the clearing. The other spans are hidden by forest.
const opening = supports.filter((p) => p.number !== null && p.number >= 6 && p.number <= 11);
export const blueTowers = opening.slice(1, -1).map(({ number, along, across, cable, ground }) => ({
  number,
  top: bluePoint(along, across, cable),
  foot: bluePoint(along, across, ground),
  lanes: sides.map((side) => bluePoint(along, across + (side * blue.gauge) / 2, cable)),
}));

export const blueCable = profile(
  opening[0],
  opening.slice(1).map((to) => ({ to, sag: 2, steps: 12 }))
);
// Extend the ropes past the visible opening. Both ends must be inside dense
// foliage, including the full height of a passing cabin below the rope.
export const openingLeft = blueTowers[0].top.x - 70;
export const openingRight = blueTowers.at(-1)!.lanes[0].x + 1.6;
export const blueFirs = [
  { x: openingLeft + 61, y: 361, scaleX: -0.95, scaleY: 1.87 },
  { x: openingRight - 34.5, y: 461, scaleX: 0.48, scaleY: 0.88 },
];

// Send the gust across both fir layers at 145 painting units per second.
// Start mid-cycle so it reaches the tower just after the page opens.
export const breezeDelay = (x: number) => (x / 145 - 17.8).toFixed(2) + "s";

// Five moving cabins per lane span the opening. Estimate their spacing
// from the published 1,000 seats/hour at eight seats per cabin.
export const blueSpeed = 5;
export const interval = (3600 * 8) / 1000;
export const blueCount = 5;
export const blueSeconds = blueCount * interval;
const blueLength = blueSeconds * blueSpeed;
export const blueLead = (blueCable.at(-1)!.metres - blueLength) / 2;
export const blueTracks = sides.map((side) => {
  const points = blueCable.map((point) => {
    const i = Math.max(
      1,
      opening.findIndex((p) => p.downhill >= point.downhill)
    );
    const a = opening[i - 1],
      b = opening[i];
    const u = (point.downhill - a.downhill) / (b.downhill - a.downhill);
    const along = mix(a.along, b.along, u),
      across = mix(a.across, b.across, u);
    const { x, y, metres } = bluePoint(along, across + (side * blue.gauge) / 2, point.cable);
    return { x, y, metres: point.metres, scale: (3 * focal) / (24 * metres) };
  });
  const { path, pose } = track(points);
  return { side, path, pose: (t: number) => pose(blueLead + t * blueLength).car };
});

function keys(name: string, times: number[], transform: (t: number) => string) {
  // Two keys suffice for intervals with a stationary car or hidden face.
  const values = times.map(transform);
  const frames = times.map((t, i) => {
    if (values[i - 1] === values[i] && values[i + 1] === values[i]) return "";
    return `${round(t * 100)}%{transform:${values[i]}}`;
  });
  return `@keyframes ${name}{${frames.join("")}}`;
}

export function skyrideMotion() {
  const times = new Set([0, startPhase, 1 - startPhase, 1]);
  for (const point of cable) times.add(crossing(point.metres));
  // The ramps are nonlinear in time, even at a straight part of the line.
  for (let i = 1; i <= 32; i++) {
    const t = (dwell / 2 + (i * ramp) / 32) / legSeconds;
    times.add(t);
    times.add(1 - t);
  }
  const frames = [...times].sort((a, b) => a - b);
  // The wheels turn slowly near the top. The shorter projected span
  // around the lower saddle needs more frequent rotation changes.
  const turns = new Set(frames.filter((_, i) => i % 2 === 0));
  for (const t of [startPhase, 1 - startPhase, 1, crossing(0), crossing(length)]) turns.add(t);
  for (const tower of towers) turns.add(crossing(tower.fraction * length));
  for (let m = -60; m <= 60; m += 6) turns.add(crossing(towers[0].fraction * length + m));
  const wheelTimes = [...turns].sort((a, b) => a - b);
  const blueFrames = [
    0,
    ...blueCable.map((p) => (p.metres - blueLead) / blueLength).filter((t) => t > 0 && t < 1),
    1,
  ];
  // The apparent angle changes fastest alongside the cabin. The distant
  // end view needs only a few intermediate poses.
  const angles = new Set([0, startPhase, 1 - startPhase, 1]);
  // At broadside, swap the visible end exactly when its projected width vanishes.
  const i = cable.findIndex((p) => p.downhill <= view.downhill);
  const a = cable[i - 1],
    b = cable[i];
  const broadside = mix(a.metres, b.metres, (view.downhill - a.downhill) / (b.downhill - a.downhill));
  angles.add(crossing(broadside - 0.01));
  angles.add(crossing(broadside + 0.01));
  for (let m = 0; m < length; ) {
    angles.add(crossing(length - m));
    // The browser interpolates each face separately. Use closer samples
    // near the camera so the roof, side and hanger stay joined.
    const near = Math.abs(length - m - broadside) < view.across;
    m += Math.max(near ? 1 : 2, (m - 40) * 0.095);
  }
  const panelTimes = [...angles].sort((a, b) => a - b);
  const panels = tracks.map(({ side }, i) =>
    faces.map((face) => keys(`tram-${face}-${i}`, panelTimes, (t) => cabinFaces(side, travel(t))[face])).join("")
  );
  const redCSS = tracks.flatMap(({ pose }, i) => [
    keys(`skyride-car-${i}`, frames, (t) => pose(travel(t)).car),
    keys(`skyride-wheels-${i}`, wheelTimes, (t) => pose(travel(t)).wheels),
  ]);
  const blueCSS = blueTracks.map(({ pose }, i) => keys(`blue-grouse-${i}`, blueFrames, pose));
  return [...redCSS, ...blueCSS, ...panels].join("");
}
