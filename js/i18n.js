/* ==========================================================================
   國際化（i18n）：繁體中文 ⇄ English
   --------------------------------------------------------------------------
   做法：HTML 元素以 data-i18n="key" 標記（內容）、data-i18n-attr="attr:key"
   標記（屬性，如 alt / aria-label / placeholder）。字典存於 js/i18n-data.js。
   語言選擇寫入 localStorage（key: app-lang），並同步 <html lang>。
   ========================================================================== */
(function () {
  "use strict";

  var STORE_KEY = "app-lang";
  var FALLBACK = "zh-Hant";
  var SUPPORTED = ["zh-Hant", "en"];

  function getDict(lang) {
    var all = window.APP_I18N || {};
    return all[lang] || {};
  }

  /* 只替換文字內容：保留元素本身的 class / id / href 等，不動結構 */
  function applyText(lang) {
    var d = getDict(lang);
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = d[el.getAttribute("data-i18n")];
      if (typeof v === "string" && v !== "") el.innerHTML = v;
    });
  }

  /* 屬性類翻譯：data-i18n-attr="alt:home.x.alt,aria-label:home.y.label" */
  function applyAttrs(lang) {
    var d = getDict(lang);
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var parts = pair.split(":");
        if (parts.length < 2) return;
        var attr = parts[0].trim();
        var key = parts[1].trim();
        var v = d[key];
        if (typeof v === "string" && v !== "") el.setAttribute(attr, v);
      });
    });
  }

  /* 頁面層級的 <title> 與 meta description */
  function applyMeta(lang) {
    var all = window.APP_I18N || {};
    var page = (document.body && document.body.getAttribute("data-page")) || "home";
    var meta = all.meta && all.meta[lang] && all.meta[lang][page];
    if (!meta) return;
    if (meta.title) document.title = meta.title;
    var tag = document.querySelector('meta[name="description"]');
    if (tag && meta.desc) tag.setAttribute("content", meta.desc);
  }

  function syncButtons(lang) {
    document.querySelectorAll(".lang-toggle__btn").forEach(function (btn) {
      var on = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function apply(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = FALLBACK;
    document.documentElement.setAttribute("lang", lang === "en" ? "en" : "zh-Hant");
    applyText(lang);
    applyAttrs(lang);
    applyMeta(lang);
    syncButtons(lang);
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* 私密模式忽略 */ }
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  function current() {
    var saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) { saved = null; }
    return SUPPORTED.indexOf(saved) !== -1 ? saved : FALLBACK;
  }

  function init() {
    document.querySelectorAll(".lang-toggle__btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-lang"));
      });
    });
    /* 一律套用一次字典：字典是唯一文案來源，
       HTML 內的原文只作為無 JS 時的備援 */
    apply(current());
  }

  window.AppI18n = { apply: apply, current: current };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();