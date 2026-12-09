/* ==========================================================================
   AppAIBio Lab — 主要互動腳本 main.js
   說明：本檔以「原生 JavaScript」撰寫，不依賴任何框架，方便長期維護與擴充。
        所有功能都以函式模組化，並在 DOMContentLoaded 後才初始化，
        確保執行時 HTML 結構已完整載入。
   功能一覽：
     1. 行動版導覽列開合
     2. 導覽列捲動狀態（透明 → 白底）
     3. 標記當前頁面選單項目
     4. 捲動進場動畫
     5. 數字滾動計數
     6. 研究卡片展開／收合
     7. 研究頁側邊目錄的捲動監聽
     8. 回到頂端按鈕
     9. 頁尾年份自動更新
   ========================================================================== */

(function () {
  "use strict"; // 啟用嚴格模式，提早發現未宣告變數等錯誤

  /* ======================================================================
     0. 共用小工具
     t()：依 <html lang> 取目前語言的字典字串，缺漏時退回預設值。
     動態產生的文字（卡片按鈕、表單訊息）都必須經過這裡，避免語言錯亂。
     ====================================================================== */
  function t(key, fallback) {
    var lang = document.documentElement.lang === "en" ? "en" : "zh-Hant";
    var dict = (window.APP_I18N || {})[lang] || {};
    return dict[key] || fallback || key;
  }

  /* ======================================================================
     1. 行動版導覽列（Drawer Menu）
     點擊漢堡按鈕切換選單，同時鎖住背景捲動並更新 ARIA 狀態。
     ====================================================================== */
  function initNavigation() {
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("primaryNav");
    var header = document.getElementById("siteHeader");
    if (!toggle || !nav) return; // 找不到元素就跳過，避免整支腳本報錯

    // 可聚焦元素：用於把焦點移進抽屜、以及 Tab 在抽屜內循環
    function focusables() {
      return Array.prototype.slice.call(
        nav.querySelectorAll('a[href], button:not([disabled]), select, input, textarea')
      );
    }

    function closeNav() {
      nav.classList.remove("is-open");
      toggle.classList.remove("is-open");
      if (header) header.classList.remove("is-nav-open");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-locked");
      toggle.focus(); // 焦點還給觸發按鈕
      // 解除底層頁面的 inert，恢復可聚焦與可點擊
      document.querySelectorAll("[inert]").forEach(function (el) {
        el.removeAttribute("inert");
      });
    }

    function openNav() {
      nav.classList.add("is-open");
      toggle.classList.add("is-open");
      if (header) header.classList.add("is-nav-open");
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("is-locked"); // 鎖住底層頁面捲動

      // 底層頁面不可聚焦、不可點擊，Tab 才不會穿透到抽屜後面
      document.querySelectorAll("main, .site-footer").forEach(function (el) {
        el.setAttribute("inert", "");
      });

      var first = focusables()[0];
      if (first) first.focus();
    }

    // 點擊漢堡：依目前狀態決定開啟或關閉
    toggle.addEventListener("click", function () {
      if (nav.classList.contains("is-open")) {
        closeNav();
      } else {
        openNav();
      }
    });

    // 點擊選單內的連結後自動關閉抽屜（換頁前先收合，避免動畫殘留）
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });

    // Tab / Shift+Tab 在抽屜內循環，不穿透到底層頁面
    nav.addEventListener("keydown", function (event) {
      if (event.key !== "Tab" || !nav.classList.contains("is-open")) return;
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // 按下 Esc 鍵關閉，符合鍵盤操作習慣
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
      }
    });

    // 視窗放大回桌機尺寸時，強制關閉抽屜並解鎖捲動
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && nav.classList.contains("is-open")) {
        closeNav();
      }
    });
  }

  /* ======================================================================
     2. 導覽列捲動狀態
     首頁頂部為透明（文字白色），捲動超過 60px 後轉為白底 + 陰影。
     內頁因為沒有深色主視覺，一律維持白底，故不套用 is-transparent。
     ====================================================================== */
  function initHeaderScroll() {
    var header = document.getElementById("siteHeader");
    if (!header) return;

    var isHome = document.body.classList.contains("page-home");
    var threshold = 60;

    function update() {
      var scrolled = window.scrollY > threshold;

      if (scrolled) {
        header.classList.add("is-scrolled");
        header.classList.remove("is-transparent"); // 捲動後取消透明，換成白底
      } else {
        header.classList.remove("is-scrolled");
        if (isHome) {
          header.classList.add("is-transparent"); // 只有首頁回到頂部才恢復透明
        }
      }
    }

    update(); // 初次載入先判斷一次（例如重新整理時停在中段）
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ======================================================================
     3. 標記當前頁面選單
     讀取 <body data-page="…">，為對應的 .nav-link 加上 is-active，
     並補上 aria-current 讓輔助技術知道目前所在頁面。
     ====================================================================== */
  function initActiveLink() {
    var page = document.body.getAttribute("data-page");
    if (!page) return;

    document.querySelectorAll(".nav-link").forEach(function (link) {
      if (link.getAttribute("data-page") === page) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  /* ======================================================================
     4. 捲動進場動畫
     使用 IntersectionObserver 監看 [data-reveal] 元素，
     進入視窗 12% 時加上 is-visible 觸發 CSS 過渡。
     ====================================================================== */
  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;

    // 舊瀏覽器不支援時，直接顯示所有內容（漸進增強）
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (item) {
        item.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // 只播放一次，避免反覆閃動
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* ======================================================================
     5. 數字滾動計數
     資料列上的 <span data-count="8"> 會從 0 遞增到目標值，
     使用 requestAnimationFrame 搭配 easeOutCubic 讓節奏自然。
     ====================================================================== */
  function initCounters() {
    var counters = document.querySelectorAll("[data-count]");
    if (!counters.length) return;

    // 數字補間動畫
    function animate(el) {
      var target = parseInt(el.getAttribute("data-count"), 10);
      var duration = 1400; // 毫秒
      var start = null;

      function step(timestamp) {
        if (start === null) start = timestamp;
        var progress = Math.min((timestamp - start) / duration, 1);
        // easeOutCubic：一開始快、尾段慢，視覺上較穩定
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = target; // 收尾時確保為整數目標值
        }
      }

      requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      // 不支援觀察器時，直接顯示最終數字
      counters.forEach(function (el) {
        el.textContent = el.getAttribute("data-count");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animate(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ======================================================================
     6. 研究卡片展開／收合（JavaScript 互動重點）
     點擊卡片底部的按鈕，展開隱藏的細節面板。
     高度使用 scrollHeight 動態計算，內容長短不同也能正確過渡。
     ====================================================================== */
  /* 依展開狀態切換按鈕文字，兩態都走字典 */
  function setExpandLabel(button, open) {
    var text = button.querySelector(".card__expand-text");
    if (!text) return;
    text.textContent = open
      ? t("ui.card-expand.close", "收起內容")
      : t("ui.card-expand.open", "查看詳情");
  }

  function initCardExpand() {
    var buttons = document.querySelectorAll("[data-expand]");
    if (!buttons.length) return;

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        // 以 aria-controls 找到對應的面板，維持 HTML 與 JS 的解耦
        var panelId = button.getAttribute("aria-controls");
        var panel = document.getElementById(panelId);
        var card = button.closest(".card");
        if (!panel || !card) return;

        var isOpen = card.classList.contains("is-open");

        if (isOpen) {
          // 收合：先把高度歸零，CSS 才有過渡可播放
          panel.style.maxHeight = "0px";
          card.classList.remove("is-open");
          button.setAttribute("aria-expanded", "false");
          setExpandLabel(button, false);
        } else {
          panel.style.maxHeight = panel.scrollHeight + "px";
          card.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
          setExpandLabel(button, true);
        }
      });
    });

    // 視窗尺寸改變時重算已展開面板的高度，避免文字換行後被裁切
    window.addEventListener("resize", function () {
      document.querySelectorAll(".card.is-open .card__panel").forEach(function (panel) {
        panel.style.maxHeight = panel.scrollHeight + "px";
      });
    });

    // 語言切換後文字長度改變，重算已展開面板的高度與按鈕文字
    document.addEventListener("langchange", function () {
      document.querySelectorAll(".card.is-open").forEach(function (card) {
        var panel = card.querySelector(".card__panel");
        var button = card.querySelector("[data-expand]");
        if (panel) panel.style.maxHeight = panel.scrollHeight + "px";
        if (button) setExpandLabel(button, true);
      });
    });
  }

  /* ======================================================================
     7. 研究頁側邊目錄（Scroll Spy）
     捲動時自動高亮目前閱讀的章節，並支援點擊平滑跳轉。
     ====================================================================== */
  function initScrollSpy() {
    var links = document.querySelectorAll(".aside-nav a");
    if (!links.length) return;

    var sections = [];
    links.forEach(function (link) {
      var id = link.getAttribute("href");
      var section = id && id.charAt(0) === "#" ? document.querySelector(id) : null;
      if (section) sections.push({ link: link, section: section });
    });

    if (!sections.length || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          // 移除所有高亮，只保留目前進入視窗的章節
          sections.forEach(function (item) {
            item.link.classList.toggle("is-active", item.section === entry.target);
          });

          // 手機版目錄是橫向滑動列：高亮換到畫面外的項目時，把它推回可視範圍
          var nav = entry.target && document.querySelector(".aside-nav");
          var active = nav && nav.querySelector("a.is-active");
          if (nav && active && nav.scrollWidth > nav.clientWidth + 2) {
            var nr = nav.getBoundingClientRect();
            var ar = active.getBoundingClientRect();
            if (ar.left < nr.left + 8 || ar.right > nr.right - 8) {
              nav.scrollLeft += ar.left - nr.left - (nr.width - ar.width) / 2;
            }
          }
        });
      },
      // 上方保留 140px 給固定導覽列，下方保留 55% 讓章節一出現就高亮
      { rootMargin: "-140px 0px -55% 0px", threshold: 0 }
    );

    sections.forEach(function (item) {
      observer.observe(item.section);
    });
  }

  /* ======================================================================
     8. 回到頂端按鈕
     捲動超過一個視窗高度時淡入，點擊後平滑回到頁首。
     ====================================================================== */
  function initToTop() {
    var button = document.getElementById("toTop");
    if (!button) return;

    function update() {
      // 以視窗高度為門檻，避免一進頁面就出現
      button.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.9);
    }

    button.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ======================================================================
     9. 頁尾年份
     讓版權年份隨系統時間自動更新，不需要每年手動改 HTML。
     ====================================================================== */
  function initYear() {
    var year = document.getElementById("year");
    if (year) {
      year.textContent = new Date().getFullYear();
    }
    // 切換語言會重建頁尾節點，年份要重寫一次
    document.addEventListener("langchange", function () {
      var el = document.getElementById("year");
      if (el) el.textContent = new Date().getFullYear();
    });
  }

  /* ======================================================================
     10. Hero 動態主視覺
     只有在「非手機寬度」且「使用者未設定減少動態效果」時才播放 16 秒循環
     影片；影片真正開始播放才淡入，播放失敗則維持靜圖（漸進增強）。
     離開可視範圍時暫停，避免佔用 GPU 與電量。
     ====================================================================== */
  function initHeroVideo() {
    var hero = document.querySelector(".hero");
    var video = document.querySelector(".hero__video");
    if (!hero || !video) {
      return;
    }

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // 與 CSS 隱藏影片的門檻一致（960px）：平板直立不再白下載 2.7 MB
    var narrowScreen = window.matchMedia("(max-width: 960px)");

    function allowed() {
      return !reduceMotion.matches && !narrowScreen.matches;
    }

    // 條件不成立（或播放被瀏覽器拒絕）時，退回靜圖並恢復緩慢推鏡
    function fallback() {
      hero.classList.add("is-static");
      video.classList.remove("is-playing");
      video.pause();
    }

    function play() {
      if (!allowed()) {
        fallback();
        return;
      }
      var promise = video.play();
      if (promise && typeof promise.then === "function") {
        promise
          .then(function () {
            hero.classList.remove("is-static");
            video.classList.add("is-playing");
          })
          .catch(fallback); // 例如省電模式、政策限制
      }
    }

    if (!allowed()) {
      fallback();
    } else {
      // 等首屏繪製完成再下載影片，避免與文字、字體搶頻寬
      var startVideo = function () {
        play();
      };
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(startVideo, { timeout: 2500 });
      } else {
        window.addEventListener("load", startVideo, { once: true });
      }
    }

    // 視窗尺寸或偏好改變時重新判斷（例如桌機縮到手機寬度）
    function onQueryChange() {
      if (allowed()) {
        play();
      } else {
        fallback();
      }
    }
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", onQueryChange);
      narrowScreen.addEventListener("change", onQueryChange);
    }

    // 離開畫面就暫停，回到畫面再繼續
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!allowed()) {
              return;
            }
            if (entry.isIntersecting) {
              play();
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.15 }
      );
      observer.observe(hero);
    }
  }

  /* ======================================================================
     11. 佔位連結
     頁尾的社群連結目前沒有實際帳號，以 data-placeholder 標記：
     點了不跳頁，鍵盤也不會停在上頭。
     ====================================================================== */
  function initPlaceholderLinks() {
    document.querySelectorAll('a[data-placeholder="true"]').forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
      });
    });
  }

  /* ======================================================================
     初始化：DOM 載入完成後依序啟動各模組
     ====================================================================== */
  document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initHeaderScroll();
    initActiveLink();
    initReveal();
    initCounters();
    initCardExpand();
    initScrollSpy();
    initToTop();
    initYear();
    initHeroVideo();
    initPlaceholderLinks();
  });
})();