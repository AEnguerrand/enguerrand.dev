// Enhance the fully rendered page after the built-in Astro page transitions.
const install = () => {
  for (const root of document.querySelectorAll("[data-switch]:not([data-ready])")) {
    const group = root.querySelector("[data-tabs]");
    const tabs = Array.from(group.querySelectorAll("[data-tab]"));
    const panels = Array.from(root.querySelectorAll("[data-panel]"));
    if (tabs.length !== panels.length || tabs.length === 0) continue;
    root.dataset.ready = "";
    group.setAttribute("role", "tablist");
    function select(index, move = false) {
      tabs.forEach((button, i) => {
        button.tabIndex = index === i ? 0 : -1;
        button.setAttribute("aria-selected", String(index === i));
        panels[i].hidden = index !== i;
      });
      if (move) tabs[index].focus({ preventScroll: true });
    }
    const targetIndex = () =>
      panels.findIndex(
        (el) => location.hash.length > 1 && el.contains(document.getElementById(location.hash.slice(1)))
      );
    tabs.forEach((button, i) => {
      button.setAttribute("role", "tab");
      button.id = "tab-" + i;
      const panel = panels[i];
      panel.id = "panel-" + i;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", button.id);
      button.setAttribute("aria-controls", panel.id);
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", (e) => {
        const destinations = {
          ArrowLeft: (i + tabs.length - 1) % tabs.length,
          ArrowRight: (i + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        };
        if (!(e.key in destinations)) return;
        e.preventDefault();
        select(destinations[e.key], true);
      });
    });
    select(Math.max(0, targetIndex()));
    root.showTabForAnchor = () => {
      const i = targetIndex();
      if (i >= 0) select(i);
    };
  }
  updateTime();
};
function updateTime() {
  for (const el of document.querySelectorAll("[data-clock]")) {
    const now = new Date();
    el.dateTime = now.toISOString();
    el.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: el.dataset.clock,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now);
  }
}
document.addEventListener("astro:page-load", install);
window.addEventListener("hashchange", () => {
  document.querySelectorAll("[data-switch]").forEach((root) => root.showTabForAnchor?.());
});
install();
setInterval(updateTime, 15000);

// Keep the painting complete when animation is disabled. The overlay is decorative.
let removeSnow = () => {};
function initializeSnow() {
  removeSnow();
  const sky = document.querySelector(".snow-sky");
  const canvas = sky?.querySelector("canvas");
  const control = document.querySelector(".snow-control");
  if (!sky || !canvas || !control) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const context = canvas.getContext("2d");
  if (!context) return;
  const life = new AbortController();
  const { signal } = life;
  let width = 0,
    height = 0,
    flakes = [],
    last = 0,
    elapsed = 0,
    handle = 0,
    visible = false,
    paused = false;
  try {
    paused = localStorage.getItem("snow-paused") === "yes";
  } catch {}
  function draw() {
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#ffffff";
    const breeze = 4 * Math.sin(elapsed * 0.45);
    for (const f of flakes) {
      const y = ((f.y + elapsed * f.speed) % (height + 20)) - 10;
      const x =
        ((f.x +
          elapsed * f.wind +
          Math.sin(f.phase + elapsed * f.freq) * f.swing +
          breeze * f.depth +
          width +
          30) %
          (width + 46)) -
        23;
      const shade = Math.min(1, Math.max(0, y / 80), Math.max(0, (height - y) / 68));
      context.globalAlpha = (0.48 + 0.5 * f.depth) * shade;
      context.beginPath();
      context.ellipse(x, y, f.r, f.r * 1.07, f.phase, 0, 2 * Math.PI);
      context.fill();
    }
  }
  function fit() {
    const box = sky.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 1.6);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 12077;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    flakes = Array.from({ length: Math.min(410, Math.floor((width * height) / 2700)) }, () => {
      const depth = random() ** 1.7;
      return {
        depth,
        x: random() * width,
        y: random() * height,
        r: 0.6 + depth * 2.1,
        speed: 15 + depth * 30 + random() * 5,
        phase: random() * Math.PI * 2,
        freq: 0.45 + random() * 0.56,
        swing: 3 + random() * 6,
        wind: 2 + random() * 4 + depth * 5,
      };
    });
    draw();
  }
  function frame(t) {
    if (!last || t - last >= 1000 / 32) {
      elapsed += last ? Math.min(0.07, (t - last) / 1000) : 0;
      last = t;
      draw();
    }
    handle = requestAnimationFrame(frame);
  }
  function refresh() {
    cancelAnimationFrame(handle);
    last = 0;
    control.hidden = reduced.matches;
    control.querySelector("span").textContent = paused ? "Resume snow" : "Pause snow";
    if (visible && !paused && !document.hidden && !reduced.matches) handle = requestAnimationFrame(frame);
    else draw();
  }
  control.addEventListener(
    "click",
    () => {
      paused = !paused;
      try {
        localStorage.setItem("snow-paused", paused ? "yes" : "no");
      } catch {}
      refresh();
    },
    { signal }
  );
  fit();
  const resized = new ResizeObserver(fit);
  resized.observe(sky);
  const observed = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    refresh();
  });
  observed.observe(sky);
  reduced.addEventListener("change", refresh, { signal });
  document.addEventListener("visibilitychange", refresh, { signal });
  refresh();
  removeSnow = () => {
    life.abort();
    cancelAnimationFrame(handle);
    resized.disconnect();
    observed.disconnect();
    removeSnow = () => {};
  };
}
document.addEventListener("astro:before-swap", () => removeSnow());
document.addEventListener("astro:page-load", initializeSnow);
initializeSnow();
