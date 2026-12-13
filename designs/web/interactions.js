import "./play.js";

const updateTime = () => {
  const now = new Date();
  for (const el of document.querySelectorAll("[data-clock]")) {
    el.dateTime = now.toISOString();
    el.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: el.dataset.clock,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now);
  }
};
const install = () => {
  updateTime();
  for (const [n, root] of [...document.querySelectorAll("[data-switch]:not([data-ready])")].entries()) {
    const group = root.querySelector("[data-tabs]");
    const tabs = [...group.querySelectorAll("[data-tab]")];
    const panels = [...root.querySelectorAll("[data-panel]")];
    if (!tabs.length || panels.length !== tabs.length) continue;
    root.dataset.ready = "";
    group.setAttribute("role", "tablist");
    const owner = root.closest(".lab-front");
    const defaultIndex = Number(root.dataset.default || 0);
    let current = -1;
    function select(index, focus = false) {
      const prior = current;
      current = index;
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === index ? 0 : -1;
        tab.setAttribute("aria-selected", String(i === index));
        panels[i].hidden = i !== index;
      });
      if (focus) tabs[index].focus({ preventScroll: true });
      root.dataset.index = String(index);
      if (owner) owner.dataset.choice = index;
      root
        .querySelectorAll("[data-illustration]")
        .forEach((e) => (e.hidden = Number(e.dataset.illustration) !== index));
      root
        .querySelectorAll("[data-show-on]")
        .forEach((e) => e.toggleAttribute("data-current", e.dataset.showOn === String(index)));
      if (prior !== index)
        root.dispatchEvent(new CustomEvent("scenechange", { bubbles: true, detail: { index, prior } }));
    }
    function byAnchor() {
      const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
      return !target ? -1 : panels.findIndex((e) => e.contains(target));
    }
    for (const [i, tab] of tabs.entries()) {
      tab.setAttribute("role", "tab");
      tab.id = tab.id || "tab-" + n + "-" + i;
      const panel = panels[i];
      panel.id = panel.id || "panel-" + n + "-" + i;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      if (!panel.querySelector("a,button,summary")) panel.tabIndex = 0;
      tab.setAttribute("aria-controls", panel.id);
      tab.addEventListener("click", () => select(i));
      tab.addEventListener("keydown", (e) => {
        const next = (i + 1) % tabs.length,
          prev = (i + tabs.length - 1) % tabs.length;
        const key = { ArrowLeft: prev, ArrowRight: next, Home: 0, End: tabs.length - 1 };
        if (group.getAttribute("aria-orientation") === "vertical") {
          key.ArrowUp = prev;
          key.ArrowDown = next;
        }
        if (!(e.key in key)) return;
        e.preventDefault();
        select(key[e.key], true);
      });
    }
    for (const button of root.querySelectorAll("[data-step]"))
      button.addEventListener("click", () =>
        select((current + tabs.length + Number(button.dataset.step)) % tabs.length)
      );
    for (const button of root.querySelectorAll("[data-choose-panel]"))
      button.addEventListener("click", () => select(Number(button.dataset.choosePanel)));
    const first = byAnchor();
    select(first === -1 ? defaultIndex : first);
    root.showTabForAnchor = () => {
      const i = byAnchor();
      if (i >= 0) select(i);
    };
  }
};
window.addEventListener("hashchange", () =>
  document.querySelectorAll("[data-switch]").forEach((e) => e.showTabForAnchor?.())
);
document.addEventListener("astro:page-load", install);
install();
setInterval(updateTime, 15000);
