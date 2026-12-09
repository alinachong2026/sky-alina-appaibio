# AppAIBio Lab — 官方網站

應用人工智能與生物信息實驗室（Laboratory of Applied AI & Bioinformatics）官方網站。
以 HTML5、CSS3 與原生 JavaScript 重構自 <https://www.appaibio.org/>：把原本的單頁式網站
整理成八個獨立內容頁，重新建立資訊層級與視覺系統，並做到繁體中文／English 雙語與完整響應式。

- 技術棧：HTML5 · CSS3（Grid + Flexbox）· Vanilla JavaScript（零框架、零建置）
- 部署：Netlify 靜態託管（含 Netlify Forms 表單收集）
- 線上網址：<https://appaibio-sky-alina.netlify.app/>

---

## 1. 網站地圖

| 檔案 | 頁面 | 內容 |
|---|---|---|
| `index.html` | 首頁 | 動態主視覺、實驗室簡介、研究方向預覽、數據列、最新動態、CTA |
| `about.html` | 實驗室簡介 | 我們是誰、計算基礎、研究方向一覽、大事記 |
| `research.html` | 研究方向 | 四條研究線 + 計算平台，左側黏性目錄隨捲動高亮 |
| `people.html` | 團隊 | 主持人、招募位置、工作方式 |
| `news.html` | 最新動態 | 交流會、AI 沙龍、招募訊息 |
| `publications.html` | 論文與演講 | 可查證的演講紀錄 + 「研究方向 × 成果形式」四格表 |
| `activities.html` | 學術活動 | 活動形式、已辦場次紀錄、參與與合作 |
| `join.html` | 聯絡與加入 | 招募說明 + Netlify Forms 表單 |
| `404.html` | 找不到頁面 | Netlify 自動套用，沿用同一組 header / footer 與語系切換 |

原站只有 `/` 與 `/smart-health/`，導覽全部是頁內錨點（`#about`、`#research`、`#people`、
`#publications`、`#news`、`#join`）。本站沿用這套導覽語意拆成獨立頁面，網址可被搜尋引擎
單獨索引，也方便日後分頭更新。

---

## 2. 檔案結構

```
appaibio-rebuild/        ← zip 解壓後的內容即為此層，不會再多一層同名資料夾
├── index.html           首頁
├── about.html           實驗室簡介
├── research.html        研究方向（含側邊目錄）
├── people.html          團隊
├── news.html            最新動態
├── publications.html    論文與演講
├── activities.html      學術活動
├── join.html            聯絡與加入（表單）
├── 404.html             找不到頁面
├── _headers            Netlify 回應標頭（安全標頭 + 靜態資源快取）
├── robots.txt          搜尋引擎指引，指向 sitemap.xml
├── sitemap.xml         八個內容頁的網站地圖
├── manifest.webmanifest  PWA 基本資訊（站名、主題色 #081C26、192 / 512 圖示）
├── css/
│   ├── style.css       設計系統與全站樣式（色彩變數、元件、區塊）
│   └── responsive.css  響應式斷點樣式
├── js/
│   ├── main.js         導覽、進場動畫、計數器、卡片展開、Scroll Spy、回到頂端、Hero 影片
│   ├── form.js         表單驗證與 AJAX 送出
│   ├── search.js       站內搜尋面板（Ctrl / ⌘ + K 或「/」）
│   ├── search-index.js 搜尋索引（產生檔，勿手改）
│   ├── i18n-data.js    中英字典（產生檔，勿手改）
│   └── i18n.js         語言切換邏輯
├── tools/
│   ├── i18n/           字典產生器與來源 JSON（改文案從這裡改）
│   └── search/         搜尋索引產生器（改內文後重跑）
├── fonts/              自架字體（6 個 woff2）
├── images/             主視覺、研究插畫、CTA 背景、圖示組、社群分享圖
└── README.md           本說明文件
```

HTML / CSS / JS 均以繁體中文註解說明區塊用途與邏輯，class 採語意化命名
（BEM 風格，例如 `.card__media`、`.news-item__date`），沒有壓縮、沒有建置步驟，
直接用瀏覽器打開就能讀。

---

## 3. 設計系統

| 項目 | 值 | 用途 |
|---|---|---|
| 主色 Deep Ink | `#081C26` | 頁尾、深色區塊、標題 |
| 強調色 Teal | `#0D7A72` | 連結、標籤、按鈕 |
| 亮強調 Mint | `#5EEAD4` | 深色背景上的文字與細線 |
| 紙張白 Paper | `#F6F8F7` | 頁面底色 |
| 細線 | `#DBE5E2` | 卡片邊線、分隔線 |
| 標題字體 | Source Serif 4（自架）／Noto Serif TC | 學術感、編輯設計風格 |
| 內文字體 | Inter（自架）／Noto Sans TC | 易讀性與中性語氣 |
| 圓角 | 20px（卡片、hero 按鈕）／999px（膠囊按鈕與標籤）／12px（輸入框） | 一致的字形語言 |
| 容器寬 | `--container: 1240px` + 左右內距 `clamp(20px, 2.6vw, 32px)` | 1440 寬下內容 1176px，1280 筆電不出橫向捲軸 |
| 區塊留白 | `clamp(64px, 8.5vw, 118px)` | 隨視窗自適應的呼吸感 |
| 基準字級 | `html { font-size: 17px }`（≥961px）／16px（≤960px）／15.5px（≤480px） | 桌機閱讀舒適，全站 rem 級距同步縮放 |

版面以 **CSS Grid + Flexbox** 建立：`about-grid`、`card-grid`、`research-layout`、
`join-layout`、`footer-top` 皆為 Grid；卡片內部與導覽列為 Flexbox。

主標題用 `clamp(2.5rem, 6.4vw, 4.9rem)`（40–78px）隨視窗伸縮；英文標題較長，
另以 `html[lang="en"] .hero__title { font-size: clamp(2.2rem, 5vw, 3.6rem) }` 降一級，
確保 1440 / 1280 / 1024 三個寬度都維持兩行、三顆按鈕完整入屏。

---

## 4. 功能

### 4.1 導覽與版面

- 桌機固定導覽列：首頁透明、捲動後轉白底加陰影；內頁一律白底毛玻璃。
- 手機抽屜選單：漢堡開合、鎖定背景捲動、Esc 關閉、焦點返回，ARIA 狀態同步。
- 當前頁標記依 `body[data-page]` 自動加上 `is-active` 與 `aria-current`。
- 進場動畫以 `IntersectionObserver` 觸發，元素進入視窗 12% 時淡入上移。
- 內頁錨點跳轉統一補 `scroll-margin-top`，不會被固定導覽列蓋住。

### 4.2 首頁動態主視覺（Hero 影片）

首頁主視覺是 16.33 秒的無縫循環影片：DNA 雙螺旋繞長軸自轉，右側九個網絡節點緩慢輪流亮起。

| 項目 | 做法 |
|---|---|
| 循環長度 | 16.33 秒（4 × 4.083 秒半圈），首尾接縫差異與一般幀間差同級，肉眼不可見 |
| 格式 | `hero-loop.webm`（VP9，2.7 MB）＋ `hero-loop.mp4`（H.264，4.7 MB）雙來源 |
| 靜態底圖 | `hero-bg.jpg`（214 KB）以 62% 不透明度打底，影片播放成功才淡入覆蓋 |
| 播放控制 | HTML 不寫 `autoplay`，由 `initHeroVideo()` 判斷後呼叫 `play()` |
| 手機（≤720px） | 不下載影片（`preload="none"`），改用靜圖，省流量與電量 |
| 減少動態效果 | `prefers-reduced-motion: reduce` 時退回靜圖 |
| 效能 | `IntersectionObserver` 監測，離開畫面即暫停解碼 |
| 音訊 | `muted`，檔案已移除音軌 |

首屏文字與按鈕逐字沿用原站內容，只把版式換成站內視覺語言：小標
`LABORATORY OF APPLIED AI & BIOINFORMATICS` 做成薄荷描邊膠囊；主標題保留兩行與
第二行強調色；四個研究範疇維持小字圓點列表；三顆按鈕（研究方向／加入我們／學術交流會）
樣式完全一致，方形圓角、描邊、無底色、無箭頭。

導覽列右側 CTA 為「學術活動 / Academic Activities」，指向 `activities.html`；
「加入我們」的入口仍在主選單第七項與頁尾網站地圖。

### 4.3 繁體中文 / English 雙語

右上角（手機收進抽屜底部）的「繁 / EN」切換鈕在八個內容頁與 404 頁都可用，
選擇會寫入 `localStorage` 的 `app-lang`，同瀏覽器再開其他頁仍維持所選語言。

| 項目 | 做法 |
|---|---|
| 標記 | 內容節點用 `data-i18n="key"`；屬性（`alt`、`aria-label`、`placeholder`、`title`）用 `data-i18n-attr="attr:key"` |
| 字典 | `js/i18n-data.js`，`zh-Hant` 與 `en` 各 536 條，另含九頁 `<title>` 與 meta description；由 `tools/i18n/build_i18n.py` 產生 |
| 切換邏輯 | 只改文字與屬性，不動 class / id 與頁面結構；同步 `<html lang>` 與 `aria-pressed`，並發出 `langchange` 事件 |
| 可存取性 | 切換鈕為 `role="group"` + `aria-pressed`，鍵盤可操作 |

採字典式切換而非 `/en/` 獨立頁：站點只有八頁但文案會持續微調，單份 HTML 較不容易出現
兩邊不一致。品牌名、機構英文名與技術名詞（PyTorch、CUDA、LAMMPS、GWAS）不翻譯。

### 4.4 聯絡表單

`join.html` 使用 Netlify Forms：`name="join"`、`data-netlify="true"`、
`netlify-honeypot="bot-field"` 與 `form-name` 隱藏欄位。前端由 `form.js` 即時驗證
（姓名／Email／主旨／訊息），錯誤訊息寫入 `aria-live` 區；送出以 `fetch` POST 到目前路徑，
不離開頁面即可看到成功或失敗提示。部署後在 Netlify 後台 **Forms** 分頁可看到名為 `join`
的表單與提交紀錄。

### 4.5 站內搜尋

導覽列右側（手機收進抽屜）有一顆放大鏡，點開是全站搜尋面板；
也可以按 `Ctrl + K`（macOS 為 `⌘ + K`）或直接輸入 `/` 打開。

| 項目 | 做法 |
|---|---|
| 索引 | `js/search-index.js` 由 `tools/search/build_search.py` 掃描各頁 `<main>` 產生，共 45 條：以 h1／h2／h3 切段，記下標題、錨點與中英正文 |
| 命中規則 | 以空白切詞、逐詞比對；標題 6 分、開頭 4 分、正文 2 分，最多顯示 8 條 |
| 跨語言 | 中文介面輸入英文也找得到（另一語言再搜一次，權重 ×0.8） |
| 操作 | ↑ ↓ 選擇、Enter 前往、Esc 關閉；結果直接跳到該段錨點，捲動位置已扣掉固定導覽列 |
| 提示 | 命中詞以 `<mark>` 高亮；沒有結果時顯示「換個更通用的詞」提示 |
| 效能 | 索引是純 JS 陣列，面板開啟時不發任何請求，`file://` 直接開也能用 |

### 4.6 無障礙與效能

- 跳至主要內容連結（`.skip-link`）、`:focus-visible` 焦點框、`aria-expanded` /
  `aria-controls` / `aria-current` / `aria-live`。
- 支援 `prefers-reduced-motion`，關閉動畫偏好時不做位移與輪閃。
- 所有圖片 `loading="lazy"`（首屏主視覺除外）；字體 `font-display: swap`，不出現空白文字。
- 全站零第三方請求：字體自架、圖示為 inline SVG，離線或內網環境也不會掉版。

---

## 5. 響應式

`css/responsive.css` 的 media query 一律**由寬到窄**排列，避免同屬性被較寬的斷點覆蓋：

```
1300 → 1180 → 1140 → 1080（選單層）→ 1080（版面層）→ 960 → 720 → 480 → 720（論文表）
```

- 桌機三層（≤1300 / ≤1180 / ≤1080）都帶 `and (min-width: 961px)`，只收選單間距與字級，
  不會漏進手機抽屜，內文基準字級不動。
- ≤960px 換抽屜選單；≤720px 多欄 grid 改單欄、Hero 退回靜圖；≤480px 再收一級字級與內距。
- 論文頁四格表在 ≤720px 由三欄細線表改為堆疊卡片，欄位名由 `td[data-label]` 提供並同步走 i18n。
- 研究頁左側目錄在 ≤960px 改為貼在導覽列下方的橫向滑動 chips，高亮 chip 會自動滑入視野。

驗收方式：八頁 × 繁中／英文 × 1440 / 1280 / 1140 / 1024 / 390 五種寬度，
`document.scrollWidth` 全部等於視窗寬（無橫向捲軸），主控台零錯誤。

---

## 6. 部署到 Netlify

### 方式 A：拖曳上傳

1. 登入 <https://app.netlify.com/>。
2. **Sites → Add new site → Deploy manually**。
3. 把整個 `appaibio-rebuild` 資料夾拖進上傳區（不要只拖單一 HTML 檔）。

### 方式 B：Git 連續部署

1. 把專案推到 GitHub repository。
2. Netlify → **Add new site → Import an existing project** → 選擇該 repo。
3. Build command 留空、Publish directory 填 `.`（純靜態網站，不需建置）。
4. 之後每次 push 會自動重新部署。

### 網域

`404.html`、`robots.txt`、`sitemap.xml` 以及八頁 `<head>` 的 `og:url` / `canonical`，
已統一指向 `https://appaibio-sky-alina.netlify.app`。日後若綁定自有網域，
用編輯器的「在檔案中取代」把這個字串整批換掉即可（八頁 + 上述三個檔案）。

| 檔案 | 作用 | 要改的地方 |
|---|---|---|
| `404.html` | Netlify 找不到路徑時自動回傳 | OG 與 canonical 的網域 |
| `_headers` | `X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`X-Frame-Options`；`css` / `js` 每次回源驗證（`max-age=0, must-revalidate`）、`images` 一小時、`fonts` 一週 | 通常不用改 |
| `robots.txt` | 允許全部檢索並宣告 sitemap | `Sitemap:` 那行的網域 |
| `sitemap.xml` | 八個內容頁的站點地圖 | 每條 `<loc>` 的網域 |
| `manifest.webmanifest` | PWA 基本資訊（站名、`#081C26` 主題色、192 / 512 圖示） | 改放子目錄時才需調 `start_url` / `scope` |

---

## 7. 本機預覽

直接用瀏覽器開啟 `index.html` 即可。若需要完整模擬伺服器環境：

```bash
python -m http.server 8000
```

再開啟 <http://localhost:8000>。

> 以 `file://` 直接開啟時表單無法送出（沒有後端），這是預期行為，`form.js` 會顯示
> 「目前無法送出」的提示；部署到 Netlify 後才生效。

---

## 8. 內容維護

### 8.1 改文案（雙語）

1. 改 `tools/i18n/i18n_zh.json`（繁中）或 `tools/i18n/i18n_en.json`（英文），兩邊 key 必須一致。
2. 新增頁面時，另在 `tools/i18n/i18n_meta.json` 補該頁的 `title` / `desc`。
3. 執行 `python tools/i18n/build_i18n.py`，它會重寫 `js/i18n-data.js`；
   若有 key 缺英文，腳本會直接報錯並列出缺少哪幾條，不會默默產出半套字典。
4. 開任一頁切換「繁 / EN」確認。

`js/i18n-data.js` 是產生檔，手改會在下次重跑時被覆蓋。

### 8.2 換圖

圖片集中在 `images/`，命名即用途（`research-*.jpg`、`cta-bridge.jpg`、`og-cover.jpg` 等）。
社群分享圖固定 1200×630；研究插畫建議長邊 ≤1600px、單張 ≤250 KB。

### 8.4 更新搜尋索引

改了任何一頁的內文或標題之後，執行：

```bash
python tools/search/build_search.py
```

它會重寫 `js/search-index.js`（同樣是產生檔，手改會在下次重跑時被覆蓋），
並印出索引條數。新增段落時只要用正常的 h2／h3 標題、並讓最近的容器帶 `id`，
就會自動成為一筆可跳轉的結果。

### 8.5 字體

`fonts/` 內為 Inter 可變字體與 Source Serif 4（正體／斜體，各含 latin 與 latin-ext 子集），
`@font-face` 寫在 `css/style.css` 開頭並以 `unicode-range` 分段。中文走系統字體，
不另外下載中文字型檔。

---

## 9. 內容來源與待補資料

站上不放未經查證的數字。已確認的內容取自學院公開新聞與原站敘述：
首屆跨境智慧健康交流會（線上＋線下、五位嘉賓）、第八期 AI 沙龍（AI 結合基因組學）、
實驗室使用多 GPU 工作站與雲端算力（PyTorch、CUDA、LAMMPS、Jupyter）。

以下項目待實驗室提供後補上，目前頁面以中性敘述或「Open」狀態呈現，未填入虛構數據：

- 在崗研究人員數、累計論文數、在研項目數、GPU 節點數
- 實驗室地址、電話、對外電郵（現以聯絡表單代替）
- 團隊成員名單與照片（現僅列主持人，其餘標示招募中）
- 各研究方向的代表論文與專案名稱

論文頁因此不列任何題目、作者、期刊或 DOI，改以「研究方向 × 成果形式」四格表說明
各方向目前產出的是分析流程、腳本、模擬設定檔或資料規範，並以 `caption` 註明
「不代表已發表」。

---

## 10. 授權與素材

- 圖片：AI 生成之抽象科學插畫，無第三方授權問題，不含真實人物肖像。
- 圖示：自行繪製的 inline SVG（DNA 螺旋、箭頭、回到頂端）。
- 字體：Source Serif 4 與 Inter 皆為 SIL Open Font License，自架於 `fonts/`。
- 文案：依學院公開新聞與原站既有敘述改寫，未引用未公開資料。

---

© 2026 AppAIBio Lab · 澳門中西創新學院