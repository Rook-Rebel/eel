/* ==========================================================
   widgets.js — ინტერაქტიული ელემენტები (საერთო + VIII კლასი)
   ყოველი ვიჯეტი: EE.widgets.name(opts) → DOM ელემენტი
   ========================================================== */
(function () {
  "use strict";
  var EE = window.EE;
  var esc = EE.esc, icon = EE.icon;
  var W = (EE.widgets = EE.widgets || {});
  var H = (EE.wh = {}); // დამხმარეები, რომლებსაც widgets2.js-იც იყენებს

  /* ---------- საერთო დამხმარეები ---------- */
  H.range = function (o) {
    var id = EE.uid("r");
    var el = EE.el(
      '<div class="field"><label for="' + id + '"><span>' + o.label + "</span><output for=\"" + id + '"></output></label>' +
      '<input type="range" id="' + id + '" min="' + o.min + '" max="' + o.max + '" step="' + (o.step || 1) + '" value="' + o.value + '"></div>'
    );
    var input = el.querySelector("input"), out = el.querySelector("output");
    function upd() {
      var t = o.fmt ? o.fmt(+input.value) : input.value;
      out.textContent = t;
      input.setAttribute("aria-valuetext", t);
      EE.paintRange(input);
    }
    input.addEventListener("input", function () { upd(); if (o.onInput) o.onInput(+input.value); });
    upd();
    return { el: el, input: input, value: function () { return +input.value; }, set: function (v) { input.value = v; upd(); } };
  };

  H.switchBtn = function (label, on, onChange, states) {
    states = states || ["გამორთ.", "ჩართ."];
    var b = EE.el('<button type="button" class="switch" role="switch" aria-checked="' + !!on + '"><span class="knob" aria-hidden="true"></span><span class="sw-label">' + label + '</span><span class="sw-state"></span></button>');
    var st = b.querySelector(".sw-state");
    function paint() { var v = b.getAttribute("aria-checked") === "true"; st.textContent = v ? states[1] : states[0]; }
    b.addEventListener("click", function () {
      var v = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", String(v));
      paint();
      if (onChange) onChange(v);
    });
    paint();
    b.setOn = function (v) { b.setAttribute("aria-checked", String(!!v)); paint(); };
    b.isOn = function () { return b.getAttribute("aria-checked") === "true"; };
    return b;
  };

  H.seg = function (label, options, value, onChange) {
    var el = EE.el('<div class="seg" role="group" aria-label="' + esc(label) + '"></div>');
    options.forEach(function (op) {
      var v = typeof op === "object" ? op.value : op;
      var t = typeof op === "object" ? op.label : op;
      var b = EE.el('<button type="button" aria-pressed="' + (v === value) + '"' + (/[ა-ჿ]/.test(t) ? ' class="txt"' : "") + ">" + esc(t) + "</button>");
      b.addEventListener("click", function () {
        EE.$$("button", el).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        onChange(v);
      });
      el.appendChild(b);
    });
    return el;
  };

  H.hl = EE.highlight;

  // კოდის ხაზები; opts.buttons=true → ყოველი ხაზი ღილაკია
  H.codeLines = function (lines, opts) {
    opts = opts || {};
    var pre = EE.el('<div class="code-lines" role="group"' + (opts.label ? ' aria-label="' + esc(opts.label) + '"' : "") + "></div>");
    if (!opts.buttons) pre.tabIndex = 0;
    var els = lines.map(function (ln, i) {
      var e;
      if (opts.buttons) {
        e = EE.el('<button type="button" class="ln" aria-pressed="false">' + (H.hl(ln) || " ") + "</button>");
        if (!ln.trim()) e.setAttribute("aria-label", "ცარიელი სტრიქონი");
        e.addEventListener("click", function () { if (opts.onPick) opts.onPick(i, e); });
        e.addEventListener("mouseenter", function () { if (opts.onPick) opts.onPick(i, e); });
        e.addEventListener("focus", function () { if (opts.onPick) opts.onPick(i, e); });
      } else {
        e = EE.el('<span class="ln">' + (H.hl(ln) || " ") + "</span>");
      }
      pre.appendChild(e);
      return e;
    });
    pre.id = EE.uid("live-code");
    var block = EE.el('<div class="snippet live-code">' + EE.codeToolbar(pre.id) + '</div>');
    block.appendChild(pre);
    return {
      el: block,
      lines: els,
      clear: function () { els.forEach(function (e) { e.classList.remove("active", "dim", "hit"); if (opts.buttons) e.setAttribute("aria-pressed", "false"); }); },
      active: function (i) { els.forEach(function (e, j) { e.classList.toggle("active", j === i); }); },
      mark: function (i, cls, on) { if (els[i]) els[i].classList.toggle(cls, on !== false); },
      setText: function (i, txt) { if (els[i]) els[i].innerHTML = H.hl(txt) || " "; }
    };
  };

  // LED (SVG ჯგუფი). color: 'red' | 'amber' | 'green'
  H.ledSVG = function (cx, cy, r, color, extraClass) {
    var col = { red: ["#ff5a52", "#b91c1c"], amber: ["#ffbf1f", "#c27803"], green: ["#33d17a", "#15803d"] }[color || "red"];
    return '<g class="sim-led ' + (extraClass || "") + '" data-on="#' + col[0] + '">' +
      '<circle class="glow" cx="' + cx + '" cy="' + cy + '" r="' + (r * 2.1) + '" fill="' + col[0] + '"/>' +
      '<path class="lens" d="M' + (cx - r) + " " + (cy + r * 0.9) + " V" + cy + " A" + r + " " + r + " 0 0 1 " + (cx + r) + " " + cy + " V" + (cy + r * 0.9) + ' Z" data-c1="' + col[0] + '" data-c2="' + col[1] + '"/>' +
      '<rect class="rim" x="' + (cx - r * 1.2) + '" y="' + (cy + r * 0.9) + '" width="' + (r * 2.4) + '" height="' + (r * 0.35) + '" rx="1.5"/>' +
      "</g>";
  };
  H.setLed = function (g, on, level) {
    if (!g) return;
    var lens = g.querySelector(".lens"), glow = g.querySelector(".glow");
    var lv = level == null ? 1 : Math.max(0, Math.min(1, level));
    g.classList.toggle("on", !!on);
    lens.style.fill = on ? lens.getAttribute("data-c1") : "";
    lens.style.stroke = on ? lens.getAttribute("data-c2") : "";
    lens.style.fillOpacity = on ? String(0.45 + 0.55 * lv) : "";
    glow.style.opacity = on ? String(0.12 + 0.45 * lv) : "0";
  };

  H.status = function () {
    var el = EE.el('<div class="status-line" role="status"><span class="dot" aria-hidden="true"></span><span class="st-text"></span></div>');
    return {
      el: el,
      set: function (text, kind) { el.className = "status-line" + (kind ? " " + kind : ""); el.querySelector(".st-text").innerHTML = text; }
    };
  };

  H.svgPt = function (svg, evt) {
    var pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };

  /* =====================================================
     8.1 ატომის მოდელი
     ===================================================== */
  W.atomModel = function () {
    var sh = EE.widgetShell("atomModel");
    var info = {
      p: { name: "პროტონი", charge: "დადებითი (+)", where: "ატომის ბირთვში.", extra: "პროტონების რაოდენობა განსაზღვრავს, რომელი ელემენტია ატომი." },
      n: { name: "ნეიტრონი", charge: "არ აქვს — ნეიტრალურია", where: "ბირთვში, პროტონებთან ერთად.", extra: "ნეიტრონი ბირთვს „აწებებს“ და მას მყარს ხდის." },
      e: { name: "ელექტრონი", charge: "უარყოფითი (−)", where: "ბირთვის გარშემო მოძრაობს.", extra: "ელექტრონი ძალიან მსუბუქია. სადენში დენს სწორედ ელექტრონები ქმნიან." }
    };
    var spin = !EE.reducedMotion();
    var nucleus = [
      ["n", -15, -9], ["p", 13, -12], ["n", 15, 10], ["p", -13, 13], ["n", 0, 0], ["p", 1, -24], ["n", -1, 24]
    ];
    var svg =
      '<svg viewBox="0 0 360 260" role="img" aria-label="ატომის მოდელი: ბირთვი პროტონებით და ნეიტრონებით, გარშემო ელექტრონები">' +
      '<g fill="none" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="4 5">' +
        '<ellipse cx="180" cy="130" rx="70" ry="70"/><ellipse cx="180" cy="130" rx="118" ry="112"/></g>' +
      '<g class="nuc">' + nucleus.map(function (p) {
        var isP = p[0] === "p";
        return '<g class="part hot" data-k="' + p[0] + '"><circle cx="' + (180 + p[1]) + '" cy="' + (130 + p[2]) + '" r="13" fill="' + (isP ? "#ef4444" : "#94a3b8") + '" stroke="#fff" stroke-width="2"/>' +
          (isP ? '<text x="' + (180 + p[1]) + '" y="' + (130 + p[2] + 5) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" style="pointer-events:none">+</text>' : "") + "</g>";
      }).join("") + "</g>" +
      '<g class="orbit o1">' + [0, 180].map(function (a) {
        var x = 180 + 70 * Math.cos(a * Math.PI / 180), y = 130 + 70 * Math.sin(a * Math.PI / 180);
        return '<g class="part hot" data-k="e"><circle cx="' + x + '" cy="' + y + '" r="10" fill="#3b82f6" stroke="#fff" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" style="pointer-events:none">−</text></g>';
      }).join("") + "</g>" +
      '<g class="orbit o2">' + [60].map(function (a) {
        var x = 180 + 118 * Math.cos(a * Math.PI / 180), y = 130 + 112 * Math.sin(a * Math.PI / 180);
        return '<g class="part hot" data-k="e"><circle cx="' + x + '" cy="' + y + '" r="10" fill="#3b82f6" stroke="#fff" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" style="pointer-events:none">−</text></g>';
      }).join("") + "</g>" +
      "</svg>";
    sh.body.innerHTML =
      '<p class="widget-hint">დააჭირე ნაწილაკს სურათზე ან ღილაკს ქვემოთ — ნახავ მის სახელს და მუხტს.</p>' +
      '<div class="w-stage tall">' + svg + "</div>" +
      '<div class="chips" role="group" aria-label="ნაწილაკები">' +
        '<button type="button" class="chip" data-k="p" aria-pressed="false"><span style="color:#ef4444">●</span> პროტონი</button>' +
        '<button type="button" class="chip" data-k="n" aria-pressed="false"><span style="color:#94a3b8">●</span> ნეიტრონი</button>' +
        '<button type="button" class="chip" data-k="e" aria-pressed="false"><span style="color:#3b82f6">●</span> ელექტრონი</button>' +
      "</div>" +
      '<div class="info-panel" aria-live="polite"><h4>აირჩიე ნაწილაკი</h4><p>ამ ატომს 3 პროტონი, 4 ნეიტრონი და 3 ელექტრონი აქვს. დადებითი და უარყოფითი მუხტი თანაბარია, ამიტომ ატომი მთლიანობაში ნეიტრალურია.</p></div>';
    var panel = sh.body.querySelector(".info-panel");
    var parts = EE.$$(".part", sh.body);
    var chips = EE.$$(".chip", sh.body);
    function show(k) {
      var d = info[k];
      panel.innerHTML = "<h4>" + d.name + "</h4><p><strong>მუხტი:</strong> " + d.charge + "<br><strong>სად არის:</strong> " + d.where + "<br>" + d.extra + "</p>";
      parts.forEach(function (p) { p.style.opacity = p.getAttribute("data-k") === k ? "1" : ".35"; });
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-k") === k)); });
    }
    parts.forEach(function (p) { p.addEventListener("click", function () { show(p.getAttribute("data-k")); }); });
    chips.forEach(function (c) { c.addEventListener("click", function () { show(c.getAttribute("data-k")); }); });

    if (spin) {
      var o1 = sh.body.querySelector(".o1"), o2 = sh.body.querySelector(".o2");
      var t0 = null;
      EE.raf(function (t) {
        if (t0 === null) t0 = t;
        var s = (t - t0) / 1000;
        o1.setAttribute("transform", "rotate(" + (s * 40) % 360 + " 180 130)");
        o2.setAttribute("transform", "rotate(" + (-s * 22) % 360 + " 180 130)");
      });
    }
    return sh.root;
  };

  /* =====================================================
     8.1 მუხტების თამაში
     ===================================================== */
  W.chargeGame = function () {
    var sh = EE.widgetShell("chargeGame");
    sh.body.innerHTML =
      '<p class="widget-hint">შეუცვალე ბურთულებს მუხტის ნიშანი და ნახე, მიიზიდება თუ განიზიდება ისინი.</p>' +
      '<div class="w-stage"><svg viewBox="0 0 360 150" role="img" aria-label="ორი დამუხტული ბურთულა">' +
        '<line x1="20" y1="118" x2="340" y2="118" stroke="var(--border-strong)" stroke-width="2"/>' +
        '<g class="ballA" style="transition:transform .6s cubic-bezier(.3,1.4,.5,1)"><circle cx="0" cy="75" r="30"/><text x="0" y="86" text-anchor="middle" font-size="34" font-weight="700" fill="#fff" class="sA">+</text>' +
          '<path class="arrA" d="" stroke="var(--amber-strong)" stroke-width="4" fill="none" stroke-linecap="round"/></g>' +
        '<g class="ballB" style="transition:transform .6s cubic-bezier(.3,1.4,.5,1)"><circle cx="0" cy="75" r="30"/><text x="0" y="86" text-anchor="middle" font-size="34" font-weight="700" fill="#fff" class="sB">−</text>' +
          '<path class="arrB" d="" stroke="var(--amber-strong)" stroke-width="4" fill="none" stroke-linecap="round"/></g>' +
        '<text x="180" y="142" text-anchor="middle" class="svg-text" font-size="14" fill="var(--muted)">A ↔ B</text>' +
      "</svg></div>" +
      '<div class="w-row"><button type="button" class="btn btn-ghost bA"></button><button type="button" class="btn btn-ghost bB"></button></div>';
    var st = H.status();
    sh.body.appendChild(st.el);
    var signs = { A: "+", B: "−" };
    var gA = sh.body.querySelector(".ballA"), gB = sh.body.querySelector(".ballB");
    function paint() {
      var same = signs.A === signs.B;
      var xa = same ? 55 : 140, xb = same ? 305 : 220;
      gA.style.transform = "translateX(" + xa + "px)";
      gB.style.transform = "translateX(" + xb + "px)";
      // SVG transform-ის მხარდაჭერა ძველ ბრაუზერებში
      gA.setAttribute("transform", "translate(" + xa + " 0)");
      gB.setAttribute("transform", "translate(" + xb + " 0)");
      gA.querySelector("circle").setAttribute("fill", signs.A === "+" ? "#ef4444" : "#3b82f6");
      gB.querySelector("circle").setAttribute("fill", signs.B === "+" ? "#ef4444" : "#3b82f6");
      sh.body.querySelector(".sA").textContent = signs.A;
      sh.body.querySelector(".sB").textContent = signs.B;
      // ძალის ისრები
      var a = same ? "M-38 75 h-18 m6 -6 l-6 6 6 6" : "M38 75 h18 m-6 -6 l6 6 -6 6";
      var b = same ? "M38 75 h18 m-6 -6 l6 6 -6 6" : "M-38 75 h-18 m6 -6 l-6 6 6 6";
      sh.body.querySelector(".arrA").setAttribute("d", a);
      sh.body.querySelector(".arrB").setAttribute("d", b);
      sh.body.querySelector(".bA").innerHTML = "ბურთულა A: <b>" + (signs.A === "+" ? "+ (დადებითი)" : "− (უარყოფითი)") + "</b>";
      sh.body.querySelector(".bB").innerHTML = "ბურთულა B: <b>" + (signs.B === "+" ? "+ (დადებითი)" : "− (უარყოფითი)") + "</b>";
      st.set(same ? "<strong>ერთნაირი მუხტები</strong> (" + signs.A + " და " + signs.B + ") — ბურთულები ერთმანეთს <strong>განიზიდავენ</strong>."
        : "<strong>საწინააღმდეგო მუხტები</strong> (" + signs.A + " და " + signs.B + ") — ბურთულები ერთმანეთს <strong>მიიზიდავენ</strong>.", "on");
    }
    gA.style.transform = "translateX(140px)"; gB.style.transform = "translateX(220px)";
    sh.body.querySelector(".bA").addEventListener("click", function () { signs.A = signs.A === "+" ? "−" : "+"; paint(); });
    sh.body.querySelector(".bB").addEventListener("click", function () { signs.B = signs.B === "+" ? "−" : "+"; paint(); });
    paint();
    return sh.root;
  };

  /* =====================================================
     8.2 წრედის სიმულატორი
     ===================================================== */
  W.circuitSim = function () {
    var sh = EE.widgetShell("circuitSim");
    var gid = EE.uid("g");
    sh.body.innerHTML =
      '<p class="widget-hint">ჩართე ჩამრთველი. მერე სადენი „გაჭერი“ (დააჭირე ქვედა სადენს ან ღილაკს) და ნახე, რა მოხდება.</p>' +
      '<div class="w-stage"><svg viewBox="0 0 360 240" role="img" aria-label="ელექტრული წრედი: ბატარეა, ნათურა, ჩამრთველი და სადენები">' +
        '<defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#fbbf24" stop-opacity=".55"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></radialGradient></defs>' +
        '<path class="loop wire" d="M40 140 V200 H320 V40 H40 V100"/>' +
        // ბატარეა
        '<rect x="14" y="98" width="52" height="44" fill="var(--surface-2)"/>' +
        '<line x1="20" y1="112" x2="60" y2="112" stroke="var(--text)" stroke-width="3"/>' +
        '<line x1="30" y1="128" x2="50" y2="128" stroke="var(--text)" stroke-width="7"/>' +
        '<line x1="40" y1="100" x2="40" y2="112" class="wire"/><line x1="40" y1="128" x2="40" y2="140" class="wire"/>' +
        '<text x="68" y="108" class="svg-text" font-size="16" fill="#dc2626">+</text><text x="68" y="138" class="svg-text" font-size="18" fill="#2563eb">−</text>' +
        '<text x="50" y="162" class="svg-text" font-size="12" fill="var(--muted)">ბატარეა</text>' +
        // ნათურა
        '<circle class="halo" cx="180" cy="40" r="48" fill="url(#' + gid + ')" opacity="0"/>' +
        '<circle cx="180" cy="40" r="18" fill="var(--surface)" stroke="var(--text)" stroke-width="3" class="bulb"/>' +
        '<path d="M167 27 L193 53 M193 27 L167 53" stroke="var(--text)" stroke-width="2.5" class="fil"/>' +
        '<text x="180" y="82" text-anchor="middle" class="svg-text" font-size="12" fill="var(--muted)">ნათურა</text>' +
        // ჩამრთველი
        '<rect x="306" y="96" width="30" height="48" fill="var(--surface-2)"/>' +
        '<circle cx="320" cy="100" r="4" fill="var(--text)"/><circle cx="320" cy="140" r="4" fill="var(--text)"/>' +
        '<line class="lever" x1="320" y1="140" x2="320" y2="100" stroke="var(--text)" stroke-width="4" stroke-linecap="round" style="transition:transform .25s ease;transform-origin:320px 140px"/>' +
        '<text x="310" y="166" text-anchor="end" class="svg-text" font-size="12" fill="var(--muted)">ჩამრთველი</text>' +
        // გაჭრის ადგილი
        '<g class="cutzone hot" tabindex="-1"><rect x="150" y="186" width="60" height="28" fill="transparent"/>' +
          '<rect class="gap" x="170" y="190" width="20" height="20" fill="var(--surface-2)" opacity="0"/>' +
          '<text class="scissors" x="180" y="232" text-anchor="middle" font-size="14" class="svg-text" fill="var(--bad)" opacity="0">✂ გაჭრილია</text></g>' +
        '<g class="electrons"></g>' +
      "</svg></div>" +
      '<div class="w-row ctrls"></div>';
    var stage = sh.body.querySelector("svg");
    var path = stage.querySelector(".loop");
    var lever = stage.querySelector(".lever");
    var eG = stage.querySelector(".electrons");
    var st = H.status();
    sh.body.appendChild(st.el);
    var state = { on: false, cut: false };
    var sw = H.switchBtn("ჩამრთველი", false, function (v) { state.on = v; paint(); });
    var cutBtn = EE.el('<button type="button" class="btn btn-ghost" aria-pressed="false">✂ სადენის გაჭრა</button>');
    cutBtn.addEventListener("click", function () { state.cut = !state.cut; paint(); });
    stage.querySelector(".cutzone").addEventListener("click", function () { state.cut = !state.cut; paint(); });
    sh.body.querySelector(".ctrls").appendChild(sw);
    sh.body.querySelector(".ctrls").appendChild(cutBtn);
    var voltage = H.range({ label: "წყაროს ძაბვა", min: 1, max: 9, step: .5, value: 4.5,
      fmt: function (v) { return v + " V"; }, onInput: paint });
    sh.body.insertBefore(voltage.el, st.el);

    var L = path.getTotalLength ? path.getTotalLength() : 760;
    var N = 16, offset = 0;
    var dots = [];
    for (var i = 0; i < N; i++) {
      var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("r", "4.5");
      c.setAttribute("fill", "#3b82f6");
      eG.appendChild(c);
      dots.push(c);
    }
    function placeDots() {
      dots.forEach(function (d, i) {
        var s = ((i / N) * L + offset) % L;
        var p = path.getPointAtLength(s);
        // ბატარეის და ჩამრთველის შიგნით არ ვაჩვენებთ
        d.setAttribute("cx", p.x); d.setAttribute("cy", p.y);
      });
    }
    function closed() { return state.on && !state.cut; }
    function paint() {
      var on = closed();
      lever.style.transform = state.on ? "rotate(0deg)" : "rotate(-38deg)";
      stage.querySelector(".gap").setAttribute("opacity", state.cut ? "1" : "0");
      stage.querySelector(".scissors").setAttribute("opacity", state.cut ? "1" : "0");
      stage.querySelector(".halo").setAttribute("opacity", on ? voltage.value() / 9 : "0");
      stage.querySelector(".bulb").setAttribute("fill", on ? "#fde68a" : "var(--surface)");
      path.classList.toggle("live", on);
      cutBtn.setAttribute("aria-pressed", String(state.cut));
      cutBtn.innerHTML = state.cut ? "🔧 სადენის შეკეთება" : "✂ სადენის გაჭრა";
      dots.forEach(function (d) { d.setAttribute("opacity", on ? "1" : ".45"); });
      if (on) st.set("წრედი <strong>ჩაკეტილია</strong> — დენი გადის, ელექტრონები მოწესრიგებულად მოძრაობენ და ნათურა ანთია.", "on");
      else if (state.cut) st.set("სადენი <strong>გაწყვეტილია</strong> — წრედი ღიაა, დენი არ გადის, ნათურა არ ანთია.", "");
      else st.set("ჩამრთველი <strong>გამორთულია</strong> — წრედი ღიაა, დენი არ გადის, ნათურა არ ანთია.", "");
    }
    placeDots();
    if (!EE.reducedMotion()) {
      var last = null;
      EE.raf(function (t) {
        if (last === null) last = t;
        var dt = (t - last) / 1000; last = t;
        if (closed() && sh.root.isConnected && !EE.reducedMotion()) {
          offset = (offset + dt * 12 * voltage.value()) % L; placeDots();
        }
      });
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     8.3 შეაერთე LED სწორად
     ===================================================== */
  W.ledPolarity = function () {
    var sh = EE.widgetShell("ledPolarity");
    sh.body.innerHTML =
      '<p class="widget-hint">LED დენს მხოლოდ ერთი მიმართულებით ატარებს. შემოაბრუნე LED და იპოვე სწორი მდგომარეობა.</p>' +
      '<div class="w-stage"><svg viewBox="0 0 340 225" role="img" aria-label="ბატარეა, რეზისტორი და LED">' +
        '<path class="wire" d="M50 160 V40 H100"/>' +
        '<rect x="100" y="30" width="56" height="20" rx="8" fill="#e8d5b5" stroke="var(--text)" stroke-width="2"/>' +
        '<rect x="112" y="30" width="5" height="20" fill="#dc2626"/><rect x="123" y="30" width="5" height="20" fill="#dc2626"/><rect x="134" y="30" width="5" height="20" fill="#78350f"/>' +
        '<text x="128" y="22" text-anchor="middle" font-size="12" class="svg-text" fill="var(--muted)">220 Ω</text>' +
        '<path class="wire" d="M156 40 H196 V140"/>' +
        '<path class="wire" d="M244 140 H300 V205 H74 V188"/>' +
        '<rect x="30" y="160" width="60" height="28" rx="4" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>' +
        '<text x="44" y="180" font-size="16" class="svg-text" fill="#dc2626">+</text><text x="68" y="180" font-size="18" class="svg-text" fill="#2563eb">−</text>' +
        '<text x="96" y="182" font-size="12" class="svg-text" fill="var(--muted)">ბატარეა</text>' +
        '<text x="184" y="132" text-anchor="middle" font-size="16" fill="#dc2626" class="svg-text">+</text>' +
        '<text x="256" y="132" text-anchor="middle" font-size="18" fill="#2563eb" class="svg-text">−</text>' +
        '<path class="legL" d="" stroke="#9ca3af" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<path class="legR" d="" stroke="#9ca3af" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="196" cy="140" r="4" fill="var(--text)"/><circle cx="244" cy="140" r="4" fill="var(--text)"/>' +
        H.ledSVG(220, 78, 20, "red", "theled") +
        '<text class="lblL" x="220" y="194" text-anchor="middle" font-size="12" fill="var(--muted)" font-family="var(--font-body)"></text>' +
      "</svg></div>" +
      '<div class="w-row"><button type="button" class="btn btn-primary flip-led">' + icon("refresh", 18) + " LED-ის შემობრუნება</button></div>";
    var st = H.status();
    sh.body.appendChild(st.el);
    var correct = false;
    var svg = sh.body.querySelector("svg");
    function paint() {
      // გრძელი ფეხი ქვემოთ უფრო შორს გადის (ანოდი), მოკლე — კათოდი
      var longL = "M212 96 V118 L196 132 V170", shortL = "M212 96 V114 L196 128 V140";
      var longR = "M228 96 V118 L244 132 V170", shortR = "M228 96 V114 L244 128 V140";
      svg.querySelector(".legL").setAttribute("d", correct ? longL : shortL);
      svg.querySelector(".legR").setAttribute("d", correct ? shortR : longR);
      svg.querySelector(".lblL").textContent = correct ? "გრძელი ფეხი „+“-თან ✓" : "გრძელი ფეხი „−“-თან ✗";
      H.setLed(svg.querySelector(".theled"), correct);
      if (correct) st.set("<strong>გრძელი ფეხი (ანოდი)</strong> პლუსთანაა, მოკლე (კათოდი) — მინუსთან. LED ანთია! ✓", "on");
      else st.set("LED შებრუნებულია: გრძელი ფეხი მინუსთანაა. დენი ასე ვერ გაივლის და LED არ ინთება. ✗", "bad");
    }
    sh.body.querySelector(".flip-led").addEventListener("click", function () { correct = !correct; paint(); });
    paint();
    return sh.root;
  };

  /* =====================================================
     8.3 ბრედბორდის რუკა
     ===================================================== */
  W.breadboardMap = function () {
    var sh = EE.widgetShell("breadboardMap");
    var COLS = 15, CELL = 21, X0 = 38;
    // რიგები: r+ r- (ზედა ზოლები), a–e, f–j, b- b+ (ქვედა ზოლები)
    var rows = [
      { key: "T+", y: 22, rail: true, sign: "+" }, { key: "T-", y: 43, rail: true, sign: "−" },
      { key: "a", y: 82 }, { key: "b", y: 103 }, { key: "c", y: 124 }, { key: "d", y: 145 }, { key: "e", y: 166 },
      { key: "f", y: 208 }, { key: "g", y: 229 }, { key: "h", y: 250 }, { key: "i", y: 271 }, { key: "j", y: 292 },
      { key: "B-", y: 331 }, { key: "B+", y: 352 , rail: true, sign: "+" }
    ];
    rows[12].rail = true; rows[12].sign = "−";
    function group(rk, col) {
      if (rk === "T+" || rk === "T-" || rk === "B-" || rk === "B+") return "rail:" + rk;
      if ("abcde".indexOf(rk) >= 0) return "top:" + col;
      return "bot:" + col;
    }
    var cells = "";
    rows.forEach(function (r, ri) {
      for (var c = 0; c < COLS; c++) {
        var x = X0 + c * CELL;
        cells += '<g class="bb-cell" data-r="' + ri + '" data-c="' + c + '" data-g="' + group(r.key, c) + '">' +
          '<rect class="halo" x="' + (x - 10) + '" y="' + (r.y - 10) + '" width="20" height="20" rx="4"/>' +
          '<rect class="hole" x="' + (x - 4) + '" y="' + (r.y - 4) + '" width="8" height="8" rx="1.5"/></g>';
      }
    });
    var W_ = X0 + COLS * CELL + 4;
    var svg =
      '<svg viewBox="0 0 ' + W_ + ' 372" tabindex="0" role="application" aria-label="ბრედბორდის რუკა. ისრებით გადაადგილდი ხვრელებზე." style="background:#f8f6f0;border-radius:10px;touch-action:manipulation">' +
      '<rect x="4" y="4" width="' + (W_ - 8) + '" height="364" rx="10" fill="#f4f1e8" stroke="#d6d0bf"/>' +
      '<line x1="' + (X0 - 12) + '" y1="11" x2="' + (W_ - 14) + '" y2="11" stroke="#dc2626" stroke-width="2"/>' +
      '<line x1="' + (X0 - 12) + '" y1="54" x2="' + (W_ - 14) + '" y2="54" stroke="#2563eb" stroke-width="2"/>' +
      '<line x1="' + (X0 - 12) + '" y1="320" x2="' + (W_ - 14) + '" y2="320" stroke="#2563eb" stroke-width="2"/>' +
      '<line x1="' + (X0 - 12) + '" y1="363" x2="' + (W_ - 14) + '" y2="363" stroke="#dc2626" stroke-width="2"/>' +
      '<rect x="12" y="180" width="' + (W_ - 24) + '" height="14" rx="4" fill="#e5e0d2"/>' +
      '<g font-size="13" font-family="var(--font-code)" font-weight="700" fill="#6b7280" text-anchor="middle">' +
        '<text x="18" y="27" fill="#dc2626">+</text><text x="18" y="48" fill="#2563eb">−</text>' +
        '<text x="18" y="336" fill="#2563eb">−</text><text x="18" y="357" fill="#dc2626">+</text>' +
        "abcdefghij".split("").map(function (ch, i) { return '<text x="18" y="' + (rows[i + 2].y + 4) + '">' + ch + "</text>"; }).join("") +
        [0, 4, 9, 14].map(function (c) { return '<text x="' + (X0 + c * CELL) + '" y="72" font-size="11">' + (c + 1) + "</text>"; }).join("") +
      "</g>" + cells + "</svg>";
    sh.body.innerHTML =
      '<p class="widget-hint">მიიტანე კურსორი ან დააჭირე ნებისმიერ ხვრელს — აინთება ყველა ხვრელი, რომელიც მასთან შიგნით არის შეერთებული. კლავიატურით: ისრები.</p>' +
      '<div class="w-stage" style="padding:8px">' + svg + "</div>" +
      '<div class="info-panel" aria-live="polite"><h4>აირჩიე ხვრელი</h4><p>შუა ნაწილში ერთი მოკლე რიგის 5 ხვრელი შეერთებულია. „+“ და „−“ ზოლები სიგრძეზეა შეერთებული.</p></div>';
    var svgEl = sh.body.querySelector("svg");
    var panel = sh.body.querySelector(".info-panel");
    var all = EE.$$(".bb-cell", svgEl);
    var cur = { r: 4, c: 6 };
    function describe(ri, c) {
      var r = rows[ri];
      if (r.rail) {
        var top = ri < 2;
        return "<h4>" + (r.sign === "+" ? "„+“ ზოლი" : "„−“ ზოლი") + (top ? " (ზედა)" : " (ქვედა)") + "</h4><p>მთელ სიგრძეზე ერთმანეთთან არის შეერთებული. აქ ჩვეულებრივ კვებას ვაერთებთ: " + (r.sign === "+" ? "პლუსს (მაგ. 5V)." : "მინუსს (GND).") + "</p>";
      }
      var letters = ri <= 6 ? "a, b, c, d, e" : "f, g, h, i, j";
      return "<h4>ხვრელი " + r.key + (c + 1) + "</h4><p>შეერთებულია მე-" + (c + 1) + " სვეტის 5 ხვრელთან: " +
        letters.split(", ").map(function (l) { return l + (c + 1); }).join(", ") +
        ". შუა ღარის მეორე მხარე მასთან <strong>არ</strong> არის შეერთებული.</p>";
    }
    function light(ri, c, announce) {
      var g = group(rows[ri].key, c);
      all.forEach(function (el) {
        el.classList.toggle("lit", el.getAttribute("data-g") === g);
        el.classList.toggle("focus", +el.getAttribute("data-r") === ri && +el.getAttribute("data-c") === c);
      });
      panel.innerHTML = describe(ri, c);
      cur = { r: ri, c: c };
    }
    all.forEach(function (el) {
      var f = function () { light(+el.getAttribute("data-r"), +el.getAttribute("data-c")); };
      el.addEventListener("mouseenter", f);
      el.addEventListener("click", f);
    });
    svgEl.addEventListener("keydown", function (e) {
      var r = cur.r, c = cur.c;
      if (e.key === "ArrowRight") c = Math.min(COLS - 1, c + 1);
      else if (e.key === "ArrowLeft") c = Math.max(0, c - 1);
      else if (e.key === "ArrowDown") r = Math.min(rows.length - 1, r + 1);
      else if (e.key === "ArrowUp") r = Math.max(0, r - 1);
      else return;
      e.preventDefault();
      light(r, c);
    });
    svgEl.addEventListener("focus", function () { light(cur.r, cur.c); });
    return sh.root;
  };

  /* =====================================================
     8.4 ციფრული და ანალოგური სიგნალი (ცოცხალი გრაფიკი)
     ===================================================== */
  function liveChart(title, yLabels) {
    var el = EE.el(
      '<div><svg viewBox="0 0 320 130" class="timeline" role="img" aria-label="' + esc(title) + '">' +
        '<line x1="34" y1="112" x2="308" y2="112" stroke="var(--text)" stroke-width="1.6"/><path d="M308 108 l6 4 -6 4z" fill="var(--text)"/>' +
        '<line x1="34" y1="112" x2="34" y2="8" stroke="var(--text)" stroke-width="1.6"/><path d="M30 10 l4 -6 4 6z" fill="var(--text)"/>' +
        '<line x1="34" y1="22" x2="300" y2="22" stroke="var(--border-strong)" stroke-dasharray="3 4"/>' +
        '<text x="8" y="16" font-size="13" font-style="italic" fill="var(--text)" font-family="Georgia,serif">U</text>' +
        '<text x="306" y="128" font-size="13" font-style="italic" fill="var(--text)" font-family="Georgia,serif">t</text>' +
        '<text x="28" y="26" font-size="10" text-anchor="end" fill="var(--muted)" font-family="var(--font-code)">' + yLabels[0] + "</text>" +
        '<text x="28" y="115" font-size="10" text-anchor="end" fill="var(--muted)" font-family="var(--font-code)">' + yLabels[1] + "</text>" +
        '<polyline class="trace" fill="none" stroke="var(--amber-strong)" stroke-width="3" stroke-linejoin="round" points=""/>' +
      "</svg></div>"
    );
    var poly = el.querySelector(".trace");
    var N = 90, data = [];
    for (var i = 0; i < N; i++) data.push(0);
    return {
      el: el,
      push: function (v) { data.push(v); if (data.length > N) data.shift(); },
      fill: function (v) { for (var k = 0; k < N; k++) data[k] = v; },
      draw: function (stepped) {
        var pts = [];
        data.forEach(function (v, i) {
          var x = 36 + (i / (N - 1)) * 264, y = 111 - v * 89;
          if (stepped && i > 0) pts.push(x.toFixed(1) + "," + (111 - data[i - 1] * 89).toFixed(1));
          pts.push(x.toFixed(1) + "," + y.toFixed(1));
        });
        poly.setAttribute("points", pts.join(" "));
      }
    };
  }
  W.signals = function () {
    var sh = EE.widgetShell("signals");
    sh.body.innerHTML = '<p class="widget-hint">ღილაკი ციფრულ სიგნალს ქმნის (0 ან 1), სლაიდერი — ანალოგურს (ნებისმიერი მნიშვნელობა 0-დან 5 V-მდე). დააკვირდი გრაფიკებს.</p><div class="w-grid2"></div>';
    var grid = sh.body.querySelector(".w-grid2");
    // ციფრული
    var dBox = EE.el('<div class="card" style="padding:14px;box-shadow:none"><h4 style="margin:0 0 8px">ციფრული სიგნალი</h4></div>');
    var dChart = liveChart("ციფრული სიგნალის გრაფიკი", ["5V", "0"]);
    var dVal = 0;
    var dBtn = EE.el('<button type="button" class="btn btn-primary" aria-pressed="false" style="margin-top:8px"></button>');
    var dRead = EE.el('<div class="readout" style="margin-top:10px"></div>');
    function paintD() {
      dBtn.setAttribute("aria-pressed", String(!!dVal));
      dBtn.textContent = dVal ? "ღილაკი ჩართულია — გამორთე" : "ღილაკი გამორთულია — ჩართე";
      dRead.innerHTML = '<span class="big amber">' + (dVal ? "HIGH · 1" : "LOW · 0") + "</span><span>" + (dVal ? "≈ 5 V" : "0 V") + "</span>";
    }
    dBtn.addEventListener("click", function () { dVal = dVal ? 0 : 1; paintD(); });
    dBox.appendChild(dChart.el); dBox.appendChild(dBtn); dBox.appendChild(dRead);
    // ანალოგური
    var aBox = EE.el('<div class="card" style="padding:14px;box-shadow:none"><h4 style="margin:0 0 8px">ანალოგური სიგნალი</h4></div>');
    var aChart = liveChart("ანალოგური სიგნალის გრაფიკი", ["5V", "0"]);
    var aRead = EE.el('<div class="readout" style="margin-top:10px"></div>');
    var aRange = H.range({ label: "ძაბვა", min: 0, max: 5, step: 0.1, value: 2.5, fmt: function (v) { return v.toFixed(1) + " V"; },
      onInput: function () { paintA(); } });
    function paintA() { aRead.innerHTML = '<span class="big amber">' + aRange.value().toFixed(1) + " V</span><span>შეიძლება იყოს ნებისმიერი მნიშვნელობა 0-დან 5 V-მდე</span>"; }
    aBox.appendChild(aChart.el); aBox.appendChild(aRange.el); aBox.appendChild(aRead);
    grid.appendChild(dBox); grid.appendChild(aBox);
    paintD(); paintA();
    aChart.fill(aRange.value() / 5);
    function tick() {
      dChart.push(dVal); dChart.draw(true);
      aChart.push(aRange.value() / 5); aChart.draw(false);
    }
    var paused = false;
    var pause = EE.el('<button type="button" class="btn btn-ghost pause-scope" aria-pressed="false">' + icon("pause", 16) + ' გრაფიკების შეჩერება</button>');
    pause.addEventListener("click", function () {
      paused = !paused;
      pause.setAttribute("aria-pressed", String(paused));
      pause.innerHTML = paused ? icon("play", 16) + " გრაფიკების გაგრძელება" : icon("pause", 16) + " გრაფიკების შეჩერება";
    });
    sh.body.appendChild(pause);
    tick();
    EE.interval(function () { if (!paused && !document.hidden) tick(); }, EE.reducedMotion() ? 250 : 110);
    return sh.root;
  };

  /* =====================================================
     8.5 / 9.2 Arduino Uno-ს დაფის ინტერაქტიული რუკა
     ===================================================== */
  var P = 2.54;
  function pinX(start, i) { return start + P / 2 + i * P; }
  var BOARD_INFO = {
    digital: ["ციფრული პინები (0–13)", "14 ციფრული პინი, დანომრილი 0-დან 13-მდე. თითოეულს ორი მდგომარეობა აქვს: HIGH (≈5 V) ან LOW (0 V). მათზე LED-ებს, ღილაკებს და სენსორებს ვაერთებთ."],
    gnd: ["GND — „მიწა“", "საერთო მინუსი, 0 ვოლტი. დაფაზე რამდენიმე GND პინია და ყველა ერთმანეთთან არის შეერთებული. კომპონენტების მინუსი GND-ს უერთდება."],
    v5: ["5V", "კვების გამოსასვლელი: აქედან სენსორებს და სხვა კომპონენტებს 5 ვოლტ ძაბვას ვაწვდით."],
    v33: ["3.3V", "კვების გამოსასვლელი 3.3 ვოლტით — იმ მოწყობილობებისთვის, რომლებსაც უფრო დაბალი ძაბვა სჭირდებათ."],
    vin: ["VIN", "გარე კვების შესასვლელი. აქ შეიძლება გარე წყაროს (მაგ. ბატარეის) მიერთება."],
    resetPin: ["RESET პინი", "თუ ამ პინს GND-ს შევაერთებთ, დაფა გადაიტვირთება — ისევე, როგორც RESET ღილაკზე დაჭერისას."],
    analog: ["ანალოგური შესასვლელები A0–A5", "6 ანალოგური შესასვლელი: A0, A1, A2, A3, A4 და A5. ისინი უწყვეტად ცვლად ძაბვას (0–5 V) კითხულობენ — მაგ. პოტენციომეტრიდან ან წყლის დონის სენსორიდან."],
    usb: ["USB პორტი", "კომპიუტერთან შეერთება: USB-ით პროგრამას (სკეჩს) ვტვირთავთ და დაფას კვებასაც ვაწვდით."],
    jack: ["კვების ბუდე", "აქ გარე კვების წყაროს ვაერთებთ, როცა დაფა კომპიუტერთან არ არის შეერთებული."],
    resetBtn: ["RESET ღილაკი", "დაჭერისას პროგრამა თავიდან იწყება: ჯერ ისევ setup() სრულდება, მერე loop()."],
    mcu: ["მიკროკონტროლერი ATmega328P", "დაფის „ტვინი“. სწორედ ის ასრულებს ჩვენს პროგრამას."],
    led13: ["ჩაშენებული LED (L)", "მე-13 პინთან არის შეერთებული. Blink პროგრამა სწორედ ამ LED-ს აციმციმებს."],
    aref: ["AREF, SDA, SCL", "დამატებითი პინები სპეციალური ამოცანებისთვის. ამ კურსში მათ არ ვიყენებთ."]
  };
  // ჯგუფური ზონები (დათვალიერების რეჟიმი): [key, x, y, w, h]
  var GROUP_ZONES = [
    ["aref", 17.526, 0.6, 7.62, 4.0],
    ["gnd", 25.146, 0.6, 2.54, 4.0],
    ["digital", 27.686, 0.6, 15.24, 4.0],
    ["digital", 44.45, 0.6, 20.32, 4.0],
    ["resetPin", 31.75, 48.9, 2.54, 4.0],
    ["v33", 34.29, 48.9, 2.54, 4.0],
    ["v5", 36.83, 48.9, 2.54, 4.0],
    ["gnd", 39.37, 48.9, 5.08, 4.0],
    ["vin", 44.45, 48.9, 2.54, 4.0],
    ["analog", 49.53, 48.9, 15.24, 4.0],
    ["usb", -6.6, 9.3, 16.7, 12.5],
    ["jack", -2.1, 40.8, 14.4, 9.4],
    ["resetBtn", 0.9, 1.2, 6.7, 6.7],
    ["mcu", 29.2, 34.35, 35.6, 8.95],
    ["led13", 26.6, 9.8, 3.6, 2.4]
  ];
  // ცალკეული პინები (თამაში)
  function pinZones() {
    var z = [];
    var topL = ["SCL", "SDA", "AREF", "GND", "13", "12", "11", "10", "9", "8"];
    topL.forEach(function (n, i) { z.push({ id: n === "GND" ? "GND_T" : "D" + n, name: n === "GND" ? "GND" : /^\d/.test(n) ? "ციფრული პინი " + n : n, x: pinX(17.526, i), top: true }); });
    for (var i = 0; i < 8; i++) z.push({ id: "D" + (7 - i), name: "ციფრული პინი " + (7 - i), x: pinX(44.45, i), top: true });
    var botL = ["NC", "IOREF", "RESET", "3.3V", "5V", "GND", "GND", "VIN"];
    botL.forEach(function (n, i) { z.push({ id: n === "GND" ? "GND_B" + i : n, name: n === "RESET" ? "RESET პინი" : n, x: pinX(26.67, i), top: false }); });
    for (var a = 0; a < 6; a++) z.push({ id: "A" + a, name: "ანალოგური შესასვლელი A" + a, x: pinX(49.53, a), top: false });
    return z;
  }
  var GAME_PARTS = [
    { id: "USB", name: "USB პორტი", x: -6.6, y: 9.3, w: 16.7, h: 12.5 },
    { id: "JACK", name: "კვების ბუდე", x: -2.1, y: 40.8, w: 14.4, h: 9.4 },
    { id: "RBTN", name: "RESET ღილაკი", x: 0.9, y: 1.2, w: 6.7, h: 6.7 },
    { id: "MCU", name: "მიკროკონტროლერი", x: 29.2, y: 34.35, w: 35.6, h: 8.95 }
  ];
  var GAME_TASKS = [
    { q: "სად არის A0?", ok: ["A0"] },
    { q: "იპოვე A3", ok: ["A3"] },
    { q: "იპოვე ნებისმიერი GND პინი", ok: ["GND_T", "GND_B5", "GND_B6"] },
    { q: "სად არის 5V?", ok: ["5V"] },
    { q: "სად არის 3.3V?", ok: ["3.3V"] },
    { q: "იპოვე VIN", ok: ["VIN"] },
    { q: "იპოვე მე-13 ციფრული პინი", ok: ["D13"] },
    { q: "იპოვე ციფრული პინი 2", ok: ["D2"] },
    { q: "იპოვე ციფრული პინი 0", ok: ["D0"] },
    { q: "სად არის USB პორტი?", ok: ["USB"] },
    { q: "სად არის RESET ღილაკი?", ok: ["RBTN"] },
    { q: "იპოვე მიკროკონტროლერი", ok: ["MCU"] },
    { q: "იპოვე A5", ok: ["A5"] },
    { q: "სად არის კვების ბუდე?", ok: ["JACK"] }
  ];

  W.boardMap = function (opts) {
    opts = opts || {};
    var sh = EE.widgetShell("boardMap");
    var VB = "-7.2 -0.9 76.4 55.2";
    var labels =
      '<g class="lbls">' +
        ["13", "12", "11", "10", "9", "8"].map(function (n, i) { return '<text class="board-label" x="' + pinX(17.526, i + 4) + '" y="6.6" text-anchor="middle">' + n + "</text>"; }).join("") +
        '<text class="board-label" x="' + pinX(17.526, 3) + '" y="6.6" text-anchor="middle" transform="rotate(-90 ' + pinX(17.526, 3) + ' 6.6)" dy=".8">GND</text>' +
        ["7", "6", "5", "4", "3", "2", "1", "0"].map(function (n, i) { return '<text class="board-label" x="' + pinX(44.45, i) + '" y="6.6" text-anchor="middle">' + n + "</text>"; }).join("") +
        ["RESET", "3.3V", "5V", "GND", "GND", "VIN"].map(function (n, i) { var x = pinX(26.67, i + 2); return '<text class="board-label" x="' + x + '" y="47.6" transform="rotate(-90 ' + x + ' 47.6)" dy=".8">' + n + "</text>"; }).join("") +
        ["A0", "A1", "A2", "A3", "A4", "A5"].map(function (n, i) { var x = pinX(49.53, i); return '<text class="board-label" x="' + x + '" y="47.6" transform="rotate(-90 ' + x + ' 47.6)" dy=".8">' + n + "</text>"; }).join("") +
        '<text class="board-label" x="1.6" y="16.2" style="font-size:2.6px">USB</text>' +
        '<text class="board-label" x="47" y="39.6" text-anchor="middle" style="font-size:2.6px;fill:#fff;stroke:none">ATmega328P</text>' +
        '<text class="board-label" x="25.6" y="11.6" text-anchor="end">L</text>' +
      "</g>";
    var groupZones = GROUP_ZONES.map(function (z) {
      return '<rect class="zone gz" data-k="' + z[0] + '" x="' + z[1] + '" y="' + z[2] + '" width="' + z[3] + '" height="' + z[4] + '" rx=".6" tabindex="0" role="button" aria-label="' + esc(BOARD_INFO[z[0]][0]) + '"/>';
    }).join("");
    var pz = pinZones();
    var gameZones = pz.filter(function (p) { return p.id !== "NC" && p.id !== "IOREF"; }).map(function (p, i) {
      var y = p.top ? -0.9 : 47.4, h = 6.6;
      return '<rect class="zone pz" data-id="' + p.id + '" data-name="' + esc(p.name) + '" x="' + (p.x - P / 2 + 0.05) + '" y="' + y + '" width="' + (P - 0.1) + '" height="' + h + '" rx=".5" tabindex="0" role="button" aria-label="' + (p.top ? "ზედა" : "ქვედა") + " რიგის პინი " + (i + 1) + '"/>';
    }).join("") + GAME_PARTS.map(function (p) {
      return '<rect class="zone pz" data-id="' + p.id + '" data-name="' + esc(p.name) + '" x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" rx=".6" tabindex="0" role="button" aria-label="დაფის ნაწილი"/>';
    }).join("");

    sh.body.innerHTML =
      '<div class="w-row" style="margin-bottom:12px"></div>' +
      '<div class="board-wrap"><div style="position:relative">' +
        '<img src="assets/images/arduino_uno_r3.svg" alt="Arduino Uno R3 დაფა" style="display:block;width:100%;height:auto" draggable="false">' +
        '<svg viewBox="' + VB + '" style="position:absolute;inset:0;width:100%;height:100%" preserveAspectRatio="xMidYMid meet" aria-label="დაფის ზონები" role="group">' +
          labels + '<g class="gzs">' + groupZones + '</g><g class="pzs" style="display:none">' + gameZones + "</g>" +
        "</svg></div></div>" +
      '<div class="explore">' +
        '<div class="chips" role="group" aria-label="დაფის ნაწილები"></div>' +
        '<div class="info-panel" aria-live="polite"><h4>დააჭირე დაფის ნაწილს</h4><p>ან აირჩიე ღილაკი ზემოთ. ნაწილი აინთება და ქვემოთ მისი ახსნა გამოჩნდება.</p></div>' +
      "</div>" +
      '<div class="game game-box" hidden aria-live="polite"></div>';

    var svg = sh.body.querySelector("svg");
    var lbls = svg.querySelector(".lbls");
    var gzs = svg.querySelector(".gzs"), pzs = svg.querySelector(".pzs");
    var panel = sh.body.querySelector(".info-panel");
    var chipsBox = sh.body.querySelector(".chips");
    var gameBox = sh.body.querySelector(".game");
    var explore = sh.body.querySelector(".explore");
    var mode = "explore";

    var chipKeys = ["digital", "analog", "gnd", "v5", "v33", "vin", "resetBtn", "usb", "jack", "mcu", "led13"];
    chipKeys.forEach(function (k) {
      var b = EE.el('<button type="button" class="chip" aria-pressed="false" data-k="' + k + '">' + esc(BOARD_INFO[k][0].replace(/ —.*$/, "")) + "</button>");
      b.addEventListener("click", function () { select(k); });
      chipsBox.appendChild(b);
    });
    function select(k) {
      EE.$$(".gz", svg).forEach(function (z) { z.classList.toggle("sel", z.getAttribute("data-k") === k); });
      EE.$$(".chip", chipsBox).forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-k") === k)); });
      panel.innerHTML = "<h4>" + esc(BOARD_INFO[k][0]) + "</h4><p>" + esc(BOARD_INFO[k][1]) + "</p>";
    }
    EE.$$(".gz", svg).forEach(function (z) {
      var f = function () { select(z.getAttribute("data-k")); };
      z.addEventListener("click", f);
      z.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } });
    });

    // რეჟიმები
    var modeRow = sh.body.querySelector(".w-row");
    modeRow.appendChild(H.seg("რეჟიმი", [{ value: "explore", label: "დათვალიერება" }, { value: "game", label: "თამაში: იპოვე პინი" }], "explore", function (v) { setMode(v); }));
    var lblSwitch = H.switchBtn("წარწერები", true, function (v) { lbls.style.display = v ? "" : "none"; }, ["დამალ.", "ჩანს"]);
    modeRow.appendChild(lblSwitch);

    // თამაში
    var game = { tasks: [], i: 0, score: 0, tries: 0, done: false };
    function newGame() {
      game.tasks = EE.shuffle(GAME_TASKS).slice(0, 6);
      game.i = 0; game.score = 0; game.tries = 0;
      renderTask();
    }
    function renderTask() {
      EE.$$(".pz", svg).forEach(function (z) { z.classList.remove("good", "badz"); });
      if (game.i >= game.tasks.length) {
        gameBox.innerHTML = '<div class="g-q">თამაში დასრულდა! ქულა: ' + game.score + "/" + game.tasks.length + "</div>" +
          '<p style="margin:0 0 10px">' + (game.score === game.tasks.length ? "იდეალურია — დაფას კარგად იცნობ! ✓" : "კარგია! სცადე კიდევ ერთხელ და ქულა გააუმჯობესე.") + "</p>" +
          '<button type="button" class="btn btn-primary again">' + icon("refresh", 18) + " ახალი თამაში</button>";
        gameBox.querySelector(".again").addEventListener("click", newGame);
        return;
      }
      game.tries = 0;
      gameBox.innerHTML = '<div class="w-row" style="justify-content:space-between"><div class="g-q">' + (game.i + 1) + "/" + game.tasks.length + ". " + esc(game.tasks[game.i].q) + "</div>" +
        '<span class="score-chip">ქულა: ' + game.score + "</span></div><p class=\"g-fb\" style=\"margin:4px 0 0\">დააჭირე სწორ ადგილს დაფაზე.</p>";
    }
    function onPick(z) {
      if (mode !== "game" || game.i >= game.tasks.length) return;
      var t = game.tasks[game.i];
      var id = z.getAttribute("data-id");
      var fb = gameBox.querySelector(".g-fb");
      if (t.ok.indexOf(id) >= 0) {
        z.classList.add("good");
        if (game.tries === 0) game.score += 1;
        fb.innerHTML = "✓ <strong>სწორია!</strong> ეს არის " + esc(z.getAttribute("data-name")) + ".";
        game.i += 1;
        EE.timeout(renderTask, 1100);
      } else {
        game.tries += 1;
        z.classList.add("badz");
        EE.timeout(function () { z.classList.remove("badz"); }, 700);
        fb.innerHTML = "✗ ეს არის <strong>" + esc(z.getAttribute("data-name")) + "</strong>. სცადე თავიდან." + (game.tries >= 2 ? " (მინიშნება: ჩართე წარწერები)" : "");
      }
    }
    EE.$$(".pz", svg).forEach(function (z) {
      z.addEventListener("click", function () { onPick(z); });
      z.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(z); } });
    });
    function setMode(v) {
      mode = v;
      var g = v === "game";
      gzs.style.display = g ? "none" : "";
      pzs.style.display = g ? "" : "none";
      explore.hidden = g;
      gameBox.hidden = !g;
      lblSwitch.setOn(!g);
      lbls.style.display = g ? "none" : "";
      if (g) newGame();
    }
    return sh.root;
  };

  /* =====================================================
     8.6 რამდენჯერ სრულდება? (setup / loop მთვლელები)
     ===================================================== */
  W.setupLoopCounter = function () {
    var sh = EE.widgetShell("setupLoopCounter");
    var lines = ["void setup() {", "  pinMode(13, OUTPUT);", "}", "", "void loop() {", "  digitalWrite(13, HIGH);", "  delay(1000);", "  digitalWrite(13, LOW);", "  delay(1000);", "}"];
    var expl = [
      "<code class=\"inline\">void setup()</code> — ფუნქციის დასაწყისი. setup() მხოლოდ <strong>ერთხელ</strong> სრულდება: დაფის ჩართვის ან RESET-ის შემდეგ.",
      "<code class=\"inline\">pinMode(13, OUTPUT)</code> — მე-13 პინი გამოსასვლელი ხდება. ეს ერთხელაა საჭირო, ამიტომ setup()-შია.",
      "ფიგურული ფრჩხილი <code class=\"inline\">}</code> ფუნქციის ბოლოს აღნიშნავს.",
      "ცარიელი სტრიქონი — კოდის გასარჩევად.",
      "<code class=\"inline\">void loop()</code> — loop() setup()-ის შემდეგ იწყება და <strong>განუწყვეტლივ მეორდება</strong>, სანამ დაფა ჩართულია.",
      "<code class=\"inline\">digitalWrite(13, HIGH)</code> — LED ინთება (პინზე ≈5 V).",
      "<code class=\"inline\">delay(1000)</code> — 1000 მილიწამი, ანუ 1 წამი ლოდინი.",
      "<code class=\"inline\">digitalWrite(13, LOW)</code> — LED ქრება (0 V).",
      "<code class=\"inline\">delay(1000)</code> — კიდევ 1 წამი ლოდინი.",
      "loop()-ის ბოლო. აქედან პროგრამა ისევ loop()-ის დასაწყისში ბრუნდება."
    ];
    sh.body.innerHTML =
      '<p class="widget-hint">დააჭირე „გაშვებას“ და დააკვირდი მთვლელებს. სტრიქონზე კურსორის მიტანით ან დაჭერით მისი ახსნა გამოჩნდება.</p>' +
      '<div class="w-grid2"><div class="code-col"></div><div>' +
        '<div class="counter-box"><div class="counter c-setup"><div class="c-name">setup()</div><div class="c-val">0</div><div class="muted" style="font-size:.85rem">ერთხელ</div></div>' +
        '<div class="counter c-loop"><div class="c-name">loop()</div><div class="c-val">0</div><div class="muted" style="font-size:.85rem">ისევ და ისევ</div></div></div>' +
        '<div class="w-row" style="margin-top:12px"><button type="button" class="btn btn-primary run">' + icon("play", 18) + ' გაშვება</button><button type="button" class="btn btn-ghost rst">' + icon("refresh", 18) + " RESET</button></div>" +
      "</div></div>" +
      '<div class="info-panel" aria-live="polite" style="margin-top:14px"><h4>სტრიქონის ახსნა</h4><p>აირჩიე კოდის სტრიქონი.</p></div>';
    var panel = sh.body.querySelector(".info-panel");
    var code = H.codeLines(lines, {
      buttons: true, label: "სკეჩი — აირჩიე სტრიქონი ახსნისთვის",
      onPick: function (i, e) {
        code.lines.forEach(function (x) { x.setAttribute("aria-pressed", String(x === e)); });
        panel.innerHTML = "<h4>სტრიქონი " + (i + 1) + "</h4><p>" + expl[i] + "</p>";
      }
    });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var cS = sh.body.querySelector(".c-setup"), cL = sh.body.querySelector(".c-loop");
    var runBtn = sh.body.querySelector(".run");
    var state = { running: false, setup: 0, loop: 0, timer: null, phase: 0 };
    function flash(el) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    function paint() {
      cS.querySelector(".c-val").textContent = state.setup;
      cL.querySelector(".c-val").textContent = state.loop;
      runBtn.innerHTML = state.running ? icon("pause", 18) + " პაუზა" : icon("play", 18) + (state.setup ? " გაგრძელება" : " გაშვება");
    }
    function step() {
      if (!state.running) return;
      code.clear();
      if (state.setup === 0) {
        state.setup = 1; flash(cS);
        [0, 1, 2].forEach(function (i) { code.mark(i, "active"); });
        EE.announce("setup შესრულდა ერთხელ");
      } else {
        state.loop += 1; flash(cL);
        [4, 5, 6, 7, 8, 9].forEach(function (i) { code.mark(i, "active"); });
      }
      paint();
      state.timer = EE.timeout(step, state.loop === 0 ? 1300 : 1000);
    }
    runBtn.addEventListener("click", function () {
      state.running = !state.running;
      if (state.running) step(); else clearTimeout(state.timer);
      paint();
    });
    sh.body.querySelector(".rst").addEventListener("click", function () {
      clearTimeout(state.timer);
      state.running = false; state.setup = 0; state.loop = 0;
      code.clear(); paint();
      panel.innerHTML = "<h4>RESET</h4><p>დაფა გადაიტვირთა: მთვლელები განულდა. გაშვებისას setup() ისევ ერთხელ შესრულდება.</p>";
    });
    paint();
    return sh.root;
  };

  /* =====================================================
     სენსორების ბარათები (8.7, 9.8, 10.9)
     ===================================================== */
  var SENSORS = {
    ultrasonic: { img: "assets/images/sensor_ultrasonic.svg", name: "ულტრაბგერითი მანძილის სენსორი", what: "მანძილს ზომავს: ულტრაბგერას გამოსცემს და ექოს დაბრუნების დროს ითვლის — როგორც ღამურა.", model: "HC-SR04" },
    pir: { img: "assets/images/sensor_pir.svg", name: "მოძრაობის სენსორი (PIR)", what: "მოძრაობას აღმოაჩენს ინფრაწითელი (სითბური) გამოსხივების ცვლილებით — როგორც ავტომატური კარი.", model: "HC-SR501" },
    water: { img: "assets/images/sensor_water_level.svg", name: "წყლის დონის სენსორი", what: "რაც უფრო ღრმადაა წყალში ჩაძირული, მით მეტია მისი ანალოგური მნიშვნელობა.", model: "ანალოგური სენსორი" },
    dht11: { img: "assets/images/sensor_dht11.svg", name: "ტემპერატურისა და ტენიანობის სენსორი", what: "ზომავს ჰაერის ტემპერატურასა და ტენიანობას, მონაცემებს ციფრულად გადასცემს.", model: "DHT11" },
    ldr: { img: "assets/images/photoresistor.svg", name: "ფოტორეზისტორი (სინათლის სენსორი)", what: "რაც მეტი სინათლე ეცემა, მით ნაკლებია მისი წინაღობა.", model: "LDR" }
  };
  H.SENSORS = SENSORS;
  W.sensorCards = function (opts) {
    var keys = (opts && opts.items) || ["ultrasonic", "pir", "water", "dht11", "ldr"];
    var sh = EE.widgetShell("sensorCards");
    sh.body.innerHTML = '<p class="widget-hint">დააჭირე ბარათს — ის შემობრუნდება და ნახავ, რა სენსორია, რას ზომავს და რა ჰქვია მოდელს.</p><div class="flip-grid"></div>';
    var grid = sh.body.querySelector(".flip-grid");
    keys.forEach(function (k, i) {
      var s = SENSORS[k];
      var b = EE.el('<button type="button" class="flip" aria-pressed="false">' +
        '<span class="flip-inner">' +
          '<span class="flip-face flip-front"><img class="light-img" src="' + s.img + '" alt="სენსორი ' + (i + 1) + '" draggable="false"><span class="tap-hint">' + icon("refresh", 14) + " რა არის ეს?</span></span>" +
          '<span class="flip-face flip-back" aria-hidden="true"><span class="fb-name">' + esc(s.name) + '</span><span class="fb-what">' + esc(s.what) + '</span><span class="fb-model">' + esc(s.model) + "</span></span>" +
        "</span></button>");
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", String(on));
        b.querySelector(".flip-back").setAttribute("aria-hidden", String(!on));
        b.querySelector(".flip-front").setAttribute("aria-hidden", String(on));
        if (on) EE.announce(s.name + ". " + s.what + " " + s.model);
      });
      grid.appendChild(b);
    });
    return sh.root;
  };

  /* =====================================================
     8.7 სერვომოტორი
     ===================================================== */
  W.servo = function () {
    var sh = EE.widgetShell("servo");
    sh.body.innerHTML =
      '<p class="widget-hint">სლაიდერით მიუთითე კუთხე — სერვო ზუსტად ამ კუთხეზე მობრუნდება და იქ გაჩერდება.</p>' +
      '<div class="w-stage"><svg viewBox="0 0 320 190" role="img" aria-label="სერვომოტორი მბრუნავი ისრით">' +
        '<path d="M60 150 A100 100 0 0 1 260 150" fill="none" stroke="var(--border-strong)" stroke-width="2" stroke-dasharray="4 5"/>' +
        [0, 45, 90, 135, 180].map(function (a) {
          var r = a * Math.PI / 180, x1 = 160 + 100 * Math.cos(Math.PI - r), y1 = 150 - 100 * Math.sin(Math.PI - r), x2 = 160 + 112 * Math.cos(Math.PI - r), y2 = 150 - 112 * Math.sin(Math.PI - r);
          var tx = 160 + 128 * Math.cos(Math.PI - r), ty = 150 - 128 * Math.sin(Math.PI - r) + 4;
          return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--muted)" stroke-width="2"/><text x="' + tx + '" y="' + ty + '" text-anchor="middle" font-size="12" font-family="var(--font-code)" fill="var(--muted)">' + (180 - a) + "°</text>";
        }).join("") +
        '<rect x="110" y="136" width="100" height="44" rx="6" fill="#1e3a8a"/><rect x="100" y="150" width="120" height="8" rx="3" fill="#1e3a8a"/>' +
        '<g class="horn" style="transition:transform .35s ease;transform-origin:160px 150px"><path d="M160 142 L248 147 Q254 150 248 153 L160 158 Z" fill="#f8fafc" stroke="#475569" stroke-width="2"/></g>' +
        '<circle cx="160" cy="150" r="11" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>' +
      "</svg></div>";
    var horn = sh.body.querySelector(".horn");
    var read = EE.el('<div class="readout" style="margin-top:10px"></div>');
    var r = H.range({ label: "კუთხე", min: 0, max: 180, step: 1, value: 90, fmt: function (v) { return v + "°"; }, onInput: function () { paint(); } });
    sh.body.appendChild(r.el);
    sh.body.appendChild(read);
    function paint() {
      var a = r.value();
      // 0° — მარჯვნივ, 180° — მარცხნივ
      horn.style.transform = "rotate(" + (-a) + "deg)";
      read.innerHTML = '<span class="big amber">' + a + '°</span><code class="inline">myServo.write(' + a + ");</code><span>სერვო გაჩერდა " + a + "°-ზე</span>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     ფოტორეზისტორი: სინათლე ↔ წინაღობა (8.7, 10.9)
     ===================================================== */
  W.ldrSlider = function () {
    var sh = EE.widgetShell("ldrSlider");
    sh.body.innerHTML =
      '<p class="widget-hint">შეცვალე განათება და დააკვირდი წინაღობას.</p>' +
      '<div class="w-stage"><svg viewBox="0 0 320 150" role="img" aria-label="მზე და ფოტორეზისტორი">' +
        '<rect x="0" y="0" width="320" height="150" class="sky" fill="#0f172a" rx="10"/>' +
        '<g class="sun"><circle cx="70" cy="60" r="26" fill="#fbbf24"/>' +
          [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return '<line x1="' + (70 + 34 * Math.cos(r)) + '" y1="' + (60 + 34 * Math.sin(r)) + '" x2="' + (70 + 46 * Math.cos(r)) + '" y2="' + (60 + 46 * Math.sin(r)) + '" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>'; }).join("") +
        "</g>" +
        '<g class="rays" stroke="#fde68a" stroke-width="3" stroke-dasharray="6 7" stroke-linecap="round"><line x1="110" y1="70" x2="200" y2="85"/><line x1="105" y1="85" x2="196" y2="98"/><line x1="100" y1="100" x2="195" y2="110"/></g>' +
        '<image href="assets/images/photoresistor.svg" x="205" y="20" width="44" height="120"/>' +
      "</svg></div>";
    var read = EE.el('<div class="readout"></div>');
    var bar = EE.el('<div style="margin-top:10px"><div class="muted" style="font-size:.9rem">წინაღობა</div><div class="bar amber" style="height:12px"><span></span></div></div>');
    var r = H.range({ label: "განათება", min: 0, max: 100, step: 1, value: 50, fmt: function (v) { return v + "%"; }, onInput: function () { paint(); } });
    sh.body.appendChild(r.el); sh.body.appendChild(read); sh.body.appendChild(bar);
    var svg = sh.body.querySelector("svg");
    function resistance(light) { return 200 * Math.pow(1 / 200, light / 100); }
    var plot = H.plot(r, { title: "განათება და წინაღობა", xUnit: "%", yUnit: "kΩ", value: resistance });
    sh.body.appendChild(plot.root);
    function paint() {
      var l = r.value() / 100;
      var R = resistance(r.value());
      plot.draw();
      var txt = R >= 10 ? Math.round(R) + " kΩ" : R.toFixed(1) + " kΩ";
      svg.querySelector(".sun").setAttribute("opacity", String(0.15 + 0.85 * l));
      svg.querySelector(".rays").setAttribute("opacity", String(l));
      var c = Math.round(15 + 200 * l);
      svg.querySelector(".sky").setAttribute("fill", "rgb(" + Math.round(c * 0.55) + "," + Math.round(c * 0.75) + "," + Math.min(255, c + 30) + ")");
      read.innerHTML = '<span class="big amber">' + txt + "</span><span>" + (l > 0.66 ? "ბევრი სინათლე → <strong>მცირე</strong> წინაღობა" : l < 0.33 ? "ბნელა → <strong>დიდი</strong> წინაღობა" : "საშუალო განათება") + "</span>";
      bar.querySelector("span").style.width = Math.max(3, (Math.log(R) / Math.log(200)) * 100) + "%";
    }
    paint();
    return sh.root;
  };
})();
