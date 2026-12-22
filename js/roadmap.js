// Keep one ordered list, with the same focus order and URLs in both presentations.
(function (EE) {
  "use strict";
  const key = "eel-lesson-view";
  const controls = `
    <div class="seg course-view" role="group" aria-label="გაკვეთილების ჩვენება">
      <button type="button" class="txt" data-view="list">${EE.icon("list", 18)}სია</button>
      <button type="button" class="txt" data-view="map">${EE.icon("route", 18)}რუკა</button>
    </div>`;
  let map = false;
  try { map = sessionStorage.getItem(key) === "map"; } catch { /* session only */ }

  function wire(track) {
    const svg = EE.$(".track-lines", track);
    const nodes = EE.$$("li", track);
    const cols = Number(getComputedStyle(track).getPropertyValue("--lanes"));
    // Flow left to right, then back. The last card in a row leads directly down.
    nodes.forEach((li, i) => {
      const row = Math.floor(i / cols);
      li.style.setProperty("--row", row + 1);
      li.style.setProperty("--column", row % 2 ? cols - i % cols : 1 + i % cols);
    });
    const points = nodes.map(el => ({
      x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2,
      w: el.offsetWidth, h: el.offsetHeight,
      read: el.dataset.read === "true", next: el.classList.contains("next")
    }));
    function path(d, live) {
      return `<path d="${d}" class="trace-line${live ? " charged" : ""}"/>
        <path d="${d}" class="flow${live ? " charged" : ""}" pathLength="100"/>`;
    }
    svg.innerHTML = points.map(({ x, y, read, next, w, h }, i) => {
      const prev = points[i - 1];
      if (cols === 1) {
        const rail = i ? path(`M21 ${prev.y}V${y}`, prev.read) : "";
        return rail + `<path d="M21 ${y}H48"/><circle cx="21" cy="${y}" r="5" class="${read || next ? "charged" : ""}"/>`;
      }
      if (!prev) return "";
      const vertical = y !== prev.y;
      const sign = Math.sign(x - prev.x);
      // Terminate at the pads, so the impulse stays visible even on wide screens.
      return path(vertical
        ? `M${x - 7} ${prev.y + prev.h / 2}v10l14 14V${y - h / 2}`
        : `M${prev.x + sign * prev.w / 2} ${y - 7}h${16 * sign}l${14 * sign} 14H${x - sign * w / 2}`, prev.read);
    }).join("");
  }
  function mount(root) {
    const tracks = EE.$$(".lesson-track", root);
    const buttons = EE.$$(".course-view button", root);
    const observer = new ResizeObserver(entries => {
      if (map) for (const entry of entries) wire(entry.target);
    });
    tracks.forEach(track => {
      EE.$('[data-read="false"]', track)?.classList.add("next");
      observer.observe(track);
    });
    EE.onCleanup(() => observer.disconnect());
    function render() {
      buttons.forEach(button => button.setAttribute("aria-pressed", String((button.dataset.view === "map") === map)));
      for (const track of tracks) {
        track.classList.toggle("is-map", map);
        if (map) wire(track);
      }
    }
    buttons.forEach(button => button.addEventListener("click", () => {
      map = button.dataset.view === "map";
      try { sessionStorage.setItem(key, button.dataset.view); } catch { /* session only */ }
      render();
    }));
    render();
  }
  EE.roadmap = { controls, mount };
})(window.EE);
