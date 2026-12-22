// A plot is a second way to control the same native range. Keyboard, touch and
// mouse all update the lesson's original input and its accessible value.
(function (EE) {
  "use strict";
  EE.wh.plot = function (control, options) {
    const { input } = control;
    const maxX = +input.max;
    const { title, xUnit, yUnit, value } = options;
    const id = EE.uid("plot");
    const left = 52, top = 15, width = 340, bottom = 133;
    const steps = [0, .25, .5, .75, 1];
    const root = EE.el(`
      <figure class="instrument-plot">
        <figcaption><span>${EE.icon("wave", 18)}${EE.esc(title)}</span><span class="plot-value"></span></figcaption>
        <svg viewBox="0 0 418 166" role="img">
          <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/>
          </linearGradient></defs>
          <g class="plot-grid">${steps.map(t => `<path d="M52 ${top + t * 118}h340M${left + t * width} 15v118"/>`).join("")}</g>
          <g class="plot-labels">
            ${steps.map(t => `<text x="${left + t * width}" y="156" text-anchor="middle">${EE.num(t * maxX)}${t === 1 ? " " + xUnit : ""}</text>`).join("")}
            <text x="42" y="20"></text><text x="42" y="79"></text><text x="42" y="137">0</text>
          </g>
          <path class="plot-area" fill="url(#${id})"/>
          <path class="plot-curve" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
          <path class="plot-guide" stroke="currentColor" fill="none" stroke-dasharray="4 4"/>
          <g class="plot-probe"><circle r="13" fill="currentColor" opacity=".16"/><circle r="6" fill="currentColor" stroke="var(--surface)" stroke-width="2.5"/></g>
        </svg>
        <span class="plot-help">შეეხე გრაფიკს ან გადაადგილე წერტილი</span>
      </figure>`);
    const svg = root.querySelector("svg[role=img]");
    const labels = svg.querySelectorAll('text[x="42"]');
    const maxY = options.maxY || (() => {
      const peak = Math.max(value(0), value(maxX)) || 1;
      const order = Math.pow(10, Math.floor(Math.log10(peak)));
      return Math.ceil(peak / order) * order;
    });
    function draw() {
      const max = maxY();
      const x = n => left + width * n / maxX;
      const y = n => bottom - (bottom - top) * n / max;
      const current = control.value();
      const measured = value(current);
      const label = EE.num(current) + " " + xUnit + " · " + EE.num(measured, yUnit === "A" ? 3 : 2) + " " + yUnit;
      root.querySelector(".plot-value").textContent = label;
      svg.setAttribute("aria-label", title + ", " + label);
      labels[0].textContent = EE.num(max, 3);
      labels[1].textContent = EE.num(max / 2, 3);
      const curve = Array.from({ length: 101 }, (_, i) => {
        const v = maxX * i / 100;
        return EE.num(x(v)) + " " + EE.num(y(value(v)));
      }).join("L");
      svg.querySelector(".plot-curve").setAttribute("d", "M" + curve);
      svg.querySelector(".plot-area").setAttribute("d", "M" + curve + "V133H52Z");
      svg.querySelector(".plot-probe").setAttribute("transform", `translate(${x(current)} ${y(measured)})`);
      svg.querySelector(".plot-guide").setAttribute("d", `M52 ${y(measured)}H${x(current)}V133`);
    }
    function sample(e) {
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      input.value = (point.x - left) * maxX / width;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    svg.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      svg.setPointerCapture(e.pointerId);
      sample(e);
    });
    svg.addEventListener("pointermove", e => { if (svg.hasPointerCapture(e.pointerId)) sample(e); });
    draw();
    return { root, draw };
  };
})(window.EE);
