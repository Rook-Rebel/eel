// Keep the highlighted differences and the exact, copyable sketch text.
(function (EE) {
  "use strict";
  for (const code of document.querySelectorAll(".code pre code")) {
    for (const node of Array.from(code.childNodes)) {
      const template = document.createElement("template");
      template.innerHTML = EE.highlight(node.textContent);
      if (node.nodeType === Node.TEXT_NODE) node.replaceWith(template.content);
      else node.replaceChildren(template.content);
    }
    code.parentElement.tabIndex = 0;
  }

  const sections = [
    ["intro", "გაკვეთილი", "book"],
    ["circuit", "წრედი", "cpu"],
    ["wiring", "მიერთება", "wave"],
    ["code", "კოდი", "code"],
    ["run", "გაშვება", "play"]
  ];
  const navs = EE.$$(".main-nav, .mobile-nav");
  const blocks = sections.map(([id]) => document.getElementById(id));
  navs.forEach(nav => {
    nav.innerHTML = '<span class="nav-indicator" aria-hidden="true"></span>';
    nav.append(...sections.map(([id, title, glyph]) => EE.navItem(nav, title, glyph, "#" + id)));
  });

  let selected;
  function align() {
    for (const nav of navs) {
      if (!nav.clientWidth) continue;
      const link = nav.querySelector('[aria-current]');
      const marker = nav.querySelector(".nav-indicator");
      marker.style.width = link.offsetWidth + "px";
      marker.style.transform = "translateX(" + link.offsetLeft + "px)";
    }
  }
  function update() {
    let active = 0;
    blocks.forEach((el, i) => { if (el.getBoundingClientRect().top <= 120) active = i; });
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = blocks.length - 1;
    if (selected === active) return;
    selected = active;
    navs.forEach(nav => EE.$$(".nav-link", nav).forEach((el, i) => {
      if (i === active) el.setAttribute("aria-current", "location");
      else el.removeAttribute("aria-current");
    }));
    align();
  }
  update();
  window.addEventListener("scroll", update, { passive: true });
  const observer = new ResizeObserver(() => { update(); align(); });
  navs.forEach(nav => observer.observe(nav));
})(window.EE);
