// One tokenizer for lesson snippets, quiz prompts, ESP-NOW and live tracers.
(function (EE) {
  "use strict";
  const keyword = /^(?:void|int|unsigned|long|float|if|else|for|while|return|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|true|false|bool|const|char|byte|struct|typedef|uint\d+_t|#include|#define)$/;
  const token = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(#?[A-Za-z_]\w*)|(0x[\da-fA-F]+|\d+(?:\.\d+)?)/g;
  EE.highlight = function (source) {
    let start = 0;
    let html = "";
    for (const match of source.matchAll(token)) {
      const word = match[0];
      html += EE.esc(source.slice(start, match.index));
      start = match.index + word.length;
      const type = match[1] ? "c" : match[2] ? "s" : match[4] ? "n" :
        keyword.test(word) ? "k" : /^\s*\(/.test(source.slice(start)) ? "f" : "";
      html += type ? '<span class="tok-' + type + '">' + EE.esc(word) + "</span>" : EE.esc(word);
    }
    return html + EE.esc(source.slice(start));
  };

  EE.codeToolbar = function (id) {
    return '<div class="snippet-bar"><span>' + EE.icon("code", 18) + ' Arduino · C++</span>' +
      '<button type="button" class="copy" data-copy="' + id + '">' + EE.icon("copy", 16) + ' კოპირება</button></div>';
  };

  EE.codeBlock = function (src) {
    const id = EE.uid("code");
    return '<div class="snippet">' + EE.codeToolbar(id) +
      '<pre class="code-block" tabindex="0" aria-label="კოდი"><code id="' + id + '">' + EE.highlight(src) + '</code></pre></div>';
  };

  document.addEventListener("click", async e => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const code = document.getElementById(btn.dataset.copy);
    const content = code.classList.contains("code-lines")
      ? Array.from(code.children, line => line.textContent.trimEnd()).join("\n")
      : code.textContent;
    try {
      await navigator.clipboard.writeText(content);
      btn.innerHTML = EE.icon("check", 16) + " დაკოპირდა";
      EE.announce("კოდი დაკოპირდა");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      btn.textContent = "მონიშნულია · Ctrl+C";
    }
    clearTimeout(btn.copyTimeout);
    btn.copyTimeout = setTimeout(() => { btn.innerHTML = EE.icon("copy", 16) + " კოპირება"; }, 2000);
  });
})(window.EE);
