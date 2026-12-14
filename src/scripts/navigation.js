// The header persists across Astro navigations. Bind it before the main content
// paints so slow or missing external scripts cannot disable the mobile menu.
(() => {
  const nav = document.querySelector("[data-site-nav]");
  const toggle = nav?.querySelector("[data-site-nav-toggle]");
  const links = nav?.querySelector("[data-site-nav-links]");
  const menu = document.querySelector("[data-site-menu]");
  if (!toggle || !links || !menu?.showModal || nav.hasAttribute("data-nav-ready")) return;

  const mobile = matchMedia("(max-width: 767px)");
  const setOpen = open => {
    nav.toggleAttribute("data-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    document.body.classList.toggle("site-navigation-open", open);
    links.inert = mobile.matches && !open;
    // Use one set of links. The native modal isolates the rest of the page,
    // including the skip link, before the first frame of the menu animation.
    if (open && !menu.open) {
      menu.append(nav);
      menu.showModal();
      toggle.focus({ preventScroll: true });
    } else if (!open && menu.contains(nav)) {
      menu.close();
      menu.before(nav);
      if (mobile.matches) toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener("click", () => setOpen(!menu.open));
  menu.addEventListener("cancel", event => {
    event.preventDefault();
    setOpen(false);
  });
  nav.addEventListener("click", event => {
    if (event.target.closest("a[href]")) setOpen(false);
  });
  nav.addEventListener("keydown", event => {
    if (!menu.open || event.key !== "Tab") return;
    const controls = Array.from(nav.querySelectorAll("a[href], button:not([disabled])"))
      .filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== "hidden" && !node.closest("[inert]"));
    // Keep all links reachable when the browser skips links in its default tab order.
    const current = controls.indexOf(document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const direction = event.shiftKey ? -1 : 1;
    controls[(current + direction + controls.length) % controls.length].focus();
  });
  mobile.addEventListener("change", () => setOpen(false));
  document.addEventListener("astro:before-swap", () => setOpen(false));
  setOpen(false);
  nav.setAttribute("data-nav-ready", "");
})();
