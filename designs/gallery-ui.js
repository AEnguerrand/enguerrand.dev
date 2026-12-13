const { ideas, first, live, icons, images } = galleryData;
const catalog = [...ideas, ...first];
const app = document.getElementById("app");
const statusMessage = document.getElementById("status");
const lookup = (id) => catalog.find((i) => i.id === id);
const url = (id, path = "/") => "http://127.0.0.1:" + (Number(location.port || 4870) + lookup(id).offset) + path;
const shot = (id, w, full = false) => images[(full ? "phones" : "thumbs") + "/" + id + "-" + w + ".webp"];
const sizes = { 1440: ["Monitor", "Desktop"], 768: ["DeviceTablet", "Tablet"], 390: ["DeviceMobile", "Phone"] };
let width = window.innerWidth <= 650 ? 390 : 1440;
let favs = [];
let path = "/";
let state = {};
let originalScroll = 0;
let nextFocus = "";
const pages = {
  "/": "Home",
  "/talks/": "Talks",
  "/projects/": "Projects",
  "/radar/": "Radar",
  "/about/": "About",
  "/talks/kubecon-na-2024/": "KubeCon North America",
  "/talks/kubecon-china-2024/": "KubeCon China",
  "/blog/": "Blog",
  "/github-stars/": "Stars",
};
try {
  favs = JSON.parse(localStorage.getItem("lab-shortlist-v1") || "[]").filter((id) => lookup(id));
  const n = Number(sessionStorage.getItem("lab-width"));
  if (sizes[n]) width = n;
} catch {}
const isSaved = (id) => favs.includes(id);
const heart = (id) =>
  '<button class="save icon" aria-pressed="' +
  isSaved(id) +
  '" title="' +
  (isSaved(id) ? "Remove from shortlist" : "Save to shortlist") +
  '" data-save="' +
  id +
  '" aria-label="Shortlist ' +
  lookup(id).name +
  '">' +
  (isSaved(id) ? icons.HeartFill : icons.Heart) +
  "</button>";
const ext = (id, route = "/", label = "") =>
  '<a class="open-site ' +
  (label ? "labeled" : "icon") +
  '" href="' +
  url(id, route) +
  '" target="_blank" rel="noopener" title="Open ' +
  lookup(id).name +
  ' in a new tab" aria-label="Open ' +
  lookup(id).name +
  ' in a new tab">' +
  label +
  icons.ArrowUpRight +
  "</a>";
const screens = () =>
  '<div class="sizes" role="group" aria-label="Preview width">' +
  [1440, 768, 390]
    .map(
      (w) =>
        '<button data-width="' +
        w +
        '" title="' +
        sizes[w][1] +
        " · " +
        w +
        ' px" aria-label="' +
        sizes[w][1] +
        '" aria-pressed="' +
        (w === width) +
        '">' +
        icons[sizes[w][0]] +
        "<span>" +
        sizes[w][1] +
        "</span></button>"
    )
    .join("") +
  "</div>";
function getState() {
  const [a, b] = location.hash.replace(/^#/, "").split("/");
  if (!lookup(a)) return { gallery: true, saved: a === "saved" };
  return { a, b: lookup(b) && b !== a ? b : null };
}
function pair(a, b) {
  a = a || favs[0] || "snow";
  const other = b || favs.find((v) => v !== a) || (a === "original" ? "snow" : "original");
  return "#" + a + "/" + other;
}
const num = (d) => '<span class="number">' + d.n + "</span>";
const brand = '<a href="#all" class="wordmark">' + icons.Mountains + "<span>enguerrand.dev</span></a>";
const titleLabel = live ? "Live previews" : "Offline previews";
function galleryUI() {
  const only = state.saved;
  const list = only ? catalog.filter((i) => isSaved(i.id)) : ideas;
  const text = live
    ? "Try a design or compare it with its first version. Use the heart to save your favourites."
    : "Still previews at three sizes. Run npm run designs to try the animations and controls.";
  return `<header class="bar">
   <div class="bound barbody">${brand}
     <nav aria-label="Design gallery">
       <a href="#all" ${!only ? 'aria-current="page"' : ""}>${icons.SquaresFour}<span>All designs</span></a>
       <a href="#saved" ${only ? 'aria-current="page"' : ""}>${icons.Heart}<span>Shortlist</span><span class="count">${favs.length}</span></a>
       <a href="${pair()}" data-compare>${icons.SquareHalf}<span>Compare</span></a>
     </nav>
     <span class="mode">${titleLabel}</span>
   </div>
  </header>
  <main class="bound">
   <div class="intro">
     <div><h1 tabindex="-1">${only ? "Your shortlist" : live ? "11 animated designs" : "11 design previews"}</h1>
       <p>${only ? (list.length ? "Compare your picks or open one for a closer look." : "Save a design with the heart button to see it here.") : text}</p>
     </div>
     <div class="intro-controls">${live ? '<button class="motion-switch" type="button" data-motion></button>' : ""}${screens()}</div>
   </div>
   ${
     !only
       ? `<aside class="winter">
      <div class="season"><span class="snow-icon">${icons.Snowflake}</span><div><a href="#snow">11 &nbsp; First snow</a><span> Your familiar greeting, with snow and a gondola crossing the mountains.</span></div></div>
      <a href="#snow/original">Compare with current ${icons.ArrowRight}</a>
   </aside>`
       : ""
   }
   <div class="gallery-grid size-${width}">
   ${list
     .map(
       (d) => `<article class="tile" style="--tone:${d.tone};--label:${d.ink}" data-card="${d.id}">
       <a class="preview" id="card-${d.id}" href="#${d.id}" aria-label="Preview ${d.name}">
        <div class="cover"><img src="${shot(d.id, width)}" loading="${d.offset <= 6 ? "eager" : "lazy"}" alt="" width="${width}" height="${width === 1440 ? 933 : width === 768 ? 1024 : 844}" /><span class="open-hint">${live ? "Try this design" : "View full page"} ${icons.ArrowsOutSimple}</span></div>
       </a>
       <div class="tile-body">
        <div class="caption">${num(d)}<div><h2><a href="#${d.id}">${d.name}</a></h2><p><span class="inline-no">${d.n} · </span>${d.tag}</p></div></div>
        <div class="tile-btns">${heart(d.id)}${live ? ext(d.id) : ""}</div>
       </div>
       ${d.id !== "original" ? `<a class="evolution" href="#${d.old ? d.id.slice(6) + "/" + d.id : d.id + "/first-" + d.id}">${icons.SquareHalf} <span>Compare <span class="with">with ${d.old ? "new" : "first"} version</span><span class="short-link">versions</span><span class="sr"> · ${d.name}</span></span></a>` : `<a class="evolution" href="#snow/original">${icons.SquareHalf} <span>Compare with snow</span></a>`}
    </article>`
     )
     .join("")}
    ${list.length === 0 ? '<a class="dark-button" href="#all">Browse designs ' + icons.ArrowRight + "</a>" : ""}
   </div>
   <footer><span>Enguerrand Allamel</span><span>${live ? "Local only" : "Saved previews"} &nbsp; · &nbsp; 11 designs + the original</span></footer>
  </main>`;
}
function pick(id, side) {
  const item = lookup(id);
  return `<div class="picker">
   <div class="design-input">${num(item)}
    <span class="select-wrap"><span>${item.name}</span>${icons.CaretDown}
    <select aria-label="${side === "a" ? "First design" : "Second design"}" data-choose="${side}">
    ${[ideas, first].map((rows, idx) => '<optgroup label="' + (idx ? "First versions" : "Animated designs and current site") + '">' + rows.map((d) => '<option value="' + d.id + '" ' + (d.id === id ? "selected" : "") + ">" + d.n + "  " + d.name + "</option>").join("") + "</optgroup>").join("")}</select>
    </span>
   </div>
   <div class="view-actions">${heart(id)}${live ? ext(id, path, "Open") : ""}</div>
  </div>`;
}
function pane(id, side) {
  const idea = lookup(id);
  const source = live
    ? `<iframe title="${idea.name} live preview" src="${url(id, path)}" loading="eager"></iframe>`
    : `<div class="saved-view" tabindex="0" role="region" aria-label="${idea.name} full homepage"><img src="${shot(id, width, true)}" alt="${idea.name} homepage at ${width} pixels" /></div>`;
  return `<section class="pane" aria-label="${idea.name}" style="--tone:${idea.tone};--label:${idea.ink}">
     ${pick(id, side)}
     <div class="viewport" data-frame="${side}"><div class="browser">${source}</div></div>
     <p class="detail">${idea.pitch} ${live && !state.b ? "<span>" + idea.try + "</span>" : ""}</p>
   </section>`;
}
function step(delta) {
  const paired = state.b === "first-" + state.a;
  const rows = paired ? ideas.slice(0, -1) : lookup(state.a).old ? first : ideas;
  let index = rows.findIndex((i) => i.id === state.a);
  do {
    index = (index + delta + rows.length) % rows.length;
  } while (rows[index].id === state.b);
  return "#" + rows[index].id + (paired ? "/first-" + rows[index].id : state.b ? "/" + state.b : "");
}
function viewerUI() {
  const { a, b } = state;
  const selectPage = `<label class="route"><span>${pages[path]}</span>${icons.CaretDown}<select aria-label="Page" data-path>${Object.entries(
    pages
  )
    .map(([p, name]) => '<option value="' + p + '" ' + (p === path ? "selected" : "") + ">" + name + "</option>")
    .join("")}</select></label>`;
  return `<main class="viewer ${b ? "comparing" : "solo"}">
   <h1 class="sr" tabindex="-1">${lookup(a).name}${b ? " compared with " + lookup(b).name : ""}</h1>
   <div class="viewer-top">
    <a class="back" href="${state.back || "#all"}" data-back>${icons.ArrowLeft}<span>Designs</span></a>
    <div class="pair-actions">${live ? selectPage : ""}${screens()}</div>
    <div class="view-actions">
      <a class="icon" href="${step(-1)}" title="Previous design" aria-label="Previous design">${icons.CaretLeft}</a>
      <a class="icon" href="${step(1)}" title="Next design" aria-label="Next design">${icons.CaretRight}</a>
      <a class="compare-toggle" aria-label="${b ? "Single view" : "Compare"}" title="${b ? "Single view" : "Compare"}" data-compare href="${b ? "#" + a : pair(a)}">${b ? icons.X : icons.SquareHalf} <span>${b ? "Single view" : "Compare"}</span></a>
    </div>
   </div>
   <div class="panes">${pane(a, "a")}${b ? pane(b, "b") : ""}</div>
  </main>`;
}
let observer;
let clearTiles = () => {};
function fit() {
  for (const box of app.querySelectorAll(".viewport")) {
    const scale = Math.min(1, box.clientWidth / width);
    const inner = box.querySelector(".browser");
    const viewport = inner.firstElementChild;
    const height = Math.max(180, box.clientHeight);
    inner.style.width = scale * width + "px";
    inner.style.height = height + "px";
    if (live) {
      viewport.width = width;
      viewport.height = Math.ceil(height / scale);
      viewport.style.width = width + "px";
      viewport.style.height = Math.ceil(height / scale) + "px";
      viewport.style.transform = "scale(" + scale + ")";
    }
  }
}
function announce(text) {
  statusMessage.textContent = text;
}
function draw(restore = false) {
  observer?.disconnect();
  clearTiles();
  const last = state;
  state = getState();
  if (last.gallery && !state.gallery) {
    originalScroll = scrollY;
    state.back = last.saved ? "#saved" : "#all";
  } else if (!state.gallery) {
    state.back = last.back;
  }
  if (state.gallery) path = "/";
  app.innerHTML = state.gallery ? galleryUI() : viewerUI();
  document.title =
    (state.gallery
      ? state.saved
        ? "Shortlist"
        : live
          ? "11 animated designs"
          : "11 design previews"
      : lookup(state.a).name + (state.b ? " + " + lookup(state.b).name : "")) + " · Enguerrand.dev";
  if (!state.gallery) {
    observer = new ResizeObserver(fit);
    for (const box of app.querySelectorAll(".viewport")) observer.observe(box);
    fit();
  }
  if (live && state.gallery) mountTiles();
  const returning = state.gallery && !!last.a;
  if (!restore) window.scrollTo(0, returning ? originalScroll : 0);
  const target = nextFocus && app.querySelector(nextFocus);
  nextFocus = "";
  if (target) target.focus({ preventScroll: true });
  else if (returning) document.getElementById("card-" + last.a)?.focus({ preventScroll: true });
  else if (!restore && Object.keys(last).length) app.querySelector("h1")?.focus({ preventScroll: true });
}
function setWidth(w) {
  width = w;
  try {
    sessionStorage.setItem("lab-width", w);
  } catch {}
  if (state.gallery) {
    nextFocus = '[data-width="' + width + '"]';
    draw(true);
  } else {
    for (const control of app.querySelectorAll("[data-width]"))
      control.setAttribute("aria-pressed", String(+control.dataset.width === width));
    if (!live)
      for (const side of ["a", "b"]) {
        if (!state[side]) continue;
        const viewport = app.querySelector('[data-frame="' + side + '"] .saved-view');
        viewport.querySelector("img").src = shot(state[side], width, true);
        viewport.scrollTop = 0;
      }
    fit();
  }
  announce(sizes[w][1] + " width");
}
app.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  if (button.matches("[data-motion]")) {
    motionOff = !motionOff;
    try {
      localStorage.setItem("gallery-motion", motionOff ? "off" : "on");
    } catch {}
    mountTiles();
    announce(motionOff ? "Previews paused" : "Previews playing");
    return;
  }
  if (button.dataset.width) {
    setWidth(+button.dataset.width);
    return;
  }
  const id = button.dataset.save;
  if (!id) return;
  if (isSaved(id)) favs = favs.filter((item) => item !== id);
  else favs.push(id);
  try {
    localStorage.setItem("lab-shortlist-v1", JSON.stringify(favs));
  } catch {}
  announce(lookup(id).name + (isSaved(id) ? " saved" : " removed"));
  if (state.gallery && state.saved) {
    const buttons = [...app.querySelectorAll("[data-save]")];
    const pos = buttons.indexOf(button);
    const sibling = buttons[pos + 1] || buttons[pos - 1];
    nextFocus = sibling ? '[data-save="' + sibling.dataset.save + '"]' : 'a[href="#all"]';
    draw(true);
    return;
  }
  button.setAttribute("aria-pressed", String(isSaved(id)));
  button.title = isSaved(id) ? "Remove from shortlist" : "Save to shortlist";
  button.innerHTML = isSaved(id) ? icons.HeartFill : icons.Heart;
  const count = app.querySelector(".count");
  if (count) count.textContent = favs.length;
  const compare = app.querySelector("[data-compare]");
  if (compare && !state.b) compare.href = pair(state.a);
});
app.addEventListener("change", (e) => {
  const el = e.target;
  if (el.matches("[data-path]")) {
    path = el.value;
    nextFocus = "[data-path]";
    draw(true);
    return;
  }
  if (!el.dataset.choose) return;
  const side = el.dataset.choose;
  let left = state.a,
    right = state.b;
  if ((side === "a" && right === el.value) || (side === "b" && left === el.value)) [left, right] = [right, left];
  else if (side === "a") left = el.value;
  else right = el.value;
  nextFocus = '[data-choose="' + side + '"]';
  location.hash = left + (right ? "/" + right : "");
});
window.addEventListener("hashchange", () => draw());
window.addEventListener("keydown", (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || state.gallery || e.target.matches("select,input,textarea")) return;
  if (e.key === "Escape") location.hash = state.back || "all";
  if (e.key === "ArrowLeft") location.hash = step(-1);
  if (e.key === "ArrowRight") location.hash = step(1);
});
window.addEventListener("pageshow", fit);

// Use live scaled sites only for visible thumbnails. Screenshots provide the
// initial layout, static/offline alternative, and the motion-off state.
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let motionOff = false;
try {
  motionOff = localStorage.getItem("gallery-motion") === "off";
} catch {}
function mountTiles() {
  clearTiles();
  const pause = document.querySelector("[data-motion]");
  if (!pause || !live) return;
  pause.hidden = reduce.matches;
  pause.innerHTML =
    (motionOff ? icons.Play : icons.Pause) +
    "<span>" +
    (motionOff ? "Play previews" : "Pause previews") +
    "</span>";
  if (motionOff || reduce.matches || document.hidden) return;
  const covers = [
    ...app.querySelectorAll('[data-card]:not([data-card^="first-"]):not([data-card="original"]) .cover'),
  ];
  const size = width,
    height = size === 1440 ? 933 : size === 768 ? 1024 : 844;
  function fitCover(cover) {
    const frame = cover.querySelector("iframe");
    if (!frame) return;
    frame.style.transform = "scale(" + cover.getBoundingClientRect().width / size + ")";
  }
  const resize = new ResizeObserver((entries) => entries.forEach((e) => fitCover(e.target)));
  const visibility = new IntersectionObserver(
    (list) => {
      for (const { target: cover, isIntersecting } of list) {
        const child = cover.querySelector("iframe");
        if (!isIntersecting) {
          child?.remove();
          continue;
        }
        if (child) continue;
        const frame = document.createElement("iframe");
        frame.title = "Animated thumbnail";
        frame.inert = true;
        frame.setAttribute("aria-hidden", "true");
        frame.tabIndex = -1;
        frame.width = size;
        frame.height = height;
        frame.style.width = size + "px";
        frame.style.height = height + "px";
        frame.addEventListener(
          "load",
          () => {
            frame.classList.add("visible");
          },
          { once: true }
        );
        frame.src = url(cover.closest("[data-card]").dataset.card, "/?thumbnail=1");
        cover.insertBefore(frame, cover.lastElementChild);
        fitCover(cover);
      }
    },
    { threshold: 0 }
  );
  covers.forEach((item) => {
    visibility.observe(item);
    resize.observe(item);
  });
  clearTiles = () => {
    visibility.disconnect();
    resize.disconnect();
    for (const el of covers) el.querySelector("iframe")?.remove();
    clearTiles = () => {};
  };
}
reduce.addEventListener("change", () => {
  if (live && state.gallery) mountTiles();
});
document.addEventListener("visibilitychange", () => {
  if (live && state.gallery) mountTiles();
});
draw();
