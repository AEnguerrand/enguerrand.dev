import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

// Use the same build-time TypeScript as Astro, including its local JSON import.
const source = new URL("../src/lib/skyride.ts", import.meta.url);
const { outputText } = ts.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
});
const model = {};
new Function("exports", "require", outputText)(model, createRequire(source));

test("The view guide follows the Vancouver skyline from Grouse Mountain", () => {
  assert.deepEqual(
    model.sights.map((p) => [p.name, p.km]),
    [
      ["Downtown Vancouver", 11],
      ["Stanley Park", 10],
      ["Lions Gate Bridge", 8],
    ]
  );
  const [city, park, bridge] = model.sights;
  assert.ok(city.x > 55 && city.x < 62);
  assert.ok(city.x < park.x && park.x < bridge.x && bridge.x < 72);
  assert.ok(city.y < park.y && park.y < bridge.y);
});

const numbers = (s) => s.match(/-?[\d.]+/g).map(Number);

test("Both cabins run on the drawn cables, from one station over two supports to the other", () => {
  assert.equal(model.tracks.length, 2);
  assert.equal(model.towers.length, 2);
  for (const { path, pose, side } of model.tracks) {
    const [first, ...curves] = path.split("Q").map(numbers);
    assert.equal(curves.length, 3);
    let previous = -Infinity;
    let previousScale = 0;
    for (let frame = 0; frame <= 200; frame++) {
      const { car, wheels } = pose(frame / 200);
      const [x, y, scale] = numbers(car);
      const separation = side * (x - model.axis);
      assert.ok(separation > previous && separation > 0, "Each rope must recede toward the downhill bearing");
      assert.ok(scale >= previousScale && scale > 0 && Number.isFinite(numbers(wheels)[0]));
      previous = separation;
      previousScale = scale;
      if (frame === 0) assert.deepEqual([x, y], first);
      if (frame === 200) assert.deepEqual([x, y], curves.at(-1).slice(-2));
      // Recover the quadratic Bézier independently from the SVG control points.
      const i = curves.findIndex((curve) => side * (x - curve[2]) <= 0);
      const [x0, y0] = i ? curves[i - 1].slice(-2) : first;
      const [cx, cy, x1, y1] = curves[i];
      assert.ok(Math.abs(cx - (x0 + x1) / 2) < 0.02);
      const u = (x - x0) / (x1 - x0);
      const height = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1;
      assert.ok(Math.abs(y - height) < 0.03, `Car left the cable at frame ${frame}`);
    }
  }
});

test("The static scene and the first animated frame agree", () => {
  const css = model.skyrideMotion();
  assert.doesNotMatch(css, /NaN|Infinity/);
  for (const [lane, track] of model.tracks.entries()) {
    const p = track.pose(model.travel(lane ? 0.25 : 0.75));
    for (const name of ["car", "wheels"]) {
      const frames = css.split(`@keyframes skyride-${name}-${lane}{`)[1].split("}}")[0];
      assert.ok(frames.includes(`${lane ? 25 : 75}%{transform:${p[name]}`));
    }
  }
});

test("The station faces southwest with both ropes seated on the same two crossarms", () => {
  const bearing = 116.5 + (model.axis * 136) / 1600;
  assert.ok(Math.abs(bearing - 234.16) < 0.02);
  assert.ok(model.axis > model.sights.at(-1).x * 16);
  assert.deepEqual(
    model.tracks.map((track) => track.side),
    [1, -1]
  );
  for (const track of model.tracks) {
    const spans = track.path.split("Q").slice(1).map(numbers);
    for (const [i, tower] of model.towers.entries()) {
      const [x, y] = spans[i].slice(-2);
      assert.ok(Math.abs(x - tower.x - tower.radius * track.side) < 0.001);
      assert.ok(Math.abs(y - tower.y) < 0.001);
    }
  }
});

test("Cabins trade ends at the stations and pass at the midpoint", () => {
  assert.equal(model.travel(0), 0);
  assert.equal(model.travel(0.5), 0.5);
  assert.equal(model.travel(1), 1);
  let previous = -1;
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000;
    const position = model.travel(t);
    assert.ok(position > previous);
    assert.ok(Math.abs(position + model.travel(1 - t) - 1) < 1e-12);
    previous = position;
  }
});

test("Animated cabins stay within the frame and cross the supports on the drawn ropes", () => {
  const css = model.skyrideMotion();
  for (const [lane, { path, side }] of model.tracks.entries()) {
    const [start, ...spans] = path.split("Q").map(numbers);
    const animation = css.split(`@keyframes skyride-car-${lane}{`)[1].split("}}")[0];
    const frames = [...animation.matchAll(/([\d.]+)%\{transform:translate\(([^)]+)\) scale\(([^)]+)\)/g)].map(
      ([, time, position, scale]) => [+time, ...numbers(position), +scale]
    );
    assert.equal(frames[0][0], 0);
    assert.equal(frames.at(-1)[0], 100);
    for (const span of spans.slice(0, -1)) {
      const [x, y] = span.slice(-2);
      assert.ok(
        frames.some(([, cx, cy]) => cx === x && cy === y),
        "Each support needs a keyframe"
      );
    }
    for (const [i, [time, x, y, scale]] of frames.entries()) {
      // The cabin image extends from -78 to 72 and from 131 to 251 in the carriage.
      assert.ok(x - 78 * scale > 0 && x + 78 * scale < 1600);
      assert.ok(y > 0 && y + 251 * scale < 620);
      if (!i) continue;
      const [lastTime, lastX, lastY] = frames[i - 1];
      assert.ok(time > lastTime);
      // CSS moves in a straight line between frames. The maximum vertical
      // error from the quadratic rope occurs halfway through each interval.
      const mid = (lastX + x) / 2;
      const index = spans.findIndex((span) => side * (mid - span[2]) <= 0);
      const [x0, y0] = index ? spans[index - 1].slice(-2) : start;
      const [, cy, x1, y1] = spans[index];
      const u = (mid - x0) / (x1 - x0);
      const height = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u ** 2 * y1;
      assert.ok(Math.abs(height - (lastY + y) / 2) < 0.15, `Cabin misses the rope before ${time}%`);
    }
  }
});
