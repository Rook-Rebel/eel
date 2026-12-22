(function (EE) {
  "use strict";
  const { icon, data: D, store: S, ui } = EE;

  // Every travelling pulse uses the exact geometry of its own PCB trace.
  function circuit() {
    const paths = [
      "M20 168H150L182 200H343", "M86 128H169L216 175H348",
      "M181 74H233L320 161", "M0 238H105L126 217H303",
      "M140 299H196L245 250H334", "M48 317H205L253 269H352",
      "M162 391H222L276 337H342", "M239 424H284L310 398H378",
      "M374 138L308 72V24", "M436 147L518 65H618",
      "M450 184H538L600 122H732", "M460 203H551L614 140H795",
      "M480 225H644L668 201H765", "M473 247H622L681 306H787",
      "M455 267H594L667 340H749", "M420 299H544L636 391H708",
      "M381 348H482L519 385H565", "M358 367H471L554 450"
    ];
    const pads = [[86,128],[181,74],[140,299],[162,391],[239,424],[308,24],[618,65],
      [732,122],[644,225],[667,340],[708,391],[519,385],[554,450],[105,238],[614,140],[205,317]];
    const lights = [[182,200],[245,250],[222,391],[549,65],[600,122],[622,247],[636,391]];
    return '<svg class="circuit-map" viewBox="0 0 800 480" fill="none" aria-hidden="true">' +
      '<g class="orbit" stroke="currentColor"><circle cx="402" cy="222" r="174"/>' +
      '<circle cx="402" cy="222" r="198" stroke-dasharray="2 7"/><circle cx="402" cy="222" r="223" stroke-dasharray="68 28 97 480"/></g>' +
      '<g class="traces" stroke-linecap="round" stroke-linejoin="round">' +
      paths.map((d,i) => '<path d="' + d + '"/>' +
        (i % 3 === 1 ? "" : '<path d="' + d + '" class="signal" pathLength="100" style="animation-delay:-' + i * .47 + 's"/>')).join("") +
      '</g><g class="pads">' + pads.map(([x,y]) => '<circle cx="' + x + '" cy="' + y + '" r="4"/>').join("") +
      '</g><g class="pin-lights">' + lights.map(([x,y],i) => '<circle cx="' + x + '" cy="' + y + '" r="' + (i%2 ? 4 : 5) + '"/>').join("") +
      '</g><path class="crosshairs" d="M128 75h10m-5-5v10M532 106h10m-5-5v10M251 285h12m-6-6v12M459 426h10m-5-5v10M645 175h12m-6-6v12M602 339h10m-5-5v10"/></svg>';
  }

  function gradeCard(g) {
    const lessons = D.ownLessons(g);
    const read = S.readCount(lessons);
    const percent = Math.round(read * 100 / lessons.length);
    const started = read || S.practiceStats(g).a || S.getTest(g + "-1") || S.getResult(g + "-1");
    return '<article class="grade-card" data-g="' + g + '">' +
      '<span class="card-light" aria-hidden="true"></span><div class="card-intro"><h3><a href="#/' + g + '/theory"><span>' + D.roman(g) + '</span> კლასი</a></h3>' +
      '<p>' + ui.grades[g].topic + '</p>' + ui.gradeImage(g) + '</div>' +
      '<div class="mini-progress"><div class="progress-numbers"><span>' + icon("book", 16) +
      read + " / " + lessons.length + ' გაკვეთილი</span><strong>' + percent + '%</strong></div>' +
      '<div class="bar" aria-hidden="true"><span style="width:' + percent + '%"></span></div></div>' +
      '<a class="gc-go" href="' + (started ? ui.resume(g) : "#/" + g + "/theory") + '">' +
      (read === lessons.length ? "გაკვეთილების გამეორება" : started ? "სწავლის გაგრძელება" : "სწავლის დაწყება") +
      icon("right", 19) + '</a></article>';
  }

  // Normalize against a stable parent for the hero. A touch lights the card without capturing a scroll.
  function track(element, target, tilt) {
    let frame;
    function update(e) {
      if (EE.reducedMotion() || (!tilt && e.pointerType !== "mouse")) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        target.style.setProperty("--px", x * 2 - 1);
        target.style.setProperty("--py", y * 2 - 1);
        target.classList.add("lit");
      });
    }
    function leave() {
      cancelAnimationFrame(frame);
      target.classList.remove("lit");
      target.style.removeProperty("--px");
      target.style.removeProperty("--py");
    }
    element.addEventListener("pointerdown", update, { passive: true });
    element.addEventListener("pointermove", update, { passive: true });
    element.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") leave(); });
    element.addEventListener("pointerleave", leave);
    element.addEventListener("pointercancel", leave);
    EE.onCleanup(leave);
  }

  EE.home = function (app, extra) {
    const last = S.lastGrade();
    const start = last ?
      '<a class="btn btn-primary" href="' + ui.resume(last) + '">გააგრძელე — ' + EE.esc(D.gradeTitle(last)) + icon("right", 20) + '</a>' :
      '<button type="button" class="btn btn-primary choose-class">დაიწყე სწავლა' + icon("down", 20) + '</button>';
    app.innerHTML = '<section class="hero container">' +
      '<div class="hero-copy"><h1 tabindex="-1">ელექტრული <span>ინჟინერია</span></h1>' +
      '<p class="hero-lead">ისწავლე ინტერაქტიული სიმულაციებით, ივარჯიშე და შეამოწმე შენი ცოდნა ტესტებით.</p>' +
      '<div class="hero-actions">' + start +
      '<button type="button" class="btn demo" aria-haspopup="dialog"><span>' + icon("play", 13) + '</span>სცადე სიმულაცია</button></div></div>' +
      '<div class="hero-visual"><div class="artboard">' + circuit() +
      '<span class="bulb-shadow"></span><span class="bulb"><img src="assets/art/bulb.webp" fetchpriority="high" width="900" height="900" alt="" draggable="false"></span>' +
      '<button type="button" class="power" aria-pressed="true" aria-label="ნათურის ჩამრთველი" title="ჩართე ან გამორთე ნათურა">' +
      icon("power", 24) + '</button></div></div></section>' +
      '<div class="container home-content"><section aria-labelledby="classes"><h2 id="classes" tabindex="-1">აირჩიე კლასი</h2>' +
      '<div class="grade-cards">' + D.gradeIds.map(gradeCard).join("") + '</div></section>' +
      extra +
      (S.available() ? "" : '<p class="notice">ბრაუზერში შენახვა შეზღუდულია. პროგრესი მხოლოდ ამ სესიაში გამოჩნდება.</p>') + '</div>';

    EE.$(".choose-class", app)?.addEventListener("click", () => {
      const classes = EE.$("#classes", app);
      classes.focus({ preventScroll: true });
      classes.scrollIntoView({ behavior: EE.reducedMotion() ? "instant" : "smooth" });
    });

    const art = EE.$(".artboard", app);
    track(EE.$(".hero", app), art, false);
    EE.$$(".grade-card", app).forEach(card => track(card, card, true));
    const power = EE.$(".power", art);
    function toggle() {
      const off = art.classList.toggle("off");
      power.setAttribute("aria-pressed", String(!off));
      if (!off && !EE.reducedMotion()) {
        EE.$(".orbit", art).animate?.([{ opacity: .8, transform: "scale(.8)" }, { opacity: .33, transform: "scale(1)" }], { duration: 600, easing: "ease-out" });
      }
      EE.announce(off ? "ნათურა გამორთულია" : "ნათურა ანთია");
    }
    power.addEventListener("click", toggle);
    EE.$(".bulb", art).addEventListener("click", toggle);

    let demo;
    EE.$(".demo", app).addEventListener("click", () => {
      if (!demo) demo = EE.widgets.circuitSim();
      ui.openPanel("წრედის სიმულატორი", demo);
      demo.after(EE.el('<a class="demo-lab" href="#/lab">' + icon("flask", 18) + ' EEL Lab ' + icon("right", 18) + '</a>'));
    });
  };
})(window.EE);
