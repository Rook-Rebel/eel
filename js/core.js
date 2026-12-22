/* ==========================================================
   core.js — დამხმარე ფუნქციები, მონაცემები, პროგრესი, დიალოგი
   ========================================================== */
(function () {
  "use strict";

  var EE = (window.EE = window.EE || {});
  var CFG = window.EE_CONFIG || {};
  EE.cfg = {
    teacherName: typeof CFG.teacherName === "string" ? CFG.teacherName.trim() : "",
    testQuestionCount: CFG.testQuestionCount || 20,
    testMinutes: CFG.testMinutes || 45,
    practiceSeriesLength: CFG.practiceSeriesLength || 10
  };

  /* ---------- ტექსტი ---------- */
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  EE.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };
  // `კოდი` → <code class="inline">კოდი</code>
  EE.rich = function (s) {
    return EE.esc(s).replace(/`([^`]+)`/g, '<code class="inline">$1</code>');
  };
  // სათაურის ფონტი (aa) ლათინურ პატარა ასოებს დიდებად ხატავს — კოდის სახელები
  // (pinMode, setup() …) რომ არ დამახინჯდეს, ასეთ სიტყვებს ტექსტის ფონტით ვაჩვენებთ.
  EE.headText = function (s) {
    var str = String(s == null ? "" : s), re = /[A-Za-z][A-Za-z0-9_\/().+-]*/g, out = "", last = 0, m;
    while ((m = re.exec(str))) {
      out += EE.esc(str.slice(last, m.index));
      out += /[a-z]/.test(m[0]) ? '<span class="lat">' + EE.esc(m[0]) + "</span>" : EE.esc(m[0]);
      last = re.lastIndex;
    }
    return out + EE.esc(str.slice(last));
  };
  EE.num = function (x, digits) {
    var d = digits == null ? 2 : digits;
    var r = Math.round(x * Math.pow(10, d)) / Math.pow(10, d);
    return String(r);
  };

  /* ---------- DOM ---------- */
  EE.$ = function (sel, root) { return (root || document).querySelector(sel); };
  EE.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  EE.el = function (html) {
    var t = document.createElement("template");
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  };
  EE.frag = function (html) {
    var t = document.createElement("template");
    t.innerHTML = String(html).trim();
    return t.content;
  };
  var uid = 0;
  EE.uid = function (p) { uid += 1; return (p || "u") + "-" + uid; };

  EE.navItem = function (nav, title, glyph, href) {
    var item = document.createElement(href ? "a" : "button");
    item.className = "nav-link";
    if (href) item.href = href;
    else {
      item.type = "button";
      item.setAttribute("aria-haspopup", "dialog");
    }
    if (nav.classList.contains("mobile-nav")) {
      item.setAttribute("aria-label", title);
      item.innerHTML = EE.dockIcon(glyph);
    } else {
      item.innerHTML = EE.icon(glyph, 19) + "<span>" + EE.esc(title) + "</span>";
    }
    return item;
  };

  EE.reducedMotion = function () {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
  };

  // ვიჯეტების ტაიმერების გასუფთავება გვერდის შეცვლისას
  var cleanups = [];
  EE.onCleanup = function (fn) { cleanups.push(fn); };
  EE.runCleanups = function () {
    var list = cleanups; cleanups = [];
    list.forEach(function (fn) { try { fn(); } catch (e) { /* უგულებელყოფა */ } });
  };
  EE.interval = function (fn, ms) { var id = setInterval(fn, ms); EE.onCleanup(function () { clearInterval(id); }); return id; };
  EE.timeout = function (fn, ms) { var id = setTimeout(fn, ms); EE.onCleanup(function () { clearTimeout(id); }); return id; };
  EE.raf = function (fn) {
    var alive = true, id;
    function loop(t) { if (!alive) return; fn(t); id = requestAnimationFrame(loop); }
    id = requestAnimationFrame(loop);
    var stop = function () { alive = false; cancelAnimationFrame(id); };
    EE.onCleanup(stop);
    return stop;
  };

  EE.announce = function (msg) {
    var r = document.getElementById("liveRegion");
    if (!r) return;
    r.textContent = "";
    setTimeout(function () { r.textContent = msg; }, 40);
  };

  /* ---------- შემთხვევითობა ---------- */
  EE.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  EE.randInt = function (min, max) { return min + Math.floor(Math.random() * (max - min + 1)); };
  EE.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  /* ---------- მონაცემები ---------- */
  var RAW = window.QUIZ_DATA || { grades: {} };
  var qById = {};
  var lessonById = {};
  var lessonGrade = {};
  Object.keys(RAW.grades).forEach(function (g) {
    var grade = RAW.grades[g];
    (grade.lessons || []).forEach(function (l, i) {
      lessonById[l.id] = l; lessonGrade[l.id] = g; l._index = i;
    });
    (grade.questions || []).forEach(function (q) { qById[q.id] = q; q._grade = g; });
  });

  var ROMAN = { "8": "VIII", "9": "IX", "10": "X" };
  EE.data = {
    raw: RAW,
    gradeIds: ["8", "9", "10"].filter(function (g) { return RAW.grades[g]; }),
    roman: function (g) { return ROMAN[g] || g; },
    grade: function (g) { return RAW.grades[g] || null; },
    gradeTitle: function (g) { return (RAW.grades[g] && RAW.grades[g].title) || (ROMAN[g] + " კლასი"); },
    question: function (id) { return qById[id] || null; },
    lesson: function (id) { return lessonById[id] || null; },
    lessonGrade: function (id) { return lessonGrade[id] || null; },
    ownLessons: function (g) { return (RAW.grades[g] && RAW.grades[g].lessons) || []; },
    includedGrades: function (g) { return (RAW.grades[g] && RAW.grades[g].include_grades) || []; },
    ownQuestions: function (g) { return (RAW.grades[g] && RAW.grades[g].questions) || []; },
    // კლასის ყველა კითხვა (X კლასს IX-ის კითხვებიც ემატება, დუბლიკატების გარეშე)
    pool: function (g) {
      var seen = {}; var out = [];
      [g].concat(EE.data.includedGrades(g)).forEach(function (gg) {
        EE.data.ownQuestions(gg).forEach(function (q) {
          if (!seen[q.id]) { seen[q.id] = true; out.push(q); }
        });
      });
      return out;
    },
    // ყველა გაკვეთილი, რომელიც ამ კლასის კონტექსტში ჩანს
    allLessons: function (g) {
      var out = EE.data.ownLessons(g).slice();
      EE.data.includedGrades(g).forEach(function (gg) { out = out.concat(EE.data.ownLessons(gg)); });
      return out;
    },
    lessonQuestions: function (id) {
      var g = lessonGrade[id];
      if (!g) return [];
      return EE.data.ownQuestions(g).filter(function (q) { return q.lesson === id; });
    },
    isMC: function (q) { return !q.type || q.type === "mc"; }
  };

  /* ---------- პროგრესი (localStorage) ---------- */
  var KEY = "ee-progress-v1";
  function fresh() {
    return { v: 1, lastGrade: null, read: {}, practice: {}, mistakes: {}, best: {}, tests: {}, results: {} };
  }
  var mem = fresh();
  var storageOK = true;
  (function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object") {
          var base = fresh();
          Object.keys(base).forEach(function (k) {
            if (obj[k] !== undefined && typeof obj[k] === typeof base[k]) base[k] = obj[k];
          });
          if (typeof obj.lastGrade === "string") base.lastGrade = obj.lastGrade;
          mem = base;
        }
      }
    } catch (e) { storageOK = false; }
  })();
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(mem)); storageOK = true; }
    catch (e) { storageOK = false; }
  }

  EE.store = {
    available: function () { return storageOK; },
    lastGrade: function () { return RAW.grades[mem.lastGrade] ? mem.lastGrade : null; },
    setLastGrade: function (g) { if (mem.lastGrade !== g) { mem.lastGrade = g; save(); } },

    isRead: function (id) { return !!mem.read[id]; },
    setRead: function (id, val) { if (val) mem.read[id] = Date.now(); else delete mem.read[id]; save(); },
    readCount: function (lessons) { return lessons.filter(function (l) { return mem.read[l.id]; }).length; },

    // პასუხის აღრიცხვა: შეცდომების სია + ვარჯიშის სტატისტიკა
    recordAnswer: function (grade, qid, correct, countPractice) {
      if (correct) delete mem.mistakes[qid];
      else mem.mistakes[qid] = Date.now();
      if (countPractice && grade) {
        var p = mem.practice[grade] || { a: 0, c: 0 };
        p.a += 1; if (correct) p.c += 1;
        mem.practice[grade] = p;
      }
      save();
    },
    practiceStats: function (g) { return mem.practice[g] || { a: 0, c: 0 }; },
    isMistake: function (qid) { return !!mem.mistakes[qid]; },
    mistakesIn: function (questions) {
      return questions
        .filter(function (q) { return mem.mistakes[q.id]; })
        .sort(function (a, b) { return mem.mistakes[b.id] - mem.mistakes[a.id]; });
    },

    best: function (key) { return mem.best[key] || null; },
    saveBest: function (key, score, total) {
      var cur = mem.best[key];
      var isNew = !cur || score > cur.score;
      if (isNew) mem.best[key] = { score: score, total: total, at: Date.now() };
      save();
      return isNew;
    },

    getTest: function (key) { return mem.tests[key] || null; },
    setTest: function (key, obj) { mem.tests[key] = obj; save(); },
    clearTest: function (key) { delete mem.tests[key]; save(); },
    getResult: function (key) { return mem.results[key] || null; },
    setResult: function (key, obj) { mem.results[key] = obj; save(); },

    reset: function () {
      mem = fresh();
      try { window.localStorage.removeItem(KEY); } catch (e) { /* უგულებელყოფა */ }
      save();
    }
  };

  /* ---------- გვერდზე ჩაშენებული დიალოგი ---------- */
  // buttons: [{label, value, kind: 'primary'|'ghost'|'danger', autofocus}]
  EE.dialog = function (opts) {
    return new Promise(function (resolve) {
      var titleId = EE.uid("dlg-t"), textId = EE.uid("dlg-d");
      var prevFocus = document.activeElement;
      var dlg = document.createElement("dialog");
      dlg.className = "ee-dialog";
      dlg.setAttribute("aria-labelledby", titleId);
      dlg.setAttribute("aria-describedby", textId);
      dlg.innerHTML =
        '<div class="dlg-body"><h2 id="' + titleId + '">' + EE.esc(opts.title) + "</h2>" +
        '<p id="' + textId + '">' + EE.esc(opts.text || "") + "</p></div>" +
        '<div class="dlg-actions"></div>';
      var actions = dlg.querySelector(".dlg-actions");
      var buttons = opts.buttons || [{ label: "კარგი", value: true, kind: "primary", autofocus: true }];
      var cancelValue = opts.cancelValue !== undefined ? opts.cancelValue : false;
      var wrapper = null;
      var done = false;
      function finish(val) {
        if (done) return; done = true;
        try { if (dlg.open && dlg.close) dlg.close(); } catch (e) { /* უგულებელყოფა */ }
        if (wrapper) wrapper.remove(); else dlg.remove();
        document.removeEventListener("keydown", onKey, true);
        if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus();
        resolve(val);
      }
      var focusBtn = null;
      buttons.forEach(function (b) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn " + (b.kind === "danger" ? "btn-danger" : b.kind === "primary" ? "btn-primary" : "btn-ghost");
        btn.textContent = b.label;
        btn.addEventListener("click", function () { finish(b.value); });
        actions.appendChild(btn);
        if (b.autofocus) focusBtn = btn;
      });
      function onKey(e) { if (e.key === "Escape") { e.preventDefault(); finish(cancelValue); } }
      dlg.addEventListener("cancel", function (e) { e.preventDefault(); finish(cancelValue); });
      if (typeof dlg.showModal === "function") {
        document.body.appendChild(dlg);
        dlg.showModal();
      } else {
        wrapper = document.createElement("div");
        wrapper.className = "dlg-fallback";
        wrapper.setAttribute("role", "dialog");
        wrapper.setAttribute("aria-modal", "true");
        wrapper.setAttribute("aria-labelledby", titleId);
        dlg.setAttribute("open", "");
        wrapper.appendChild(dlg);
        document.body.appendChild(wrapper);
      }
      document.addEventListener("keydown", onKey, true);
      (focusBtn || actions.querySelector("button")).focus();
    });
  };
  EE.confirm = function (o) {
    return EE.dialog({
      title: o.title,
      text: o.text,
      cancelValue: false,
      buttons: [
        { label: o.cancel || "გაუქმება", value: false, kind: "ghost", autofocus: true },
        { label: o.ok || "დიახ", value: true, kind: o.danger ? "danger" : "primary" }
      ]
    });
  };

  /* ---------- მცირე UI ნაწილები ---------- */
  EE.widgetShell = function (key) {
    var title = EE.catalog.instruments[key][0], iconName = EE.catalog.instruments[key][1];
    var box = EE.el(
      '<section class="widget" data-widget="' + key + '">' +
        '<div class="widget-head"><span class="w-icon">' + EE.icon(iconName || "hand", 18) + "</span>" +
        "<h3>" + EE.headText(title) + "</h3></div>" +
        '<div class="widget-body"></div>' +
      "</section>"
    );
    return { root: box, body: box.querySelector(".widget-body") };
  };

  // სლაიდერის შევსების ფერი (Chrome/Safari)
  EE.paintRange = function (input) {
    var min = +input.min || 0, max = +input.max || 100, v = +input.value;
    input.style.setProperty("--fill", ((v - min) / (max - min)) * 100 + "%");
  };
})();
