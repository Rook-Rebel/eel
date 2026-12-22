// The same navigation model drives the wide header and the mobile dock.
(function (EE) {
  "use strict";
  const { icon, esc, data: D, store: S } = EE;
  const pages = [
    ["home", "მთავარი", "home"],
    ["theory", "გაკვეთილები", "book"],
    ["practice", "ვარჯიში", "target"],
    ["test", "ტესტები", "clipboard"],
    ["mistakes", "შეცდომები", "alert"],
    ["lab", "EEL Lab", "flask"]
  ];
  const navs = EE.$$(".main-nav, .mobile-nav");
  const panel = EE.el('<dialog id="panel" class="ee-dialog" aria-labelledby="panelTitle"></dialog>');
  const progress = EE.$(".progress-toggle");
  const lab = EE.$(".lab-shortcut");
  lab.innerHTML = icon("flask", 21);
  const grades = {
    "8": { art: "atom", topic: "ატომი, მუხტი და ელექტრული წრედები" },
    "9": { art: "chip", topic: "ელექტრონიკა და მიკროკონტროლერები" },
    "10": { art: "board", topic: "Arduino, ESP32 და ციფრული ინჟინერია" }
  };
  let currentPage;

  function openPanel(title, content) {
    panel.innerHTML = '<header><h2 id="panelTitle">' + esc(title) + '</h2>' +
      '<button type="button" class="panel-close" aria-label="დახურვა" autofocus>' + icon("x", 20) + "</button></header>";
    if (typeof content === "string") panel.appendChild(EE.frag(content));
    else panel.appendChild(content);
    document.body.appendChild(panel);
    panel.showModal();
  }
  panel.addEventListener("click", e => {
    if (e.target.closest("a, .panel-close")) panel.close();
    else if (e.target === panel) {
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
    }
  });
  panel.addEventListener("close", () => {
    if (!panel.open) {
      panel.remove();
      panel.replaceChildren();
    }
  });

  function gradeImage(g) {
    return '<img class="grade-image" width="144" height="144" alt="" src="assets/art/' + grades[g].art + '.webp">';
  }

  function chooseGrade(section) {
    const page = pages.find(([key]) => key === section);
    openPanel(page[1] + " · აირჩიე კლასი", D.gradeIds.map(g =>
      '<a class="class-option" data-g="' + g + '" href="#/' + g + '/' + section + '">' +
      gradeImage(g) + '<span>' + esc(D.gradeTitle(g)) + '<small>' + grades[g].topic + '</small></span>' +
      icon("right", 20) + "</a>").join(""));
  }

  function showProgress() {
    openPanel("ჩემი პროგრესი", D.gradeIds.map(g => {
      const lessons = D.ownLessons(g);
      const read = S.readCount(lessons);
      const accuracy = S.practiceStats(g);
      const errors = S.mistakesIn(D.pool(g)).length;
      const tests = [g + "-1", g + "-2"].map(key => S.best(key)).filter(Boolean);
      return '<section data-g="' + g + '" class="class-progress"><a href="#/' + g + '/theory">' +
        gradeImage(g) + esc(D.gradeTitle(g)) + icon("forward", 19) + '</a>' +
        '<div class="progress-numbers"><span>გაკვეთილები</span><span>' + read + " / " + lessons.length + '</span></div>' +
        '<div class="bar"><span style="width:' + read / lessons.length * 100 + '%"></span></div>' +
        '<div class="progress-links"><a href="#/' + g + '/practice">ვარჯიში · ' +
        (accuracy.a ? Math.round(accuracy.c * 100 / accuracy.a) + "%" : "—") + '</a>' +
        '<a href="#/' + g + '/test">ტესტი · ' + (tests.map(t => t.score + "/" + t.total).join(", ") || "—") + '</a>' +
        '<a href="#/' + g + '/mistakes">შეცდომები · ' + errors + '</a></div></section>';
    }).join(""));
  }

  function alignIndicator(nav) {
    const selected = nav.querySelector('[aria-current="page"]');
    const marker = nav.querySelector(".nav-indicator");
    marker.hidden = !selected;
    if (!selected || !nav.clientWidth) return;
    marker.style.width = selected.offsetWidth + "px";
    marker.style.transform = "translateX(" + selected.offsetLeft + "px)";
  }
  const observer = new ResizeObserver(entries => entries.forEach(e => alignIndicator(e.target)));
  navs.forEach(nav => {
    nav.innerHTML = '<span class="nav-indicator" aria-hidden="true"></span>';
    observer.observe(nav);
    nav.addEventListener("click", e => {
      const link = e.target.closest(".nav-link");
      if (!link) return;
      if (link.matches("button")) {
        chooseGrade(link.dataset.section);
      } else if (link.hash === location.hash || (currentPage === "home" && link.dataset.section === "home")) {
        e.preventDefault();
        EE.scrollPage(0, EE.reducedMotion() ? "instant" : "smooth");
      }
    });
  });
  document.fonts.ready.then(() => navs.forEach(alignIndicator));
  progress.innerHTML = icon("chart", 20) + "<span>ჩემი პროგრესი</span>";
  progress.addEventListener("click", showProgress);
  document.addEventListener("click", e => {
    if (e.target.closest(".grade-switch")) chooseGrade(currentPage);
  });

  function update(g, section) {
    if (panel.open) panel.close();
    currentPage = section === "lesson" ? "theory" : section;
    if (section === "lab") lab.setAttribute("aria-current", "page");
    else lab.removeAttribute("aria-current");
    document.body.dataset.page = section;
    if (g) document.body.dataset.grade = g;
    else delete document.body.dataset.grade;
    navs.forEach(nav => {
      const links = pages.filter(([id]) => id !== "lab" || !nav.classList.contains("mobile-nav")).map(([id, title, glyph]) => {
        const href = id === "home" ? "#/" : id === "lab" ? "#/lab" : g ? "#/" + g + "/" + id : null;
        const link = EE.navItem(nav, title, glyph, href);
        link.dataset.section = id;
        if (id === currentPage) link.setAttribute("aria-current", "page");
        return link;
      });
      EE.$$(".nav-link", nav).forEach(link => link.remove());
      nav.append(...links);
      alignIndicator(nav);
    });
  }

  // Button target stays at the next unread lesson. Never mark one as read on navigation.
  function resume(g) {
    const next = D.ownLessons(g).find(l => !S.isRead(l.id));
    return "#/" + g + (next ? "/lesson/" + next.id : "/theory");
  }
  EE.ui = { update, openPanel, gradeImage, grades, resume };
})(window.EE);
