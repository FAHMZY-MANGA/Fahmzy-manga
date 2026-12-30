#!/usr/bin/env python3
"""Emit GitHub Pages route files and a full sitemap so known URLs return HTTP 200."""
import json
import os
import shutil
import urllib.request
from datetime import datetime, timezone
from xml.sax.saxutils import escape

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WEB = os.path.join(ROOT, "web")
SITE = "https://fahmzymanga.my.id"
CATALOG = "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/index.json"
STATIC_ROUTES = ["komik", "pustaka", "komunitas", "search"]


def load_catalog():
    with urllib.request.urlopen(CATALOG, timeout=60) as res:
        data = json.load(res)
    if isinstance(data, list):
        return data
    for key in ("items", "komik", "series", "data"):
        if isinstance(data.get(key), list):
            return data[key]
    return []


def series_id(item):
    for key in ("manga_id", "title_no", "id", "slug", "endpoint"):
        value = str(item.get(key) or "").strip()
        if value:
            return value
    return str(item.get("folder") or item.get("title") or "").strip()


def safe_dir(name):
    name = str(name or "").strip()
    if not name or name in (".", "..") or "/" in name or "\\" in name or "\0" in name:
        return ""
    return name


def copy_index(dest_dir):
    os.makedirs(dest_dir, exist_ok=True)
    src = os.path.join(WEB, "index.html")
    shutil.copyfile(src, os.path.join(dest_dir, "index.html"))
    # GitHub Pages serves route.html at /route with HTTP 200, without a trailing-slash redirect.
    shutil.copyfile(src, dest_dir + ".html")


def lastmod(item):
    raw = str(item.get("updated_at") or item.get("updated") or "").strip()
    if not raw:
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return raw[:10]


def main():
    index = os.path.join(WEB, "index.html")
    if not os.path.isfile(index):
        raise SystemExit("web/index.html is missing")

    for route in STATIC_ROUTES:
        copy_index(os.path.join(WEB, route))

    items = load_catalog()
    urls = [
        (SITE + "/", datetime.now(timezone.utc).strftime("%Y-%m-%d"), "1.0"),
        (SITE + "/komik", datetime.now(timezone.utc).strftime("%Y-%m-%d"), "0.8"),
        (SITE + "/pustaka", datetime.now(timezone.utc).strftime("%Y-%m-%d"), "0.6"),
        (SITE + "/komunitas", datetime.now(timezone.utc).strftime("%Y-%m-%d"), "0.6"),
    ]
    seen = set()
    for item in items:
        sid = safe_dir(series_id(item))
        if not sid or sid in seen:
            continue
        seen.add(sid)
        copy_index(os.path.join(WEB, "series", sid))
        loc = SITE + "/series/" + urllib.request.quote(sid, safe="")
        urls.append((loc, lastmod(item), "0.7"))

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, modified, priority in urls:
        lines.append("  <url>")
        lines.append("    <loc>%s</loc>" % escape(loc))
        lines.append("    <lastmod>%s</lastmod>" % escape(modified))
        lines.append("    <priority>%s</priority>" % priority)
        lines.append("  </url>")
    lines.append("</urlset>")
    with open(os.path.join(WEB, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    print("generated %d series pages and %d sitemap urls" % (len(seen), len(urls)))


if __name__ == "__main__":
    main()
