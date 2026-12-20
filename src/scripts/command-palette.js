import { createSearchIndex, normalize } from "../lib/search-ranking";

function initializeCommandPalette() {
  const data = document.getElementById("site-command-data");
  if (!data || data.dataset.ready) return;
  let items;
  try { items = JSON.parse(data.textContent ?? "[]"); } catch { return; }
  data.dataset.ready = "true";
  const controller = new AbortController();
  document.addEventListener("astro:before-swap", () => controller.abort(), { once: true });

  const dialog = document.getElementById("site-command-dialog");
  const input = dialog?.querySelector("[data-command-input]");
  const results = dialog?.querySelector("[data-command-results]");
  const more = dialog?.querySelector("[data-command-more]");
  const status = dialog?.querySelector("[data-command-status]");

  if (!(dialog instanceof HTMLDialogElement) || !(input instanceof HTMLInputElement) || !results || !status || !(more instanceof HTMLAnchorElement)) {
    return;
  }

  document.querySelectorAll("[data-command-palette-open]").forEach(button => {
    button.hidden = false;
  });

  let activeIndex = 0;
  let visibleItems = items.slice(0, 8);

  let userSelection;
  const searchIndex = createSearchIndex(items, () => {
    if (!controller.signal.aborted && dialog.open && input.value.trim()) render();
  });

  const setActive = (index) => {
    const links = Array.from(results.querySelectorAll("a"));
    if (!links.length) {
      input.removeAttribute("aria-activedescendant");
      return;
    }
    activeIndex = (index + links.length) % links.length;
    links.forEach((link, linkIndex) => {
      const isActive = linkIndex === activeIndex;
      link.toggleAttribute("data-active", isActive);
      link.setAttribute("aria-selected", String(isActive));
    });
    input.setAttribute("aria-activedescendant", links[activeIndex].id);
    links[activeIndex]?.scrollIntoView({ block: "nearest" });
  };

  const render = () => {
    const query = normalize(input.value);
    const { matches, loading, failed } = query
      ? searchIndex.search(query)
      : { matches: items };
    visibleItems = matches.slice(0, query ? 10 : 8);

    results.replaceChildren();
    for (const [index, item] of visibleItems.entries()) {
      const row = document.createElement("li");
      row.setAttribute("role", "none");
      const link = document.createElement("a");
      link.tabIndex = -1;
      const title = document.createElement("span");
      const kind = document.createElement("span");
      link.href = item.href;
      link.className = "command-dialog-result";
      link.id = `command-result-${index}`;
      link.setAttribute("role", "option");
      link.setAttribute("aria-selected", "false");
      title.textContent = item.title;
      kind.textContent = item.kind === "bookmark" ? "Repository" : item.kind;
      link.append(title, kind);
      row.append(link);
      results.append(row);
    }

    const hasResults = visibleItems.length > 0;
    results.hidden = !hasResults;
    input.setAttribute("aria-expanded", String(hasResults));
    more.hidden = !query;
    more.href = query ? `/search/?${new URLSearchParams({ q: input.value.trim() })}` : "/search/";
    status.textContent = !query ? "Quick links"
      : loading ? "Searching repositories…"
      : failed ? "Repository search unavailable. Try full search."
      : hasResults
      ? `${visibleItems.length} quick ${visibleItems.length === 1 ? "result" : "results"}`
      : "No quick results. Try the full search.";
    setActive(Math.max(0, visibleItems.findIndex(item => item.href === userSelection)));
  };

  const open = () => {
    if (!dialog.open) dialog.showModal();
    userSelection = undefined;
    searchIndex.retry();
    input.value = "";
    render();
    window.requestAnimationFrame(() => input.focus());
  };

  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-command-palette-open]")) {
      event.preventDefault();
      open();
    }
  }, { signal: controller.signal });
  window.addEventListener("site-command:open", (event) => {
    event.preventDefault();
    open();
  }, { signal: controller.signal });
  input.addEventListener("input", () => {
    userSelection = undefined;
    render();
  }, { signal: controller.signal });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter" && !visibleItems.length && !more.hidden) {
      event.preventDefault();
      more.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
      userSelection = visibleItems[activeIndex]?.href;
    } else if (event.key === "Enter" && visibleItems.length > 0) {
      event.preventDefault();
      results.querySelectorAll("a")[activeIndex]?.click();
    }
  }, { signal: controller.signal });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    }
  }, { signal: controller.signal });
  dialog.addEventListener("click", (event) => {
    // A fragment link can stay on this page. Release focus before the browser follows it.
    if (event.target === dialog || (event.target instanceof Element && event.target.closest("a[href]"))) {
      dialog.close();
    }
  }, { signal: controller.signal });
  dialog.addEventListener("close", () => {
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }, { signal: controller.signal });
}

document.addEventListener("astro:page-load", initializeCommandPalette);
initializeCommandPalette();
