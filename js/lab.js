// EEL Lab — an ideal DC circuit and direct access to each lesson instrument.
(function (EE) {
  "use strict";
  const { $, $$, el, icon, esc, num, wh, catalog, data: D } = EE;
  const series = "მიმდევრობითი";
  const parallel = "პარალელური";
  let selectedGrade = "ყველა";

  function invitation() {
    return `<a class="lab-invite" href="#/lab">
      <span class="lab-symbol">${icon("flask", 26)}</span>
      <span>EEL Lab<small>შეადარე წრედები და სცადე სიმულაციები</small></span>
      <svg class="invite-trace" aria-hidden="true" viewBox="0 0 290 56">
        <path id="lab-wave" d="M0 30H38L52 16H88L102 30H125L139 48L155 6L172 30H200L216 15H236L251 30H290"/>
        <use href="#lab-wave" class="pulse"/>
      </svg>${icon("right", 22)}
    </a>`;
  }

  function diagram(isParallel) {
    function resistor(x, y, n) {
      return `<g transform="translate(${x} ${y})" class="resistor r${n}">
        <text class="part-label" y="-27">R${n}</text>
        <rect x="-52" y="-16" width="104" height="32" rx="7"/>
        <path d="M-42 -8v16M42 -8v16"/>
        <text class="resistance" y="6"></text>
        <text class="branch" y="41"></text>
      </g>`;
    }
    const trace = isParallel ? "M49 119V52H429V221H267M209 221H49V146" :
      "M49 119V78H429V221H267M209 221H49V146";
    const branch = "M114 52V149H364V52";
    function wire(d) {
      return `<path d="${d}" class="conductor"/><path d="${d}" class="charges"/>`;
    }
    return `<g class="connections">${wire(trace)}
        ${isParallel ? wire(branch) + '<circle cx="114" cy="52" r="5"/><circle cx="364" cy="52" r="5"/>' : ""}
      </g>
      <g class="supply">
        <path d="M27 119H71M36 146H62"/><text x="13" y="124">+</text><text x="13" y="151">−</text>
        <text class="source-value" x="65" y="181" text-anchor="start"></text>
      </g>
      ${isParallel ? resistor(239,52,1) + resistor(239,149,2) : resistor(167,78,1) + resistor(320,78,2)}
      <g class="breaker">
        <path class="contact" d="M267 221H209"/>
        <circle cx="209" cy="221" r="5"/><circle cx="267" cy="221" r="5"/>
      </g>`;
  }

  function bench() {
    const box = el(`<section class="workbench card" aria-labelledby="bench-label">
      <header class="bench-header">
        <h2 id="bench-label">რეზისტორების შეერთება</h2>
        <div class="connections-mode"></div>
        <button type="button" class="reset-bench" aria-label="საწყისი პარამეტრების აღდგენა" title="საწყისი პარამეტრების აღდგენა">${icon("refresh", 18)}</button>
      </header>
      <div class="bench-grid">
        <div class="circuit-board">
          <div class="diagram">
            <svg viewBox="0 0 480 246" class="schematic" role="img"></svg>
            <div class="power-row"><span class="equation"></span></div>
          </div>
          <div class="meter-strip" aria-live="polite" aria-atomic="true">
            <div>წინაღობა<output class="total-r"></output></div>
            <div>დენის ძალა<output class="total-i"></output></div>
            <div>სიმძლავრე<output class="total-p"></output></div>
          </div>
          <div class="observation"></div>
        </div>
        <div class="bench-controls"></div>
      </div>
    </section>`);
    const schematic = $(".schematic", box);
    const controls = $(".bench-controls", box);
    let isParallel = false;
    const mode = wh.seg("შეერთების ტიპი", [series, parallel], series, v => {
      isParallel = v === parallel;
      drawCircuit();
    });
    $(".connections-mode", box).append(mode);
    const power = wh.switchBtn("წრედი", true, paint, ["ღია", "ჩაკეტილი"]);
    power.setAttribute("aria-label", "წრედის ჩამრთველი");
    $(".power-row", box).append(power);
    const u = wh.range({ label: "ძაბვა U", min: 0, max: 12, step: .5, value: 6, fmt: v => v + " V", onInput: paint });
    const resistance = (label, value) => wh.range({ label, min: 10, max: 500, step: 10, value, fmt: v => v + " Ω", onInput: paint });
    const r1 = resistance("წინაღობა R1", 100);
    const r2 = resistance("წინაღობა R2", 200);
    function equivalent() {
      const a = r1.value(), b = r2.value();
      return isParallel ? a * b / (a + b) : a + b;
    }
    function milliamps(volts) { return power.isOn() ? volts * 1000 / equivalent() : 0; }
    const plot = wh.plot(u, { title: "დენის ძალა", xUnit: "V", yUnit: "mA", value: milliamps });
    controls.append(u.el, r1.el, r2.el, plot.root);
    function paint() {
      const voltage = u.value(), current = milliamps(voltage);
      const total = equivalent();
      const currentText = num(current, 2) + " mA";
      const modeText = isParallel ? parallel : series;
      schematic.setAttribute("aria-label", `${modeText} შეერთება, ${voltage} V, R1 ${r1.value()} Ω, R2 ${r2.value()} Ω, I ${currentText}`);
      schematic.classList.toggle("energized", current > 0);
      schematic.classList.toggle("open", !power.isOn());
      schematic.style.setProperty("--period", Math.max(.35, 1.7 / (1 + current / 100)) + "s");
      $(".source-value", box).textContent = voltage + " V";
      [r1, r2].forEach((r, i) => {
        const branch = $(".r" + (i + 1), schematic);
        const drop = isParallel ? (power.isOn() ? voltage : 0) : current * r.value() / 1000;
        const flow = isParallel ? drop * 1000 / r.value() : current;
        $(".resistance", branch).textContent = r.value() + " Ω";
        $(".branch", branch).textContent = isParallel ? num(flow, 2) + " mA" : num(drop, 2) + " V";
      });
      $(".total-r", box).textContent = num(total) + " Ω";
      $(".total-i", box).textContent = currentText;
      $(".total-p", box).textContent = num(voltage * current) + " mW";
      $(".observation", box).textContent = !power.isOn() ? "წრედი ღიაა. ჩაკეტე ჩამრთველი და დააკვირდი დენის ძალას." :
        !voltage ? "ძაბვა ნულის ტოლია. გაზარდე ძაბვა და დააკვირდი დენის ძალას." :
        isParallel ? "ორივე რეზისტორზე ძაბვა ერთნაირია. განშტოებებში გამავალი დენების ჯამი წყაროს დენს უდრის." :
        "ორივე რეზისტორში ერთი და იგივე დენი გადის. მათზე ძაბვის ვარდნების ჯამი წყაროს ძაბვას უდრის.";
      plot.draw();
    }
    function drawCircuit() {
      schematic.innerHTML = diagram(isParallel);
      $(".equation", box).textContent = isParallel ? "R = R₁R₂ / (R₁ + R₂)" : "R = R₁ + R₂";
      paint();
    }
    $(".reset-bench", box).addEventListener("click", () => {
      u.set(6); r1.set(100); r2.set(200); power.setOn(true);
      $("button", mode).click();
      EE.announce("საწყისი პარამეტრები აღდგა");
    });
    drawCircuit();
    return box;
  }

  function library() {
    const entries = [...catalog.simulations, catalog.practical];
    const box = el(`<section class="instrument-library" aria-labelledby="library">
      <div class="section-title"><h2 id="library" tabindex="-1">სიმულაციები</h2></div>
      <div class="instrument-list">${entries.map(item =>
        `<a href="${item.href}" data-g="${item.grade}">
          <span class="instrument-symbol">${icon(item.glyph, 22)}</span>
          <span>${esc(item.title)}<small>${esc(D.gradeTitle(item.grade))} · ${item.id || "ESP-NOW"}</small></span>
          ${icon("forward", 18)}
        </a>`).join("")}</div>
    </section>`);
    function filter(choice) {
      selectedGrade = choice;
      for (const item of $$(".instrument-list a", box)) {
        item.hidden = choice !== "ყველა" && D.roman(item.dataset.g) !== choice;
      }
    }
    const buttons = wh.seg("კლასი", ["ყველა", ...D.gradeIds.map(D.roman)], selectedGrade, filter);
    filter(selectedGrade);
    $(".section-title", box).append(buttons);
    return box;
  }

  function render(app, path) {
    const item = catalog.simulations.find(s => s.href === "#/" + path);
    if (item) {
      document.title = item.title + " — EEL Lab";
      const page = el(`<div class="container page lab-detail" data-g="${item.grade}">
        <div class="lab-toolbar"><a href="#/lab/library">${icon("left", 19)} EEL Lab</a>
          <a href="${item.lessonHref}">${icon("book", 18)}გაკვეთილი ${item.id}</a></div>
        <h1>${EE.headText(item.title)}</h1>
      </div>`);
      const widget = EE.widgets[item.key](item.opts || {});
      $(".widget-head", widget).remove();
      page.append(widget);
      app.replaceChildren(page);
      return;
    }
    const page = el(`<div class="container page lab-page">
      <header class="lab-heading"><span class="lab-symbol">${icon("flask", 30)}</span>
        <div><h1>EEL Lab</h1><p>ვირტუალური ლაბორატორია</p></div>
        <a class="btn btn-ghost" href="#/lab/library">სიმულაციები ${icon("down", 18)}</a>
      </header>
    </div>`);
    page.append(bench(), library());
    app.replaceChildren(page);
    $(".lab-heading a", page).addEventListener("click", event => {
      event.preventDefault();
      $("#library", page).focus({ preventScroll: true });
      $("#library", page).scrollIntoView({ behavior: EE.reducedMotion() ? "instant" : "smooth" });
    });
  }
  EE.lab = { invitation, render };
})(window.EE);
