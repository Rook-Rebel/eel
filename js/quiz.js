/* ==========================================================
   quiz.js — კითხვის ჩვენება, ვარჯიშის და საცდელი ტესტის ძრავა
   ========================================================== */
(function () {
  "use strict";
  var EE = window.EE;
  var esc = EE.esc, rich = EE.rich, icon = EE.icon;
  var LETTERS = ["A", "B", "C", "D", "E", "F"];

  var Q = (EE.quiz = {});

  /* ---------- დამხმარეები ---------- */
  Q.optionOrder = function (q) {
    var idx = q.options.map(function (_, i) { return i; });
    return q.keep_order ? idx : EE.shuffle(idx);
  };

  // სურათის alt ზოგადია, რომ პასუხი არ გამჟღავნდეს
  function figureHTML(q) {
    if (!q.image) return "";
    var isGraph = /signal/.test(q.image);
    var alt = isGraph ? "სიგნალის გრაფიკი" : "ელექტრონული კომპონენტის ილუსტრაცია";
    var wide = /(arduino|breadboard|resistor|water|signal|ultrasonic|pir)/.test(q.image) ? " wide" : "";
    return '<figure class="q-figure' + wide + '"><img src="' + esc(q.image) + '" alt="' + alt + '" draggable="false"></figure>';
  }

  function stemHTML(q, stemId) {
    var h = '<p class="q-stem" id="' + stemId + '">' + rich(q.stem) + "</p>";
    if (q.code) h += EE.codeBlock(q.code);
    if (q.stem_after) h += '<p class="q-stem">' + rich(q.stem_after) + "</p>";
    h += figureHTML(q);
    return h;
  }

  function metaHTML(q, meta) {
    if (!meta) return "";
    var parts = [];
    if (meta.counter) parts.push('<span class="badge badge-accent">' + esc(meta.counter) + "</span>");
    if (meta.showLesson !== false) {
      var l = EE.data.lesson(q.lesson);
      if (l) parts.push('<span class="badge">' + EE.headText(l.id + " · " + l.title) + "</span>");
    }
    if (meta.showSource !== false && q.source === "quiz") parts.push('<span class="badge badge-amber">' + icon("flag", 14) + " ქვიზის კითხვა</span>");
    return parts.length ? '<div class="q-meta">' + parts.join("") + "</div>" : "";
  }

  function fmtNumber(x) {
    return String(x).replace(/\.0+$/, "");
  }
  function scoreRing(score, total, pct) {
    return '<div class="score-ring"><svg aria-hidden="true" viewBox="0 0 120 120">' +
      '<circle cx="60" cy="60" r="53"/><circle class="score-arc" cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="' + pct + ' 100"/></svg>' +
      '<div class="score-big">' + score + "<small>/" + total + "</small></div>" +
      '<div class="score-pct">' + pct + "%</div></div>";
  }
  // These small rings mirror the answered count, never the current question index.
  function progressRing(pct) {
    return '<svg class="progress-ring" aria-hidden="true" viewBox="0 0 36 36">' +
      '<circle cx="18" cy="18" r="15"/><circle class="progress-arc" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - pct) + '"/></svg>';
  }
  function updateProgress(root, count, total) {
    var pct = count * 100 / total;
    var bar = root.querySelector('[role="progressbar"]');
    bar.setAttribute("aria-valuenow", count);
    bar.firstElementChild.style.width = pct + "%";
    root.querySelector(".progress-arc").setAttribute("stroke-dashoffset", 100 - pct);
  }
  function explanation(q) {
    if (!q.explanation) return "";
    return '<div class="reason"><div>' + icon("bulb", 18) + ' რატომ არის ეს პასუხი სწორი?</div>' +
      '<p class="explain">' + rich(q.explanation) + '</p></div>';
  }
  // Derive the breakdown from the recorded verdicts. A skipped question still
  // counts against the score, but is shown separately from a wrong choice.
  function breakdown(items, grade) {
    var topics = new Map();
    var correct = 0, skipped = 0;
    items.forEach(function (item) {
      var question = EE.data.question(item.id);
      if (!question) return;
      if (!topics.has(question.lesson)) topics.set(question.lesson, { ok: 0, wrong: 0, skip: 0 });
      var stats = topics.get(question.lesson);
      if (item.correct) { stats.ok++; correct++; }
      else if (item.chosen === null) { stats.skip++; skipped++; }
      else stats.wrong++;
    });
    return '<section class="card analysis"><h2>შედეგები თემების მიხედვით</h2>' +
      '<div class="analysis-key"><span class="ok">' + icon("check", 16) + ' სწორი · ' + correct + '</span>' +
      '<span class="wrong">' + icon("x", 16) + ' მცდარი · ' + (items.length - correct - skipped) + '</span>' +
      (skipped ? '<span>' + icon("alert", 16) + ' უპასუხო · ' + skipped + '</span>' : "") + "</div>" +
      Array.from(topics.keys()).sort(function (a, b) {
        return a.localeCompare(b, "en", { numeric: true });
      }).map(function (id) {
        var t = topics.get(id), n = t.ok + t.wrong + t.skip;
        return '<a class="topic-result" href="#/' + (grade || EE.data.lessonGrade(id)) + '/lesson/' + id + '">' +
          '<span>' + esc(id + " · " + EE.data.lesson(id).title) + '</span>' +
          '<span class="topic-bars" aria-hidden="true">' + ["ok", "wrong", "skip"].map(function (key) {
            return t[key] ? '<i class="' + key + '" style="flex:' + t[key] + '"></i>' : "";
          }).join("") + '</span><span class="topic-count">' + t.ok + ' / ' + n +
          '<span class="visually-hidden"> სწორი, ' + t.wrong + ' მცდარი, ' + t.skip + ' უპასუხო</span></span>' + icon("forward", 17) + '</a>';
      }).join("") + "</section>";
  }
  function answerText(q, value) {
    if (EE.data.isMC(q)) return rich(q.options[value]);
    return esc(fmtNumber(value)) + (q.unit ? " " + esc(q.unit) : "");
  }
  Q.mistakeReview = function (q, chosen) {
    return '<details class="mistake-review"><summary>პასუხის ახსნა' + icon("chevron", 17) + '</summary>' +
      '<div class="r-answers">' + (chosen === undefined ? "" :
        '<div class="ra bad"><span class="ra-label">შენი პასუხი</span>' + answerText(q, chosen) + '</div>') +
      '<div class="ra ok"><span class="ra-label">სწორი პასუხი</span>' + answerText(q, q.answer) + '</div></div>' +
      explanation(q) + '</details>';
  };
  Q.questionPreview = function (q) { return stemHTML(q, EE.uid("stem")); };
  function parseNum(s) {
    var t = String(s || "").trim().replace(/\s+/g, "").replace(",", ".");
    if (!/^[-+]?\d*\.?\d+$/.test(t)) return NaN;
    return parseFloat(t);
  }
  Q.checkNumber = function (q, value) {
    var v = parseNum(value);
    if (isNaN(v)) return null;
    var tol = typeof q.tolerance === "number" ? q.tolerance : 1e-9;
    return Math.abs(v - q.answer) <= tol + 1e-12;
  };

  /* ---------- კითხვა მყისიერი შეფასებით (ვარჯიში, „შეამოწმე თავი“) ---------- */
  // opts: { grade, meta, onAnswered(correct), countPractice }
  Q.interactiveQuestion = function (q, opts) {
    opts = opts || {};
    var stemId = EE.uid("stem");
    var card = EE.el('<article class="q-card" aria-labelledby="' + stemId + '"></article>');
    var html = metaHTML(q, opts.meta) + stemHTML(q, stemId);
    var order = null;
    if (EE.data.isMC(q)) {
      order = Q.optionOrder(q);
      html += '<div class="options" role="group" aria-labelledby="' + stemId + '">';
      order.forEach(function (oi, pos) {
        html += '<button type="button" class="opt" data-oi="' + oi + '" data-pos="' + pos + '">' +
          '<span class="letter" aria-hidden="true">' + LETTERS[pos] + "</span>" +
          '<span class="visually-hidden">' + LETTERS[pos] + ". </span>" +
          '<span class="opt-text">' + rich(q.options[oi]) + "</span>" +
          '<span class="mark"></span></button>';
      });
      html += "</div>";
    } else {
      var inId = EE.uid("num");
      html += '<div class="num-answer">' +
        '<label class="visually-hidden" for="' + inId + '">შენი პასუხი (რიცხვი)</label>' +
        '<input class="text-input" id="' + inId + '" type="text" inputmode="decimal" autocomplete="off" placeholder="რიცხვი">' +
        (q.unit ? '<span class="unit">' + esc(q.unit) + "</span>" : "") +
        '<button type="button" class="btn btn-primary check-num">შემოწმება</button></div>' +
        '<p class="muted num-hint" style="margin:8px 0 0;font-size:.92rem">ათწილადი შეგიძლია წერტილით ან მძიმით ჩაწერო (მაგ. 2.5 ან 2,5).</p>';
    }
    html += '<div class="feedback" hidden></div>';
    card.innerHTML = html;

    var answered = false;
    var fb = card.querySelector(".feedback");

    function showFeedback(correct, correctText) {
      fb.hidden = false;
      fb.className = "feedback " + (correct ? "ok" : "bad");
      fb.setAttribute("role", "status");
      fb.innerHTML =
        '<div class="fb-title">' + icon(correct ? "check" : "x", 22) + (correct ? " სწორია!" : " არასწორია") + "</div>" +
        (correct ? "" : "<p>სწორი პასუხი: <strong>" + correctText + "</strong></p>") +
        explanation(q);
      EE.announce((correct ? "სწორია. " : "არასწორია. სწორი პასუხი: " + fb.querySelector("strong").textContent + ". ") + (q.explanation || "").replace(/`/g, ""));
    }

    function finish(correct, chosen) {
      answered = true;
      EE.store.recordAnswer(opts.grade, q.id, correct, opts.countPractice !== false);
      if (opts.onAnswered) opts.onAnswered(correct, chosen);
    }

    if (order) {
      var btns = EE.$$(".opt", card);
      btns.forEach(function (b) {
        b.addEventListener("click", function () {
          if (answered) return;
          var oi = +b.getAttribute("data-oi");
          var correct = oi === q.answer;
          btns.forEach(function (x) {
            var xoi = +x.getAttribute("data-oi");
            x.disabled = true;
            x.setAttribute("aria-disabled", "true");
            var mark = x.querySelector(".mark");
            if (xoi === q.answer) {
              x.classList.add("is-correct");
              mark.innerHTML = icon("check", 16) + " სწორი";
            } else if (x === b) {
              x.classList.add("is-wrong");
              mark.innerHTML = icon("x", 16) + " შენი პასუხი";
            } else {
              x.classList.add("is-faded");
            }
          });
          var correctPos = order.indexOf(q.answer);
          showFeedback(correct, LETTERS[correctPos] + " — " + rich(q.options[q.answer]));
          finish(correct, oi);
        });
      });
      card._pick = function (pos) { if (!answered && btns[pos]) btns[pos].click(); };
    } else {
      var input = card.querySelector("input");
      var checkBtn = card.querySelector(".check-num");
      var hint = card.querySelector(".num-hint");
      var doCheck = function () {
        if (answered) return;
        var res = Q.checkNumber(q, input.value);
        if (res === null) {
          hint.textContent = "ჩაწერე რიცხვი, მაგალითად 2.5";
          hint.style.color = "var(--bad)";
          input.focus();
          return;
        }
        input.disabled = true; checkBtn.disabled = true;
        showFeedback(res, esc(fmtNumber(q.answer)) + (q.unit ? " " + esc(q.unit) : ""));
        finish(res, parseNum(input.value));
      };
      checkBtn.addEventListener("click", doCheck);
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doCheck(); } });
      card._pick = function () {};
    }
    card._isAnswered = function () { return answered; };
    return card;
  };

  /* ---------- სერიის შერჩევა ---------- */
  // ყველა გაკვეთილი თანაბრად (round-robin), შედეგი — გაკვეთილების თანმიმდევრობით ან არეულად
  Q.balancedPick = function (questions, n, sortByLesson) {
    var byLesson = {}, lessons = [];
    questions.forEach(function (q) {
      if (!byLesson[q.lesson]) { byLesson[q.lesson] = []; lessons.push(q.lesson); }
      byLesson[q.lesson].push(q);
    });
    var quota = {};
    lessons.forEach(function (l) { quota[l] = 0; });
    var remaining = Math.min(n, questions.length);
    while (remaining > 0) {
      var round = EE.shuffle(lessons).filter(function (l) { return quota[l] < byLesson[l].length; });
      if (!round.length) break;
      for (var i = 0; i < round.length && remaining > 0; i++) { quota[round[i]] += 1; remaining -= 1; }
    }
    var picked = [];
    lessons.forEach(function (l) {
      picked = picked.concat(EE.shuffle(byLesson[l]).slice(0, quota[l]));
    });
    if (sortByLesson) {
      var lessonIndex = function (id) {
        var parts = id.split(".");
        return (+parts[0]) * 100 + (+parts[1]);
      };
      var grouped = {};
      picked.forEach(function (q) { (grouped[q.lesson] = grouped[q.lesson] || []).push(q); });
      return Object.keys(grouped)
        .sort(function (a, b) { return lessonIndex(a) - lessonIndex(b); })
        .reduce(function (acc, l) { return acc.concat(EE.shuffle(grouped[l])); }, []);
    }
    return EE.shuffle(picked);
  };

  /* ---------- ვარჯიშის სესია ---------- */
  // opts: { grade, questions:[q], title, backHref, backLabel, againFn }
  Q.runPractice = function (root, opts) {
    var list = opts.questions.slice();
    var idx = 0;
    var results = [];
    var current = null;

    function keyHandler(e) {
      if (!current || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      var k = e.key.toLowerCase();
      var map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      if (map[k] !== undefined && !current._isAnswered()) { e.preventDefault(); current._pick(map[k]); }
    }
    document.addEventListener("keydown", keyHandler);
    EE.onCleanup(function () { document.removeEventListener("keydown", keyHandler); });

    function renderQuestion() {
      var q = list[idx];
      var pct = idx * 100 / list.length;
      root.innerHTML =
        '<div class="progress-line">' + progressRing(pct) + '<span class="pl-text">' + (idx + 1) + " / " + list.length + "</span>" +
        '<div class="bar" role="progressbar" aria-label="სერიის პროგრესი" aria-valuemin="0" aria-valuemax="' + list.length +
        '" aria-valuenow="' + idx + '"><span style="width:' + pct + '%"></span></div></div>';
      current = Q.interactiveQuestion(q, {
        grade: opts.grade,
        meta: { counter: "კითხვა " + (idx + 1) + " / " + list.length },
        onAnswered: function (correct, chosen) {
          results.push({ id: q.id, correct: correct, chosen: chosen });
          updateProgress(root, idx + 1, list.length);
          next.hidden = false;
          next.focus({ preventScroll: true });
          var feedback = current.querySelector(".feedback");
          if (next.getBoundingClientRect().bottom > window.innerHeight - 95) {
            feedback.scrollIntoView({ block: "center", behavior: EE.reducedMotion() ? "instant" : "smooth" });
          }
        }
      });
      root.appendChild(current);
      var actions = EE.el(
        '<div class="q-actions"><a class="btn btn-ghost" href="' + esc(opts.backHref) + '">' + icon("left", 18) + " " + esc(opts.backLabel || "მენიუ") + "</a></div>"
      );
      var next = EE.el('<button type="button" class="btn btn-primary" hidden>' +
        (idx === list.length - 1 ? "შედეგის ნახვა " : "შემდეგი ") + icon("right", 18) + "</button>");
      next.addEventListener("click", function () {
        idx += 1;
        if (idx >= list.length) renderSummary(); else { renderQuestion(); focusTop(); }
      });
      actions.appendChild(next);
      root.appendChild(actions);
      var p = current.querySelector(".q-stem");
      if (p) { p.setAttribute("tabindex", "-1"); }
    }

    function focusTop() {
      var p = root.querySelector(".q-stem");
      if (p) { p.focus({ preventScroll: true }); }
      var top = root.getBoundingClientRect().top + EE.scrollPosition() - 96;
      if (EE.scrollPosition() > top) EE.scrollPage(Math.max(0, top));
    }

    function renderSummary() {
      current = null;
      var correct = results.filter(function (r) { return r.correct; }).length;
      var total = results.length;
      var pct = total ? Math.round((correct / total) * 100) : 0;
      var wrong = results.filter(function (r) { return !r.correct; });
      var msg = pct === 100 ? "შესანიშნავია! ყველა პასუხი სწორია." :
        pct >= 80 ? "ძალიან კარგია! ცოტაც და იდეალური იქნება." :
        pct >= 50 ? "კარგი დასაწყისია. გაიმეორე შეცდომები." :
        "არ დანებდე! ჯერ თეორია გადახედე, მერე ისევ ივარჯიშე.";
      var html =
        '<section class="card summary" aria-labelledby="sumTitle">' +
        '<h2 id="sumTitle" tabindex="-1">სერიის შედეგი</h2>' +
        scoreRing(correct, total, pct) +
        '<p class="muted" style="margin-top:10px">' + esc(msg) + "</p>" +
        '<div class="btn-row"></div></section>';
      root.innerHTML = html + breakdown(results, opts.grade);
      var row = root.querySelector(".btn-row");
      if (wrong.length) {
        var again = EE.el('<button type="button" class="btn btn-amber">' + icon("refresh", 18) + " შეცდომების გამეორება (" + wrong.length + ")</button>");
        again.addEventListener("click", function () {
          var qs = EE.shuffle(wrong.map(function (r) { return EE.data.question(r.id); }));
          Q.runPractice(root, Object.assign({}, opts, { questions: qs }));
        });
        row.appendChild(again);
      }
      if (opts.againFn) {
        var more = EE.el('<button type="button" class="btn btn-primary">' + icon("shuffle", 18) + " ახალი სერია</button>");
        more.addEventListener("click", function () { opts.againFn(); });
        row.appendChild(more);
      }
      row.appendChild(EE.el('<a class="btn btn-ghost" href="' + esc(opts.backHref) + '">' + esc(opts.backLabel || "მენიუ") + "</a>"));

      if (results.length) {
        var listEl = EE.el('<ol class="result-list"></ol>');
        results.forEach(function (r, i) {
          var q = EE.data.question(r.id);
          var li = EE.el('<li class="card result-item' + (r.correct ? "" : " wrong") + '">' +
            '<div class="r-head"><span class="r-num">კითხვა ' + (i + 1) + "</span>" +
            '<span class="r-verdict ' + (r.correct ? "ok" : "bad") + '">' + icon(r.correct ? "check" : "x", 18) + (r.correct ? " სწორი" : " შეცდომა") + "</span></div>" +
            Q.questionPreview(q) + Q.mistakeReview(q, r.correct ? undefined : r.chosen) + "</li>");
          listEl.appendChild(li);
        });
        root.appendChild(listEl);
      }
      var h = root.querySelector("#sumTitle");
      if (h) h.focus();
      EE.scrollPage(0);
    }

    if (!list.length) {
      root.innerHTML = '<div class="card empty-state"><p>ამ არჩევანში კითხვები არ არის.</p><a class="btn btn-primary" href="' + esc(opts.backHref) + '">უკან</a></div>';
      return;
    }
    renderQuestion();
  };

  /* ---------- საცდელი ტესტი ---------- */
  Q.newTest = function (pool) {
    var mc = pool.filter(EE.data.isMC);
    var picked = Q.balancedPick(mc, EE.cfg.testQuestionCount, true);
    return {
      ids: picked.map(function (q) { return q.id; }),
      orders: picked.map(function (q) { return Q.optionOrder(q); }),
      answers: {},
      current: 0,
      elapsed: 0,
      timerOn: true,
      created: Date.now()
    };
  };

  function fmtTime(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }
  Q.fmtTime = fmtTime;

  // opts: { grade, key, title, resultHref, backHref, onFinished }
  Q.runTest = function (root, opts) {
    var st = EE.store.getTest(opts.key);
    var limit = EE.cfg.testMinutes * 60 * 1000;
    var total = st.ids.length;
    var finished = false;

    root.innerHTML =
      '<div class="testbar" role="region" aria-label="ტესტის მართვა">' +
        '<div class="tb-left">' + progressRing(Object.keys(st.answers).length * 100 / total) + '<span class="tb-count"></span></div>' +
        '<div class="tb-right">' +
          '<span class="timer" role="timer" aria-live="off"></span>' +
          '<button type="button" class="btn btn-small btn-ghost timer-toggle"></button>' +
          '<button type="button" class="btn btn-small btn-primary finish-btn">' + icon("flag", 16) + " დასრულება</button>" +
        "</div>" +
        '<div class="bar" role="progressbar" aria-label="ნაპასუხები კითხვები" aria-valuemin="0" aria-valuemax="' + total + '"><span></span></div>' +
      "</div>" +
      '<div class="test-q"></div>' +
      '<div class="q-actions test-nav">' +
        '<button type="button" class="btn btn-ghost prev-btn">' + icon("left", 18) + " წინა</button>" +
        '<button type="button" class="btn btn-primary next-btn">შემდეგი ' + icon("right", 18) + "</button>" +
      "</div>" +
      '<section class="qmap-wrap" aria-labelledby="qmapTitle">' +
        '<h2 id="qmapTitle">კითხვების რუკა</h2>' +
        '<div class="qmap"></div>' +
        '<div class="qmap-legend"><span><i class="a"></i> ნაპასუხები ✓</span><span><i></i> უპასუხო</span><span><i class="c"></i> ახლანდელი</span></div>' +
      "</section>";

    var qBox = root.querySelector(".test-q");
    var timerEl = root.querySelector(".timer");
    var toggleBtn = root.querySelector(".timer-toggle");
    var countEl = root.querySelector(".tb-count");
    var mapEl = root.querySelector(".qmap");
    var prevBtn = root.querySelector(".prev-btn");
    var nextBtn = root.querySelector(".next-btn");

    function persist() { if (!finished) EE.store.setTest(opts.key, st); }
    function answeredCount() { return Object.keys(st.answers).length; }

    // რუკა
    var mapBtns = st.ids.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = String(i + 1);
      b.addEventListener("click", function () { go(i); });
      mapEl.appendChild(b);
      return b;
    });
    function refreshMap() {
      updateProgress(root, answeredCount(), total);
      mapBtns.forEach(function (b, i) {
        var a = st.answers[i] !== undefined;
        b.classList.toggle("answered", a);
        b.classList.toggle("current", i === st.current);
        b.setAttribute("aria-label", "კითხვა " + (i + 1) + (a ? ", ნაპასუხები" : ", უპასუხო"));
        if (i === st.current) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      countEl.innerHTML = "კითხვა " + (st.current + 1) + "/" + total +
        ' <span class="badge tb-answered">' + answeredCount() + " ნაპასუხები</span>";
    }

    function renderQ(focus) {
      var i = st.current;
      var q = EE.data.question(st.ids[i]);
      var order = st.orders[i];
      var stemId = EE.uid("stem");
      var name = EE.uid("opt");
      var html = '<article class="q-card" aria-labelledby="' + stemId + '">' +
        stemHTML(q, stemId) +
        '<div class="options" role="radiogroup" aria-labelledby="' + stemId + '">';
      order.forEach(function (oi, pos) {
        var checked = st.answers[i] === oi;
        html += '<label class="opt' + (checked ? " is-selected" : "") + '">' +
          '<input type="radio" class="visually-hidden" name="' + name + '" value="' + oi + '"' + (checked ? " checked" : "") + ">" +
          '<span class="letter" aria-hidden="true">' + LETTERS[pos] + "</span>" +
          '<span class="opt-text">' + rich(q.options[oi]) + "</span></label>";
      });
      html += "</div>";
      html += '<p class="muted" style="margin:12px 0 0;font-size:.92rem">' + icon("alert", 15) + " პასუხის შეცვლა ტესტის დასრულებამდე შეგიძლია.</p>";
      html += "</article>";
      qBox.innerHTML = html;
      EE.$$("input[type=radio]", qBox).forEach(function (inp) {
        inp.addEventListener("change", function () {
          st.answers[i] = +inp.value;
          EE.$$(".opt", qBox).forEach(function (l) { l.classList.toggle("is-selected", l.querySelector("input").checked); });
          persist();
          refreshMap();
        });
      });
      prevBtn.disabled = i === 0;
      if (i === total - 1) {
        nextBtn.innerHTML = icon("flag", 18) + " დასრულება";
        nextBtn.classList.add("is-finish");
      } else {
        nextBtn.innerHTML = "შემდეგი " + icon("right", 18);
        nextBtn.classList.remove("is-finish");
      }
      refreshMap();
      if (focus) {
        var stem = qBox.querySelector(".q-stem");
        stem.setAttribute("tabindex", "-1");
        stem.focus({ preventScroll: true });
        var top = qBox.getBoundingClientRect().top + EE.scrollPosition() - root.querySelector(".testbar").offsetHeight - 110;
        if (EE.scrollPosition() > top) EE.scrollPage(Math.max(0, top));
      }
    }

    function go(i) {
      if (i < 0 || i >= total) return;
      st.current = i;
      persist();
      renderQ(true);
    }
    prevBtn.addEventListener("click", function () { go(st.current - 1); });
    nextBtn.addEventListener("click", function () {
      if (st.current === total - 1) askFinish(); else go(st.current + 1);
    });

    // ტაიმერი — დრო მხოლოდ მაშინ ითვლება, როცა ტესტის გვერდი ღიაა
    var last = Date.now();
    var saveCounter = 0;
    function drawTimer() {
      if (st.timerOn) {
        var rem = limit - st.elapsed;
        timerEl.className = "timer" + (rem <= 5 * 60 * 1000 ? " low" : "");
        timerEl.innerHTML = icon("clock", 18) + " " + fmtTime(rem);
        timerEl.setAttribute("aria-label", "დარჩენილი დრო " + fmtTime(rem));
        toggleBtn.innerHTML = icon("eyeOff", 16) + ' <span class="tb-label">ტაიმერის გამორთვა</span>';
        toggleBtn.setAttribute("aria-label", "ტაიმერის გამორთვა");
      } else {
        timerEl.className = "timer off";
        timerEl.textContent = "ტაიმერი გამორთულია";
        timerEl.removeAttribute("aria-label");
        toggleBtn.innerHTML = icon("clock", 16) + ' <span class="tb-label">ტაიმერის ჩართვა</span>';
        toggleBtn.setAttribute("aria-label", "ტაიმერის ჩართვა");
      }
    }
    function tick() {
      var now = Date.now();
      if (st.timerOn && !finished) {
        st.elapsed += now - last;
        if (st.elapsed >= limit) { st.elapsed = limit; drawTimer(); finish(true); return; }
        saveCounter += 1;
        if (saveCounter % 10 === 0) persist();
      }
      last = now;
      drawTimer();
    }
    EE.interval(tick, 500);
    toggleBtn.addEventListener("click", function () {
      tick();
      st.timerOn = !st.timerOn;
      last = Date.now();
      persist();
      drawTimer();
      EE.announce(st.timerOn ? "ტაიმერი ჩაირთო" : "ტაიმერი გამოირთო");
    });
    var onHide = function () { tick(); persist(); };
    window.addEventListener("pagehide", onHide);
    EE.onCleanup(function () { window.removeEventListener("pagehide", onHide); if (!finished) { tick(); persist(); } });

    function askFinish() {
      var left = total - answeredCount();
      if (left > 0) {
        EE.confirm({
          title: "ტესტის დასრულება",
          text: (left === 1 ? "1 კითხვა" : left + " კითხვა") + " ჯერ უპასუხოა. უპასუხო კითხვა არასწორად ჩაითვლება. მაინც დაასრულებ?",
          ok: "დასრულება",
          cancel: "ტესტის გაგრძელება"
        }).then(function (yes) { if (yes) finish(false); });
      } else {
        finish(false);
      }
    }
    root.querySelector(".finish-btn").addEventListener("click", askFinish);

    function finish(timeUp) {
      if (finished) return;
      finished = true;
      var items = st.ids.map(function (id, i) {
        var q = EE.data.question(id);
        var chosen = st.answers[i] !== undefined ? st.answers[i] : null;
        var correct = chosen === q.answer;
        if (chosen !== null) EE.store.recordAnswer(opts.grade, id, correct, false);
        else EE.store.recordAnswer(opts.grade, id, false, false);
        return { id: id, order: st.orders[i], chosen: chosen, correct: correct };
      });
      var score = items.filter(function (x) { return x.correct; }).length;
      var isBest = EE.store.saveBest(opts.key, score, total);
      EE.store.setResult(opts.key, {
        items: items, score: score, total: total, timeUp: !!timeUp,
        elapsed: st.elapsed, timerOn: st.timerOn, finishedAt: Date.now(), newBest: isBest
      });
      EE.store.clearTest(opts.key);
      if (timeUp) {
        EE.dialog({
          title: "დრო ამოიწურა",
          text: EE.cfg.testMinutes + " წუთი გავიდა, ამიტომ ტესტი ავტომატურად დასრულდა. ახლა შედეგს ნახავ.",
          buttons: [{ label: "შედეგის ნახვა", value: true, kind: "primary", autofocus: true }],
          cancelValue: true
        }).then(function () { location.hash = opts.resultHref; });
      } else {
        location.hash = opts.resultHref;
      }
    }

    drawTimer();
    renderQ(false);
  };

  /* ---------- ტესტის შედეგი ---------- */
  Q.renderResult = function (root, res, opts) {
    var pct = Math.round((res.score / res.total) * 100);
    var mins = Math.floor(res.elapsed / 60000);
    var html =
      '<section class="card summary" aria-labelledby="resTitle">' +
        '<h1 id="resTitle" tabindex="-1" style="font-size:1.8rem">' + esc(opts.title) + " — შედეგი</h1>" +
        (res.timeUp ? '<p class="notice" style="display:inline-block">' + icon("clock", 18) + " დრო ამოიწურა — ტესტი ავტომატურად დასრულდა.</p>" : "") +
        scoreRing(res.score, res.total, pct) +
        (res.newBest && res.score > 0 ? '<p style="margin:10px 0 0"><span class="badge badge-ok">' + icon("trophy", 16) + " ახალი საუკეთესო შედეგი!</span></p>" : "") +
        '<div class="score-note">' + icon("bulb", 18) + " ნამდვილ ქვიზში 19–20 ქულა = 10-იანი</div>" +
        '<p class="muted" style="margin-top:12px">' + (res.timerOn || res.timeUp ? "დახარჯული დრო: " + mins + " წთ." : "ტაიმერი გამორთული იყო.") +
        (opts.best ? " · საუკეთესო შედეგი: " + opts.best.score + "/" + opts.best.total : "") + "</p>" +
        '<div class="btn-row res-actions"></div>' +
      "</section>" + breakdown(res.items, opts.grade) +
      '<div class="section-title" style="margin-top:28px"><h2>კითხვების მიმოხილვა</h2>' +
        '<div class="seg" role="group" aria-label="ფილტრი"><button type="button" class="txt" data-f="all" aria-pressed="true">ყველა</button><button type="button" class="txt" data-f="wrong" aria-pressed="false">მხოლოდ შეცდომები</button></div>' +
      "</div>" +
      '<ol class="result-list"></ol>';
    root.innerHTML = html;
    var row = root.querySelector(".res-actions");
    (opts.actions || []).forEach(function (a) { row.appendChild(a); });

    var listEl = root.querySelector(".result-list");
    res.items.forEach(function (it, i) {
      var q = EE.data.question(it.id);
      if (!q) return;
      var status = it.chosen === null ? "skipped" : it.correct ? "ok" : "wrong";
      var verdict = status === "ok" ? '<span class="r-verdict ok">' + icon("check", 18) + " სწორი</span>" :
        status === "wrong" ? '<span class="r-verdict bad">' + icon("x", 18) + " არასწორი</span>" :
        '<span class="r-verdict skip">' + icon("alert", 18) + " უპასუხო</span>";
      var letter = function (oi) { return LETTERS[it.order.indexOf(oi)]; };
      var li = EE.el('<li class="card result-item ' + (status === "ok" ? "" : status === "wrong" ? "wrong" : "skipped") + '" data-ok="' + (status === "ok") + '"></li>');
      var stemId = EE.uid("stem");
      li.innerHTML =
        '<div class="r-head"><span class="r-num">კითხვა ' + (i + 1) + "</span>" + verdict + "</div>" +
        stemHTML(q, stemId) +
        '<div class="r-answers">' +
          '<div class="ra ' + (status === "ok" ? "ok" : status === "wrong" ? "bad" : "") + '"><span class="ra-label">შენი პასუხი</span>' +
            (it.chosen === null ? "— პასუხი არ გაგიცია" : letter(it.chosen) + ". " + rich(q.options[it.chosen]) + (status === "ok" ? " ✓" : " ✗")) + "</div>" +
          (status === "ok" ? "" : '<div class="ra ok"><span class="ra-label">სწორი პასუხი</span>' + letter(q.answer) + ". " + rich(q.options[q.answer]) + " ✓</div>") +
        "</div>" +
        explanation(q);
      listEl.appendChild(li);
    });

    EE.$$(".seg button", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-f");
        EE.$$(".seg button", root).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        EE.$$(".result-item", listEl).forEach(function (li) {
          li.hidden = f === "wrong" && li.getAttribute("data-ok") === "true";
        });
      });
    });
  };
})();
