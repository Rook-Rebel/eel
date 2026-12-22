// Keyboard search and distraction-free reading work on both lesson entry points.
(function (EE) {
  "use strict";
  const { $, $$, icon, esc, catalog, data: D } = EE;
  const standalone = document.body.hasAttribute("data-standalone");
  const prefix = standalone ? "../../index.html" : "";
  const trigger = $(".search-open");
  trigger.innerHTML = icon("search", 21);

  const dialog = EE.el(`
    <dialog class="palette" aria-label="ძიება">
      <div class="palette-bar">
        ${icon("search", 23)}
        <input type="text" role="combobox" autocomplete="off" autocapitalize="off" spellcheck="false"
          aria-label="მოძებნე გაკვეთილი, თემა ან სიმულაცია" placeholder="გაკვეთილი, თემა ან სიმულაცია"
          aria-autocomplete="list" aria-controls="matches" aria-expanded="true" autofocus>
        <button type="button" aria-label="დახურვა">${icon("x", 20)}</button>
      </div>
      <div id="matches" role="listbox" aria-label="შედეგები"></div>
      <div class="search-empty" role="status" hidden>ვერაფერი მოიძებნა. სცადე სხვა სიტყვა.</div>
      <div class="palette-foot"><span>↑ ↓ არჩევა</span><span>Enter გახსნა</span><span>Esc დახურვა</span></div>
    </dialog>`);
  document.body.append(dialog);
  const field = $("input", dialog);
  const list = $("#matches", dialog);
  const normalize = s => s.normalize().toLowerCase().replace(/[\s·:–—\-/]+/g, " ").trim();
  const items = [];
  function index(group, kind) {
    for (const item of group) {
      const { grade, id, title, parent, sub } = item;
      const label = [kind, grade && D.gradeTitle(grade), id].filter(Boolean).join(" · ");
      items.push({
        ...item, label,
        primary: normalize([title, id].filter(Boolean).join(" ")),
        keywords: normalize([title, label, parent, sub].filter(Boolean).join(" "))
      });
    }
  }
  index([{ title: "EEL Lab", sub: "ლაბორატორია წრედები მიმდევრობითი პარალელური შეერთება", glyph: "flask", href: "#/lab" }], "ვირტუალური ლაბორატორია");
  index(catalog.lessons, "გაკვეთილი");
  index(catalog.simulations, "სიმულაცია");
  index([catalog.practical], "პრაქტიკული გაკვეთილი");
  index(catalog.topics, "თემა");
  let selected, matches;
  function select(i, scroll = true) {
    if (!matches.length) return;
    list.children[selected]?.setAttribute("aria-selected", "false");
    selected = (i + matches.length) % matches.length;
    const option = list.children[selected];
    option.setAttribute("aria-selected", "true");
    field.setAttribute("aria-activedescendant", option.id);
    if (scroll) option.scrollIntoView({ block: "nearest" });
  }
  function render() {
    const q = normalize(field.value);
    if (q) {
      const words = q.split(" ");
      const rank = x => x.primary.startsWith(q) ? 0 : x.primary.includes(" " + q) ? 1 : x.primary.includes(q) ? 2 : 3;
      matches = items.filter(x => words.every(w => x.keywords.includes(w))).sort((a, b) => rank(a) - rank(b));
    } else {
      const last = EE.store.lastGrade() || "8";
      matches = [items[0], ...items.filter(x => x.grade === last && x.key).slice(0, 3),
        ...items.filter(x => x.grade === last && x.glyph === "book")];
    }
    selected = 0;
    list.innerHTML = matches.map(({ glyph, label, title, grade }, i) =>
      `<div role="option" id="match-${i}" aria-selected="false" data-g="${grade || "8"}" data-i="${i}">
        <span class="match-symbol">${icon(glyph, 20)}</span>
        <span>${esc(title)}<small>${esc(label)}</small></span>${icon("enter", 16)}
      </div>`).join("");
    $(".search-empty", dialog).hidden = !!matches.length;
    list.scrollTop = 0;
    field.removeAttribute("aria-activedescendant");
    select(0, false);
  }
  function go(i) {
    if (!matches[i]) return;
    const { href } = matches[i];
    dialog.close();
    if (href === catalog.practical.href) {
      if (standalone) window.scrollTo(0, 0);
      else location.href = href;
    } else if (!standalone && href === location.hash) {
      const heading = $("#app [data-topic='" + href.split("/topic/")[1] + "']") || $("#app h1");
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    } else location.href = prefix + href;
  }
  function open() {
    if (dialog.open) { dialog.close(); return; }
    if ($("dialog[open]")) return;
    field.value = "";
    render();
    dialog.showModal();
    field.focus({ preventScroll: true });
  }
  trigger.addEventListener("click", open);
  field.addEventListener("input", render);
  field.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      select(selected + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(selected);
    }
  });
  list.addEventListener("pointermove", e => {
    const item = e.target.closest("[data-i]");
    if (item && e.pointerType === "mouse" && +item.dataset.i !== selected) select(+item.dataset.i, false);
  });
  list.addEventListener("click", e => {
    const item = e.target.closest("[data-i]");
    if (item) go(+item.dataset.i);
  });
  dialog.addEventListener("click", e => {
    if (e.target.closest("button")) dialog.close();
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });
  dialog.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); dialog.close(); }
  });
  window.addEventListener("hashchange", () => { if (dialog.open) dialog.close(); });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.code === "KeyK" || e.key.toLowerCase() === "k")) {
      e.preventDefault();
      if (!e.repeat) open();
    }
  });

  EE.focusTools = function (container, title) {
    const bar = EE.el('<div class="focus-row"><span class="focus-title"></span><button type="button" class="focus-toggle" aria-pressed="false"></button></div>');
    const crumbs = $(".crumbs", container);
    if (crumbs) bar.prepend(crumbs);
    container.prepend(bar);
    const button = $("button", bar);
    $(".focus-title", bar).textContent = title;
    function update(focused) {
      // Anchor to the same paragraph when the reading column changes width.
      const anchor = $$(".lesson-body > *, .band", container).find(el => el.getBoundingClientRect().bottom > 95);
      const before = anchor?.getBoundingClientRect().top;
      const scrolled = window.scrollY > 60;
      document.body.classList.toggle("reading", focused);
      button.setAttribute("aria-pressed", String(focused));
      button.innerHTML = focused ? icon("shrink", 18) + 'ფოკუსიდან გასვლა' : icon("expand", 18) + 'ფოკუსი';
      if (scrolled && anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
    }
    button.addEventListener("click", () => update(!document.body.classList.contains("reading")));
    function escape(e) {
      if (e.key === "Escape" && !e.defaultPrevented && !$("dialog[open]") && document.body.classList.contains("reading")) update(false);
    }
    document.addEventListener("keydown", escape);
    EE.onCleanup(() => {
      document.body.classList.remove("reading");
      document.removeEventListener("keydown", escape);
    });
    update(false);
  };
  if (standalone) EE.focusTools($("main"), $("main h1").textContent);
})(window.EE);
