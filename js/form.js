/* ==========================================================================
   AppAIBio Lab — 聯絡表單腳本 form.js
   說明：本檔負責「聯絡我們」表單的前端驗證與送出流程。
        表單採用 Netlify Forms：部署到 Netlify 後，
        Netlify 會自動偵測表單並在後台收集提交資料，不需要自建後端。
        送出時以 fetch 以 AJAX 方式 POST 到目前路徑，
        讓使用者不必離開頁面就能看到成功訊息。
   語言：所有使用者可見的文字都取自 js/i18n-data.js 的字典（key 見下方），
        切換語言時已顯示的錯誤與狀態列會即時重繪。
   ========================================================================== */

(function () {
  "use strict"; // 嚴格模式，避免誤用未宣告變數

  var form = document.getElementById("joinForm");
  if (!form) return; // 非聯絡頁時直接結束，避免其他頁面報錯

  // 由 JS 接管驗證訊息；JS 沒載入時，瀏覽器原生的 required 仍會生效
  form.setAttribute("novalidate", "novalidate");

  var statusBox = document.getElementById("formStatus");
  var submitBtn = form.querySelector('button[type="submit"]');

  /* ======================================================================
     0. 字典取值
     依 <html lang> 選語言；缺 key 時退回 fallback，避免畫面出現 key 名稱。
     ====================================================================== */
  function t(key, fallback) {
    var lang = document.documentElement.lang === "en" ? "en" : "zh-Hant";
    var dict = (window.APP_I18N || {})[lang] || {};
    return dict[key] || fallback || key;
  }

  /* ======================================================================
     1. 驗證規則
     每條規則回傳「字典 key」代表失敗，回傳空字串代表通過。
     顯示時才用 t() 取字串，切換語言後重跑一次即可換語言。
     ====================================================================== */
  var RULES = {
    // 姓名：至少 2 個字元，允許中英文與空格
    name: function (value) {
      if (!value.trim()) return "join.err.name-required";
      if (value.trim().length < 2) return "join.err.name-short";
      return "";
    },

    // 電子郵件：使用常見的格式檢查（不追求 RFC 完整規格，重在實用）
    email: function (value) {
      if (!value.trim()) return "join.err.email-required";
      var pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!pattern.test(value.trim())) return "join.err.email-format";
      return "";
    },

    // 主旨：必須從下拉選單中選擇
    topic: function (value) {
      if (!value) return "join.err.topic-required";
      return "";
    },

    // 訊息：至少 10 個字元，避免收到無效內容
    message: function (value) {
      if (!value.trim()) return "join.err.message-required";
      if (value.trim().length < 10) return "join.err.message-short";
      return "";
    },
  };

  /* ======================================================================
     2. 單一欄位驗證
     驗證失敗時為 .field 加上 is-invalid，並寫入錯誤訊息；
     通過時移除錯誤狀態。回傳布林值方便統計整體結果。
     ====================================================================== */
  function validateField(field) {
    var name = field.getAttribute("data-field");
    var rule = RULES[name];
    if (!rule) return true; // 沒有規則的欄位（如機構名稱）視為通過

    var input = field.querySelector("input, select, textarea");
    if (!input) return true;
    var errorBox = field.querySelector(".field__error");
    var key = rule(input.value);

    if (key) {
      field.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      if (errorBox) errorBox.textContent = t(key);
      return false;
    }

    field.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    if (errorBox) errorBox.textContent = "";
    return true;
  }

  /* ======================================================================
     3. 綁定即時驗證
     離開欄位（blur）時驗證一次；已經報錯的欄位在使用者輸入時即時清除錯誤，
     避免使用者邊打字邊看到紅字。
     ====================================================================== */
  form.querySelectorAll(".field").forEach(function (field) {
    var input = field.querySelector("input, select, textarea");
    if (!input) return;

    input.addEventListener("blur", function () {
      // 只有在使用者實際輸入過內容時才驗證，減少一進頁面就滿江紅
      if (input.value.trim() !== "") validateField(field);
    });

    input.addEventListener("input", function () {
      if (field.classList.contains("is-invalid")) validateField(field);
    });
  });

  /* ======================================================================
     4. 顯示狀態訊息
     type 可為 "success" 或 "error"，對應 CSS 的綠色／橘色樣式。
     key 會記在 data-key，切換語言時可原樣重繪。
     ====================================================================== */
  function showStatus(type, key) {
    if (!statusBox) return;
    statusBox.className = "form-status is-visible is-" + type;
    statusBox.setAttribute("data-key", key);
    statusBox.textContent = t(key);
    statusBox.setAttribute("role", type === "error" ? "alert" : "status");
  }

  /* ======================================================================
     5. 送出表單
     流程：先驗證全部欄位 → 全部通過才送出 → 以 fetch 傳送 FormData。
     Netlify Forms 會接收 x-www-form-urlencoded 格式，
     因此用 URLSearchParams 轉換，並保留 form-name 供 Netlify 辨識表單。
     ====================================================================== */
  form.addEventListener("submit", function (event) {
    event.preventDefault(); // 阻擋瀏覽器預設的整頁跳轉

    // 5.1 逐一驗證，只要有一個失敗就中止
    var fields = Array.prototype.slice.call(form.querySelectorAll(".field"));
    var results = fields.map(validateField);
    var allValid = results.every(function (ok) {
      return ok;
    });

    if (!allValid) {
      showStatus("error", "join.status.invalid");
      // 把焦點移到第一個錯誤欄位，方便鍵盤與行動裝置使用者修正
      var firstInvalid = form.querySelector(
        ".field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea"
      );
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // 5.2 準備送出資料：FormData 轉為 URLSearchParams
    var formData = new FormData(form);
    var body = new URLSearchParams();
    formData.forEach(function (value, key) {
      body.append(key, value);
    });

    // 5.3 進入載入狀態，避免使用者重複點擊造成重複送出
    var labelSpan = submitBtn.querySelector("span");
    var originalKey = labelSpan.getAttribute("data-i18n") || "join.btn.span";
    submitBtn.classList.add("is-loading");
    submitBtn.disabled = true;
    labelSpan.textContent = t("join.status.sending");

    // 5.4 以 AJAX 送出；成功後顯示訊息並重設表單
    // 用目前路徑而非 "/"，改放 GitHub Pages 的子路徑也能運作
    fetch(window.location.pathname, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Network response was not ok");
        showStatus("success", "join.status.success");
        form.reset(); // 清空欄位
      })
      .catch(function () {
        // 本機以 file:// 開啟，或尚未部署到 Netlify 時會走到這裡
        showStatus("error", "join.status.error");
      })
      .finally(function () {
        // 不論成功或失敗，都要恢復按鈕狀態
        submitBtn.classList.remove("is-loading");
        submitBtn.disabled = false;
        // 從字典還原，送出途中切換語言也能回到正確語言
        labelSpan.textContent = t(originalKey);
      });
  });

  /* ======================================================================
     6. 切換語言後重繪
     已顯示的欄位錯誤與狀態列都要跟著換語言。
     ====================================================================== */
  document.addEventListener("langchange", function () {
    form.querySelectorAll(".field.is-invalid").forEach(validateField);
    var key = statusBox && statusBox.getAttribute("data-key");
    if (key && statusBox.classList.contains("is-visible")) {
      statusBox.textContent = t(key);
    }
  });
})();