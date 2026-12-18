// Apply the saved preference before CSS is painted, including on the standalone lesson.
(function () {
  "use strict";
  const root = document.documentElement;
  const preference = matchMedia("(prefers-color-scheme: dark)");
  const key = "eel-theme";
  let selected;
  try { selected = localStorage.getItem(key); } catch { /* session only */ }

  function paint() {
    const dark = selected ? selected === "dark" : preference.matches;
    root.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#091122" : "#f4f8ff";
    const button = document.querySelector(".theme-toggle");
    if (!button) return;
    button.title = dark ? "ღია თემაზე გადასვლა" : "მუქ თემაზე გადასვლა";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = window.EE.icon(dark ? "sun" : "moon", 21);
  }

  paint();
  preference.addEventListener("change", paint);
  window.addEventListener("pageshow", paint);
  window.addEventListener("storage", e => {
    if (e.key === key) { selected = e.newValue; paint(); }
  });
  document.addEventListener("DOMContentLoaded", () => {
    paint();
    document.querySelector(".theme-toggle").addEventListener("click", () => {
      selected = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, selected); } catch { /* session only */ }
      paint();
    });
    const bar = document.querySelector(".topbar");
    const shrink = () => bar.classList.toggle("compact", window.scrollY > 32);
    window.addEventListener("scroll", shrink, { passive: true });
    shrink();
    const dock = document.querySelector(".mobile-nav");
    if (!dock || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    function reflect(event) {
      dock.style.setProperty("--light-x", (event.clientX - dock.getBoundingClientRect().left) + "px");
    }
    dock.addEventListener("pointerdown", reflect, { passive: true });
    dock.addEventListener("pointermove", reflect, { passive: true });
  });
})();
