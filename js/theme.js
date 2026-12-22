// Apply the saved preference before CSS is painted, including on the standalone lesson.
(function () {
  "use strict";
  const root = document.documentElement;
  const preference = matchMedia("(prefers-color-scheme: dark)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const EE = window.EE = window.EE || {};
  EE.scrollPage = (top, behavior = "instant") => {
    const scroller = document.body.scrollTop ? document.body : window;
    scroller.scrollTo({ top, behavior });
  };
  EE.scrollPosition = () => window.scrollY + document.body.scrollTop;
  let transition;
  // Serialize the snapshot styles, but never delay a second navigation or a rapid toggle.
  EE.transition = function (kind, update) {
    if (transition) {
      transition.effect.skipTransition();
      if (transition.kind !== kind) transition.commit();
      delete root.dataset.motion;
      transition = null;
      update();
      return;
    }
    if (!document.startViewTransition || reduced.matches || document.hidden) return update();
    root.dataset.motion = kind;
    let committed = false;
    const active = transition = { kind, commit() {
      if (committed) return;
      committed = true;
      update();
    } };
    active.effect = document.startViewTransition(() => {
      if (active === transition) active.commit();
    });
    // skipTransition rejects ready if the old page hasn't been captured yet.
    active.effect.ready.catch(error => {
      if (error.name !== "AbortError") console.warn("View transition unavailable", error);
    });
    function finish() {
      if (active === transition) {
        transition = null;
        delete root.dataset.motion;
      }
    }
    active.effect.finished.then(finish, finish);
  };
  const key = "eel-theme";
  let selected;
  try { selected = localStorage.getItem(key); } catch { /* session only */ }

  function paint() {
    const dark = selected ? selected === "dark" : preference.matches;
    const theme = dark ? "dark" : "light";
    const switching = root.dataset.theme && root.dataset.theme !== theme;
    // Apply the complete palette in a single style pass. Only the reveal is animated.
    if (switching) root.classList.add("theme-changing");
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = dark ? "#091122" : "#f4f8ff";
    const button = document.querySelector(".theme-toggle");
    if (button && EE.icon) {
      button.title = dark ? "ღია თემაზე გადასვლა" : "მუქ თემაზე გადასვლა";
      button.setAttribute("aria-label", button.title);
      button.innerHTML = EE.icon(dark ? "sun" : "moon", 21);
    }
    if (switching) {
      void root.offsetWidth;
      root.classList.remove("theme-changing");
    }
  }

  paint();
  preference.addEventListener("change", paint);
  window.addEventListener("pageshow", paint);
  window.addEventListener("storage", e => {
    if (e.key === key) { selected = e.newValue; paint(); }
  });
  document.addEventListener("DOMContentLoaded", () => {
    paint();
    document.querySelector(".theme-toggle").addEventListener("click", event => {
      selected = (selected || root.dataset.theme) === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, selected); } catch { /* session only */ }
      const rect = event.currentTarget.getBoundingClientRect();
      root.style.setProperty("--theme-x", (rect.left + rect.width / 2) + "px");
      root.style.setProperty("--theme-y", (rect.top + rect.height / 2) + "px");
      EE.transition("theme", paint);
    });
    const bar = document.querySelector(".topbar");
    const shrink = () => bar.classList.toggle("compact", EE.scrollPosition() > 32);
    window.addEventListener("scroll", shrink, { passive: true });
    document.body.addEventListener("scroll", shrink, { passive: true });
    shrink();
    for (const glass of document.querySelectorAll(".topbar-inner, .mobile-nav")) {
      function reflect(event) {
        if (reduced.matches) return;
        glass.style.setProperty("--light-x", (event.clientX - glass.getBoundingClientRect().left) + "px");
      }
      glass.addEventListener("pointerdown", reflect, { passive: true });
      glass.addEventListener("pointermove", reflect, { passive: true });
    }
  });
})();
