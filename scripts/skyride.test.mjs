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
  for (const { path, pose } of model.tracks) {
    const [first, ...curves] = path.split("Q").map(numbers);
    assert.equal(curves.length, 3);
    let previous = -Infinity;
    for (let frame = 0; frame <= 200; frame++) {
      const { car, wheels } = pose(frame / 200);
      const [x, y, scale] = numbers(car);
      assert.ok(x > previous && scale > 0 && Number.isFinite(numbers(wheels)[0]));
      previous = x;
      if (frame === 0) assert.deepEqual([x, y], first);
      if (frame === 200) assert.deepEqual([x, y], curves.at(-1).slice(-2));
      // Recover the quadratic Bézier independently from the SVG control points.
      const i = curves.findIndex((curve) => x <= curve[2]);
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
    const p = track.pose(lane ? 2 / 9 : 7 / 9);
    for (const name of ["car", "wheels"]) {
      const frames = css.split(`@keyframes skyride-${name}-${lane}{`)[1].split("}}")[0];
      assert.ok(frames.includes(`${lane ? 25 : 75}%{transform:${p[name]}`));
    }
  }
});
