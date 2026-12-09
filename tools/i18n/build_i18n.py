# -*- coding: utf-8 -*-
"""重建 js/i18n-data.js

用法（在專案根目錄或任何位置都可以，腳本自帶路徑）：
    python tools/i18n/build_i18n.py

輸入檔（全部放在本檔同一個目錄）：
    i18n_zh.json        [{"key": "...", "zh": "..."}]   繁中字串，陣列順序 = 輸出順序
    i18n_zh_over.json   {"key": "..."}                  臨時覆寫，可留 {}
    i18n_en.json        {"key": "..."}                  英文字串
    i18n_en_over.json   {"key": "..."}                  臨時覆寫，可留 {}
    i18n_meta.json      {"zh-Hant": {頁名: {title, desc}}, "en": {...}}  各頁 title / description

輸出：
    <專案根>/js/i18n-data.js

規則
    1. i18n_zh.json 是 key 的權威清單；i18n_en.json 必須有同一批 key，
       少一條就中止（避免出現只有中文的條目）。
    2. 網站改文案時，改 i18n_zh.json / i18n_en.json，不要手改 js/i18n-data.js。
    3. 新增頁面時，除了加 key，也要在 i18n_meta.json 補該頁的 title / desc。
"""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "js" / "i18n-data.js"
HEADER = ("/* 由 tools/i18n/build_i18n.py 生成，請勿直接手改；"
          "改字請改 tools/i18n/i18n_zh.json / i18n_en.json 後重跑。 */\n")


def load(name, default):
    path = HERE / name
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    zh_list = load("i18n_zh.json", [])
    zh_over = load("i18n_zh_over.json", {})
    en = load("i18n_en.json", {})
    en_over = load("i18n_en_over.json", {})
    meta = load("i18n_meta.json", {})

    if not zh_list:
        sys.exit("找不到 tools/i18n/i18n_zh.json，或它是空陣列")

    zh_map = {}
    for rec in zh_list:
        key = rec["key"]
        if key in zh_map:
            sys.exit("i18n_zh.json 有重複 key：" + key)
        zh_map[key] = zh_over.get(key, rec["zh"])

    for key, val in zh_over.items():          # 只存在於覆寫檔的新 key
        zh_map.setdefault(key, val)

    missing = [k for k in zh_map if k not in en and k not in en_over]
    if missing:
        sys.exit("以下 key 缺英文，請補進 i18n_en.json：\n  " + "\n  ".join(missing))

    en_map = {k: en_over.get(k, en.get(k, zh_map[k])) for k in zh_map}

    meta_zh = meta.get("zh-Hant", {})
    meta_en = meta.get("en", {})
    pages = [p for p in meta_zh if p in meta_en]      # 兩邊都有的頁面才輸出
    if not pages:
        sys.exit("i18n_meta.json 沒有可用的頁面 title / desc")

    data = {"zh-Hant": zh_map,
            "en": en_map,
            "meta": {"zh-Hant": {p: meta_zh[p] for p in pages},
                     "en": {p: meta_en[p] for p in pages}}}

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(HEADER + "window.APP_I18N = "
                   + json.dumps(data, ensure_ascii=False, indent=1)
                   + ";\n", encoding="utf-8", newline="\n")
    print("已寫出 %s" % OUT)
    print("zh-Hant %d 條 / en %d 條 / meta %d 頁"
          % (len(zh_map), len(en_map), len(pages)))


if __name__ == "__main__":
    main()