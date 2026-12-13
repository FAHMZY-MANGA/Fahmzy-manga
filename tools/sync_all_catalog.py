import sys, os, re, time, json, base64, subprocess, urllib.parse
from sync_from_url import (
    REPO, BRANCH, API_BASE, SITE_URL,
    get_gh_token, fetch_json, fetch_all_chapters, gh_api, gh_put_json, filter_pages
)

STATE_FILE = ".tmp_catalog_state.json"

def load_state():
    if os.path.isfile(STATE_FILE):
        try:
            return json.load(open(STATE_FILE, encoding="utf-8"))
        except Exception:
            pass
    return {"done_ids": {}, "last_page": 1}

def save_state(st):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=2)

def run_batch(start_page=1, max_pages=120, page_size=24, max_chapters=200):
    token = get_gh_token()
    if not token:
        print("ERROR: GitHub token tidak ditemukan!")
        return

    st = load_state()
    if start_page == 1 and st.get("last_page", 1) > 1:
        start_page = st["last_page"]

    # Ambil index.json terkini dari GitHub
    idx_data = fetch_json(f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/api/index.json") or {}
    series_list = idx_data if isinstance(idx_data, list) else (idx_data.get("series") or [])
    idx_map = {}
    for item in series_list:
        k = str(item.get("manga_id") or item.get("title") or "").lower().strip()
        if k:
            idx_map[k] = item

    synced_since_push = 0

    for page in range(start_page, start_page + max_pages):
        print(f"\n=== Katalog Halaman {page} ===")
        res = fetch_json(f"{API_BASE}/manga/list?page={page}&page_size={page_size}&sort=latest&sort_order=desc")
        items = (res or {}).get("data") or []
        if isinstance(items, dict):
            items = items.get("items") or items.get("manga") or []
        if not items:
            print("Katalog selesai (tidak ada item lagi).")
            break

        for row in items:
            mid = str(row.get("manga_id") or row.get("id") or "").strip()
            if not mid:
                continue

            # Cek detail untuk jumlah chapter terbaru
            det = fetch_json(f"{API_BASE}/manga/detail/{mid}")
            d = (det or {}).get("data") or row
            title = str(d.get("title") or row.get("title") or "").strip()
            if not title:
                continue
            folder = re.sub(r'[\\/:*?"<>|]+', '', title).strip()
            cover = d.get("cover_image_url") or d.get("cover_portrait_url") or row.get("cover_image_url") or ""
            rating = str(d.get("user_rate") or d.get("rating") or row.get("user_rate") or "8.5")
            synopsis = str(d.get("description") or "").strip()
            country = str(d.get("country_id") or row.get("country_id") or "KR").upper()

            ch_items = fetch_all_chapters(mid)

            prev_cp = st["done_ids"].get(mid, -1)
            if prev_cp == len(ch_items) and len(ch_items) > 0:
                print(f"[SKIP] {title} ({len(ch_items)} cp sudah up-to-date)")
                continue

            from concurrent.futures import ThreadPoolExecutor

            def _one_cp(item_pair):
                idx, c = item_pair
                cid = str(c.get("chapter_id") or c.get("id") or "")
                cnum = c.get("chapter_number") or idx
                cdet = fetch_json(f"{API_BASE}/chapter/detail/{cid}") or {}
                cdata = cdet.get("data") or {}
                ch_obj = cdata.get("chapter") if isinstance(cdata.get("chapter"), dict) else cdata
                base_url = str(cdata.get("base_url") or ch_obj.get("base_url") or "https://delivery.shngm.id").rstrip("/")
                cdn_path = str(ch_obj.get("path") or "").strip("/")
                pages = filter_pages(ch_obj.get("data") or [])
                return {
                    "chapter_id": cid,
                    "chapter_number": cnum,
                    "label": f"Chapter {cnum}",
                    "base_url": base_url,
                    "path": cdn_path,
                    "pages": pages,
                    "total_pages": len(pages)
                }

            with ThreadPoolExecutor(max_workers=12) as pool:
                chapters_out = list(pool.map(_one_cp, enumerate(ch_items, 1)))

            info_obj = {
                "manga_id": mid,
                "title": title,
                "folder": folder,
                "cover": cover,
                "country_id": country,
                "rating": rating,
                "description": synopsis,
                "total_chapters": len(chapters_out),
                "chapters": chapters_out
            }

            r1 = gh_put_json(f"api/komik/{folder}/kode/info.json", info_obj, f"Sync {title} ({len(chapters_out)} cp)", token)
            if r1.get("content"):
                print(f"[OK] {title} -> {len(chapters_out)} cp tersimpan ke GitHub")
                st["done_ids"][mid] = len(chapters_out)
                idx_map[mid.lower()] = {
                    "manga_id": mid,
                    "title": title,
                    "folder": folder,
                    "cover": cover,
                    "country_id": country,
                    "rating": rating,
                    "description": synopsis,
                    "total_chapters": len(chapters_out)
                }
                synced_since_push += 1
            else:
                print(f"[ERR] {title}: {r1.get('message')}")

            if synced_since_push >= 5:
                out_idx = {"series": list(idx_map.values())}
                gh_put_json("api/index.json", out_idx, f"Batch update index.json ({len(idx_map)} judul)", token)
                save_state(st)
                synced_since_push = 0
                print(f"--- index.json diperbarui ({len(idx_map)} judul total) ---")

            time.sleep(0.2)

        st["last_page"] = page + 1
        save_state(st)

    if synced_since_push > 0:
        out_idx = {"series": list(idx_map.values())}
        gh_put_json("api/index.json", out_idx, f"Final update index.json ({len(idx_map)} judul)", token)
        save_state(st)
        print(f"--- Selesai! Total {len(idx_map)} judul di api/index.json ---")

if __name__ == "__main__":
    p_start = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    run_batch(start_page=p_start)
