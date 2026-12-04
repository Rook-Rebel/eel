/* ==========================================================
   app.js — ნავიგაცია (hash) და გვერდები
   ========================================================== */
(function () {
  "use strict";
  var EE = window.EE;
  var esc = EE.esc, icon = EE.icon, D = EE.data, S = EE.store;
  var app = document.getElementById("app");
  var SITE = "ელექტრული ინჟინერია";

  var TOPICS = {
    "8": ["ატომი და ელექტრული მუხტი", "დენი და ელექტრული წრედი", "LED, რეზისტორი, ბრედბორდი", "Arduino Uno და სენსორები"],
    "9": ["ომის კანონი", "setup(), loop() და ბრძანებები", "analogRead და if/else", "სენსორები"],
    "10": ["ომის კანონი და LED-ის დაცვა", "Arduino Uno და ESP32", "ლოგიკური ოპერატორები, if/else", "+ IX კლასის გამეორება (ქვიზი 2)"]
  };

  // ცალკე (თვითკმარი) პრაქტიკული გაკვეთილები — lessons/ საქაღალდეში
  var EXTRA_LESSONS = [
    {
      grade: "10",
      href: "lessons/esp-now/index.html",
      title: "ორი ESP32: ღილაკი ერთზე, LED მეორეზე",
      sub: "ESP-NOW · პრაქტიკული სამუშაო: წრედი, კოდი, გაშვება"
    }
  ];
  function extraList(items, withGrade) {
    return '<ul class="lesson-list">' + items.map(function (x) {
      return '<li><a class="lesson-link" href="' + esc(x.href) + '">' +
        '<span class="lesson-num" aria-hidden="true">' + icon("bolt", 20) + "</span>" +
        '<span class="lt">' + esc(x.title) + "<small>" + (withGrade ? esc(D.gradeTitle(x.grade)) + " · " : "") + esc(x.sub) + "</small></span>" +
        '<span class="read-mark no" aria-hidden="true">' + icon("right", 18) + "</span></a></li>";
    }).join("") + "</ul>";
  }

  /* ---------- დამხმარე ---------- */
  function testKeys(g) {
    return D.includedGrades(g).length ? [g + "-1", g + "-2"] : [g + "-1"];
  }
  function testPool(g, n) {
    if (n === 2) {
      var inc = D.includedGrades(g)[0];
      return D.ownQuestions(inc);
    }
    return D.ownQuestions(g);
  }
  function testTitle(g, n) {
    if (D.includedGrades(g).length) {
      return n === 2 ? "საცდელი ტესტი 2 — " + D.roman(D.includedGrades(g)[0]) + " კლასის მასალა" : "საცდელი ტესტი 1 — " + D.roman(g) + " კლასის მასალა";
    }
    return "საცდელი ტესტი";
  }
  function bestText(key) {
    var b = S.best(key);
    return b ? b.score + "/" + b.total : "—";
  }
  function setChrome(g) {
    var pill = document.getElementById("gradePill");
    var change = document.getElementById("changeGrade");
    if (g) {
      document.body.setAttribute("data-grade", g);
      pill.hidden = false;
      pill.textContent = D.gradeTitle(g);
      change.hidden = false;
    } else {
      document.body.removeAttribute("data-grade");
      pill.hidden = true;
      change.hidden = true;
    }
  }
  function setTitle(t) { document.title = t ? t + " — " + SITE : SITE + " — მოემზადე ქვიზისთვის"; }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function crumbs(items) {
    return '<nav class="crumbs" aria-label="ნავიგაციის გზა">' + items.map(function (it, i) {
      var sep = i ? '<span aria-hidden="true">›</span>' : "";
      return sep + (it.href ? '<a href="' + esc(it.href) + '">' + esc(it.label) + "</a>" : '<span aria-current="page">' + esc(it.label) + "</span>");
    }).join("") + "</nav>";
  }

  /* ---------- ჰიროს სქემა ---------- */
  var CIRCUIT =
    '<svg class="hero-circuit" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M-10 80H220l40 40h180l30-30h160"/><path d="M640 90h200l40 40h330"/>' +
    '<path d="M-10 330h160l40-40h240l40 40h260"/><path d="M740 330h120l50-50h300"/>' +
    '<path d="M300 120v80l30 30h120"/><path d="M880 130v70l-40 40H700"/>' +
    '<path d="M1000 280V180l40-40"/><path d="M150 330v-90l-40-40H40"/>' +
    '<rect x="455" y="215" width="60" height="30" rx="6"/><rect x="630" y="225" width="70" height="30" rx="6"/>' +
    '<path d="M470 90h20M480 82v16"/><path d="M1080 130v-30h40"/>' +
    "</g>" +
    '<g fill="currentColor"><circle cx="220" cy="80" r="5"/><circle cx="470" cy="90" r="5"/><circle cx="640" cy="90" r="5"/>' +
    '<circle cx="880" cy="130" r="5"/><circle cx="150" cy="330" r="5"/><circle cx="430" cy="290" r="5"/><circle cx="740" cy="330" r="5"/>' +
    '<circle cx="1000" cy="280" r="5"/><circle cx="300" cy="120" r="5"/><circle cx="1040" cy="140" r="5"/></g>' +
    '<g fill="none" stroke-width="3" stroke-linecap="round">' +
    '<path class="pulse" d="M-10 80H220l40 40h180l30-30h160"/>' +
    '<path class="pulse p2" d="M-10 330h160l40-40h240l40 40h260"/>' +
    '<path class="pulse p3" d="M640 90h200l40 40h330"/></g></svg>';

  /* ---------- მთავარი გვერდი ---------- */
  function viewHome() {
    setChrome(null);
    setTitle("");
    var last = S.lastGrade();
    var cards = D.gradeIds.map(function (g) {
      var lessons = D.ownLessons(g);
      var read = S.readCount(lessons);
      var keys = testKeys(g);
      var bests = keys.map(function (k) { return S.best(k); }).filter(Boolean);
      var bestStr = bests.length ? Math.max.apply(null, bests.map(function (b) { return b.score; })) + "/20" : "—";
      return '<a class="grade-card" data-g="' + g + '" href="#/' + g + '/theory">' +
        '<div class="roman-wrap"><span class="roman" aria-hidden="true">' + D.roman(g) + "</span>" +
        (last === g ? '<span class="badge badge-amber gc-badge">ბოლოს აქ იყავი</span>' : "") + "</div>" +
        '<div class="gc-title">' + esc(D.gradeTitle(g)) + "</div>" +
        '<ul class="gc-topics">' + TOPICS[g].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
        '<div class="gc-foot"><div class="mini-progress">გაკვეთილები: ' + read + "/" + lessons.length + " · საუკეთესო ტესტი: " + bestStr +
        '<div class="bar" aria-hidden="true"><span style="width:' + pct(read, lessons.length) + '%;background:var(--c)"></span></div></div>' +
        '<span class="gc-go">დაწყება ' + icon("right", 18) + "</span></div></a>";
    }).join("");

    app.innerHTML =
      '<section class="hero">' + CIRCUIT +
        '<div class="container">' +
          '<h1 tabindex="-1"><span class="h1-line">ელექტრული ინჟინერია <span class="dash">—</span></span> <span class="h1-line">მოემზადე ქვიზისთვის</span></h1>' +
          '<p class="hero-lead">აირჩიე შენი კლასი: წაიკითხე მოკლე გაკვეთილები, ივარჯიშე ნამდვილი ქვიზის კითხვებზე და შეამოწმე თავი საცდელ ტესტში.</p>' +
          (last ? '<div class="continue-box"><a class="btn btn-amber" href="#/' + last + '/theory">' + icon("play", 18) + " გააგრძელე — " + esc(D.gradeTitle(last)) + "</a>" +
            '<span class="muted">ან ქვემოთ სხვა კლასი აირჩიე</span></div>' : "") +
        "</div>" +
      "</section>" +
      '<div class="container page" style="padding-top:8px">' +
        '<h2 class="visually-hidden">კლასის არჩევა</h2>' +
        '<div class="grade-cards">' + cards + "</div>" +
        (EXTRA_LESSONS.length ? '<section class="extra-lessons" aria-labelledby="extraH"><h2 id="extraH">პრაქტიკული გაკვეთილები</h2>' + extraList(EXTRA_LESSONS, true) + "</section>" : "") +
        '<div class="how-it-works">' +
          '<div class="how-item"><span class="how-icon">' + icon("book", 22) + "</span><div><h3>თეორია</h3><p>მოკლე გაკვეთილები ინტერაქტიული სიმულაციებით.</p></div></div>" +
          '<div class="how-item"><span class="how-icon">' + icon("target", 22) + "</span><div><h3>ვარჯიში</h3><p>ყოველ პასუხს მაშინვე მოჰყვება შეფასება და ახსნა.</p></div></div>" +
          '<div class="how-item"><span class="how-icon">' + icon("clipboard", 22) + "</span><div><h3>საცდელი ტესტი</h3><p>20 კითხვა და 45 წუთი — ნამდვილი ქვიზივით.</p></div></div>" +
        "</div>" +
        (S.available() ? "" : '<p class="notice" style="margin-top:24px">შენი ბრაუზერი პროგრესის შენახვას არ უშვებს (მაგ. პირადი რეჟიმი). საიტი იმუშავებს, მაგრამ პროგრესი არ დაიმახსოვრება.</p>') +
      "</div>";
  }

  /* ---------- კლასის გვერდის თავი ---------- */
  function gradeHeader(g, tab) {
    var lessons = D.ownLessons(g);
    var read = S.readCount(lessons);
    var ps = S.practiceStats(g);
    var keys = testKeys(g);
    var mistakes = S.mistakesIn(D.pool(g)).length;
    var b1 = S.best(keys[0]);
    var testStat = '<div class="stat"><div class="stat-label">საუკეთესო ტესტი' + (keys.length > 1 ? " (1)" : "") + '</div><div class="stat-value">' +
      (b1 ? b1.score + "<small>/" + b1.total + "</small>" : "—") + "</div>" +
      '<div class="bar" aria-hidden="true"><span style="width:' + (b1 ? pct(b1.score, b1.total) : 0) + '%"></span></div>' +
      (keys.length > 1 ? '<div class="stat-label" style="margin-top:6px">ტესტი 2: ' + bestText(keys[1]) + "</div>" : "") + "</div>";
    var tabs = [
      { id: "theory", label: "თეორია", icon: "book" },
      { id: "practice", label: "ვარჯიში", icon: "target" },
      { id: "test", label: "საცდელი ტესტი", icon: "clipboard" },
      { id: "mistakes", label: "ჩემი შეცდომები", icon: "alert" }
    ];
    return (
      '<div class="grade-head"><span class="roman-big" aria-hidden="true">' + D.roman(g) + "</span>" +
        "<div><h1 tabindex=\"-1\">" + esc(D.gradeTitle(g)) + "</h1><p>მოემზადე ელექტრული ინჟინერიის ქვიზისთვის</p></div></div>" +
      '<section class="stats" aria-label="პროგრესი">' +
        '<div class="stat"><div class="stat-label">წაკითხული გაკვეთილები</div><div class="stat-value">' + read + "<small>/" + lessons.length + "</small></div>" +
          '<div class="bar" aria-hidden="true"><span style="width:' + pct(read, lessons.length) + '%"></span></div></div>' +
        '<div class="stat"><div class="stat-label">ვარჯიშის სიზუსტე</div><div class="stat-value">' + (ps.a ? pct(ps.c, ps.a) + "<small>%</small>" : "—") + "</div>" +
          '<div class="bar" aria-hidden="true"><span style="width:' + (ps.a ? pct(ps.c, ps.a) : 0) + '%"></span></div>' +
          (ps.a ? '<div class="stat-label" style="margin-top:6px">' + ps.c + "/" + ps.a + " სწორი</div>" : "") + "</div>" +
        testStat +
      "</section>" +
      '<nav class="tabs" aria-label="კლასის განყოფილებები">' +
        tabs.map(function (t) {
          var cur = t.id === tab ? ' aria-current="page"' : "";
          var count = t.id === "mistakes" && mistakes ? ' <span class="count" aria-label="' + mistakes + ' შეცდომა">' + mistakes + "</span>" : "";
          return '<a class="tab" href="#/' + g + "/" + t.id + '"' + cur + ">" + icon(t.icon, 18) + " " + t.label + count + "</a>";
        }).join("") +
      "</nav>"
    );
  }

  function lessonItem(g, l) {
    var n = D.lessonQuestions(l.id).length;
    var read = S.isRead(l.id);
    return '<li><a class="lesson-link" href="#/' + g + "/lesson/" + l.id + '">' +
      '<span class="lesson-num">' + esc(l.id) + "</span>" +
      '<span class="lt">' + esc(l.title) + "<small>" + n + " კითხვა</small></span>" +
      (read ? '<span class="read-mark">' + icon("check", 18) + " წაკითხულია</span>" : '<span class="read-mark no" aria-label="ჯერ არ არის წაკითხული">○</span>') +
      "</a></li>";
  }

  /* ---------- თეორია ---------- */
  function viewTheory(g) {
    var html = '<div class="container page">' + gradeHeader(g, "theory") +
      '<div class="section-title"><h2>გაკვეთილები</h2><span class="muted">' + D.ownLessons(g).length + " გაკვეთილი</span></div>" +
      '<ul class="lesson-list">' + D.ownLessons(g).map(function (l) { return lessonItem(g, l); }).join("") + "</ul>";
    var extras = EXTRA_LESSONS.filter(function (x) { return x.grade === g; });
    if (extras.length) {
      html += '<div class="section-title" style="margin-top:26px"><h2>პრაქტიკული გაკვეთილები</h2><span class="muted">' + extras.length + " გაკვეთილი</span></div>" + extraList(extras, false);
    }
    D.includedGrades(g).forEach(function (gg) {
      var ls = D.ownLessons(gg);
      html += '<section class="card review-card" aria-labelledby="rev' + gg + '">' +
        '<h2 id="rev' + gg + '">გამეორება: ' + D.roman(gg) + " კლასის მასალა (ქვიზი 2)</h2>" +
        '<p class="prose">' + D.roman(g) + " კლასი ორ ქვიზს წერს. მეორე ქვიზი " + D.roman(gg) +
        " კლასის კითხვების იდენტურია, ამიტომ ეს გაკვეთილებიც გაიმეორე. წაკითხულია: " + S.readCount(ls) + "/" + ls.length + ".</p>" +
        '<ul class="lesson-list" style="margin:0">' + ls.map(function (l) { return lessonItem(g, l); }).join("") + "</ul></section>";
    });
    html += "</div>";
    app.innerHTML = html;
  }

  /* ---------- ვარჯიშის მენიუ ---------- */
  function viewPracticeMenu(g) {
    var pool = D.pool(g);
    var mist = S.mistakesIn(pool).length;
    var html = '<div class="container page">' + gradeHeader(g, "practice") +
      '<h2>ვარჯიში</h2><p class="prose muted">აირჩიე თემა. ყოველ პასუხს მაშინვე ნახავ, სწორია თუ არა, და ახსნას წაიკითხავ. კლავიატურით: 1–4 ან A–D.</p>' +
      '<div class="pick-grid">' +
        '<a class="pick amber" href="#/' + g + '/practice/all"><span class="p-icon">' + icon("shuffle", 24) + '</span><span class="p-text"><span class="p-title">ყველა თემა</span>' +
          '<span class="p-sub">' + EE.cfg.practiceSeriesLength + " შემთხვევითი კითხვა · სულ " + pool.length + " კითხვა</span></span>" + icon("right", 20) + "</a>" +
        '<a class="pick" href="#/' + g + '/practice/mistakes"' + (mist ? "" : ' aria-disabled="true" tabindex="-1"') + '><span class="p-icon">' + icon("refresh", 24) + '</span><span class="p-text"><span class="p-title">ჩემი შეცდომები</span>' +
          '<span class="p-sub">' + (mist ? mist + " კითხვა გასამეორებლად" : "შეცდომები ჯერ არ გაქვს") + "</span></span>" + icon("right", 20) + "</a>" +
      "</div>";
    var groups = [{ title: D.includedGrades(g).length ? "ქვიზი 1 — " + D.roman(g) + " კლასის თემები" : "თემების მიხედვით", lessons: D.ownLessons(g) }];
    D.includedGrades(g).forEach(function (gg) {
      groups.push({ title: "ქვიზი 2 — " + D.roman(gg) + " კლასის თემები", lessons: D.ownLessons(gg) });
    });
    groups.forEach(function (gr) {
      html += '<h3 class="group-title">' + esc(gr.title) + '</h3><ul class="lesson-list">' +
        gr.lessons.map(function (l) {
          var n = D.lessonQuestions(l.id).length;
          return '<li><a class="lesson-link" href="#/' + g + "/practice/" + l.id + '"><span class="lesson-num">' + esc(l.id) + "</span>" +
            '<span class="lt">' + esc(l.title) + "<small>" + n + " კითხვა</small></span>" + icon("right", 20) + "</a></li>";
        }).join("") + "</ul>";
    });
    html += "</div>";
    app.innerHTML = html;
  }

  /* ---------- ვარჯიშის სესია ---------- */
  function viewPracticeRun(g, sel) {
    var pool = D.pool(g);
    var title, qs, againFn = null;
    var lessonIds = D.allLessons(g).map(function (l) { return l.id; });
    function startAll() {
      return EE.quiz.balancedPick(pool, EE.cfg.practiceSeriesLength, false);
    }
    if (sel === "all") {
      title = "ყველა თემა";
      qs = startAll();
      againFn = function () { route(); };
    } else if (sel === "mistakes") {
      title = "ჩემი შეცდომების გამეორება";
      qs = EE.shuffle(S.mistakesIn(pool));
    } else if (lessonIds.indexOf(sel) >= 0) {
      var l = D.lesson(sel);
      title = l.id + " · " + l.title;
      qs = EE.shuffle(D.lessonQuestions(sel));
      againFn = function () { route(); };
    } else {
      location.replace("#/" + g + "/practice");
      return;
    }
    setTitle("ვარჯიში: " + title);
    app.innerHTML = '<div class="container page">' +
      crumbs([{ label: D.gradeTitle(g), href: "#/" + g + "/theory" }, { label: "ვარჯიში", href: "#/" + g + "/practice" }, { label: title }]) +
      '<h1 tabindex="-1" style="font-size:clamp(1.6rem,4.5vw,2.2rem)">' + EE.headText(title) + "</h1>" +
      '<div class="practice-root" style="max-width:820px"></div></div>';
    var root = app.querySelector(".practice-root");
    if (sel === "mistakes" && !qs.length) {
      root.innerHTML = '<div class="card empty-state"><div class="es-icon">' + icon("check", 32) + "</div><h2>შეცდომები არ გაქვს!</h2>" +
        '<p class="muted">აქ ჩნდება კითხვები, რომლებსაც არასწორად უპასუხებ.</p><a class="btn btn-primary" href="#/' + g + '/practice">ვარჯიშის მენიუ</a></div>';
      return;
    }
    EE.quiz.runPractice(root, {
      grade: g,
      questions: qs,
      backHref: "#/" + g + "/practice",
      backLabel: "ვარჯიშის მენიუ",
      againFn: againFn
    });
  }

  /* ---------- საცდელი ტესტი: შესავალი ---------- */
  function viewTestIntro(g) {
    var keys = testKeys(g);
    var html = '<div class="container page">' + gradeHeader(g, "test") +
      '<h2>საცდელი ტესტი</h2>' +
      '<p class="prose muted">ტესტი ნამდვილი ქვიზის მსგავსია: 20 კითხვა ყველა გაკვეთილიდან და 45 წუთი. სწორ პასუხებს ტესტის დასრულების შემდეგ ნახავ.</p>' +
      '<div class="test-cards' + (keys.length > 1 ? " two" : "") + '">';
    keys.forEach(function (key, i) {
      var n = i + 1;
      var st = S.getTest(key);
      var res = S.getResult(key);
      var poolN = testPool(g, n).filter(D.isMC).length;
      html += '<section class="card test-card" aria-labelledby="tt' + n + '">' +
        '<h2 id="tt' + n + '">' + esc(testTitle(g, n)) + "</h2>" +
        '<div class="facts"><span class="badge badge-accent">' + icon("list", 14) + " 20 კითხვა</span>" +
          '<span class="badge badge-accent">' + icon("clock", 14) + " 45 წუთი</span>" +
          '<span class="badge">' + poolN + " კითხვიდან შემთხვევით</span></div>" +
        '<ul class="rules"><li>ყოველ კითხვას 4 პასუხი აქვს, სწორია ერთი.</li><li>კითხვებს შორის გადასვლა და პასუხის შეცვლა შეგიძლია.</li><li>ტაიმერის გამორთვა შეიძლება.</li></ul>' +
        '<p><strong>საუკეთესო შედეგი:</strong> ' + bestText(key) + "</p>" +
        '<div class="btn-row">' +
          (st ? '<a class="btn btn-primary" href="#/' + g + "/test/" + n + '">' + icon("play", 18) + " გაგრძელება (" + Object.keys(st.answers).length + "/" + st.ids.length + ")</a>" +
                '<button type="button" class="btn btn-ghost restart" data-key="' + key + '" data-n="' + n + '">' + icon("refresh", 18) + " თავიდან დაწყება</button>"
              : '<button type="button" class="btn btn-primary start" data-key="' + key + '" data-n="' + n + '">' + icon("play", 18) + " ტესტის დაწყება</button>") +
          (res ? '<a class="btn btn-ghost" href="#/' + g + "/test/" + n + '/result">ბოლო შედეგი: ' + res.score + "/" + res.total + "</a>" : "") +
        "</div></section>";
    });
    html += "</div></div>";
    app.innerHTML = html;
    EE.$$(".start", app).forEach(function (b) {
      b.addEventListener("click", function () {
        var n = +b.getAttribute("data-n");
        S.setTest(b.getAttribute("data-key"), EE.quiz.newTest(testPool(g, n)));
        location.hash = "#/" + g + "/test/" + n;
      });
    });
    EE.$$(".restart", app).forEach(function (b) {
      b.addEventListener("click", function () {
        EE.confirm({ title: "თავიდან დაწყება?", text: "დაწყებული ტესტის პასუხები წაიშლება და ახალი კითხვები შეირჩევა.", ok: "თავიდან დაწყება", cancel: "გაუქმება" })
          .then(function (yes) {
            if (!yes) return;
            var n = +b.getAttribute("data-n");
            S.setTest(b.getAttribute("data-key"), EE.quiz.newTest(testPool(g, n)));
            location.hash = "#/" + g + "/test/" + n;
          });
      });
    });
  }

  /* ---------- საცდელი ტესტი: მიმდინარე ---------- */
  function viewTestRun(g, n) {
    var key = g + "-" + n;
    if (testKeys(g).indexOf(key) < 0) { location.replace("#/" + g + "/test"); return; }
    var st = S.getTest(key);
    var valid = st && st.ids && st.ids.length && st.ids.every(function (id) { return D.question(id); });
    if (!valid) S.setTest(key, EE.quiz.newTest(testPool(g, n)));
    var title = testTitle(g, n);
    setTitle(title);
    app.innerHTML = '<div class="container page">' +
      crumbs([{ label: D.gradeTitle(g), href: "#/" + g + "/theory" }, { label: "საცდელი ტესტი", href: "#/" + g + "/test" }, { label: n === 2 ? "ტესტი 2" : "ტესტი" }]) +
      '<h1 tabindex="-1" style="font-size:clamp(1.5rem,4.2vw,2.1rem)">' + esc(title) + "</h1>" +
      '<div class="test-root" style="max-width:860px"></div></div>';
    EE.quiz.runTest(app.querySelector(".test-root"), {
      grade: g, key: key, title: title,
      resultHref: "#/" + g + "/test/" + n + "/result"
    });
  }

  function viewTestResult(g, n) {
    var key = g + "-" + n;
    var res = S.getResult(key);
    if (!res) { location.replace("#/" + g + "/test"); return; }
    var title = testTitle(g, n);
    setTitle(title + " — შედეგი");
    app.innerHTML = '<div class="container page">' +
      crumbs([{ label: D.gradeTitle(g), href: "#/" + g + "/theory" }, { label: "საცდელი ტესტი", href: "#/" + g + "/test" }, { label: "შედეგი" }]) +
      '<div class="result-root" style="max-width:860px"></div></div>';
    var again = EE.el('<button type="button" class="btn btn-primary">' + icon("refresh", 18) + " ახალი ტესტი</button>");
    again.addEventListener("click", function () {
      S.setTest(key, EE.quiz.newTest(testPool(g, n)));
      location.hash = "#/" + g + "/test/" + n;
    });
    var actions = [again];
    if (res.items.some(function (x) { return !x.correct; })) {
      actions.push(EE.el('<a class="btn btn-amber" href="#/' + g + '/practice/mistakes">' + icon("target", 18) + " შეცდომების გამეორება</a>"));
    }
    actions.push(EE.el('<a class="btn btn-ghost" href="#/' + g + '/test">ტესტების გვერდი</a>'));
    EE.quiz.renderResult(app.querySelector(".result-root"), res, { title: title, best: S.best(key), actions: actions });
  }

  /* ---------- ჩემი შეცდომები ---------- */
  function viewMistakes(g) {
    var list = S.mistakesIn(D.pool(g));
    var html = '<div class="container page">' + gradeHeader(g, "mistakes") +
      '<div class="section-title"><h2>ჩემი შეცდომები</h2>' +
      (list.length ? '<a class="btn btn-amber" href="#/' + g + '/practice/mistakes">' + icon("refresh", 18) + " გაიმეორე ყველა</a>" : "") + "</div>";
    if (!list.length) {
      html += '<div class="card empty-state"><div class="es-icon">' + icon("check", 32) + "</div><h3>შეცდომები არ გაქვს</h3>" +
        '<p class="muted prose" style="margin:0 auto 14px">აქ ჩნდება კითხვები, რომლებსაც ვარჯიშში ან ტესტში არასწორად უპასუხებ. როცა იმავე კითხვას სწორად უპასუხებ, ის სიიდან გაქრება.</p>' +
        '<a class="btn btn-primary" href="#/' + g + '/practice">ვარჯიშზე გადასვლა</a></div>';
    } else {
      html += '<p class="muted prose">' + list.length + " კითხვა. კითხვა სიიდან ქრება, როცა მას სწორად უპასუხებ.</p>" +
        '<ul class="mistake-list">' + list.map(function (q) {
          var l = D.lesson(q.lesson);
          return '<li class="card mistake-item"><span class="badge">' + EE.headText(l.id + " · " + l.title) + "</span>" +
            '<p class="mi-stem">' + EE.rich(q.stem) + (q.code ? ' <span class="muted">(კოდით)</span>' : "") + "</p></li>";
        }).join("") + "</ul>";
    }
    html += '<section class="danger-zone" aria-labelledby="dz"><h2 id="dz">პროგრესის განულება</h2>' +
      '<p class="muted prose">წაიშლება ყველა კლასის პროგრესი: წაკითხული გაკვეთილები, ვარჯიშის სტატისტიკა, შეცდომები და ტესტის შედეგები.</p>' +
      '<button type="button" class="btn btn-ghost reset-btn">' + icon("trash", 18) + " პროგრესის განულება</button></section></div>";
    app.innerHTML = html;
    app.querySelector(".reset-btn").addEventListener("click", function () {
      EE.confirm({ title: "პროგრესის განულება", text: "დარწმუნებული ხარ? ყველა კლასის პროგრესი წაიშლება და მისი აღდგენა შეუძლებელია.", ok: "დიახ, წაშალე", cancel: "გაუქმება", danger: true })
        .then(function (yes) {
          if (!yes) return;
          S.reset();
          S.setLastGrade(g);
          route();
          EE.announce("პროგრესი განულდა");
        });
    });
  }

  /* ---------- გაკვეთილი ---------- */
  function viewLesson(g, id) {
    var all = D.allLessons(g);
    var idx = -1;
    all.forEach(function (l, i) { if (l.id === id) idx = i; });
    if (idx < 0) { location.replace("#/" + g + "/theory"); return; }
    var lesson = all[idx];
    var lg = D.lessonGrade(id);
    // შემდეგი/წინა — იმავე კლასის გაკვეთილებში
    var siblings = D.ownLessons(lg);
    var si = siblings.indexOf(lesson);
    var prev = siblings[si - 1], next = siblings[si + 1];
    var content = (EE.LESSONS && EE.LESSONS[id]) || null;
    setTitle(id + " " + lesson.title);

    var html = '<div class="container page">' +
      crumbs([{ label: D.gradeTitle(g), href: "#/" + g + "/theory" }, { label: "თეორია", href: "#/" + g + "/theory" }, { label: "გაკვეთილი " + id }]) +
      '<header class="lesson-head"><span class="kicker">გაკვეთილი ' + esc(id) + (lg !== g ? " · " + D.roman(lg) + " კლასის მასალა" : "") + "</span>" +
      '<h1 tabindex="-1">' + EE.headText(lesson.title) + "</h1></header>" +
      '<article class="lesson-body"></article></div>';
    app.innerHTML = html;
    var body = app.querySelector(".lesson-body");

    if (content) {
      if (content.intro) body.appendChild(EE.el('<p class="lead">' + content.intro + "</p>"));
      (content.blocks || []).forEach(function (b) {
        var type = b[0];
        if (type === "h") body.appendChild(EE.el("<h2>" + b[1] + "</h2>"));
        else if (type === "p") body.appendChild(EE.el("<p>" + b[1] + "</p>"));
        else if (type === "ex") body.appendChild(EE.el('<div class="example"><span class="ex-label">' + (b[2] || "მაგალითი") + "</span>" + b[1] + "</div>"));
        else if (type === "f") body.appendChild(EE.el('<div><span class="formula">' + b[1] + "</span></div>"));
        else if (type === "ul") body.appendChild(EE.el("<ul>" + b[1].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"));
        else if (type === "code") body.appendChild(EE.el('<pre class="code-block" tabindex="0"><code>' + esc(b[1]) + "</code></pre>"));
        else if (type === "html") body.appendChild(EE.el(b[1]));
        else if (type === "img") body.appendChild(EE.el('<figure class="lesson-fig"><img src="' + esc(b[1]) + '" alt="' + esc(b[2] || "") + '"><figcaption>' + esc(b[2] || "") + "</figcaption></figure>"));
        else if (type === "w") {
          var fn = EE.widgets && EE.widgets[b[1]];
          if (fn) {
            try { body.appendChild(fn(b[2] || {})); }
            catch (e) { if (window.console) console.warn("ვიჯეტის შეცდომა", b[1], e); }
          }
        }
      });
      if (content.remember && content.remember.length) {
        body.appendChild(EE.el('<aside class="remember" aria-labelledby="rem-' + id.replace(".", "-") + '"><h2 id="rem-' + id.replace(".", "-") + '">' + icon("bulb", 24) + " გახსოვდეს</h2><ul>" +
          content.remember.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></aside>"));
      }
    } else {
      body.appendChild(EE.el('<p class="notice">ამ გაკვეთილის ტექსტი მზადდება.</p>'));
    }

    // შეამოწმე თავი
    var qs = D.lessonQuestions(id).filter(D.isMC);
    var picks = EE.shuffle(qs).slice(0, 3);
    if (picks.length) {
      var sc = EE.el('<section class="selfcheck" aria-labelledby="sc-h"><h2 id="sc-h">' + icon("target", 24) + " შეამოწმე თავი</h2>" +
        '<p class="muted">' + picks.length + " კითხვა ამ გაკვეთილიდან. პასუხის არჩევისთანავე ნახავ, სწორია თუ არა.</p></section>");
      picks.forEach(function (q) {
        sc.appendChild(EE.quiz.interactiveQuestion(q, { grade: g, meta: { showLesson: false } }));
      });
      body.appendChild(sc);
    }

    // ქმედებები
    var read = S.isRead(id);
    var actions = EE.el('<div class="lesson-actions">' +
      '<button type="button" class="btn read-toggle" aria-pressed="' + read + '"></button>' +
      '<div class="btn-row"><a class="btn btn-amber" href="#/' + g + "/practice/" + id + '">' + icon("target", 18) + " ივარჯიშე ამ თემაზე</a></div>" +
      '<div class="btn-row">' +
        (prev ? '<a class="btn btn-ghost" href="#/' + g + "/lesson/" + prev.id + '" aria-label="წინა გაკვეთილი: ' + esc(prev.title) + '">' + icon("left", 18) + " წინა</a>" : "") +
        (next ? '<a class="btn btn-primary" href="#/' + g + "/lesson/" + next.id + '" aria-label="შემდეგი გაკვეთილი: ' + esc(next.title) + '">შემდეგი გაკვეთილი ' + icon("right", 18) + "</a>"
              : '<a class="btn btn-primary" href="#/' + g + '/theory">გაკვეთილების სია</a>') +
      "</div></div>");
    body.appendChild(actions);
    var rt = actions.querySelector(".read-toggle");
    function paintRead() {
      var r = S.isRead(id);
      rt.setAttribute("aria-pressed", String(r));
      rt.innerHTML = r ? icon("check", 18) + " წაკითხულია" : icon("book", 18) + " წავიკითხე";
    }
    rt.addEventListener("click", function () {
      S.setRead(id, !S.isRead(id));
      paintRead();
      EE.announce(S.isRead(id) ? "გაკვეთილი მოინიშნა წაკითხულად" : "ნიშანი მოიხსნა");
    });
    paintRead();
  }

  /* ---------- როუტერი ---------- */
  function route() {
    EE.runCleanups();
    var hash = location.hash.replace(/^#\/?/, "");
    var parts = hash.split("/").filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    var g = parts[0];
    try {
      if (!g || !D.grade(g)) {
        if (g) { location.replace("#/"); return; }
        viewHome();
      } else {
        setChrome(g);
        S.setLastGrade(g);
        var sec = parts[1] || "theory";
        setTitle(D.gradeTitle(g));
        if (sec === "theory") viewTheory(g);
        else if (sec === "practice" && parts[2]) viewPracticeRun(g, parts[2]);
        else if (sec === "practice") viewPracticeMenu(g);
        else if (sec === "test" && parts[2] && parts[3] === "result") viewTestResult(g, +parts[2]);
        else if (sec === "test" && parts[2]) viewTestRun(g, +parts[2]);
        else if (sec === "test") { setTitle(D.gradeTitle(g) + " — საცდელი ტესტი"); viewTestIntro(g); }
        else if (sec === "mistakes") { setTitle(D.gradeTitle(g) + " — ჩემი შეცდომები"); viewMistakes(g); }
        else if (sec === "lesson" && parts[2]) viewLesson(g, parts[2]);
        else { location.replace("#/" + g + "/theory"); return; }
      }
    } catch (err) {
      if (window.console) console.error(err);
      app.innerHTML = '<div class="container page"><p class="notice">რაღაც შეცდომა მოხდა. <a href="#/">მთავარ გვერდზე დაბრუნება</a></p></div>';
    }
    window.scrollTo(0, 0);
    var h1 = app.querySelector("h1");
    if (h1 && routedOnce) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); }
    routedOnce = true;
  }
  var routedOnce = false;

  // ძირის ტექსტი
  var tl = document.getElementById("teacherLine");
  if (EE.cfg.teacherName) { tl.textContent = "მასწავლებელი: " + EE.cfg.teacherName; tl.hidden = false; }

  EE.route = route;
  window.addEventListener("hashchange", route);
  route();
})();
