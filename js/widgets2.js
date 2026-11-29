/* ==========================================================
   widgets2.js — ინტერაქტიული ელემენტები (IX და X კლასი)
   ========================================================== */
(function () {
  "use strict";
  var EE = window.EE;
  var esc = EE.esc, icon = EE.icon;
  var W = EE.widgets, H = EE.wh;

  function fmtA(i) {
    if (!isFinite(i)) return "∞";
    if (i < 1) return EE.num(i * 1000, 1) + " mA";
    return EE.num(i, 3) + " A";
  }
  function arduinoMini(ledPin) {
    // გამარტივებული Arduino + LED (SVG ფრაგმენტი 320×150)
    return '<rect x="10" y="20" width="170" height="110" rx="10" fill="#1d6f8c"/>' +
      '<rect x="30" y="55" width="70" height="26" rx="3" fill="#111827"/>' +
      '<text x="65" y="72" text-anchor="middle" font-size="9" fill="#cbd5e1" font-family="var(--font-code)">ATmega</text>' +
      '<rect x="110" y="26" width="64" height="10" rx="2" fill="#0f172a"/>' +
      '<text x="142" y="50" text-anchor="middle" font-size="11" fill="#e2e8f0" font-family="var(--font-code)" font-weight="700">' + esc(ledPin) + "</text>" +
      '<text x="95" y="120" text-anchor="middle" font-size="12" fill="#e2e8f0" font-family="var(--font-head)">Arduino Uno</text>' +
      '<path class="wire sigw" d="M160 31 V10 H250 V60"/>' +
      '<path class="wire" d="M262 108 V140 H30 V130"/>' +
      '<text x="38" y="146" font-size="10" fill="var(--muted)" font-family="var(--font-code)">GND</text>' +
      '<rect x="244" y="58" width="12" height="22" rx="3" fill="#e8d5b5" stroke="var(--text)" stroke-width="1.5"/>' +
      '<path class="wire" d="M250 80 V88"/>' +
      H.ledSVG(256, 96, 13, "red", "mled");
  }

  /* =====================================================
     9.1 ომის კანონის კალკულატორი
     ===================================================== */
  W.ohmCalc = function () {
    var sh = EE.widgetShell("ომის კანონის კალკულატორი", "bolt");
    sh.body.innerHTML =
      '<p class="widget-hint">შეცვალე ძაბვა (U) და წინაღობა (R) — დენის ძალა (I) მაშინვე გამოითვლება.</p>' +
      '<div class="w-grid2">' +
        '<div class="fields ctr"></div>' +
        '<div class="w-stage" style="margin:0"><svg viewBox="0 0 220 170" role="img" aria-label="ომის კანონის სამკუთხედი: U ზემოთ, I და R ქვემოთ">' +
          '<path d="M110 12 L206 160 H14 Z" fill="var(--surface)" stroke="var(--text)" stroke-width="3" stroke-linejoin="round"/>' +
          '<line x1="52" y1="100" x2="168" y2="100" stroke="var(--text)" stroke-width="3"/>' +
          '<line x1="110" y1="100" x2="110" y2="160" stroke="var(--text)" stroke-width="3"/>' +
          '<text x="110" y="82" text-anchor="middle" font-size="34" class="svg-text tU">U</text>' +
          '<rect class="hiI" x="44" y="106" width="60" height="48" rx="8" fill="var(--amber-soft)"/>' +
          '<text x="74" y="144" text-anchor="middle" font-size="34" class="svg-text" fill="var(--amber-ink)">I</text>' +
          '<text x="146" y="144" text-anchor="middle" font-size="34" class="svg-text">R</text>' +
        "</svg></div>" +
      "</div>" +
      '<div class="readout ohm-out" style="margin-top:14px" aria-live="polite"></div>' +
      '<p class="muted" style="font-size:.92rem;margin:8px 0 0">სამკუთხედში I დაფარე — დარჩება U ზემოთ და R ქვემოთ: <b>I = U / R</b>. ასევე U = I · R და R = U / I.</p>' +
      '<div class="game-box"><div class="g-q">გამოთვალე თავად</div><div class="task"></div></div>';
    var ctr = sh.body.querySelector(".ctr");
    var out = sh.body.querySelector(".ohm-out");
    var u = H.range({ label: "ძაბვა U", min: 0, max: 24, step: 0.5, value: 6, fmt: function (v) { return v + " V"; }, onInput: paint });
    var r = H.range({ label: "წინაღობა R", min: 1, max: 100, step: 1, value: 3, fmt: function (v) { return v + " Ω"; }, onInput: paint });
    ctr.appendChild(u.el); ctr.appendChild(r.el);
    var bar = EE.el('<div><div class="muted" style="font-size:.9rem">დენის ძალა</div><div class="bar amber" style="height:12px"><span></span></div></div>');
    ctr.appendChild(bar);
    function paint() {
      var U = u.value(), R = r.value(), I = U / R;
      out.innerHTML = '<span>I = U / R = ' + U + " V / " + R + " Ω =</span>" + '<span class="big amber">' + fmtA(I) + "</span>";
      bar.querySelector("span").style.width = Math.min(100, (I / 8) * 100) + "%";
    }
    paint();

    // დავალებები
    var taskBox = sh.body.querySelector(".task");
    var score = 0, count = 0;
    function newTask() {
      var I = EE.pick([0.5, 1, 1.5, 2, 3, 4, 5]);
      var R = EE.pick([2, 3, 4, 5, 6, 8, 10, 12]);
      var U = I * R;
      var kind = EE.pick(["I", "I", "I", "U", "R"]);
      var q, ans, unit;
      if (kind === "I") { q = "U = " + U + " V, R = " + R + " Ω. რამდენია I?"; ans = I; unit = "A"; }
      else if (kind === "U") { q = "I = " + I + " A, R = " + R + " Ω. რამდენია U?"; ans = U; unit = "V"; }
      else { q = "U = " + U + " V, I = " + I + " A. რამდენია R?"; ans = R; unit = "Ω"; }
      var id = EE.uid("t");
      taskBox.innerHTML = '<p style="margin:0 0 8px">' + q + "</p>" +
        '<div class="w-row"><label class="visually-hidden" for="' + id + '">პასუხი</label><input class="text-input" id="' + id + '" inputmode="decimal" autocomplete="off" placeholder="?"> <b>' + unit + "</b>" +
        '<button type="button" class="btn btn-primary chk">შემოწმება</button><button type="button" class="btn btn-ghost nxt">ახალი ამოცანა</button></div>' +
        '<p class="fb" role="status" style="margin:8px 0 0"></p><p class="muted" style="margin:4px 0 0;font-size:.9rem">ქულა: ' + score + "/" + count + "</p>";
      var input = taskBox.querySelector("input"), fb = taskBox.querySelector(".fb");
      var done = false;
      function check() {
        if (done) return;
        var v = parseFloat(String(input.value).replace(",", "."));
        if (isNaN(v)) { fb.textContent = "ჩაწერე რიცხვი."; return; }
        done = true; count += 1;
        if (Math.abs(v - ans) < 0.011) { score += 1; fb.innerHTML = "✓ <strong>სწორია!</strong> " + ans + " " + unit + "."; fb.style.color = "var(--ok)"; }
        else {
          fb.innerHTML = "✗ არასწორია. სწორი პასუხია <strong>" + ans + " " + unit + "</strong>. " +
            (kind === "I" ? "I = U / R = " + U + " / " + R + " = " + ans : kind === "U" ? "U = I · R = " + I + " · " + R + " = " + ans : "R = U / I = " + U + " / " + I + " = " + ans) + ".";
          fb.style.color = "var(--bad)";
        }
        taskBox.querySelector(".muted").textContent = "ქულა: " + score + "/" + count;
      }
      taskBox.querySelector(".chk").addEventListener("click", check);
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
      taskBox.querySelector(".nxt").addEventListener("click", newTask);
    }
    newTask();
    return sh.root;
  };

  /* =====================================================
     9.3 კოდის ტრასერი: setup() ერთხელ, loop() თავიდან
     ===================================================== */
  W.codeTracer = function () {
    var sh = EE.widgetShell("კოდის ტრასერი", "step");
    var lines = ["void setup() {", "  pinMode(13, OUTPUT);", "}", "", "void loop() {", "  digitalWrite(13, HIGH);", "  delay(500);", "  digitalWrite(13, LOW);", "  delay(500);", "}"];
    var msgs = {
      0: "პროგრამა იწყება: Arduino ჯერ <b>setup()</b>-ში შედის.",
      1: "მე-13 პინი გამოსასვლელად განისაზღვრა. ეს ერთხელ კეთდება.",
      2: "setup() დასრულდა — <b>მეტჯერ აღარ შესრულდება</b>. გადავდივართ loop()-ზე.",
      4: "loop()-ის დასაწყისი.",
      5: "LED ჩაირთო (HIGH).",
      6: "ნახევარი წამი (500 ms) ლოდინი.",
      7: "LED ჩაქრა (LOW).",
      8: "კიდევ 500 ms ლოდინი.",
      9: "loop()-ის ბოლო — პროგრამა <b>ისევ loop()-ის დასაწყისში ბრუნდება</b>!"
    };
    var seq = [0, 1, 2]; // შემდეგ 4..9 მეორდება
    sh.body.innerHTML =
      '<p class="widget-hint">დააჭირე „შემდეგ ნაბიჯს“ — მიმდინარე სტრიქონი აინთება. დააკვირდი, რა ხდება loop()-ის ბოლოს.</p>' +
      '<div class="w-grid2"><div class="code-col"></div><div>' +
        '<div class="w-stage" style="margin-bottom:10px"><svg viewBox="0 0 120 90" role="img" aria-label="LED მე-13 პინზე" style="max-height:120px">' + H.ledSVG(60, 38, 18, "amber", "tled") + '<text x="60" y="84" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)">pin 13</text></svg></div>' +
        '<div class="counter-box"><div class="counter"><div class="c-name">setup()</div><div class="c-val cs">0</div></div><div class="counter"><div class="c-name">loop() #</div><div class="c-val cl">0</div></div></div>' +
      "</div></div>" +
      '<div class="info-panel" aria-live="polite" style="margin-top:12px"><h4>მზად არის</h4><p>დააჭირე „შემდეგ ნაბიჯს“.</p></div>' +
      '<div class="w-row" style="margin-top:12px"><button type="button" class="btn btn-primary nx">' + icon("step", 18) + ' შემდეგი ნაბიჯი</button><button type="button" class="btn btn-ghost au">' + icon("play", 18) + ' ავტომატურად</button><button type="button" class="btn btn-ghost rs">' + icon("refresh", 18) + " თავიდან</button></div>";
    var code = H.codeLines(lines, { label: "პროგრამა" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var panel = sh.body.querySelector(".info-panel");
    var led = sh.body.querySelector(".tled");
    var st = { pos: -1, setup: 0, loop: 0, led: false, auto: null };
    function lineAt(p) { return p < 3 ? seq[p] : 4 + ((p - 3) % 6); }
    function paint() {
      sh.body.querySelector(".cs").textContent = st.setup;
      sh.body.querySelector(".cl").textContent = st.loop;
      H.setLed(led, st.led);
    }
    function next() {
      st.pos += 1;
      var ln = lineAt(st.pos);
      code.active(ln);
      if (ln === 0) st.setup = 1;
      if (ln === 4) st.loop += 1;
      if (ln === 5) st.led = true;
      if (ln === 7) st.led = false;
      panel.innerHTML = "<h4>სტრიქონი " + (ln + 1) + (ln >= 4 ? " · loop() #" + st.loop : "") + "</h4><p>" + msgs[ln] + "</p>";
      paint();
    }
    function stopAuto() { if (st.auto) { clearInterval(st.auto); st.auto = null; } sh.body.querySelector(".au").innerHTML = icon("play", 18) + " ავტომატურად"; }
    sh.body.querySelector(".nx").addEventListener("click", function () { stopAuto(); next(); });
    sh.body.querySelector(".au").addEventListener("click", function () {
      if (st.auto) { stopAuto(); return; }
      next();
      st.auto = EE.interval(next, 900);
      this.innerHTML = icon("pause", 18) + " პაუზა";
    });
    sh.body.querySelector(".rs").addEventListener("click", function () {
      stopAuto();
      st.pos = -1; st.setup = 0; st.loop = 0; st.led = false;
      code.clear(); paint();
      panel.innerHTML = "<h4>თავიდან</h4><p>დააჭირე „შემდეგ ნაბიჯს“.</p>";
    });
    paint();
    return sh.root;
  };

  /* =====================================================
     9.4 ვირტუალური Arduino: pinMode + digitalWrite
     ===================================================== */
  W.virtualArduino = function () {
    var sh = EE.widgetShell("ვირტუალური Arduino და LED", "bulb");
    sh.body.innerHTML =
      '<p class="widget-hint">აირჩიე pinMode-ისა და digitalWrite-ის მნიშვნელობები და ნახე, რა მოუვა მე-13 პინზე მიერთებულ LED-ს.</p>' +
      '<div class="w-grid2"><div><div class="w-row r1"></div><div class="w-row r2"></div><div class="code-col" style="margin-top:12px"></div></div>' +
      '<div class="w-stage" style="margin:0"><svg viewBox="0 0 320 150" role="img" aria-label="Arduino და LED">' + arduinoMini("13") + "</svg></div></div>";
    var st = H.status();
    sh.body.appendChild(st.el);
    var s = { mode: "OUTPUT", val: "HIGH" };
    var code = H.codeLines(["void setup() {", "  pinMode(13, OUTPUT);", "}", "void loop() {", "  digitalWrite(13, HIGH);", "}"], { label: "კოდი" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var r1 = sh.body.querySelector(".r1"), r2 = sh.body.querySelector(".r2");
    r1.appendChild(EE.el('<span class="svg-code" style="min-width:110px">pinMode:</span>'));
    r1.appendChild(H.seg("pinMode", ["OUTPUT", "INPUT"], "OUTPUT", function (v) { s.mode = v; paint(); }));
    r2.appendChild(EE.el('<span class="svg-code" style="min-width:110px">digitalWrite:</span>'));
    r2.appendChild(H.seg("digitalWrite", ["HIGH", "LOW"], "HIGH", function (v) { s.val = v; paint(); }));
    var svg = sh.body.querySelector("svg");
    function paint() {
      code.setText(1, "  pinMode(13, " + s.mode + ");");
      code.setText(4, "  digitalWrite(13, " + s.val + ");");
      var on = s.mode === "OUTPUT" && s.val === "HIGH";
      H.setLed(svg.querySelector(".mled"), on);
      svg.querySelector(".sigw").classList.toggle("live", on);
      if (s.mode === "INPUT") st.set("პინი <strong>შესასვლელად</strong> არის განსაზღვრული — ის სიგნალს კითხულობს და LED-ს ჩვეულებრივ ვერ აანთებს. LED-ისთვის საჭიროა <code class=\"inline\">OUTPUT</code>.", "bad");
      else if (on) st.set("პინი გამოსასვლელია და მასზე <strong>HIGH (≈5 V)</strong> დგას — LED ანთია.", "on");
      else st.set("პინი გამოსასვლელია, მაგრამ მასზე <strong>LOW (0 V)</strong> დგას — LED ჩამქრალია.", "");
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     9.4 ms ↔ წამი
     ===================================================== */
  W.msConverter = function () {
    var sh = EE.widgetShell("მილიწამი ↔ წამი", "clock");
    var id1 = EE.uid("ms"), id2 = EE.uid("s");
    sh.body.innerHTML =
      '<p class="widget-hint">delay()-ში დრო მილიწამებში (ms) იწერება. 1000 ms = 1 წამი. ჩაწერე რიცხვი ნებისმიერ ველში.</p>' +
      '<div class="w-row"><div class="field"><label for="' + id1 + '">მილიწამი (ms)</label><input id="' + id1 + '" class="text-input" inputmode="decimal" value="2000"></div>' +
      '<span style="font-size:1.6rem" aria-hidden="true">↔</span>' +
      '<div class="field"><label for="' + id2 + '">წამი (s)</label><input id="' + id2 + '" class="text-input" inputmode="decimal" value="2"></div></div>' +
      '<div class="chips" role="group" aria-label="სწრაფი მნიშვნელობები">' + [250, 500, 1000, 1500, 2000, 2500, 5000].map(function (v) { return '<button type="button" class="chip" data-v="' + v + '">' + v + " ms</button>"; }).join("") + "</div>" +
      '<div class="readout" aria-live="polite"></div>';
    var ms = sh.body.querySelector("#" + id1), s = sh.body.querySelector("#" + id2), out = sh.body.querySelector(".readout");
    function show(m) {
      out.innerHTML = '<code class="inline">delay(' + EE.num(m, 0) + ");</code><span>= " + EE.num(m / 1000, 3) + " წამი</span>";
    }
    ms.addEventListener("input", function () { var v = parseFloat(ms.value.replace(",", ".")); if (!isNaN(v)) { s.value = EE.num(v / 1000, 3); show(v); } });
    s.addEventListener("input", function () { var v = parseFloat(s.value.replace(",", ".")); if (!isNaN(v)) { ms.value = EE.num(v * 1000, 0); show(v * 1000); } });
    EE.$$(".chip", sh.body).forEach(function (c) { c.addEventListener("click", function () { var v = +c.getAttribute("data-v"); ms.value = v; s.value = EE.num(v / 1000, 3); show(v); }); });
    show(2000);
    return sh.root;
  };

  /* =====================================================
     9.5 / 10.2 პოტენციომეტრი → ძაბვა → analogRead
     ===================================================== */
  W.potentiometer = function (opts) {
    opts = opts || {};
    var sh = EE.widgetShell("პოტენციომეტრი და analogRead()", "refresh");
    sh.body.innerHTML =
      '<p class="widget-hint">მოაბრუნე პოტენციომეტრის ტარი (სლაიდერით). A0-ზე ძაბვა უწყვეტად იცვლება, analogRead() კი მას 0–1023 რიცხვად აქცევს.</p>' +
      '<div class="w-grid2"><div class="w-stage" style="margin:0"><svg viewBox="0 0 200 170" role="img" aria-label="პოტენციომეტრის ტარი">' +
        '<path d="M45 140 A70 70 0 1 1 155 140" fill="none" stroke="var(--border-strong)" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="arc" d="" fill="none" stroke="var(--amber-strong)" stroke-width="6" stroke-linecap="round"/>' +
        '<circle cx="100" cy="90" r="48" fill="#334155"/><circle cx="100" cy="90" r="40" fill="#475569"/>' +
        '<g class="knob" style="transition:transform .1s linear;transform-origin:100px 90px"><rect x="96" y="52" width="8" height="30" rx="4" fill="#fbbf24"/></g>' +
        '<text x="38" y="162" font-size="12" fill="var(--muted)" font-family="var(--font-code)">0 V</text><text x="146" y="162" font-size="12" fill="var(--muted)" font-family="var(--font-code)">5 V</text>' +
      "</svg></div><div class=\"ctl\"></div></div>" +
      '<div class="code-col" style="margin-top:12px"></div>';
    var ctl = sh.body.querySelector(".ctl");
    var read = EE.el('<div class="readout" aria-live="polite"></div>');
    var gauge = EE.el('<div style="margin-top:10px"><div class="muted" style="font-size:.9rem">analogRead() — 0-დან 1023-მდე</div><div class="bar amber" style="height:12px"><span></span></div></div>');
    var formula = EE.el('<div class="example" style="margin-top:10px"></div>');
    var r = H.range({ label: "ტარის მობრუნება", min: 0, max: 100, step: 1, value: 50, fmt: function (v) { return v + "%"; }, onInput: paint });
    ctl.appendChild(r.el); ctl.appendChild(read); ctl.appendChild(gauge);
    if (opts.formula) ctl.appendChild(formula);
    var code = H.codeLines(["int sensorValue = analogRead(A0);", "// sensorValue = 512"], { label: "კოდი" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var svg = sh.body.querySelector("svg");
    function arcPath(f) {
      // -225°-დან (0) -315°-მდე (100%) — 270° რკალი
      var a0 = 135, a = a0 + 270 * f;
      var r0 = 70, cx = 100, cy = 90;
      var x0 = cx + r0 * Math.cos(a0 * Math.PI / 180), y0 = cy + r0 * Math.sin(a0 * Math.PI / 180);
      var x1 = cx + r0 * Math.cos(a * Math.PI / 180), y1 = cy + r0 * Math.sin(a * Math.PI / 180);
      return "M" + x0.toFixed(1) + " " + y0.toFixed(1) + " A70 70 0 " + (270 * f > 180 ? 1 : 0) + " 1 " + x1.toFixed(1) + " " + y1.toFixed(1);
    }
    function paint() {
      var f = r.value() / 100;
      var V = 5 * f;
      var val = Math.round((V / 5) * 1023);
      svg.querySelector(".knob").style.transform = "rotate(" + (-135 + 270 * f) + "deg)";
      svg.querySelector(".arc").setAttribute("d", f > 0.002 ? arcPath(f) : "");
      read.innerHTML = '<span>A0-ზე ძაბვა:</span><span class="big">' + V.toFixed(2) + ' V</span><span>analogRead:</span><span class="big amber">' + val + "</span>";
      gauge.querySelector("span").style.width = (val / 1023) * 100 + "%";
      code.setText(1, "// sensorValue = " + val);
      formula.innerHTML = '<span class="ex-label">გამოთვლა</span>sensorValue ≈ ' + V.toFixed(2) + " V ÷ 5 V × 1023 = <strong>" + val + "</strong><br><span class=\"muted\">analogRead() 10-ბიტიანია: 2¹⁰ = 1024 მნიშვნელობა (0…1023).</span>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     9.6 if/else ტრასერი ოპერატორებით
     ===================================================== */
  W.ifElseTracer = function () {
    var sh = EE.widgetShell("if/else ტრასერი", "step");
    sh.body.innerHTML =
      '<p class="widget-hint">შეცვალე <code class="inline">distance</code> და შედარების ოპერატორი. ნახე, რომელი ბლოკი სრულდება და რა ემართება LED-ს.</p>' +
      '<div class="w-grid2"><div><div class="ctl"></div><div class="w-row op" style="margin-top:8px"></div></div>' +
      '<div><div class="code-col"></div><div class="w-stage" style="margin-top:10px"><svg viewBox="0 0 120 80" role="img" aria-label="LED მე-7 პინზე" style="max-height:100px">' + H.ledSVG(60, 32, 16, "red", "iled") + '<text x="60" y="74" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)">pin 7</text></svg></div></div></div>' +
      '<div class="readout cond" aria-live="polite" style="margin-top:12px"></div>';
    var s = { d: 10, op: "<" };
    var code = H.codeLines(["int distance = 10;", "", "if (distance < 20) {", "    digitalWrite(7, HIGH);", "} else {", "    digitalWrite(7, LOW);", "}"], { label: "კოდი" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var r = H.range({ label: '<span class="svg-code">distance</span> (სმ)', min: 0, max: 40, step: 1, value: 10, fmt: function (v) { return v + " სმ"; }, onInput: function (v) { s.d = v; paint(); } });
    sh.body.querySelector(".ctl").appendChild(r.el);
    var opRow = sh.body.querySelector(".op");
    opRow.appendChild(EE.el('<span class="svg-code">ოპერატორი:</span>'));
    opRow.appendChild(H.seg("შედარების ოპერატორი", ["<", ">", "<=", ">=", "==", "!="], "<", function (v) { s.op = v; paint(); }));
    var ops = { "<": function (a, b) { return a < b; }, ">": function (a, b) { return a > b; }, "<=": function (a, b) { return a <= b; }, ">=": function (a, b) { return a >= b; }, "==": function (a, b) { return a === b; }, "!=": function (a, b) { return a !== b; } };
    function paint() {
      var res = ops[s.op](s.d, 20);
      code.setText(0, "int distance = " + s.d + ";");
      code.setText(2, "if (distance " + s.op + " 20) {");
      code.clear();
      code.mark(2, "active");
      [3].forEach(function (i) { code.mark(i, res ? "hit" : "dim"); });
      [5].forEach(function (i) { code.mark(i, res ? "dim" : "hit"); });
      H.setLed(sh.body.querySelector(".iled"), res);
      sh.body.querySelector(".cond").innerHTML = '<code class="inline">' + s.d + " " + esc(s.op) + " 20</code> → <strong>" + (res ? "ჭეშმარიტი (true)" : "მცდარი (false)") + "</strong><span>" +
        (res ? "სრულდება <b>if</b> ბლოკი: LED ინთება." : "სრულდება <b>else</b> ბლოკი: LED ქრება.") + "</span>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     9.7 Blink-ის სიმულაცია ტაიმლაინით
     ===================================================== */
  W.blinkSim = function () {
    var sh = EE.widgetShell("Blink-ის სიმულაცია", "bulb");
    sh.body.innerHTML =
      '<p class="widget-hint">შეცვალე delay-ის მნიშვნელობა და ნახე, როგორ იცვლება ციმციმის სიჩქარე. ქვემოთ ტაიმლაინზე ჩანს, როდის იყო LED ჩართული (HIGH) და როდის — გამორთული (LOW).</p>' +
      '<div class="w-grid2"><div class="code-col"></div><div>' +
        '<div class="w-stage" style="margin-bottom:10px"><svg viewBox="0 0 140 90" role="img" aria-label="ჩაშენებული LED მე-13 პინზე" style="max-height:120px">' + H.ledSVG(70, 38, 20, "amber", "bled") + '<text x="70" y="86" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)">LED · pin 13</text></svg></div>' +
        '<div class="ctl"></div>' +
      "</div></div>" +
      '<svg class="timeline" viewBox="0 0 320 70" role="img" aria-label="LED-ის მდგომარეობის ტაიმლაინი" style="margin-top:10px">' +
        '<text x="2" y="20" font-size="10" fill="var(--muted)" font-family="var(--font-code)">HIGH</text><text x="2" y="56" font-size="10" fill="var(--muted)" font-family="var(--font-code)">LOW</text>' +
        '<line x1="34" y1="60" x2="316" y2="60" stroke="var(--border-strong)"/><polyline class="tl" fill="none" stroke="var(--amber-strong)" stroke-width="3" points=""/></svg>' +
      '<div class="w-row" style="margin-top:8px"><button type="button" class="btn btn-primary pp"></button><span class="muted per"></span></div>';
    var code = H.codeLines(["void setup() {", "  pinMode(13, OUTPUT);", "}", "", "void loop() {", "  digitalWrite(13, HIGH);", "  delay(1000);", "  digitalWrite(13, LOW);", "  delay(1000);", "}"], { label: "Blink პროგრამა" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var dOn = H.range({ label: "delay HIGH-ის შემდეგ", min: 200, max: 2000, step: 100, value: 1000, fmt: function (v) { return v + " ms"; }, onInput: upd });
    var dOff = H.range({ label: "delay LOW-ის შემდეგ", min: 200, max: 2000, step: 100, value: 1000, fmt: function (v) { return v + " ms"; }, onInput: upd });
    sh.body.querySelector(".ctl").appendChild(dOn.el);
    sh.body.querySelector(".ctl").appendChild(dOff.el);
    var led = sh.body.querySelector(".bled"), tl = sh.body.querySelector(".tl"), pp = sh.body.querySelector(".pp");
    var hist = []; // [t, state]
    var st = { on: true, since: Date.now(), playing: !EE.reducedMotion() };
    function upd() {
      code.setText(6, "  delay(" + dOn.value() + ");");
      code.setText(8, "  delay(" + dOff.value() + ");");
      sh.body.querySelector(".per").textContent = "ერთი ციკლი: " + EE.num((dOn.value() + dOff.value()) / 1000, 2) + " წამი";
    }
    function paintCode() {
      code.clear();
      code.mark(st.on ? 6 : 8, "active");
      code.mark(st.on ? 5 : 7, "hit");
      H.setLed(led, st.on);
    }
    function draw(now) {
      var span = 6000, x0 = 34, w = 282;
      var pts = [];
      var cut = now - span;
      hist = hist.filter(function (h, i) { return i === hist.length - 1 || hist[i + 1][0] > cut; });
      hist.forEach(function (h, i) {
        var t1 = Math.max(h[0], cut), t2 = i < hist.length - 1 ? hist[i + 1][0] : now;
        var y = h[1] ? 16 : 52;
        pts.push((x0 + ((t1 - cut) / span) * w).toFixed(1) + "," + y);
        pts.push((x0 + ((t2 - cut) / span) * w).toFixed(1) + "," + y);
      });
      tl.setAttribute("points", pts.join(" "));
    }
    function tick() {
      var now = Date.now();
      if (!st.playing) return;
      var dur = st.on ? dOn.value() : dOff.value();
      if (now - st.since >= dur) {
        st.on = !st.on; st.since = now;
        hist.push([now, st.on]);
        paintCode();
      }
      draw(now);
    }
    function paintPP() { pp.innerHTML = st.playing ? icon("pause", 18) + " პაუზა" : icon("play", 18) + " გაშვება"; }
    pp.addEventListener("click", function () {
      st.playing = !st.playing;
      if (st.playing) { st.since = Date.now(); hist.push([st.since, st.on]); }
      paintPP();
    });
    hist.push([Date.now(), true]);
    upd(); paintCode(); paintPP(); draw(Date.now());
    EE.interval(tick, 50);
    return sh.root;
  };

  /* =====================================================
     9.8 ამოიცანი სენსორი სურათით
     ===================================================== */
  W.sensorGuess = function () {
    var sh = EE.widgetShell("ამოიცანი სენსორი სურათით", "target");
    var S = H.SENSORS;
    var keys = ["ultrasonic", "pir", "water", "dht11", "ldr"];
    var names = { ultrasonic: "მანძილის სენსორი", pir: "მოძრაობის სენსორი", water: "წყლის დონის სენსორი", dht11: "ტემპერატურისა და ტენიანობის სენსორი", ldr: "სინათლის სენსორი (ფოტორეზისტორი)" };
    var st = { order: [], i: 0, score: 0 };
    function start() { st.order = EE.shuffle(keys); st.i = 0; st.score = 0; render(); }
    function render() {
      if (st.i >= st.order.length) {
        sh.body.innerHTML = '<div class="game-box" style="margin:0"><div class="g-q">ქულა: ' + st.score + "/" + st.order.length + "</div><p>" +
          (st.score === st.order.length ? "ყველა სენსორი სწორად ამოიცანი! ✓" : "კარგია! სცადე კიდევ ერთხელ.") + '</p><button type="button" class="btn btn-primary">' + icon("refresh", 18) + " თავიდან</button></div>";
        sh.body.querySelector("button").addEventListener("click", start);
        return;
      }
      var k = st.order[st.i];
      var opts = EE.shuffle([k].concat(EE.shuffle(keys.filter(function (x) { return x !== k; })).slice(0, 3)));
      sh.body.innerHTML =
        '<div class="w-row" style="justify-content:space-between;margin-bottom:8px"><span class="badge badge-amber">' + (st.i + 1) + "/" + st.order.length + '</span><span class="score-chip">ქულა: ' + st.score + "</span></div>" +
        '<figure class="q-figure"><img src="' + S[k].img + '" alt="სენსორის სურათი" style="max-height:170px"></figure>' +
        '<div class="options" role="group" aria-label="რომელი სენსორია?">' + opts.map(function (o) {
          return '<button type="button" class="opt" data-k="' + o + '"><span class="opt-text">' + esc(names[o]) + '</span><span class="mark"></span></button>';
        }).join("") + "</div>" +
        '<p class="fb" role="status" style="margin:10px 0 0"></p>';
      EE.$$(".opt", sh.body).forEach(function (b) {
        b.addEventListener("click", function () {
          var ok = b.getAttribute("data-k") === k;
          EE.$$(".opt", sh.body).forEach(function (x) {
            x.disabled = true;
            if (x.getAttribute("data-k") === k) { x.classList.add("is-correct"); x.querySelector(".mark").textContent = "✓ სწორი"; }
            else if (x === b) { x.classList.add("is-wrong"); x.querySelector(".mark").textContent = "✗"; }
          });
          if (ok) st.score += 1;
          var fb = sh.body.querySelector(".fb");
          fb.innerHTML = (ok ? "✓ <strong>სწორია!</strong> " : "✗ ეს არის <strong>" + esc(S[k].name) + "</strong>. ") + esc(S[k].what) + " (" + esc(S[k].model) + ")";
          var nx = EE.el('<button type="button" class="btn btn-primary" style="margin-top:10px">შემდეგი ' + icon("right", 18) + "</button>");
          nx.addEventListener("click", function () { st.i += 1; render(); var f = sh.body.querySelector(".opt"); if (f) f.focus(); });
          fb.after(nx);
          nx.focus();
        });
      });
    }
    start();
    return sh.root;
  };

  /* =====================================================
     10.1 რეზისტორის შერჩევა LED-ისთვის
     ===================================================== */
  W.ledResistor = function () {
    var sh = EE.widgetShell("LED-ის დაცვა: აირჩიე რეზისტორი", "bulb");
    var VALS = [0, 47, 68, 100, 150, 220, 330, 470, 1000];
    sh.body.innerHTML =
      '<p class="widget-hint">კვება 5 V-ია, LED-ზე ეცემა ≈2 V, LED-ის დასაშვები დენი ≈20 mA. აირჩიე რეზისტორი და ნახე, რა დენი გაივლის.</p>' +
      '<div class="w-grid2"><div class="ctl"></div><div class="w-stage" style="margin:0"><svg viewBox="0 0 220 150" role="img" aria-label="5 V წყარო, რეზისტორი და LED">' +
        '<path class="wire" d="M30 120 V30 H80"/><path class="wire" d="M140 30 H170 V60"/><path class="wire" d="M170 112 V130 H30 V122"/>' +
        '<rect x="14" y="96" width="32" height="26" rx="4" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/><text x="30" y="114" text-anchor="middle" font-size="11" font-family="var(--font-code)" fill="var(--text)">5V</text>' +
        '<g class="res"><rect x="80" y="20" width="60" height="20" rx="8" fill="#e8d5b5" stroke="var(--text)" stroke-width="2"/></g>' +
        '<text class="rlab" x="110" y="58" text-anchor="middle" font-size="12" font-family="var(--font-code)" fill="var(--muted)"></text>' +
        H.ledSVG(170, 84, 18, "red", "rled") +
        '<g class="boom" opacity="0"><path d="M150 66 l8 10 -10 2 12 6 -6 8 12 -3 2 12 6 -10 8 8 0 -12 12 0 -8 -8 10 -6 -12 -2 4 -12 -10 6 -4 -10 -4 10 -10 -6z" fill="#f97316" opacity=".9"/><text x="170" y="146" text-anchor="middle" font-size="12" fill="var(--bad)" font-family="var(--font-head)">LED დაიწვა!</text></g>' +
      "</svg></div></div>" +
      '<div class="readout lr-out" aria-live="polite" style="margin-top:12px"></div>' +
      '<div class="w-row" style="margin-top:10px"><button type="button" class="btn btn-ghost newled" hidden>' + icon("refresh", 18) + " ახალი LED</button></div>" +
      '<p class="muted" style="font-size:.88rem;margin:8px 0 0">სიმულაცია გამარტივებულია: ნამდვილი LED შეიძლება მაშინვე არ დაიწვას, მაგრამ დასაშვებზე დიდი დენი მას აზიანებს.</p>';
    var burnt = false;
    var r = H.range({ label: "რეზისტორი", min: 0, max: VALS.length - 1, step: 1, value: 5, fmt: function (i) { return VALS[i] ? VALS[i] + " Ω" : "არ არის (0 Ω)"; }, onInput: paint });
    sh.body.querySelector(".ctl").appendChild(r.el);
    sh.body.querySelector(".ctl").appendChild(EE.el('<div class="example" style="margin-top:8px"><span class="ex-label">ფორმულა</span>I = (U − U<sub>LED</sub>) / R</div>'));
    var out = sh.body.querySelector(".lr-out"), svg = sh.body.querySelector("svg"), led = svg.querySelector(".rled"), boom = svg.querySelector(".boom");
    var nl = sh.body.querySelector(".newled");
    nl.addEventListener("click", function () { burnt = false; paint(); });
    function paint() {
      var R = VALS[r.value()];
      var I = R ? 3 / R : Infinity; // A
      var mA = I * 1000;
      svg.querySelector(".rlab").textContent = R ? R + " Ω" : "რეზისტორი არ არის";
      svg.querySelector(".res").setAttribute("opacity", R ? "1" : ".15");
      if (mA > 20.0001) burnt = true;
      if (burnt) {
        H.setLed(led, false);
        led.querySelector(".lens").style.fill = "#3f3f46";
        boom.setAttribute("opacity", "1");
        nl.hidden = false;
      } else {
        led.querySelector(".lens").style.fill = "";
        boom.setAttribute("opacity", "0");
        H.setLed(led, true, Math.min(1, mA / 20));
        nl.hidden = true;
      }
      var calc = R ? "I = (5 V − 2 V) / " + R + " Ω = " + (mA >= 10 ? EE.num(mA, 1) : EE.num(mA, 2)) + " mA" : "რეზისტორის გარეშე დენი ძალიან დიდია";
      var verdict = burnt ? (mA > 20.0001 ? "✗ დენი 20 mA-ზე მეტია — LED დაზიანდა." : "✗ LED უკვე დამწვარია — დააჭირე „ახალ LED“-ს.") :
        mA > 19.9 ? "⚠ ზუსტად ზღვარზეა (20 mA). უსაფრთხოებისთვის აიღე უფრო დიდი, მაგ. 220 Ω." :
        mA >= 8 ? "✓ უსაფრთხოა და კარგად ანათებს." : "✓ უსაფრთხოა, მაგრამ LED მკრთალად ანათებს.";
      out.innerHTML = '<span class="big amber">' + (R ? (mA >= 10 ? EE.num(mA, 1) : EE.num(mA, 2)) + " mA" : "∞") + "</span><span>" + calc + "</span><span>" + verdict + "</span>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     10.3 Arduino Uno vs ESP32: „რომელი დაფა შეძლებს?“
     ===================================================== */
  W.compareBoards = function () {
    var sh = EE.widgetShell("რომელი დაფა შეძლებს?", "target");
    var tasks = EE.shuffle([
      { t: "მონაცემების ინტერნეტით გაგზავნა Wi-Fi-ით", a: "esp", why: "Wi-Fi ჩაშენებული აქვს მხოლოდ ESP32-ს." },
      { t: "ტელეფონთან Bluetooth-ით დაკავშირება", a: "esp", why: "Bluetooth ESP32-ს აქვს, Arduino Uno R3-ს — არა." },
      { t: "LED-ის აციმციმება", a: "both", why: "ციფრული გამოსასვლელი ორივე დაფას აქვს." },
      { t: "5 V ლოგიკით მუშაობა", a: "uno", why: "Arduino Uno 5 V ლოგიკით მუშაობს, ESP32 — 3.3 V-ით." },
      { t: "3.3 V ლოგიკით მუშაობა", a: "esp", why: "ESP32-ის პინები 3.3 V ლოგიკით მუშაობს." },
      { t: "სენსორის მნიშვნელობის წაკითხვა", a: "both", why: "ორივე დაფა კითხულობს სენსორებს." },
      { t: "ამინდის მონაცემების ვებსაიტზე ატვირთვა", a: "esp", why: "ინტერნეტთან უსადენოდ დაკავშირება ESP32-ის Wi-Fi-ით შეიძლება." },
      { t: "Arduino IDE-ში დაპროგრამება", a: "both", why: "ორივე დაფა შეიძლება Arduino IDE-ში დავაპროგრამოთ." }
    ]).slice(0, 6);
    var label = { uno: "Arduino Uno", esp: "ESP32", both: "ორივე" };
    sh.body.innerHTML =
      '<div class="table-wrap"><table class="truth" style="max-width:100%;font-family:var(--font-body)"><caption class="visually-hidden">Arduino Uno R3 და ESP32 — შედარება</caption>' +
        '<thead><tr><th scope="col">თვისება</th><th scope="col">Arduino Uno R3</th><th scope="col">ESP32</th></tr></thead><tbody>' +
        "<tr><th scope=\"row\">Wi-Fi</th><td>✗ არა</td><td>✓ კი</td></tr>" +
        "<tr><th scope=\"row\">Bluetooth</th><td>✗ არა</td><td>✓ კი</td></tr>" +
        "<tr><th scope=\"row\">ლოგიკის ძაბვა</th><td>5 V</td><td>3.3 V</td></tr>" +
        "<tr><th scope=\"row\">Arduino IDE</th><td>✓</td><td>✓</td></tr>" +
      "</tbody></table></div>" +
      '<div class="game-box"></div>';
    var box = sh.body.querySelector(".game-box");
    var i = 0, score = 0;
    function render() {
      if (i >= tasks.length) {
        box.innerHTML = '<div class="g-q">ქულა: ' + score + "/" + tasks.length + "</div><p>" + (score === tasks.length ? "შესანიშნავია! ✓" : "კარგია! ცხრილს კიდევ ერთხელ გადახედე.") + '</p><button type="button" class="btn btn-primary">' + icon("refresh", 18) + " თავიდან</button>";
        box.querySelector("button").addEventListener("click", function () { i = 0; score = 0; tasks = EE.shuffle(tasks); render(); });
        return;
      }
      var t = tasks[i];
      box.innerHTML = '<div class="w-row" style="justify-content:space-between"><div class="g-q">' + (i + 1) + "/" + tasks.length + ". " + esc(t.t) + '</div><span class="score-chip">ქულა: ' + score + "</span></div>" +
        '<div class="choice-row">' + ["uno", "esp", "both"].map(function (k) { return '<button type="button" class="btn btn-ghost" data-k="' + k + '">' + label[k] + "</button>"; }).join("") + "</div>" +
        '<p class="fb" role="status" style="margin:10px 0 0"></p>';
      EE.$$("[data-k]", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var ok = b.getAttribute("data-k") === t.a;
          if (ok) score += 1;
          EE.$$("[data-k]", box).forEach(function (x) { x.disabled = true; if (x.getAttribute("data-k") === t.a) { x.classList.remove("btn-ghost"); x.classList.add("btn-primary"); x.textContent += " ✓"; } });
          box.querySelector(".fb").innerHTML = (ok ? "✓ <strong>სწორია!</strong> " : "✗ სწორი პასუხია: <strong>" + label[t.a] + "</strong>. ") + esc(t.why);
          var nx = EE.el('<button type="button" class="btn btn-primary" style="margin-top:10px">შემდეგი ' + icon("right", 18) + "</button>");
          nx.addEventListener("click", function () { i += 1; render(); var f = box.querySelector("[data-k]"); if (f) f.focus(); });
          box.appendChild(nx); nx.focus();
        });
      });
    }
    render();
    return sh.root;
  };

  /* =====================================================
     10.4 ვირტუალური ღილაკი → digitalRead → state
     ===================================================== */
  W.digitalReadSim = function () {
    var sh = EE.widgetShell("ვირტუალური ღილაკი და digitalRead()", "hand");
    sh.body.innerHTML =
      '<p class="widget-hint">დააჭირე და გეჭიროს ღილაკი (ან Space კლავიში). ნახე, რას წაიკითხავს <code class="inline">digitalRead(7)</code>.</p>' +
      '<div class="w-grid2"><div class="code-col"></div><div class="w-stage" style="margin:0;gap:12px">' +
        '<button type="button" class="pushbtn" aria-pressed="false" aria-label="ღილაკი მე-7 პინზე" style="width:120px;height:120px;border-radius:50%;border:8px solid #334155;background:#ef4444;box-shadow:0 8px 0 #7f1d1d;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;font-family:var(--font-head);color:#fff;font-size:1.05rem">დააჭირე</button>' +
        '<span class="muted" style="font-family:var(--font-code);font-size:.85rem">ღილაკი → pin 7</span></div></div>' +
      '<div class="readout dr-out" aria-live="polite" style="margin-top:12px"></div>';
    var code = H.codeLines(["void setup() {", "  pinMode(7, INPUT);", "}", "", "void loop() {", "  int state = digitalRead(7);", "  // state = LOW", "  delay(100);", "}"], { label: "კოდი" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var btn = sh.body.querySelector(".pushbtn"), out = sh.body.querySelector(".dr-out");
    var pressed = false;
    function paint() {
      btn.setAttribute("aria-pressed", String(pressed));
      btn.style.transform = pressed ? "translateY(6px)" : "";
      btn.style.boxShadow = pressed ? "0 2px 0 #7f1d1d" : "0 8px 0 #7f1d1d";
      code.setText(6, "  // state = " + (pressed ? "HIGH" : "LOW"));
      code.clear(); code.mark(5, "active");
      out.innerHTML = '<span>state =</span><span class="big amber">' + (pressed ? "HIGH" : "LOW") + "</span><span>" + (pressed ? "ღილაკი დაჭერილია → პინზე ≈5 V → 1" : "ღილაკი აშვებულია → პინზე 0 V → 0") + "</span>";
    }
    function down(e) { if (e) e.preventDefault(); pressed = true; paint(); }
    function up() { if (!pressed) return; pressed = false; paint(); }
    btn.addEventListener("pointerdown", function (e) { down(e); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* უგულებელყოფა */ } });
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("lostpointercapture", up);
    btn.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    btn.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
    btn.addEventListener("blur", up);
    btn.addEventListener("click", function (e) { e.preventDefault(); });
    paint();
    return sh.root;
  };

  /* =====================================================
     10.5 გამოსახულების ნაბიჯ-ნაბიჯ გამოთვლა
     ===================================================== */
  W.exprEval = function () {
    var sh = EE.widgetShell("გამოთვალე ნაბიჯ-ნაბიჯ", "list");
    var EXPRS = [
      { src: "a + b * 2", steps: function (a, b) { return [["ჩავსვათ", a + " + " + b + " * 2"], ["ჯერ გამრავლება", b + " * 2 = " + b * 2], ["მერე შეკრება", a + " + " + b * 2 + " = " + (a + b * 2)]]; }, val: function (a, b) { return a + b * 2; } },
      { src: "(a + b) * 2", steps: function (a, b) { return [["ჩავსვათ", "(" + a + " + " + b + ") * 2"], ["ჯერ ფრჩხილები", a + " + " + b + " = " + (a + b)], ["მერე გამრავლება", (a + b) + " * 2 = " + (a + b) * 2]]; }, val: function (a, b) { return (a + b) * 2; } },
      { src: "a * 2 - b", steps: function (a, b) { return [["ჩავსვათ", a + " * 2 - " + b], ["ჯერ გამრავლება", a + " * 2 = " + a * 2], ["მერე გამოკლება", a * 2 + " - " + b + " = " + (a * 2 - b)]]; }, val: function (a, b) { return a * 2 - b; } },
      { src: "a - b * 3", steps: function (a, b) { return [["ჩავსვათ", a + " - " + b + " * 3"], ["ჯერ გამრავლება", b + " * 3 = " + b * 3], ["მერე გამოკლება", a + " - " + b * 3 + " = " + (a - b * 3)]]; }, val: function (a, b) { return a - b * 3; } }
    ];
    sh.body.innerHTML =
      '<p class="widget-hint">აირჩიე გამოსახულება და შეცვალე a და b. ყურადღება: ჯერ <code class="inline">*</code> და <code class="inline">/</code>, მერე <code class="inline">+</code> და <code class="inline">-</code>. ფრჩხილები რიგს ცვლის.</p>' +
      '<div class="w-row ex"></div><div class="fields two ab" style="margin-top:12px"></div><div class="code-col" style="margin-top:12px"></div>' +
      '<ol class="steps" style="margin:14px 0 0;padding-left:1.4em" aria-live="polite"></ol>';
    var s = { i: 0, a: 8, b: 4 };
    sh.body.querySelector(".ex").appendChild(H.seg("გამოსახულება", EXPRS.map(function (e, i) { return { value: i, label: e.src }; }), 0, function (v) { s.i = v; paint(); }));
    var ra = H.range({ label: '<span class="svg-code">a</span>', min: 0, max: 10, step: 1, value: 8, onInput: function (v) { s.a = v; paint(); } });
    var rb = H.range({ label: '<span class="svg-code">b</span>', min: 0, max: 10, step: 1, value: 4, onInput: function (v) { s.b = v; paint(); } });
    sh.body.querySelector(".ab").appendChild(ra.el); sh.body.querySelector(".ab").appendChild(rb.el);
    var code = H.codeLines(["int a = 8;", "int b = 4;", "int result = a + b * 2;", "// result = 16"], { label: "კოდი" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    function paint() {
      var e = EXPRS[s.i];
      code.setText(0, "int a = " + s.a + ";");
      code.setText(1, "int b = " + s.b + ";");
      code.setText(2, "int result = " + e.src + ";");
      code.setText(3, "// result = " + e.val(s.a, s.b));
      sh.body.querySelector(".steps").innerHTML = e.steps(s.a, s.b).map(function (st, k) {
        return "<li><strong>" + st[0] + ":</strong> <code class=\"inline\">" + esc(st[1]) + "</code></li>";
      }).join("") + '<li><strong>პასუხი:</strong> <span class="big amber" style="font-family:var(--font-code);font-size:1.3rem">result = ' + e.val(s.a, s.b) + "</span></li>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     10.6 ლოგიკური ოპერატორები: A, B გადამრთველები
     ===================================================== */
  W.logicSwitches = function () {
    var sh = EE.widgetShell("ლოგიკური ოპერატორები", "bolt");
    sh.body.innerHTML =
      '<p class="widget-hint">ჩართე ან გამორთე A და B. ნახე <code class="inline">A && B</code>, <code class="inline">A || B</code> და <code class="inline">!A</code>-ის შედეგები და ჭეშმარიტობის ცხრილი.</p>' +
      '<div class="w-row sw"></div>' +
      '<div class="w-grid2" style="margin-top:14px"><div class="outs" style="display:grid;gap:10px"></div><div class="table-wrap tbl"></div></div>';
    var s = { A: true, B: false };
    var row = sh.body.querySelector(".sw");
    row.appendChild(H.switchBtn("A", true, function (v) { s.A = v; paint(); }, ["false", "true"]));
    row.appendChild(H.switchBtn("B", false, function (v) { s.B = v; paint(); }, ["false", "true"]));
    var outs = sh.body.querySelector(".outs");
    var defs = [
      { ex: "A && B", name: "და (AND)", f: function () { return s.A && s.B; }, note: "ჭეშმარიტია, მხოლოდ თუ ორივე ჭეშმარიტია." },
      { ex: "A || B", name: "ან (OR)", f: function () { return s.A || s.B; }, note: "ჭეშმარიტია, თუ ერთი მაინც ჭეშმარიტია." },
      { ex: "!A", name: "არა (NOT)", f: function () { return !s.A; }, note: "A-ს საპირისპიროა." }
    ];
    var items = defs.map(function (d) {
      var el = EE.el('<div class="readout" style="justify-content:space-between"><span><code class="inline">' + esc(d.ex) + "</code> " + d.name + '<br><small class="muted">' + d.note + '</small></span><span class="big res"></span></div>');
      outs.appendChild(el);
      return el;
    });
    function paint() {
      defs.forEach(function (d, i) {
        var v = d.f();
        var r = items[i].querySelector(".res");
        r.textContent = v ? "true ✓" : "false ✗";
        r.style.color = v ? "var(--ok)" : "var(--bad)";
      });
      var rows = [[false, false], [false, true], [true, false], [true, true]];
      sh.body.querySelector(".tbl").innerHTML = '<table class="truth"><caption class="visually-hidden">ჭეშმარიტობის ცხრილი</caption><thead><tr><th>A</th><th>B</th><th>A && B</th><th>A || B</th><th>!A</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var cur = r[0] === s.A && r[1] === s.B;
          var t = function (v) { return v ? "true" : "false"; };
          return '<tr class="' + (cur ? "cur" : "") + '"' + (cur ? ' aria-current="true"' : "") + "><td>" + t(r[0]) + "</td><td>" + t(r[1]) + "</td><td>" + t(r[0] && r[1]) + "</td><td>" + t(r[0] || r[1]) + "</td><td>" + t(!r[0]) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    paint();
    return sh.root;
  };

  /* =====================================================
     10.7 if/else სათამაშო მოედანი
     ===================================================== */
  W.ifElsePlayground = function () {
    var sh = EE.widgetShell("if/else — შეცვალე ცვლადები", "step");
    var SN = [
      { label: "distance", pin: 8, vars: [{ k: "distance", min: 0, max: 40, v: 20 }],
        code: function (v) { return ["int distance = " + v.distance + ";", "", "if (distance < 20) {", "    digitalWrite(8, HIGH);", "} else {", "    digitalWrite(8, LOW);", "}"]; },
        cond: function (v) { return v.distance < 20; },
        explain: function (v) { return v.distance + " < 20 → " + (v.distance < 20 ? "true" : "false") + (v.distance === 20 ? " (20 არ არის 20-ზე ნაკლები!)" : ""); } },
      { label: "temperature && humidity", pin: 9, vars: [{ k: "temperature", min: 10, max: 40, v: 30 }, { k: "humidity", min: 20, max: 90, v: 70 }],
        code: function (v) { return ["int temperature = " + v.temperature + ";", "int humidity = " + v.humidity + ";", "if (temperature > 25 &&", "    humidity > 60) {", "    digitalWrite(9, HIGH);", "} else {", "    digitalWrite(9, LOW);", "}"]; },
        cond: function (v) { return v.temperature > 25 && v.humidity > 60; },
        explain: function (v) { var a = v.temperature > 25, b = v.humidity > 60; return v.temperature + " > 25 → " + a + ";  " + v.humidity + " > 60 → " + b + ";  " + a + " && " + b + " → " + (a && b); } },
      { label: "sensorValue", pin: 6, vars: [{ k: "sensorValue", min: 0, max: 1023, v: 750 }],
        code: function (v) { return ["int sensorValue = " + v.sensorValue + ";", "", "if (sensorValue > 500) {", "    digitalWrite(6, HIGH);", "} else {", "    digitalWrite(6, LOW);", "}"]; },
        cond: function (v) { return v.sensorValue > 500; },
        explain: function (v) { return v.sensorValue + " > 500 → " + (v.sensorValue > 500); } }
    ];
    sh.body.innerHTML =
      '<p class="widget-hint">აირჩიე პროგრამა და სლაიდერებით შეცვალე ცვლადები. შესრულებული ბლოკი მწვანედ ინათება, გამოტოვებული — ფერმკრთალდება.</p>' +
      '<div class="w-row pick"></div>' +
      '<div class="w-grid2" style="margin-top:12px"><div><div class="fields vars"></div><div class="readout cond" aria-live="polite" style="margin-top:10px;font-family:var(--font-code);font-size:.92rem"></div></div>' +
      '<div><div class="code-col"></div><div class="w-stage" style="margin-top:10px"><svg viewBox="0 0 120 80" role="img" aria-label="LED" style="max-height:100px">' + H.ledSVG(60, 32, 16, "red", "pled") + '<text class="plab" x="60" y="74" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)"></text></svg></div></div></div>';
    var cur = 0, vals = {};
    sh.body.querySelector(".pick").appendChild(H.seg("პროგრამა", SN.map(function (s, i) { return { value: i, label: s.label }; }), 0, function (v) { cur = v; build(); }));
    var codeCol = sh.body.querySelector(".code-col"), varsBox = sh.body.querySelector(".vars");
    var code;
    function build() {
      var sn = SN[cur];
      vals = {};
      varsBox.innerHTML = "";
      sn.vars.forEach(function (vr) {
        vals[vr.k] = vr.v;
        var r = H.range({ label: '<span class="svg-code">' + vr.k + "</span>", min: vr.min, max: vr.max, step: 1, value: vr.v, onInput: function (v) { vals[vr.k] = v; paint(); } });
        varsBox.appendChild(r.el);
      });
      codeCol.innerHTML = "";
      code = H.codeLines(sn.code(vals), { label: "კოდი" });
      codeCol.appendChild(code.el);
      sh.body.querySelector(".plab").textContent = "pin " + sn.pin;
      paint();
    }
    function paint() {
      var sn = SN[cur];
      var lines = sn.code(vals);
      lines.forEach(function (l, i) { code.setText(i, l); });
      var res = sn.cond(vals);
      code.clear();
      var ifLine = lines.findIndex(function (l) { return /HIGH/.test(l); });
      var elseLine = lines.findIndex(function (l) { return /LOW/.test(l); });
      code.mark(ifLine, res ? "hit" : "dim");
      code.mark(elseLine, res ? "dim" : "hit");
      H.setLed(sh.body.querySelector(".pled"), res);
      sh.body.querySelector(".cond").innerHTML = "<span>" + esc(sn.explain(vals)) + "</span><span style=\"font-family:var(--font-body)\">" +
        (res ? "→ სრულდება <b>if</b>: pin " + sn.pin + " = HIGH, LED ანთია." : "→ სრულდება <b>else</b>: pin " + sn.pin + " = LOW, LED ჩამქრალია.") + "</span>";
    }
    build();
    return sh.root;
  };

  /* =====================================================
     10.8 ორი LED: იწინასწარმეტყველე, მერე გაუშვი
     ===================================================== */
  W.twoLedSim = function () {
    var sh = EE.widgetShell("ორი LED — იწინასწარმეტყველე!", "bulb");
    var lines = ["void setup() {", "  pinMode(8, OUTPUT);", "  pinMode(9, OUTPUT);", "}", "", "void loop() {", "  digitalWrite(8, HIGH);", "  digitalWrite(9, LOW);", "  delay(1000);", "", "  digitalWrite(8, LOW);", "  digitalWrite(9, HIGH);", "  delay(1000);", "}"];
    var choices = [
      { k: "alt", t: "მონაცვლეობით ინთება: ჯერ ერთი, მერე მეორე" },
      { k: "both", t: "ორივე ერთად ინთება და ერთად ქრება" },
      { k: "on", t: "ორივე სულ ანთებულია" },
      { k: "one", t: "მხოლოდ მე-8 პინის LED ინთება" }
    ];
    sh.body.innerHTML =
      '<p class="widget-hint">ჯერ წაიკითხე კოდი და აირჩიე, როგორ იმუშავებს LED-ები. მერე გაუშვი სიმულაცია და შეამოწმე.</p>' +
      '<div class="w-grid2"><div class="code-col"></div><div>' +
        '<div class="w-stage" style="margin:0 0 10px"><svg viewBox="0 0 200 90" role="img" aria-label="ორი LED: მე-8 და მე-9 პინებზე" style="max-height:130px">' +
          H.ledSVG(60, 36, 18, "red", "l8") + H.ledSVG(140, 36, 18, "green", "l9") +
          '<text x="60" y="86" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)">pin 8</text><text x="140" y="86" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="var(--font-code)">pin 9</text></svg></div>' +
        '<div class="options pred" role="group" aria-label="შენი პროგნოზი"></div>' +
      "</div></div>" +
      '<div class="w-row" style="margin-top:12px"><button type="button" class="btn btn-primary run" disabled>' + icon("play", 18) + ' გაუშვი სიმულაცია</button><span class="muted tm"></span></div>' +
      '<p class="fb" role="status" style="margin:10px 0 0"></p>';
    var code = H.codeLines(lines, { label: "პროგრამა" });
    sh.body.querySelector(".code-col").appendChild(code.el);
    var pred = sh.body.querySelector(".pred"), run = sh.body.querySelector(".run"), fb = sh.body.querySelector(".fb");
    var picked = null, timer = null, running = false;
    choices.forEach(function (c) {
      var b = EE.el('<button type="button" class="opt" aria-pressed="false" data-k="' + c.k + '"><span class="opt-text">' + esc(c.t) + "</span></button>");
      b.addEventListener("click", function () {
        if (running) return;
        picked = c.k;
        EE.$$(".opt", pred).forEach(function (x) { x.classList.toggle("is-selected", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        run.disabled = false;
      });
      pred.appendChild(b);
    });
    var l8 = sh.body.querySelector(".l8"), l9 = sh.body.querySelector(".l9");
    function phase(p) {
      code.clear();
      if (p === 0) { [6, 7, 8].forEach(function (i) { code.mark(i, "active"); }); H.setLed(l8, true); H.setLed(l9, false); }
      else { [10, 11, 12].forEach(function (i) { code.mark(i, "active"); }); H.setLed(l8, false); H.setLed(l9, true); }
    }
    run.addEventListener("click", function () {
      if (running) { clearInterval(timer); running = false; run.innerHTML = icon("play", 18) + " გაუშვი სიმულაცია"; return; }
      running = true;
      run.innerHTML = icon("pause", 18) + " გაჩერება";
      var p = 0, n = 0;
      phase(0);
      timer = EE.interval(function () {
        p = 1 - p; n += 1; phase(p);
        if (n === 3) {
          var ok = picked === "alt";
          fb.innerHTML = ok ? "✓ <strong>შენი პროგნოზი სწორია!</strong> LED-ები მონაცვლეობით, თითო 1 წამით ინთება." :
            "✗ პროგნოზი არ გამართლდა. დააკვირდი: როცა მე-8 პინი HIGH-ია, მე-9 LOW-ია, 1 წამის შემდეგ კი პირიქით — LED-ები <strong>მონაცვლეობით</strong> ინთება.";
          fb.style.color = ok ? "var(--ok)" : "var(--bad)";
        }
      }, 1000);
    });
    H.setLed(l8, false); H.setLed(l9, false);
    return sh.root;
  };
})();
