import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import sharp from "sharp";
import ts from "typescript";

// Use the same build-time TypeScript as Astro, including its local JSON import.
const source = new URL("../src/lib/skyride.ts", import.meta.url);
const { outputText } = ts.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
});
const model = {};
new Function("exports", "require", outputText)(model, createRequire(source));

const data = createRequire(source)("../data/skyride.json");
const numbers = (s) => s.match(/-?[\d.]+/g).map(Number);
const css = model.skyrideMotion();
const close = (a, b, tolerance = 0.001) => assert.ok(Math.abs(a - b) < tolerance, `Expected ${a} near ${b}`);

function frames(name) {
  const keys = css.split(`@keyframes ${name}{`)[1].split("}}")[0].split("}").map(numbers);
  assert.equal(keys[0][0], 0);
  assert.equal(keys.at(-1)[0], 100);
  for (let i = 1; i < keys.length; i++) assert.ok(keys[i][0] > keys[i - 1][0], name);
  return keys;
}

function interpolate(rows, t) {
  const i = Math.max(
    1,
    rows.findIndex((row) => row[0] >= t)
  );
  const a = rows[i - 1],
    b = rows[i];
  const u = (t - a[0]) / (b[0] - a[0]);
  return b.slice(1).map((v, k) => a[k + 1] + (v - a[k + 1]) * u);
}

test("The same north-side camera locates the skyline, park, bridge and both lifts", () => {
  const { view } = data;
  assert.deepEqual([view.downhill, view.across, view.elevation], [58, 34, 1096]);
  close(view.lat, 49.3796392, 1e-6);
  close(view.lon, -123.0843812, 1e-6);
  close(model.lineBearing, 234.24, 0.01);
  // Independent WGS84 bearings and surveyed map pixels in the 1600 × 620 scene.
  const landmarks = [
    ["Downtown Vancouver", 11, 195.434, 1127, 254],
    ["Stanley Park", 10, 206.521, 1250, 278],
    ["Lions Gate Bridge", 8, 208.904, 1276, 298],
  ];
  assert.equal(model.sights.length, landmarks.length);
  for (const [i, { name, km, x, y }] of model.sights.entries()) {
    const [label, distance, bearing, u, v] = landmarks[i];
    assert.deepEqual([name, km], [label, distance]);
    close(view.left + (x * view.sweep) / 100, bearing, 0.04);
    close(16 * x, u, 1);
    close(6.2 * y, v, 1);
  }
  const [low, high] = model.towers;
  close(high.centre.x, 973.79, 0.02);
  close(low.centre.x, 1524.25, 0.02);
  assert.ok(high.centre.x < model.sights[0].x * 16 && low.centre.x > model.sights[2].x * 16);
});

test("Both red ropes enter the Main Plaza dock beside the blue terminal", () => {
  const { red, blue } = model.valleyStations;
  close(red.metres, 1328.7, 0.1);
  close(blue.metres, 1348.3, 0.1);
  close(red.x, 1541.9, 0.1);
  close(blue.x, 1561.7, 0.1);
  close(blue.y, 513.2, 0.1);
  for (const track of model.tracks) {
    const [x, y] = numbers(track.path.split("L")[0]);
    const [cx, cy, scale] = numbers(track.pose(0).car);
    close(cx, x);
    close(cy, y);
    // Half the dock opening is 5.6 units. Each cabin is 78 units wide before scaling.
    assert.ok(Math.abs(x - red.x) + 39 * scale < 5.6);
    close(y, red.y, 0.05);
  }
});

test("The rope follows measured grades and the lower tower's downhill lean", () => {
  const samples = [
    [68, 1093.56],
    [84, 1090.5],
    [94.5, 1084.8],
    [306, 945.5],
    [509, 824.0],
    [582, 783.4],
    [695.5, 722.5],
    [892, 589.3],
    [1069, 480.0],
    [1234, 385.9],
  ];
  const profile = model.cable.map((p) => [p.downhill, p.cable]).reverse();
  for (const [s, z] of samples) close(interpolate(profile, s)[0], z, 1.5);
  const [lower, upper] = model.towers;
  close(lower.downhill - 681.7, 13.8);
  close(upper.downhill, 84);
  close(model.length, 1607.13, 0.01);
  assert.equal(data.gauge, 9.6);
  for (const [i, point] of model.cable.entries()) {
    if (i === 0) continue;
    const last = model.cable[i - 1];
    close(point.metres - last.metres, Math.hypot(point.downhill - last.downhill, point.cable - last.cable), 1e-8);
    for (const [lane, { side }] of model.tracks.entries()) {
      const expected = model.mountainPoint(point.downhill, 4.8 * side, point.cable);
      const [x, y] = numbers(model.tracks[lane].pose(point.metres / model.length).car);
      close(x, expected.x);
      close(y, expected.y);
    }
  }
});

test("Both red ropes run from the valley over both saddles to the upper station", () => {
  assert.deepEqual(
    model.tracks.map((t) => t.side),
    [1, -1]
  );
  assert.equal(model.towers.length, 2);
  for (const [lane, { path, pose }] of model.tracks.entries()) {
    const line = path.split("L").map(numbers);
    assert.equal(line.length, model.cable.length);
    assert.deepEqual(numbers(pose(0).car).slice(0, 2), line[0]);
    assert.deepEqual(numbers(pose(1).car).slice(0, 2), line.at(-1));
    for (const tower of model.towers) {
      const [x, y] = numbers(pose(tower.fraction).car);
      close(x, tower.lanes[lane].x);
      close(y, tower.lanes[lane].y);
      assert.ok(line.some(([u, v]) => u === x && v === y));
      assert.ok(frames(`skyride-car-${lane}`).some(([, u, v]) => u === x && v === y));
    }
    // The new side view crosses the left edge on the approach to the summit.
    assert.ok(line.at(-1)[0] < 0 && line[0][0] < 1600);
    assert.ok(line.slice(1).every(([x], i) => x < line[i][0]));
    line.reverse();
    for (let i = 0; i <= 400; i++) {
      const { car, wheels } = pose(i / 400);
      const [x, y, scale] = numbers(car);
      close(y, interpolate(line, x)[0], 0.001);
      assert.ok(scale > 0 && Number.isFinite(numbers(wheels)[0]));
    }
  }
});

test("Red trams travel five minutes, meet halfway and dwell at the terminals", () => {
  assert.equal(model.tripSeconds, 300);
  assert.equal(model.legSeconds, 312);
  assert.equal(model.cruise, 6);
  assert.equal(model.travel(0), 0);
  assert.equal(model.travel(0.5), 0.5);
  assert.equal(model.travel(1), 1);
  let prev = 0;
  for (let i = 1; i <= 3120; i++) {
    const t = i / 3120;
    const s = model.travel(t);
    close(s + model.travel(1 - t), 1, 1e-12);
    const speed = (s - prev) * 10 * model.length;
    if (i <= 60 || i > 3060) close(speed, 0);
    else assert.ok(speed > 0 && speed <= 6.00001);
    if (i >= 390 && i <= 2730) close(speed, 6);
    prev = s;
  }
});

test("Cabin, roller and face transforms start at the static pose", () => {
  assert.doesNotMatch(css, /NaN|Infinity|undefined/);
  for (const [lane, track] of model.tracks.entries()) {
    const phase = lane ? model.startPhase : 1 - model.startPhase;
    const t = model.travel(phase);
    const pose = track.pose(t);
    for (const [part, transform] of Object.entries(pose)) {
      const keys = frames(`skyride-${part}-${lane}`);
      assert.deepEqual(keys.find((k) => Math.abs(k[0] - phase * 100) < 1e-6).slice(1), numbers(transform));
    }
    for (const [face, transform] of Object.entries(model.cabinFaces(track.side, t))) {
      const keys = frames(`tram-${face}-${lane}`);
      if (transform === "scale(0)") assert.deepEqual(keys[0].slice(1), [0]);
      else assert.deepEqual(keys.find((k) => Math.abs(k[0] - phase * 100) < 1e-6).slice(1), numbers(transform));
    }
  }
});

test("The roof, end and side of each car meet as the viewing angle changes", () => {
  for (const { side: lane } of model.tracks) {
    for (let i = 0; i <= 1000; i++) {
      const { side, roof, end, back } = model.cabinFaces(lane, i / 1000);
      const [a, b, c, d, x, y] = numbers(roof);
      const [u, v, , height, sx, sy] = numbers(side);
      const front = end !== "scale(0)";
      assert.notEqual(front, back !== "scale(0)");
      const [r, s, , h, ex, ey] = numbers(front ? end : back);
      close(a, u);
      close(b, v);
      close(c, r);
      close(d, s);
      close(h, height);
      close(sx, x + 78 * c, 0.01);
      close(sy, y + 78 * d, 0.01);
      close(ex, front ? x : x + 168 * a, 0.01);
      close(ey, front ? y : y + 168 * b, 0.01);
      close(Math.hypot(a, c), 1);
    }
    const nearby = numbers(model.cabinFaces(lane, model.travel(1 - model.startPhase)).side);
    const distant = numbers(model.cabinFaces(lane, 0.5).side);
    assert.ok(nearby[0] > 0.65 && distant[0] < 0.07);
  }
});

test("Red cabin edges follow level lines in the panorama and both hanger feet land on the roof", () => {
  for (const { side } of model.tracks) {
    const lane = (side * data.gauge) / 2;
    for (const { downhill, cable, metres } of model.cable) {
      const { roof, yoke } = model.cabinFaces(side, metres / model.length);
      const [a, b, c, d, x, y] = numbers(roof);
      const [u, v, , , ox, oy] = numbers(yoke);
      // Project short horizontal lines along and across the track at roof height.
      for (const [du, dv, angle] of [[0.01, 0, Math.atan2(b, a)], [0, 0.01, Math.atan2(d, c)]]) {
        const p = model.mountainPoint(downhill - du, lane - dv, cable - 4);
        const q = model.mountainPoint(downhill + du, lane + dv, cable - 4);
        close(angle, Math.atan2(q.y - p.y, q.x - p.x));
      }
      for (const foot of [-40, 40]) {
        close(ox + foot * u, x + (84 + foot) * a + 39 * c, 0.01);
        close(oy + foot * v, y + (84 + foot) * b + 39 * d, 0.01);
      }
    }
  }
});

test("The browser's linear keyframes track both cables throughout a round trip", () => {
  const red = model.tracks.map((track, lane) => {
    const keys = frames(`skyride-car-${lane}`);
    const rope = track.path.split("L").map(numbers).reverse();
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1],
        b = keys[i],
        x = (a[1] + b[1]) / 2;
      close((a[2] + b[2]) / 2, interpolate(rope, x)[0], 0.001);
    }
    return keys;
  });
  // Cover both directions at 60 fps. One car can pass above the viewer
  // and leave the frame. The counterweight car stays on the far span.
  const n = 2 * model.legSeconds * 60;
  for (let i = 0; i <= n; i++) {
    const time = 1 - Math.abs((2 * i) / n - 1);
    let inside = 0;
    for (const [lane, keys] of red.entries()) {
      const t = lane ? time : 1 - time;
      const [x, y, scale] = interpolate(keys, t * 100);
      const [u, v, k] = numbers(model.tracks[lane].pose(model.travel(t)).car);
      assert.ok(Math.hypot(u - x, v - y) < 0.15);
      close(scale, k, 0.001);
      // Half the diagonal of the 168 × 78 roof, plus trim and sway.
      if (x - 96 * scale > 2 && x + 96 * scale < 1598 && y - 29 * scale > 0 && y + 200 * scale < 620) inside++;
    }
    assert.ok(inside >= 1);
  }
});

test("The trams ease at each stop and roll smoothly over both saddles", () => {
  for (const [lane] of model.tracks.entries()) {
    const keys = frames(`skyride-car-${lane}`);
    const speeds = keys.slice(1).map(([t, x, y, scale], i) => {
      const [time, u, v, k] = keys[i];
      const seconds = ((t - time) * model.legSeconds) / 100;
      const speed = Math.hypot(x - u, y - v + 108 * (scale - k)) / seconds;
      // The near side pass is about 30 m from the camera. Keep its
      // projected speed below two viewBox units per 60 Hz frame.
      assert.ok(speed < (x > 1330 ? 24 : 110));
      return speed;
    });
    assert.equal(speeds[0], 0);
    assert.equal(speeds.at(-1), 0);
    for (const tower of model.towers) {
      const i = keys.findIndex(([, x]) => Math.abs(x - tower.lanes[lane].x) < 0.001);
      assert.ok(Math.abs(speeds[i - 1] - speeds[i]) < 1);
    }
    const wheels = frames(`skyride-wheels-${lane}`);
    for (const [i, [t, angle]] of wheels.slice(1).entries()) {
      const [prev, start] = wheels[i];
      assert.ok((Math.abs(angle - start) * 100) / ((t - prev) * model.legSeconds) < 24);
    }
  }
});

test("Blue Grouse crosses below the Red Skyride between towers 5 and 4, beyond the clearing", () => {
  const [valley, , , summit] = data.route;
  // For these short straight segments the sign gives the side of the line.
  const side = (a, b, p) => (b.lon - a.lon) * (p.lat - a.lat) - (b.lat - a.lat) * (p.lon - a.lon);
  const offsets = data.blue.route.map((p) => side(summit, valley, p));
  const i = offsets.findIndex((d) => d < 0);
  assert.ok(offsets.slice(0, i).every((d) => d > 0) && offsets.slice(i).every((d) => d < 0));
  assert.ok(side(summit, valley, data.view) < 0);
  const [a, b] = data.blue.route.slice(i - 1, i + 1);
  assert.deepEqual([a.number, b.number], [5, 4]);
  const start = side(a, b, summit);
  const downhill = (valley.downhill * start) / (start - side(a, b, valley));
  close(downhill, 966, 1);
  const u = offsets[i - 1] / (offsets[i - 1] - offsets[i]);
  const blueChord = a.cable + u * (b.cable - a.cable);
  const profile = model.cable.map((p) => [p.downhill, p.cable]).reverse();
  assert.ok(blueChord < interpolate(profile, downhill)[0]);
});

test("Blue Grouse uses the four mapped sight lines into the forest clearing", () => {
  assert.equal(data.blue.route.length, 17);
  assert.deepEqual(
    model.blueTowers.map((t) => t.number),
    [10, 9, 8, 7]
  );
  for (const [i, tower] of model.blueTowers.entries()) {
    close(tower.top.metres, [234.3, 400.4, 557.7, 625.9][i], 0.1);
    close(data.view.left + (tower.top.x * data.view.sweep) / 1600, [209.937, 222.646, 227.434, 228.746][i], 0.01);
    assert.ok(tower.foot.y > tower.top.y && tower.top.y > 490 && tower.foot.y < 550);
    for (const [lane, track] of model.blueTracks.entries()) {
      const { x, y } = tower.lanes[lane];
      assert.ok(
        track.path
          .split("L")
          .map(numbers)
          .some(([u, v]) => Math.hypot(x - u, y - v) < 0.001)
      );
    }
  }
});

test("Both Blue Grouse ropes and the passing cabins end behind opaque fir branches", async () => {
  const image = new URL("../src/assets/summer/grouse-firs.webp", import.meta.url);
  const { data: alpha, info } = await sharp(readFileSync(image)).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  // Sample across each cut, from the top of the rope to below the cabin.
  for (const { path } of model.blueTracks) {
    const points = path.split("L").map(numbers);
    for (const [edge, trees, margin, height] of [
      [model.openingLeft, model.blueFirs[0], 12, 18],
      [model.openingRight, model.blueFirs[1], 3, 6],
    ]) {
      for (let x = edge - margin; x <= edge + margin; x += 0.25) {
        const [rope] = interpolate(points, x);
        for (let y = rope - 1; y <= rope + height; y += 0.25) {
          const u = (x - trees.x) / (300 * trees.scaleX);
          const v = (y - trees.y) / (100 * trees.scaleY);
          // Stay inside the unfaded area of the 300 × 100 fir-stand mask.
          assert.ok(u >= 0.12 && u <= 0.88 && v >= 0 && v <= 0.82);
          assert.ok(v >= 0.63, "The cut must stay below the moving crowns");
          const pixel = Math.floor(v * info.height) * info.width + Math.floor(u * info.width);
          assert.ok(alpha[pixel] >= 240, `Exposed lift edge at ${x}, ${y}`);
        }
      }
    }
  }
});

test("Blue cabins run at 5 m/s, 144 m apart, and return outside the opening", () => {
  assert.equal(model.blueSpeed, 5);
  assert.equal(model.interval * model.blueSpeed, 144);
  assert.equal(model.blueCount * model.interval, model.blueSeconds);
  assert.equal(model.blueTracks.length, 2);
  assert.ok(model.blueLead > 0);
  for (const [lane, track] of model.blueTracks.entries()) {
    const keys = frames(`blue-grouse-${lane}`);
    const rope = track.path.split("L").map(numbers);
    assert.equal(rope.length, model.blueCable.length);
    for (const [i, { metres }] of model.blueCable.entries()) {
      const seconds = (metres - model.blueLead) / 5;
      if (seconds < 0 || seconds > model.blueSeconds) continue;
      const [x, y] = interpolate(keys, (100 * seconds) / model.blueSeconds);
      close(x, rope[i][0]);
      close(y, rope[i][1]);
    }
    const [, start, , a] = keys[0],
      [, end, , b] = keys.at(-1);
    assert.ok(start + 14 * a < model.openingLeft && end - 14 * b > model.openingRight);
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000,
        [x, y] = interpolate(keys, t * 100);
      close(y, interpolate(rope, x)[0]);
      const [u, v] = numbers(track.pose(t));
      close(x, u);
      close(y, v);
    }
  }
});
