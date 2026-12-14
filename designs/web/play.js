// One local scene at a time. The footer owns viewport activation and motion preferences.
let dispose = () => {};
let runNo = 0;
async function attach() {
  dispose();
  const current = ++runNo;
  const box = document.querySelector("[data-scene]");
  if (!box) return;
  const { scene } = box.dataset;
  const surface = box.querySelector(".scene-world");
  const control = box.querySelector("[data-motion-control]");
  const canvas = surface.querySelector("canvas.scene-canvas");
  const context = canvas.getContext("2d");
  const thumbnail = new URLSearchParams(location.search).has("thumbnail");
  const rm = matchMedia("(prefers-reduced-motion:reduce)");
  const scope = new AbortController();
  const { signal } = scope;
  let sceneClock = 0,
    request = 0,
    last = 0,
    width = 0,
    height = 0,
    paint = null,
    paused = false,
    step = 0;
  let ready = false;
  const stop = () => {
    cancelAnimationFrame(request);
    last = 0;
    request = 0;
  };
  const draw = () => {
    if (!paint || width < 1 || height < 1) return;
    context.save();
    context.clearRect(0, 0, width, height);
    paint(context, width, height, sceneClock, step, paused || rm.matches);
    context.restore();
    step = 0;
  };
  function fit() {
    const box = surface.getBoundingClientRect();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const resolution = Math.min(devicePixelRatio, thumbnail ? 0.65 : 2, 2380 / width, 1390 / height);
    canvas.width = Math.ceil(width * resolution);
    canvas.height = Math.ceil(height * resolution);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw();
  }
  function tick(t) {
    if (!last || t - last >= 1000 / (thumbnail ? 16 : 34)) {
      step = last ? Math.min(0.075, (t - last) / 1000) : 0;
      last = t;
      sceneClock += step;
      draw();
    }
    request = requestAnimationFrame(tick);
  }
  function update() {
    stop();
    const reduced = rm.matches;
    const active = ready && !paused && !reduced && !document.hidden && box.hasAttribute("data-motion-active");
    const label = (paused ? "Resume " : "Pause ") + control.dataset.label;
    control.querySelector("span").textContent = paused ? "Resume" : "Pause";
    control.title = label;
    control.setAttribute("aria-label", label);
    control.hidden = !ready || reduced || thumbnail;
    control.toggleAttribute("data-stopped", paused);
    box.dataset.running = String(active);
    if (active) request = requestAnimationFrame(tick);
    else draw();
  }
  try {
    paused = localStorage.getItem("motion-" + scene) === "pause";
  } catch {}
  if (thumbnail) paused = false;
  const watch = new ResizeObserver(fit);
  watch.observe(surface);
  const activation = new MutationObserver(update);
  activation.observe(box, { attributes: true, attributeFilter: ["data-motion-active"] });
  const stateChange = () => {
    if (!request) draw();
  };
  control.addEventListener(
    "click",
    () => {
      paused = !paused;
      try {
        localStorage.setItem("motion-" + scene, paused ? "pause" : "play");
      } catch {}
      update();
    },
    { signal }
  );
  document.addEventListener("visibilitychange", update, { signal });
  document.addEventListener("scenechange", stateChange, { signal });
  rm.addEventListener("change", update, { signal });
  dispose = () => {
    scope.abort();
    watch.disconnect();
    activation.disconnect();
    stop();
    dispose = () => {};
  };
  const module = await import("./scenes/" + scene + ".js");
  if (signal.aborted || current !== runNo) return;
  paint = await module.create(box, signal);
  if (signal.aborted || current !== runNo) return;
  ready = true;
  box.setAttribute("data-paint-ready", "");
  fit();
  update();
}
document.addEventListener("astro:before-swap", () => {
  runNo++;
  dispose();
});
document.addEventListener("astro:page-load", attach);
if (document.readyState === "complete") attach();
