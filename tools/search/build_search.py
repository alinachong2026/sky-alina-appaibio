# -*- coding: utf-8 -*-
"""產生 js/search-index.js（站內搜尋索引）

用法：python tools/search/build_search.py（在任何目錄執行都可以）

做法
    1. 只掃 <main> 內的內容，頁首頁尾不進索引。
    2. 以 h1 / h2 / h3 為切點，把每頁切成若干「段落」，
       每段記下標題、標題所在錨點（id）、中英文正文。
    3. 中文正文直接取自 HTML 的可見文字；英文正文取自字典中
       該段所有 data-i18n / data-i18n-html 對應的字串，
       所以兩種語言都能被搜到。
    4. 輸出 window.SITE_SEARCH = [...]，用一般 script 載入，
       不靠 fetch，file:// 直接開也能用。
"""
from pathlib import Path
import html as htmllib
import json
import re

ROOT = Path(__file__).resolve().parents[2]
PAGES = [
    ("index.html", "home"),
    ("about.html", "about"),
    ("research.html", "research"),
    ("people.html", "people"),
    ("publications.html", "pub"),
    ("news.html", "news"),
    ("activities.html", "act"),
    ("join.html", "join"),
    ("404.html", "err404"),
]

TAG = re.compile(r"<[^>]+>")
HEADING = re.compile(r"<h([123])\b([^>]*)>(.*?)</h\1>", re.S | re.I)
KEY = re.compile(r'data-i18n(?:-html)?="([^"]+)"')
ANCHOR_ATTR = re.compile(r'\bid="([^"]+)"')


def nearest_section_id(body, pos):
    """標題本身沒有 id 時，往前找最近的 <section id="..."> 或任何帶 id 的容器。"""
    window = body[max(0, pos - 900):pos]
    ids = ANCHOR_ATTR.findall(window)
    return ids[-1] if ids else ""


def plain(fragment):
    text = TAG.sub(" ", fragment)
    text = htmllib.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def clean_dict_text(value):
    return plain(value)


def drop_title(body_text, title):
    """段落正文常常以標題文字開頭，摘要會變成標題講兩次，這裡把它切掉。"""
    if not title:
        return body_text
    if body_text.startswith(title):
        body_text = body_text[len(title):]
        body_text = body_text.lstrip(" 　·—–-:：，,。、|")
    return body_text


def main():
    en = json.loads((ROOT / "tools" / "i18n" / "i18n_en.json").read_text(encoding="utf-8"))
    entries = []

    for page, prefix in PAGES:
        raw = (ROOT / page).read_text(encoding="utf-8")
        m = re.search(r"<main\b[^>]*>(.*?)</main>", raw, re.S | re.I)
        body = m.group(1) if m else raw

        heads = list(HEADING.finditer(body))
        if not heads:
            continue

        # 第一個標題之前如果有內容，併進第一段（通常只有裝飾）
        cuts = [(h.start(), h) for h in heads] + [(len(body), None)]

        for idx in range(len(cuts) - 1):
            start, head = cuts[idx]
            end = cuts[idx + 1][0]
            chunk = body[head.end() if head else start:end]

            title_zh = plain(head.group(3)) if head else ""
            if not title_zh:
                continue

            attrs = head.group(2) if head else ""
            km = KEY.search(attrs)
            title_en = clean_dict_text(en.get(km.group(1), "")) if km else title_zh
            if not title_en:
                title_en = title_zh

            anchor = ""
            am = ANCHOR_ATTR.search(attrs)
            if am:
                anchor = "#" + am.group(1)
            else:
                sid = nearest_section_id(body, start)
                if sid:
                    anchor = "#" + sid

            body_zh = drop_title(plain(chunk), title_zh)
            keys = [k for k in KEY.findall(chunk) if k in en]
            seen = []
            for k in keys:
                if k not in seen:
                    seen.append(k)
            body_en = " ".join(clean_dict_text(en[k]) for k in seen).strip()
            body_en = drop_title(re.sub(r"\s+", " ", body_en), title_en)

            if len(body_zh) < 12 and len(body_en) < 12:
                continue

            entries.append({
                "p": page,
                "g": prefix,
                "a": anchor,
                "t": {"zh": title_zh, "en": title_en},
                "x": {"zh": body_zh[:600], "en": body_en[:600]},
            })

    # 同一頁、同一錨點的段落合併：研究頁的 Methods / Applications 併回所屬研究線，
    # 搜尋結果就不會出現四條一模一樣的「Methods」。
    merged, order = {}, []
    for e in entries:
        key = (e["p"], e["a"])
        if key not in merged:
            merged[key] = {
                "p": e["p"], "g": e["g"], "a": e["a"],
                "t": dict(e["t"]), "x": dict(e["x"]),
            }
            order.append(key)
        else:
            cur = merged[key]
            for lang in ("zh", "en"):
                if e["x"][lang] and e["x"][lang] not in cur["x"][lang]:
                    cur["x"][lang] = (cur["x"][lang] + " " + e["x"][lang]).strip()[:900]
    entries = [merged[k] for k in order]

    out = ROOT / "js" / "search-index.js"
    payload = json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    out.write_text(
        "/* 由 tools/search/build_search.py 生成，請勿直接手改；"
        "改完頁面內容後重跑一次即可。 */\n"
        "window.SITE_SEARCH = " + payload + ";\n",
        encoding="utf-8",
        newline="\n",
    )
    print("entries: %d -> %s" % (len(entries), out))
    for e in entries[:5]:
        print(" ", e["p"], e["a"], "|", e["t"]["zh"], "|", e["t"]["en"], "|", len(e["x"]["zh"]), len(e["x"]["en"]))


if __name__ == "__main__":
    main()