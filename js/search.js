/* ==========================================================================
   AppAIBio Lab — 站內搜尋脚本 search.js
   說明：本檔提供全站搜尋。索引由 tools/search/build_search.py 產生在
        js/search-index.js（一段 window.SITE_SEARCH 陣列），不靠 fetch，
        所以用 file:// 直接開檔也能搜。
        索引同時存中英兩份文字，切換語言後結果會跟著換。
   互動：點導覽列放大鏡、按 Ctrl/Cmd+K 或「/」開啟；↑ ↓ 選擇、Enter 前往、Esc 關閉。
   ========================================================================== */

(function () {
  "use strict";

  var INDEX = window.SITE_SEARCH || [];
  if (!INDEX.length) return; // 沒有索引就不掛 UI，避免出現空殼

  var pageLabelKeys = {
    "index.html": "ui.nav.home",
    "about.html": "ui.nav.about",
    "research.html": "ui.nav.research",
    "people.html": "ui.nav.people",
    "publications.html": "ui.nav.publications",
    "news.html": "ui.nav.news",
    "activities.html": "ui.nav.activities",
    "join.html": "ui.nav.join",
  };

  var MAX_RESULTS = 8;

  /* ----------------------------------------------------------------------
     0. 語言與字典
     ---------------------------------------------------------------------- */
  function lang() {
    return document.documentElement.lang === "en" ? "en" : "zh-Hant";
  }

  function t(key, fallback) {
    var dict = (window.APP_I18N || {})[lang()] || {};
    return dict[key] || fallback || key;
  }

  function other(l) {
    return l === "en" ? "zh" : "en";
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFKC");
  }

  /* ----------------------------------------------------------------------
     1. 介面骨架：只建一次，之後只更新內容
     ---------------------------------------------------------------------- */
  var wrap = document.createElement("div");
  wrap.className = "search";
  wrap.id = "siteSearch";
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="search__scrim" data-search-close></div>' +
    '<div class="search__panel" role="dialog" aria-modal="true" aria-labelledby="searchTitle">' +
    '<form class="search__form" role="search" novalidate>' +
    '<svg class="search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
    '<label class="search__label" id="searchTitle" for="searchInput">' + esc(t("ui.search.scope", "搜尋")) + "</label>" +
    '<input class="search__input" id="searchInput" type="search" autocomplete="off" spellcheck="false" />' +
    '<button class="search__close" type="button" data-search-close aria-label="' + esc(t("ui.search.close", "關閉")) + '">Esc</button>' +
    "</form>" +
    '<p class="search__hint" id="searchHint"></p>' +
    '<ul class="search__results" id="searchResults" aria-labelledby="searchTitle"></ul>' +
    '<p class="search__empty" id="searchEmpty" hidden></p>' +
    "</div>";
  document.body.appendChild(wrap);

  var panel = wrap.querySelector(".search__panel");
  var input = wrap.querySelector("#searchInput");
  var list = wrap.querySelector("#searchResults");
  var hint = wrap.querySelector("#searchHint");
  var empty = wrap.querySelector("#searchEmpty");
  var titleEl = wrap.querySelector("#searchTitle");
  var closeBtn = wrap.querySelector(".search__close");

  var trigger = null; // 開啟前的焦點位置，關閉時還回去
  var activeIndex = -1;
  var rendered = [];

  function applyStaticText() {
    titleEl.textContent = t("ui.search.scope", "搜尋");
    input.placeholder = t("ui.search.placeholder", "");
    input.setAttribute("aria-label", t("ui.search.scope", "搜尋"));
    hint.textContent = t("ui.search.hint", "");
    empty.textContent = t("ui.search.empty", "");
    closeBtn.setAttribute("aria-label", t("ui.search.close", "關閉"));
    var btn = document.getElementById("navSearch");
    if (btn) {
      var label = t("ui.search.label", "搜尋");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      var span = btn.querySelector(".nav-search__label");
      if (span) span.textContent = label;
    }
  }

  /* ----------------------------------------------------------------------
     2. 搜尋與評分
     規則：查詢字串去掉多餘空白後，以空白切成多個詞；
     每個詞都必須出現在標題或正文中（全部符合），
     標題命中權重高於正文，越前面的命中再高一點。
     ---------------------------------------------------------------------- */
  function score(entry, tokens, l) {
    var title = norm(entry.t[l] || entry.t.zh || "");
    var body = norm(entry.x[l] || entry.x.zh || "");
    var total = 0;

    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      var inTitle = title.indexOf(tk);
      var inBody = body.indexOf(tk);
      if (inTitle < 0 && inBody < 0) return 0; // 少一個詞就不算命中
      if (inTitle >= 0) {
        total += 6;
        if (inTitle === 0) total += 4;
      }
      if (inBody >= 0) {
        total += 2;
        if (inBody < 40) total += 1;
      }
    }
    return total;
  }

  function search(query) {
    var q = norm(query).replace(/\s+/g, " ").trim();
    if (q.length < 1) return [];
    var tokens = q.split(" ").filter(Boolean);
    var l = lang();
    var hits = [];

    INDEX.forEach(function (entry) {
      var s = score(entry, tokens, l);
      if (!s) s = score(entry, tokens, other(l)) * 0.8; // 另一種語言也找，但排在後面
      if (s) hits.push({ e: entry, s: s });
    });

    hits.sort(function (a, b) {
      return b.s - a.s;
    });
    return hits.slice(0, MAX_RESULTS).map(function (h) {
      return h.e;
    });
  }

  /* ----------------------------------------------------------------------
     3. 片段與關鍵字高亮
     取命中位置前後各一段，並把命中的詞用 <mark> 標起來。
     ---------------------------------------------------------------------- */
  function snippet(entry, query, l) {
    var text = entry.x[l] || entry.x.zh || "";
    var q = norm(query).replace(/\s+/g, " ").trim();
    var tokens = q.split(" ").filter(Boolean);
    var lower = norm(text);
    var at = -1;

    for (var i = 0; i < tokens.length && at < 0; i++) {
      at = lower.indexOf(tokens[i]);
    }
    if (at < 0) return esc(text.slice(0, 90)) + (text.length > 90 ? "…" : "");

    var start = Math.max(0, at - 34);
    var piece = text.slice(start, start + 96);
    return (start > 0 ? "…" : "") + esc(piece) + (start + 96 < text.length ? "…" : "");
  }

  function highlight(fragment, query) {
    var tokens = norm(query)
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
      .sort(function (a, b) {
        return b.length - a.length;
      });
    if (!tokens.length) return fragment;

    var out = fragment;
    tokens.forEach(function (tk) {
      if (!tk) return;
      var re = new RegExp("(" + tk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      out = out.replace(re, "<mark>$1</mark>");
    });
    return out;
  }

  function pageLabel(entry) {
    if (entry.p === "404.html") return "404";
    var key = pageLabelKeys[entry.p];
    if (key) return t(key, entry.p.replace(".html", ""));
    return entry.p.replace(".html", "");
  }

  /* ----------------------------------------------------------------------
     4. 繪製結果
     ---------------------------------------------------------------------- */
  function render(query) {
    var items = search(query);
    rendered = items;
    activeIndex = items.length ? 0 : -1;
    list.innerHTML = "";

    items.forEach(function (entry, i) {
      var li = document.createElement("li");
      var href = entry.p + (entry.a || "");
      li.className = "search__item" + (i === 0 ? " is-active" : "");
      li.innerHTML =
        '<a href="' + href + '" data-search-link>' +
        '<span class="search__page">' + esc(pageLabel(entry)) + "</span>" +
        "<strong>" + esc(entry.t[lang()] || entry.t.zh) + "</strong>" +
        '<span class="search__snippet">' + highlight(snippet(entry, query, lang()), query) + "</span>" +
        "</a>";
      list.appendChild(li);
    });

    empty.hidden = items.length > 0;
    hint.hidden = !items.length && false;
    if (!items.length && query.trim()) {
      hint.textContent = "";
    } else if (!query.trim()) {
      hint.textContent = t("ui.search.hint", "");
    }
  }

  function move(delta) {
    if (!rendered.length) return;
    var nodes = list.querySelectorAll(".search__item");
    nodes[activeIndex] && nodes[activeIndex].classList.remove("is-active");
    activeIndex = (activeIndex + delta + nodes.length) % nodes.length;
    nodes[activeIndex].classList.add("is-active");
    nodes[activeIndex].scrollIntoView({ block: "nearest" });
  }

  /* ----------------------------------------------------------------------
     5. 開關
     ---------------------------------------------------------------------- */
  function open(from) {
    trigger = from || document.activeElement;
    wrap.hidden = false;
    document.body.classList.add("is-locked");
    var navBtn = document.getElementById("navSearch");
    if (navBtn) {
      navBtn.classList.add("is-active");
      navBtn.setAttribute("aria-expanded", "true");
    }
    applyStaticText();
    input.value = "";
    render("");
    // 等一帧再加 is-open，讓 CSS 過場有起點
    requestAnimationFrame(function () {
      wrap.classList.add("is-open");
    });
    input.focus();
  }

  function close() {
    wrap.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    wrap.hidden = true;
    var navBtn = document.getElementById("navSearch");
    if (navBtn) {
      navBtn.classList.remove("is-active");
      navBtn.setAttribute("aria-expanded", "false");
    }
    if (trigger && typeof trigger.focus === "function") trigger.focus();
  }

  function isOpen() {
    return !wrap.hidden;
  }

  /* ----------------------------------------------------------------------
     6. 事件
     ---------------------------------------------------------------------- */
  var navBtn = document.getElementById("navSearch");
  if (navBtn) {
    navBtn.addEventListener("click", function () {
      open(navBtn);
    });
  }

  document.addEventListener("keydown", function (event) {
    var key = event.key;

    // Ctrl/⌘ + K 或「/」快速開啟（在輸入框內打字時不攔截）
    var typing = /^(input|textarea|select)$/i.test((event.target.tagName || "").toLowerCase());
    if (!isOpen() && !typing && ((event.metaKey || event.ctrlKey) && key.toLowerCase() === "k")) {
      event.preventDefault();
      open();
      return;
    }
    if (!isOpen() && !typing && key === "/") {
      event.preventDefault();
      open();
      return;
    }

    if (!isOpen()) return;

    if (key === "Escape") {
      event.preventDefault();
      close();
    } else if (key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (key === "Enter") {
      var node = list.querySelector(".search__item.is-active a");
      if (node) {
        event.preventDefault();
        window.location.href = node.getAttribute("href");
      }
    }
  });

  wrap.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-search-close")) close();
  });

  input.addEventListener("input", function () {
    render(input.value);
  });

  // 焦點在面板內循環，避免 Tab 跑到背景頁面
  wrap.addEventListener("keydown", function (event) {
    if (event.key !== "Tab" || !isOpen()) return;
    var focusables = panel.querySelectorAll("input, button, a[href]");
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // 切換語言：重畫介面文案與目前結果
  document.addEventListener("langchange", function () {
    applyStaticText();
    if (isOpen()) render(input.value);
  });

  applyStaticText();
})();