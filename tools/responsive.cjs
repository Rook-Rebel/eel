// Run against the local static site. Screenshots and browser state stay local.
const { chromium } = require("playwright");
const { mkdirSync, readFileSync } = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const base = new URL(process.argv[2] || "http://127.0.0.1:8766/");
assert(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local preview server");
const shots = path.resolve(__dirname, "../.screenshots/preview");
const sizes = [[375, 812], [393, 852], [768, 1024], [1024, 768], [1440, 960], [1920, 1080]];
mkdirSync(shots, { recursive: true });

async function check(browser, [width, height]) {
  const context = await browser.newContext({
    viewport: { width, height }, reducedMotion: "reduce", colorScheme: "light",
    hasTouch: width <= 1024
  });
  try {
    await context.addInitScript(() => {
      // Isolate even copy actions from the desktop clipboard.
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async txt => { window.copiedCode = txt; } } });
    });
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(7000);
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => {
      if (msg.type() === "error" || msg.text().includes("ვიჯეტის შეცდომა")) errors.push(msg.text());
    });
    page.on("requestfailed", req => errors.push(req.url()));
    const nav = width <= 819 ? ".mobile-nav" : ".main-nav";
    async function verify(name, capture = false) {
      const issues = await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.images, img => img.decode().catch(() => {
          throw Error("Failed to decode " + img.src);
        })));
        const problems = [];
        if (document.documentElement.scrollWidth > innerWidth) problems.push("document overflow");
        const controls = document.querySelectorAll(".topbar-inner, .nav-link, .grade-card, .btn, .opt, .q-card, .widget-body, .testbar, .lesson-link, .snippet-bar, .class-option, .grade-head, .stack, #panel");
        for (const el of controls) {
          if (el.clientWidth && el.scrollWidth - el.clientWidth > 2) problems.push(el.className + " +" + (el.scrollWidth - el.clientWidth));
        }
        if (!document.querySelector("main h1")) problems.push("no heading");
        const active = document.querySelectorAll(".nav-link[aria-current]");
        if (active.length !== 2) problems.push("navigation");
        const dock = document.querySelector(".mobile-nav");
        if (dock.clientWidth) {
          const links = dock.querySelectorAll(".nav-link");
          if (links.length !== 5) problems.push("missing dock controls");
          for (const link of links) {
            if (link.innerText.trim() || !link.querySelector("svg") || !link.getAttribute("aria-label"))
              problems.push("dock icon or accessible name");
            if (Math.min(link.clientWidth, link.clientHeight) < 44) problems.push("small dock control");
          }
        }
        for (const el of document.querySelectorAll(".grade-card")) {
          const rect = el.querySelector("img").getBoundingClientRect();
          const range = new Range();
          range.selectNodeContents(el.querySelector("p"));
          for (const line of range.getClientRects()) {
            if (line.right > rect.left + 4 && line.top < rect.bottom - 5 && line.bottom > rect.top)
              problems.push("grade " + el.dataset.g + " illustration");
          }
        }
        return problems;
      });
      assert.deepEqual(issues, [], width + " " + name + " " + issues.join(", "));
      if (capture) await page.screenshot({ path: path.join(shots, width + "-" + name + ".png") });
    }
    const goto = async hash => {
      await page.goto(new URL("#/" + hash, base).href);
      await page.waitForFunction(hash => location.hash === "#/" + hash && document.body.dataset.page === (hash.split("/")[1] || "home"), hash);
    };
    await page.goto(base.href);
    await verify("home", true);
    await page.click(".power");
    assert.equal(await page.getAttribute(".power", "aria-pressed"), "false");
    await page.click(".power");
    await page.click(".theme-toggle");
    await page.reload();
    assert.equal(await page.getAttribute("html", "data-theme"), "dark");
    await verify("home-dark", true);
    await page.click(".demo");
    await page.click("#panel .switch");
    assert.match(await page.textContent("#panel .status-line"), /ჩაკეტილია/);
    await verify("simulation", true);
    await page.keyboard.press("Escape");
    await page.click(nav + ' [data-section="theory"]');
    await verify("picker");
    await page.click('#panel [data-g="9"]');
    await page.waitForSelector('.grade-switch');
    await verify("course-dark", true);
    await page.click(".grade-switch");
    await page.click('#panel [data-g="8"]');
    await page.waitForSelector('body[data-grade="8"]');
    await page.click(".theme-toggle");
    await verify("course", true);
    await page.click('.lesson-link[href="#/8/lesson/8.1"]');
    await page.waitForSelector(".lesson-sidebar");
    if (width < 980) {
      await page.click(".lesson-expand");
      await page.waitForSelector("#lessonNav a");
      await page.keyboard.press("Escape");
      assert.equal(await page.getAttribute(".lesson-expand", "aria-expanded"), "false");
    }
    await page.click(".read-toggle");
    assert.equal(await page.textContent(".side-count"), "1 / 7");
    await page.click(".brand");
    await page.waitForSelector(".grade-cards");
    await page.reload();
    assert.equal(await page.getAttribute('[data-g="8"] .gc-go', "href"), "#/8/lesson/8.2");
    await page.click(".progress-toggle");
    await verify("progress", true);
    await page.keyboard.press("Escape");
    await page.click('[data-g="8"] .gc-go');
    await page.waitForSelector(".widget .switch");
    await page.click(".widget .switch");
    await verify("lesson");
    await goto("9/lesson/9.3");
    await page.waitForSelector(".lesson-content > article > .snippet");
    await verify("code", true);
    await page.click(".lesson-content > article > .snippet .copy");
    assert.equal(await page.evaluate(() => window.copiedCode), await page.textContent(".lesson-content > article > .snippet code"));
    await page.click(".live-code .copy");
    assert.match(await page.evaluate(() => window.copiedCode), /void setup\(\) \{\n/);
    await page.click(".theme-toggle");
    await goto("9/lesson/9.1");
    await page.locator(".formula").first().evaluate(el => el.scrollIntoView());
    await verify("ohm-dark", true);
    await page.click(nav + ' [data-section="practice"]');
    await page.waitForSelector(".pick-grid");
    await verify("practice-menu", true);
    await page.click('.lesson-link[href="#/9/practice/9.8"]');
    await page.waitForSelector(".practice-root .opt");
    await page.locator(".practice-root .opt").first().click();
    assert.equal(await page.getAttribute(".progress-line .bar", "aria-valuenow"), "1");
    await verify("practice", true);
    await page.click(nav + ' [data-section="test"]');
    await page.waitForSelector(".start");
    await verify("test-menu");
    await page.click(".start");
    await page.waitForSelector(".test-q .opt");
    await page.evaluate(() => {
      const test = EE.store.getTest("9-1");
      const answer = EE.data.question(test.ids[0]).answer;
      document.querySelector('.test-q input[value="' + answer + '"]').click();
    });
    await page.reload();
    await page.waitForSelector(".test-q .is-selected");
    assert.equal(await page.getAttribute(".testbar .bar", "aria-valuenow"), "1");
    await page.click(".theme-toggle");
    await verify("test", true);
    // Exercise the real form with 16 correct answers, 2 errors and 2 skips.
    await page.evaluate(() => {
      const test = EE.store.getTest("9-1");
      for (let i = 1; i < 18; i++) {
        document.querySelector(".next-btn").click();
        const answer = EE.data.question(test.ids[i]).answer;
        const choice = i < 16 ? answer : (answer + 1) % 4;
        document.querySelector('.test-q input[value="' + choice + '"]').click();
      }
    });
    await page.click(".finish-btn");
    await page.click("dialog[open] .btn-primary");
    await page.waitForSelector(".score-ring");
    assert.equal(await page.textContent(".score-big"), "16/20");
    assert.equal(await page.textContent(".score-pct"), "80%");
    await verify("result", true);
    await page.click(nav + ' [data-section="mistakes"]');
    await page.waitForSelector(".mistake-item");
    await page.locator(".mistake-review summary").first().click();
    await verify("mistakes", true);
    await page.goto(new URL("lessons/esp-now/index.html", base).href);
    await verify("esp", true);
    const btn = page.locator('[data-u="A"]');
    const state = await btn.getAttribute("aria-pressed");
    await btn.focus();
    await page.keyboard.press("Enter");
    assert.notEqual(await btn.getAttribute("aria-pressed"), state);
    await page.click(".theme-toggle");
    await page.click(nav + ' [href="#code"]');
    await verify("esp-code-dark", true);
    for (const unit of ["A", "B"]) {
      const source = readFileSync(path.resolve(__dirname, "../lessons/esp-now/ESP_" + unit + ".ino"), "utf8").replace(/\r/g, "");
      await page.click('[data-copy="code' + unit + '"]');
      assert.equal((await page.evaluate(() => window.copiedCode)).trim(), source.trim());
      const href = await page.getAttribute('[download="ESP_' + unit + '.ino"]', "href");
      assert.equal((await context.request.get(new URL(href, page.url()).href)).status(), 200);
    }
    assert.deepEqual(errors, []);
    console.log(width + "×" + height + " OK");
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
  try {
    for (const viewport of sizes) await check(browser, viewport);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
