# 字典產生器（tools/i18n）

`js/i18n-data.js` 由本目錄的腳本產生，**請不要直接手改那個檔案**。

```
tools/i18n/
├── build_i18n.py       產生器（用標準庫，無外部依賴）
├── i18n_zh.json        繁中字串，陣列順序 = 輸出順序（key 的權威清單）
├── i18n_en.json        英文字串，key 必須與繁中一致
├── i18n_zh_over.json   臨時覆寫用（目前為空物件）
├── i18n_en_over.json   臨時覆寫用（目前為空物件）
└── i18n_meta.json      九頁（含 404）的 <title> / meta description
```

## 什麼時候要跑

改任何一句頁面上的文字之後。

```bash
python tools/i18n/build_i18n.py
```

不用先 `cd`，腳本用自己所在的位置推算專案根目錄；輸出固定寫到 `<專案根>/js/i18n-data.js`。

## 規則

| 情況 | 會發生什麼 |
|---|---|
| 在 `i18n_zh.json` 加了新 key | 產生器會停下來，列出「缺英文」的 key，要求先補 `i18n_en.json` |
| 兩個語言 key 不一致 | 同上，以繁中清單為準 |
| 同一份檔案裡有重複 key | 直接報錯停止 |
| 只改了 `js/i18n-data.js` | 下次重跑會被覆蓋，改動消失 |

## 驗證

跑完之後：

```bash
python tools/i18n/build_i18n.py     # 應顯示 zh-Hant 530 條 / en 530 條 / meta 9 頁
```

再開任一頁切「繁 / EN」，八頁文字都應該跟著換；`js/i18n-data.js` 的內容是嚴格 JSON
（把 `window.APP_I18N = ` 與結尾分號去掉就能 `JSON.parse`），方便用其他工具檢查。

## 已知歷史

- 2026-12-09：來源 JSON 同步成現行 530 條；各頁 meta 由腳本硬寫改為 `i18n_meta.json`，
  補上 `activities` 與 `join` 兩頁（原腳本只有七頁、漏了活動頁）。