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

  /* ---------- ხატულები ---------- */
  var ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4"/><path d="M9 10h6M9 14h6M9 18h3"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>',
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    step: '<path d="M5 5v14l9-7z"/><path d="M18 5v14"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.2 6.3C3.6 8 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.7-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5V4a1.5 1.5 0 0 1 3 0v8M14 6.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.8 16a1.6 1.6 0 0 1 2.5-2L8 15.5"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'
  };
  EE.icon = function (name, size, filled) {
    var s = size || 20;
    var body = ICONS[name] || ICONS.bolt;
    var fill = filled || name === "play" || name === "bolt" ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    return '<svg aria-hidden="true" focusable="false" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" ' + fill + ">" + body + "</svg>";
  };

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
  EE.widgetShell = function (title, iconName) {
    var box = EE.el(
      '<section class="widget">' +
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
