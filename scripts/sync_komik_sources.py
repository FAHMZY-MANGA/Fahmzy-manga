import html as html_lib
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path.cwd()
KOMIK_DIR = ROOT / "api" / "komik"
KOMIK_DIR.mkdir(parents=True, exist_ok=True)

HEADERS_SHNGM = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Origin": "https://s1.shinigami.mx",
    "Referer": "https://s1.shinigami.mx/",
}

HEADERS_WP = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    "Accept": "application/json",
}

def norm_key(title: str) -> str:
    s = (title or "").lower().strip()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def safe_folder_name(title: str) -> str:
    s = re.sub(r'[<>:"/\\|?*]+', "", (title or "").strip())
    return re.sub(r"\s+", " ", s).strip() or "Untitled"

def fetch_json(url: str, headers: dict, tries: int = 2, timeout: int = 25):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            if e.code in (500, 502, 503, 504, 429) and i < tries - 1:
                time.sleep(2 * (i + 1))
                continue
            print(f"[WARN] HTTP {e.code} -> {url}")
            return None
        except Exception as e:
            if i < tries - 1:
                time.sleep(2)
                continue
            print(f"[WARN] {e} -> {url}")
            return None
    return None

def download_cover(url: str, dest: Path, headers: dict):
    if dest.exists() or not url:
        return
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as resp:
            dest.write_bytes(resp.read())
    except Exception:
        pass

def load_existing_index() -> dict:
    idx = {}
    for p in sorted(KOMIK_DIR.iterdir()):
        if not p.is_dir():
            continue
        idx[norm_key(p.name)] = p
        info_p = p / "kode" / "info.json"
        if info_p.exists():
            try:
                d = json.loads(info_p.read_text(encoding="utf-8"))
                if d.get("title"):
                    idx[norm_key(d["title"])] = p
            except Exception:
                pass
    return idx

def upsert_series(existing_idx: dict, title: str, cover: str, source_name: str, chapters_data: list, headers: dict, manga_id: str = ""):
    key = norm_key(title)
    if not key:
        return False

    if key in existing_idx:
        folder = existing_idx[key]
        is_new = False
    else:
        folder = KOMIK_DIR / safe_folder_name(title)
        existing_idx[key] = folder
        is_new = True

    label_dir = folder / "label"
    kode_dir = folder / "kode"
    label_dir.mkdir(parents=True, exist_ok=True)
    kode_dir.mkdir(parents=True, exist_ok=True)
    info_path = kode_dir / "info.json"

    info = {}
    if info_path.exists():
        try:
            info = json.loads(info_path.read_text(encoding="utf-8"))
        except Exception:
            info = {}

    if not info.get("title"):
        info["title"] = title
    if cover and not info.get("cover"):
        info["cover"] = cover
    if manga_id and not info.get("manga_id"):
        info["manga_id"] = manga_id
    if source_name and not info.get("source"):
        info["source"] = source_name

    ch_map = {}
    for c in (info.get("chapters") or []):
        if isinstance(c, dict):
            no = c.get("no") if c.get("no") is not None else c.get("chapter_number")
            if no is not None:
                try:
                    n = int(float(no)) if float(no).is_integer() else float(no)
                    ch_map[n] = c
                except Exception:
                    pass

    added = 0
    for rc in (chapters_data or []):
        n = rc.get("no")
        pages = rc.get("pages") or []
        if n is None or not pages:
            continue
        if n in ch_map and (ch_map[n].get("pages") or ch_map[n].get("images")):
            continue
        ch_map[n] = {
            "id": f"cp{n}",
            "no": n,
            "title": rc.get("title") or f"Chapter {n}",
            "date": rc.get("date") or "",
            "thumb": rc.get("thumb") or cover or info.get("cover") or "",
            "pages": pages,
        }
        added += 1

    if is_new or added > 0:
        sorted_nos = sorted(ch_map.keys())
        info["chapters"] = [ch_map[n] for n in sorted_nos]
        info["total_chapters"] = len(sorted_nos)
        info_path.write_text(json.dumps(info, indent=2, ensure_ascii=False), encoding="utf-8")
        if info.get("cover"):
            download_cover(info["cover"], label_dir / "cover.jpg", headers)
        tag = "NEW" if is_new else "UPD"
        print(f"[{tag}] {folder.name} (+{added} cp, total {len(sorted_nos)})")
        return True

    print(f"[SKIP] {folder.name} (sudah lengkap)")
    return False

def parse_wp_title(raw_title: str):
    """Pisahkan 'Judul Komik Chapter 46' -> ('Judul Komik', 46)."""
    t = html_lib.unescape(raw_title or "").strip()
    m = re.match(r"^(.*?)\s+(?:Chapter|Ch\.?)\s*(\d+(?:\.\d+)?)\b", t, re.I)
    if not m:
        return None, None
    series_title = m.group(1).strip(" -–—:")
    num_f = float(m.group(2))
    num = int(num_f) if num_f.is_integer() else num_f
    return series_title, num

def sync_komiknesia_wp(existing_idx: dict, max_pages: int = 2):
    print("\n--- Cek sumber: komiknesia.web.id (wp-json) ---")
    grouped = {}  # norm_key -> {title, chapters}
    for page in range(1, max_pages + 1):
        url = f"https://komiknesia.web.id/wp-json/wp/v2/posts?per_page=100&page={page}"
        posts = fetch_json(url, HEADERS_WP)
        if not posts or not isinstance(posts, list):
            break
        print(f"Halaman {page}: {len(posts)} post chapter ditemukan")
        for p in posts:
            raw_title = (p.get("title") or {}).get("rendered") or ""
            series_title, no = parse_wp_title(raw_title)
            if not series_title or no is None:
                continue
            content_html = (p.get("content") or {}).get("rendered") or ""
            imgs = re.findall(r'<img[^>]+(?:data-src|src)="(https?://[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"', content_html, re.I)
            if not imgs:
                continue
            k = norm_key(series_title)
            if k not in grouped:
                grouped[k] = {"title": series_title, "cover": imgs[0], "chapters": []}
            grouped[k]["chapters"].append({
                "no": no,
                "title": f"Chapter {no}",
                "date": (p.get("date") or "")[:10],
                "thumb": imgs[0],
                "pages": imgs,
            })

    changed = 0
    for k, item in grouped.items():
        if upsert_series(existing_idx, item["title"], item["cover"], "komiknesia.web.id", item["chapters"], HEADERS_WP):
            changed += 1
    return changed

def sync_shinigami(existing_idx: dict):
    print("\n--- Cek sumber: s1.shinigami.mx ---")
    data = fetch_json("https://api.shngm.io/v1/manga/list?page=1&page_size=24&sort=latest", HEADERS_SHNGM)
    if not data:
        print("[SKIP] api.shngm.io sedang down/502, lanjut ke sumber berikutnya.")
        return 0

    rows = data.get("data") or []
    print(f"Ditemukan {len(rows)} judul dari s1.shinigami.mx")
    changed = 0
    seen = set()
    for r in rows:
        if not isinstance(r, dict):
            continue
        title = r.get("title") or r.get("name") or ""
        k = norm_key(title)
        if not k or k in seen:
            continue
        seen.add(k)
        mid = r.get("manga_id") or r.get("id") or ""
        cover = r.get("cover_image_url") or r.get("cover") or ""
        chs_out = []
        if mid:
            ch_res = fetch_json(
                f"https://api.shngm.io/v1/chapter/{mid}/list?page=1&page_size=2000&sort_by=chapter_number&sort_order=asc",
                HEADERS_SHNGM,
            )
            for ch in ((ch_res or {}).get("data") or []):
                cid = ch.get("chapter_id") or ch.get("id")
                no = ch.get("chapter_number")
                if no is None or not cid:
                    continue
                try:
                    n = int(float(no)) if float(no).is_integer() else float(no)
                except Exception:
                    continue
                pg_res = fetch_json(f"https://api.shngm.io/v1/chapter/detail/{cid}", HEADERS_SHNGM)
                pg_data = (pg_res or {}).get("data") or {}
                base = (pg_data.get("base_url") or "").rstrip("/")
                ch_obj = pg_data.get("chapter") or {}
                path = (ch_obj.get("path") or "").strip("/")
                imgs = ch_obj.get("data") or pg_data.get("images") or pg_data.get("pages") or []
                urls = [
                    im if im.startswith("http") else (f"{base}/{path}/{im.lstrip('/')}" if path else f"{base}/{im.lstrip('/')}")
                    for im in imgs if isinstance(im, str)
                ]
                if urls:
                    chs_out.append({
                        "no": n,
                        "title": ch.get("chapter_title") or f"Chapter {n}",
                        "date": ch.get("created_at") or "",
                        "thumb": ch.get("thumbnail_image_url") or cover,
                        "pages": urls,
                    })
                time.sleep(0.1)
        if upsert_series(existing_idx, title, cover, "s1.shinigami.mx", chs_out, HEADERS_SHNGM, manga_id=mid):
            changed += 1
    return changed

def main():
    existing_idx = load_existing_index()
    print(f"Total folder existing di api/komik/: {len(list(KOMIK_DIR.iterdir()))}")
    c1 = sync_shinigami(existing_idx)
    c2 = sync_komiknesia_wp(existing_idx, max_pages=2)
    print(f"\nSELESAI: total {c1 + c2} komik baru/diperbarui.")

if __name__ == "__main__":
    main()
