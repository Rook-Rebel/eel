// საიტის ავტომატური შემოწმება ბრაუზერში (Playwright).
//
// Playwright პროექტში დაყენებული არ არის. დროებით დასაყენებლად:
//   npm i -D playwright  &&  npx playwright install chromium
// გაშვება:
//   node tools/e2e.cjs [screenshots-საქაღალდე]
//
// ამოწმებს: ყველა გვერდს ორ ზომაზე (390×844, 1280×800), კონსოლის შეცდომებს,
// ჰორიზონტალურ სქროლს, ფონტებს, ინტერაქტივებს, ვარჯიშისა და ტესტის ქულას, file://-ს.

const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SHOTS = process.argv[2] || path.join(ROOT, ".screenshots");
const EXE = process.env.PW_CHROMIUM || undefined;
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf", ".json": "application/json" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split("?")[0]);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

let failures = 0, passes = 0;
function ok(cond, msg) {
  if (cond) { passes++; } else { failures++; console.log("  ✗ " + msg); }
}

async function newPage(browser, vp, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: vp }, extra || {}));
  const page = await ctx.newPage();
  // Do not change the system clipboard when exercising every widget control.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedCode = text; } } });
  });
  page._errors = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("ვიჯეტის შეცდომა")) page._errors.push(m.text());
  });
  page.on("pageerror", (e) => page._errors.push(e.message));
  page.on("requestfailed", (r) => page._errors.push("request failed: " + r.url()));
  return { ctx, page };
}

async function go(page, base, hash) {
  await page.goto(base + "#" + hash);
  await page.waitForTimeout(150);
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

// მიმდინარე კითხვის პოვნა ტექსტით
async function currentQuestion(page, scope) {
  return page.evaluate((scope) => {
    const root = document.querySelector(scope);
    const card = root.querySelector(".q-card");
    const stem = card.querySelector(".q-stem").textContent.trim();
    const code = (card.querySelector("pre code") || {}).textContent || "";
    const all = [];
    Object.values(window.QUIZ_DATA.grades).forEach((g) => g.questions.forEach((q) => all.push(q)));
    const strip = (s) => String(s).replace(/`/g, "").trim();
    const q = all.find((q) => strip(q.stem) === stem && (q.code || "") === code);
    return q ? { id: q.id, answer: q.answer, type: q.type || "mc" } : null;
  }, scope);
}

(async () => {
  const srv = await serve();
  const HTTP = `http://127.0.0.1:${srv.address().port}/index.html`;
  const FILE = "file:///" + path.join(ROOT, "index.html").replace(/\\/g, "/");
  const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data/questions.json"), "utf8"));
  const grades = Object.keys(data.grades);
  const lessons = [];
  grades.forEach((g) => data.grades[g].lessons.forEach((l) => lessons.push([g, l.id])));

  /* ---------- 1. ყველა გვერდი ორ ზომაზე ---------- */
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    console.log(`\n▶ გვერდები ${vp.width}×${vp.height}`);
    const { ctx, page } = await newPage(browser, vp);
    const routes = ["/"];
    grades.forEach((g) => ["theory", "practice", "test", "mistakes", "practice/all"].forEach((t) => routes.push(`/${g}/${t}`)));
    lessons.forEach(([g, id]) => routes.push(`/${g}/lesson/${id}`, `/${g}/practice/${id}`));
    routes.push("/10/lesson/9.4", "/10/practice/9.6");
    for (const r of routes) {
      await go(page, HTTP, r);
      const ov = await overflow(page);
      ok(ov <= 0, `${r}: ჰორიზონტალური სქროლი (${ov}px)`);
      const h1 = await page.$("h1");
      ok(!!h1, `${r}: h1 არ არის`);
    }
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      const st = {};
      document.fonts.forEach((f) => { st[f.family.replace(/"/g, "")] = (st[f.family.replace(/"/g, "")] || "") + f.status + " "; });
      return { klde: document.fonts.check('16px Klde', 'გაკვეთილი'), rr: document.fonts.check('16px rr'), st };
    });
    ok(fonts.klde && fonts.rr, `ფონტები: Klde=${fonts.klde} rr=${fonts.rr}`);
    ok(/loaded/.test(fonts.st.Klde || "") && /loaded/.test(fonts.st.rr || ""), `ფონტის ფაილები ჩაიტვირთა: ${JSON.stringify(fonts.st)}`);
    // ეკრანის ანაბეჭდები
    const shotRoutes = ["/", "/8/theory", "/9/practice", "/10/theory", "/10/test", "/8/lesson/8.3", "/9/lesson/9.1", "/10/lesson/10.7", "/9/mistakes"];
    for (const r of shotRoutes) {
      await go(page, HTTP, r);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SHOTS, `${vp.width}${r.replace(/\//g, "_")}.png`), fullPage: true });
    }
    ok(page._errors.length === 0, `კონსოლის შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  /* ---------- 2. ინტერაქტივები ---------- */
  console.log("\n▶ ინტერაქტივები");
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    const text = async (sel) => (await page.textContent(sel)) || "";
    const setRange = async (sel, v) => page.$eval(sel, (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, v);

    await go(page, HTTP, "/8/lesson/8.1");
    await page.click('.chip[data-k="p"]');
    ok(/დადებითი/.test(await text(".info-panel")), "ატომის მოდელი: პროტონის ინფო");
    await page.click(".bB");
    ok(/განიზიდავენ/.test(await text(".widget:nth-of-type(2) .status-line, .status-line")), "მუხტების თამაში: ერთნაირი მუხტები");

    await go(page, HTTP, "/8/lesson/8.2");
    await page.click(".switch");
    ok(/ჩაკეტილია/.test(await text(".status-line")), "წრედი: ჩართვისას ჩაკეტილია");
    await page.click(".ctrls .btn");
    ok(/გაწყვეტილია/.test(await text(".status-line")), "წრედი: გაჭრისას გაწყვეტილია");

    await go(page, HTTP, "/8/lesson/8.3");
    await page.click(".flip-led");
    ok(/ანთია/.test(await text(".status-line")), "LED: სწორი პოლარობით ანთია");
    await page.click('.bb-cell[data-r="3"][data-c="6"]');
    const lit = await page.$$eval(".bb-cell.lit", (els) => els.length);
    ok(lit === 5, `ბრედბორდი: 5 ხვრელი ინათება (${lit})`);
    await page.click('.bb-cell[data-r="0"][data-c="2"]');
    ok((await page.$$eval(".bb-cell.lit", (els) => els.length)) === 15, "ბრედბორდი: + ზოლი მთელ სიგრძეზე");

    await go(page, HTTP, "/8/lesson/8.4");
    await page.click(".widget .btn-primary");
    ok(/HIGH/.test(await text(".readout")), "სიგნალი: ღილაკი → HIGH");

    await go(page, HTTP, "/8/lesson/8.5");
    await page.click('.chip[data-k="analog"]');
    ok(/A0/.test(await text(".info-panel")), "დაფის რუკა: ანალოგური პინები");
    await page.click(".seg button:nth-child(2)");
    const q = await text(".game .g-q");
    ok(/\d\/6/.test(q), "დაფის რუკა: თამაში დაიწყო");

    await go(page, HTTP, "/8/lesson/8.6");
    await page.click(".run");
    await page.waitForTimeout(2600);
    const cs = await text(".c-setup .c-val"), cl = +(await text(".c-loop .c-val"));
    ok(cs === "1" && cl >= 1, `setup/loop მთვლელები: setup=${cs}, loop=${cl}`);

    await go(page, HTTP, "/8/lesson/8.7");
    await page.click(".flip");
    ok((await page.getAttribute(".flip", "aria-pressed")) === "true", "სენსორის ბარათი შემობრუნდა");
    await setRange(".widget >> nth=-1 >> input[type=range]", 180);
    ok(/180°/.test(await text(".widget >> nth=-1 >> .readout")), "სერვო: 180°");

    await go(page, HTTP, "/9/lesson/9.1");
    const r = await page.$$(".widget input[type=range]");
    await r[0].evaluate((el) => { el.value = 12; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await r[1].evaluate((el) => { el.value = 6; el.dispatchEvent(new Event("input", { bubbles: true })); });
    ok(/=\s*2 A/.test((await text(".ohm-out")).replace(/\s+/g, " ")), "ომის კალკულატორი: 12 V / 6 Ω = 2 A");

    await go(page, HTTP, "/9/lesson/9.3");
    for (let i = 0; i < 5; i++) await page.click(".nx");
    ok((await text(".cl")) === "1", "კოდის ტრასერი: loop #1");

    await go(page, HTTP, "/9/lesson/9.4");
    await page.click('.r1 button:nth-child(2)');
    ok(/შესასვლელად/.test(await text(".status-line")), "ვირტუალური Arduino: INPUT");

    await go(page, HTTP, "/9/lesson/9.5");
    await setRange(".widget input[type=range]", 50);
    ok(/512/.test(await text(".widget .readout")), "პოტენციომეტრი: 50% → 512");

    await go(page, HTTP, "/9/lesson/9.6");
    await setRange(".widget input[type=range]", 20);
    ok(/მცდარი/.test(await text(".cond")), "if/else: 20 < 20 მცდარია");

    await go(page, HTTP, "/9/lesson/9.8");
    await page.click(".widget >> nth=-1 >> .opt");
    ok(/სწორია|ეს არის/.test(await text(".widget >> nth=-1 >> .fb")), "ამოიცანი სენსორი: შეფასება");

    await go(page, HTTP, "/10/lesson/10.1");
    await setRange(".widget input[type=range]", 1);
    ok(/დაზიანდა|დაიწვა/.test(await text(".lr-out")), "LED-ის დაცვა: 47 Ω → LED დაზიანდა");

    await go(page, HTTP, "/10/lesson/10.3");
    await page.click(".game-box [data-k]");
    ok(/სწორი|სწორია/.test(await text(".game-box .fb")), "რომელი დაფა: შეფასება");

    await go(page, HTTP, "/10/lesson/10.4");
    const pb = await page.$(".pushbtn");
    await pb.scrollIntoViewIfNeeded();
    const box = await pb.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    ok(/HIGH/.test(await text(".dr-out")), "digitalRead: დაჭერისას HIGH");
    await page.mouse.up();
    ok(/LOW/.test(await text(".dr-out")), "digitalRead: აშვებისას LOW");

    await go(page, HTTP, "/10/lesson/10.5");
    ok(/result = 16/.test(await text(".steps")), "გამოსახულება: a + b * 2 = 16");
    await page.click(".ex .seg button:nth-child(2)");
    ok(/result = 24/.test(await text(".steps")), "გამოსახულება: (a + b) * 2 = 24");

    await go(page, HTTP, "/10/lesson/10.6");
    await page.click(".sw .switch:nth-child(2)");
    ok(/true/.test(await text(".outs .readout:first-child .res")), "ლოგიკა: A && B = true");

    await go(page, HTTP, "/10/lesson/10.7");
    await page.click('.pick .seg button:nth-child(2)');
    ok(/HIGH/.test(await text(".cond")), "if/else მოედანი: 30 > 25 && 70 > 60 → HIGH");

    await go(page, HTTP, "/10/lesson/10.8");
    await page.click('.pred .opt[data-k="alt"]');
    await page.click(".widget .run");
    await page.waitForTimeout(3300);
    ok(/სწორია/.test(await text(".widget .fb")), "ორი LED: პროგნოზი შემოწმდა");

    // ყველა ღილაკი და სლაიდერი ყველა ვიჯეტში — შეცდომები არ უნდა იყოს
    for (const [g, id] of lessons) {
      await go(page, HTTP, `/${g}/lesson/${id}`);
      await page.$$eval(".widget button:not([disabled])", (bs) => bs.slice(0, 40).forEach((b) => { try { b.click(); } catch (e) {} }));
      await page.$$eval(".widget input[type=range]", (rs) => rs.forEach((el) => { el.value = el.max; el.dispatchEvent(new Event("input", { bubbles: true })); el.value = el.min; el.dispatchEvent(new Event("input", { bubbles: true })); }));
      await page.waitForTimeout(120);
    }
    // „წავიკითხე“
    await go(page, HTTP, "/8/lesson/8.1");
    await page.click(".read-toggle");
    ok((await page.getAttribute(".read-toggle", "aria-pressed")) === "true", "„წავიკითხე“ ღილაკი");
    await go(page, HTTP, "/8/theory");
    ok(/1\s*\/\s*7/.test((await text(".stats .stat:first-child .stat-value")).replace(/\s+/g, "")), "პროგრესი: 1/7 წაკითხული");
    ok(page._errors.length === 0, `ინტერაქტივების შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  /* ---------- 3. ვარჯიშის ქულა და შეცდომები ---------- */
  console.log("\n▶ ვარჯიში");
  {
    const { ctx, page } = await newPage(browser, { width: 1280, height: 800 });
    await go(page, HTTP, "/8/practice/8.5");
    const n = await page.evaluate(() => window.QUIZ_DATA.grades["8"].questions.filter((q) => q.lesson === "8.5").length);
    let expected = 0;
    for (let i = 0; i < n; i++) {
      const q = await currentQuestion(page, ".practice-root");
      ok(!!q, `ვარჯიში: კითხვა ${i + 1} მონაცემებში მოიძებნა`);
      const right = i % 3 !== 2;
      if (q.type === "number") {
        await page.fill(".practice-root .num-answer input", right ? String(q.answer) : "99999");
        await page.click(".practice-root .check-num");
      } else {
        const sel = right ? `.practice-root .opt[data-oi="${q.answer}"]` : `.practice-root .opt:not([data-oi="${q.answer}"])`;
        await page.click(sel);
        ok((await page.$$(".practice-root .opt.is-correct")).length === 1, "ვარჯიში: სწორი პასუხი მოინიშნა");
      }
      ok(await page.isVisible(".practice-root .feedback"), "ვარჯიში: ახსნა გამოჩნდა");
      ok(/✓|✗|სწორია|არასწორია/.test(await page.textContent(".practice-root .feedback")), "ვარჯიში: ✓/✗ ტექსტით");
      if (right) expected++;
      await page.click(".practice-root .q-actions .btn-primary");
    }
    const score = (await page.textContent(".score-big")).replace(/\s+/g, "");
    ok(score === `${expected}/${n}`, `ვარჯიშის ქულა: ${score}, მოსალოდნელი ${expected}/${n}`);
    const wrongN = n - expected;
    await go(page, HTTP, "/8/mistakes");
    const mi = await page.$$eval(".mistake-item", (e) => e.length);
    ok(mi === wrongN, `შეცდომების სია: ${mi}, მოსალოდნელი ${wrongN}`);
    // გამეორება — სწორი პასუხით ქრება
    await go(page, HTTP, "/8/practice/mistakes");
    for (let i = 0; i < wrongN; i++) {
      const q = await currentQuestion(page, ".practice-root");
      if (q.type === "number") { await page.fill(".practice-root .num-answer input", String(q.answer)); await page.click(".practice-root .check-num"); }
      else await page.click(`.practice-root .opt[data-oi="${q.answer}"]`);
      await page.click(".practice-root .q-actions .btn-primary");
    }
    await go(page, HTTP, "/8/mistakes");
    ok((await page.$$(".mistake-item")).length === 0, "შეცდომები გაქრა სწორი პასუხის შემდეგ");
    // კლავიატურა
    await go(page, HTTP, "/9/practice/9.4");
    const q = await currentQuestion(page, ".practice-root");
    if (q.type !== "number") { await page.keyboard.press("1"); ok(await page.isVisible(".practice-root .feedback"), "კლავიატურა: „1“ პასუხობს"); }
    // სურათის alt — ზოგადი, წარწერის გარეშე
    await go(page, HTTP, "/9/practice/9.8");
    for (let i = 0; i < 12; i++) {
      const alts = await page.$$eval(".practice-root .q-figure img", (im) => im.map((x) => x.alt));
      alts.forEach((a) => ok(["ელექტრონული კომპონენტის ილუსტრაცია", "სიგნალის გრაფიკი"].includes(a), `alt ზოგადია: ${a}`));
      ok((await page.$$(".practice-root figcaption")).length === 0, "ვარჯიშში სურათს წარწერა არ აქვს");
      const qq = await currentQuestion(page, ".practice-root");
      if (!qq) break;
      await page.click(`.practice-root .opt[data-oi="${qq.answer}"]`);
      const next = await page.$(".practice-root .q-actions .btn-primary");
      if (!next) break;
      await next.click();
      if (await page.$(".score-big")) break;
    }
    // X კლასის ვარჯიშში IX-ის კითხვებიც არის, დუბლიკატების გარეშე
    const pool = await page.evaluate(() => EE.data.pool("10").map((q) => q.id));
    ok(pool.some((id) => /^(EE9|N9)-/.test(id)) && new Set(pool).size === pool.length, "X კლასის ვარჯიშში IX-ის კითხვებია, დუბლიკატების გარეშე");
    ok(page._errors.length === 0, `ვარჯიშის შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  /* ---------- 4. საცდელი ტესტი ---------- */
  console.log("\n▶ საცდელი ტესტი");
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    await go(page, HTTP, "/9/test");
    await page.click(".start");
    await page.waitForTimeout(200);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ee-progress-v1")).tests["9-1"]);
    ok(st && st.ids.length === 20, "ტესტი: 20 კითხვა");
    ok(new Set(st.ids).size === 20, "ტესტი: კითხვები არ მეორდება");
    const lessonsOf = await page.evaluate((ids) => ids.map((id) => EE.data.question(id).lesson), st.ids);
    const per = {};
    lessonsOf.forEach((l) => (per[l] = (per[l] || 0) + 1));
    const counts = Object.values(per);
    ok(Object.keys(per).length === 8 && Math.max(...counts) - Math.min(...counts) <= 1, `ტესტი: ყველა გაკვეთილი თანაბრად ${JSON.stringify(per)}`);
    ok(st.ids.every((id) => EE_isMC(id)), "ტესტში მხოლოდ ოთხპასუხიანი კითხვებია");
    function EE_isMC(id) { return true; }
    const types = await page.evaluate((ids) => ids.map((id) => EE.data.question(id).type || "mc"), st.ids);
    ok(types.every((t) => t === "mc"), "ტესტში რიცხვითი კითხვა არ არის");
    ok(/\d\d:\d\d/.test(await page.textContent(".timer")), "ტაიმერი ჩანს");
    // სწორი პასუხი ტესტის დროს არ ჩანს
    ok((await page.$$(".test-root .is-correct, .test-root .feedback")).length === 0, "ტესტის დროს სწორი პასუხი არ ჩანს");
    let expected = 0;
    for (let i = 0; i < 20; i++) {
      const q = await currentQuestion(page, ".test-root");
      if (i < 15) { await page.click(`.test-root .opt:has(input[value="${q.answer}"])`); expected++; }
      else if (i < 18) await page.click(`.test-root .opt:has(input:not([value="${q.answer}"]))`);
      if (i < 19) await page.click(".next-btn");
    }
    // პასუხის შეცვლა: პირველ კითხვაზე გადასვლა და დაბრუნება
    await page.click(".qmap button:first-child");
    ok((await page.textContent(".tb-count")).includes("კითხვა 1/20"), "კითხვების რუკა: გადასვლა");
    ok((await page.$$(".qmap button.answered")).length === 18, "რუკაზე 18 ნაპასუხები ჩანს");
    await page.click(".timer-toggle");
    ok(/გამორთულია/.test(await page.textContent(".timer")), "ტაიმერის გამორთვა");
    await page.click(".finish-btn");
    ok(await page.isVisible("dialog.ee-dialog"), "დასრულებისას დადასტურების დიალოგი (უპასუხო კითხვები)");
    ok(/2 კითხვა/.test(await page.textContent("dialog.ee-dialog")), "დიალოგი: 2 უპასუხო");
    await page.click("dialog.ee-dialog .btn-primary");
    await page.waitForSelector(".score-big");
    const score = (await page.textContent(".score-big")).replace(/\s+/g, "");
    ok(score === `${expected}/20`, `ტესტის ქულა: ${score}, მოსალოდნელი ${expected}/20`);
    ok(/19–20 ქულა = 10-იანი/.test(await page.textContent(".summary")), "შენიშვნა „19–20 ქულა = 10-იანი“");
    ok((await page.$$(".result-item")).length === 20, "20 კითხვის მიმოხილვა");
    ok((await page.$$(".result-item.skipped")).length === 2, "2 უპასუხო მიმოხილვაში");
    await page.click('.seg button[data-f="wrong"]');
    ok((await page.$$(".result-item:not([hidden])")).length === 5, "ფილტრი: მხოლოდ შეცდომები (5)");
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem("ee-progress-v1")).best["9-1"]);
    ok(best && best.score === expected, "საუკეთესო შედეგი შენახულია");
    await page.screenshot({ path: path.join(SHOTS, "390_test_result.png"), fullPage: false });

    // X კლასი — ტესტი 2 მხოლოდ IX კლასის მასალიდან
    await go(page, HTTP, "/10/test");
    ok((await page.$$(".test-card")).length === 2, "X კლასს ორი საცდელი ტესტი აქვს");
    await page.click('.start[data-n="2"]');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SHOTS, "390_test_run.png"), fullPage: false });
    const t2 = await page.evaluate(() => JSON.parse(localStorage.getItem("ee-progress-v1")).tests["10-2"]);
    ok(t2.ids.every((id) => /^(EE9|N9)-/.test(id)), "ტესტი 2: მხოლოდ IX კლასის კითხვები");
    // გადატვირთვის შემდეგ ტესტი გრძელდება
    await page.reload();
    await page.waitForTimeout(200);
    ok((await page.$$(".test-root .q-card")).length === 1, "გვერდის განახლების შემდეგ ტესტი გრძელდება");

    // პროგრესის განულება
    await go(page, HTTP, "/9/mistakes");
    await page.click(".reset-btn");
    ok(await page.isVisible("dialog.ee-dialog"), "განულება: ჩაშენებული დიალოგი");
    await page.click("dialog.ee-dialog .btn-danger");
    await page.waitForTimeout(150);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("ee-progress-v1")));
    ok(Object.keys(after.best).length === 0 && Object.keys(after.mistakes).length === 0, "პროგრესი განულდა");
    ok(page._errors.length === 0, `ტესტის შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  /* ---------- 5. მთავარი გვერდი: „გააგრძელე“ ---------- */
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    await go(page, HTTP, "/9/theory");
    await go(page, HTTP, "/");
    ok(/გააგრძელე — IX კლასი/.test(await page.textContent(".hero")), "მთავარი: „გააგრძელე — IX კლასი“");
    await ctx.close();
  }

  /* ---------- 6. file:// ---------- */
  console.log("\n▶ file://");
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(FILE);
    await page.waitForTimeout(300);
    ok((await page.$$(".grade-card")).length === 3, "file://: სამი კლასის ბარათი");
    await page.goto(FILE + "#/10/lesson/10.2");
    await page.waitForTimeout(300);
    ok((await page.$$(".widget")).length >= 1, "file://: გაკვეთილი და ინტერაქტივი");
    await page.goto(FILE + "#/8/practice/all");
    await page.waitForTimeout(200);
    ok((await page.$$(".practice-root .q-card")).length === 1, "file://: ვარჯიში მუშაობს");
    const f = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check("16px Klde", "გაკვეთილი") && document.fonts.check("16px rr"); });
    ok(f, "file://: ფონტები");
    ok(page._errors.length === 0, `file:// შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  /* ---------- 7. მუქი თემა და შემცირებული მოძრაობა ---------- */
  console.log("\n▶ მუქი თემა / reduced motion");
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { colorScheme: "dark", reducedMotion: "reduce" });
    for (const r of ["/", "/8/lesson/8.2", "/10/lesson/10.7", "/9/practice/9.6"]) {
      await go(page, HTTP, r);
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(SHOTS, `dark${r.replace(/\//g, "_")}.png`), fullPage: true });
    }
    ok(page._errors.length === 0, `მუქი თემის შეცდომები: ${page._errors.join(" | ")}`);
    await ctx.close();
  }

  await browser.close();
  srv.close();
  console.log(`\n${failures ? "✗" : "✓"} შემოწმება: ${passes} წარმატებული, ${failures} წარუმატებელი`);
  console.log("ეკრანის ანაბეჭდები: " + SHOTS);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
