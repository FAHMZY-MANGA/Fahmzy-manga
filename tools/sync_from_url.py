import sys, os, re, json, base64, subprocess, urllib.parse

REPO = "storefahmzy7-os/fahmzy-manga-api"
BRANCH = "main"
API_BASE = "https://api.shinigami.io/v1"
SITE_URL = "https://s1.shinigami.mx"

def get_gh_token():
    # Ambil token dari env atau tools/fahmzy_manga_sync.py atau git credential
    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
    if tok:
        return tok.strip()
    if os.path.isfile("tools/fahmzy_manga_sync.py"):
        txt = open("tools/fahmzy_manga_sync.py", encoding="utf-8", errors="ignore").read()
        m = re.search(r'(ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)', txt)
        if m:
            return m.group(1)
    for fn in os.listdir("."):
        if fn.endswith((".py", ".sh", ".env", ".json")):
            txt = open(fn, encoding="utf-8", errors="ignore").read()
            m = re.search(r'(ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)', txt)
            if m:
                return m.group(1)
    return ""

def fetch_json(url):
    cmd = [
        "curl", "-sL", "--compressed", "--max-time", "20",
        "-H", "User-Agent: Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36",
        "-H", "Accept: application/json, text/plain, */*",
        "-H", f"Origin: {SITE_URL}",
        "-H", f"Referer: {SITE_URL}/",
        url
    ]
    res = subprocess.run(cmd, capture_output=True)
    txt = res.stdout.decode("utf-8", "ignore").strip()
    if res.returncode == 0 and (txt.startswith("{") or txt.startswith("[")):
        return json.loads(txt)
    return None

def gh_api(method, path, token, payload=None):
    url = f"https://api.github.com{path}"
    cmd = [
        "curl", "-sL", "-X", method,
        "-H", "Accept: application/vnd.github+json",
        "-H", f"Authorization: Bearer {token}",
        "-H", "X-GitHub-Api-Version: 2022-11-28",
        url
    ]
    if payload is not None:
        cmd += ["-H", "Content-Type: application/json", "-d", json.dumps(payload)]
    res = subprocess.run(cmd, capture_output=True)
    txt = res.stdout.decode("utf-8", "ignore").strip()
    return json.loads(txt) if txt.startswith("{") else {}

def gh_put_json(repo_path, obj, msg, token):
    import time
    enc = "/".join(urllib.parse.quote(p, safe="") for p in repo_path.split("/"))
    api_path = f"/repos/{REPO}/contents/{enc}"
    raw_bytes = json.dumps(obj, ensure_ascii=False, indent=2).encode("utf-8")
    b64 = base64.b64encode(raw_bytes).decode("ascii")
    res = {}
    for attempt in range(3):
        existing = gh_api("GET", f"{api_path}?ref={BRANCH}&_t={int(time.time()*1000)}", token)
        sha = existing.get("sha")
        body = {"message": msg, "content": b64, "branch": BRANCH}
        if sha:
            body["sha"] = sha
        res = gh_api("PUT", api_path, token, body)
        if res.get("content"):
            return res
        time.sleep(0.6)
    return res

def filter_pages(pages):
    # Buang file banner berdasarkan nama, lalu buang banner awal (index 0) & banner akhir (index -1)
    cleaned = []
    for fn in pages:
        name = str(fn).strip()
        if not name:
            continue
        low = name.lower()
        if any(k in low for k in ("banner", "iklan", "promo", "discord", "credit", "wm", "donasi", "sponsor")):
            continue
        cleaned.append(name)
    if len(cleaned) > 3:
        cleaned = cleaned[1:-1]
    elif len(cleaned) == 3:
        cleaned = cleaned[1:]
    return cleaned


def fetch_all_chapters(manga_id):
    all_ch = []
    seen = set()
    page = 1
    while True:
        res = fetch_json(f"{API_BASE}/chapter/{manga_id}/list?page={page}&page_size=50&sort_by=chapter_number&sort_order=asc")
        items = (res or {}).get("data") or []
        if isinstance(items, dict):
            items = items.get("chapters") or items.get("items") or []
        if not items:
            break
        added = 0
        for it in items:
            cid = str(it.get("chapter_id") or it.get("id") or "")
            if cid and cid not in seen:
                seen.add(cid)
                all_ch.append(it)
                added += 1
        if added == 0:
            break
        page += 1
    return all_ch

def sync_series(series_url, max_chapters=50):
    m = re.search(r'([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', series_url, re.I)
    if not m:
        print("ERROR: manga_id tidak ditemukan di URL:", series_url)
        return
    manga_id = m.group(1)
    print("Mengambil detail series:", manga_id)

    detail = fetch_json(f"{API_BASE}/manga/detail/{manga_id}")
    if not detail or not detail.get("data"):
        print("ERROR: Gagal mengambil detail series dari Shinigami")
        return
    d = detail["data"]
    title = str(d.get("title") or "").strip()
    folder = re.sub(r'[\\/:*?"<>|]+', '', title).strip()
    cover = d.get("cover_image_url") or d.get("cover_portrait_url") or ""
    rating = str(d.get("user_rate") or d.get("rating") or "8.5")
    synopsis = str(d.get("description") or "").strip()
    country = str(d.get("country_id") or "KR").upper()

    print(f"Judul: {title} | Cover: {cover[:60]}...")

    ch_items = fetch_all_chapters(manga_id)

    chapters_out = []
    for idx, c in enumerate(ch_items, 1):
        cid = str(c.get("chapter_id") or c.get("id") or "")
        cnum = c.get("chapter_number") or idx
        cdet = fetch_json(f"{API_BASE}/chapter/detail/{cid}") or {}
        cdata = cdet.get("data") or {}
        ch_obj = cdata.get("chapter") if isinstance(cdata.get("chapter"), dict) else cdata
        base_url = str(cdata.get("base_url") or ch_obj.get("base_url") or "https://delivery.shngm.id").rstrip("/")
        cdn_path = str(ch_obj.get("path") or "").strip("/")
        raw_pages = ch_obj.get("data") or []
        pages = filter_pages(raw_pages)

        chapters_out.append({
            "chapter_id": cid,
            "chapter_number": cnum,
            "label": f"Chapter {cnum}",
            "base_url": base_url,
            "path": cdn_path,
            "pages": pages,
            "total_pages": len(pages)
        })
        print(f"  -> Chapter {cnum}: {len(raw_pages)} halaman -> {len(pages)} halaman bersih (tanpa banner awal/akhir)")

    info_obj = {
        "manga_id": manga_id,
        "title": title,
        "folder": folder,
        "cover": cover,
        "country_id": country,
        "rating": rating,
        "description": synopsis,
        "total_chapters": len(chapters_out),
        "chapters": chapters_out
    }

    token = get_gh_token()
    if not token:
        print("WARN: GitHub token tidak ditemukan, menyimpan lokal ke web/local_series.json")
        with open("web/local_series.json", "w", encoding="utf-8") as f:
            json.dump(info_obj, f, ensure_ascii=False, indent=2)
        return

    # 1. Simpan api/komik/<folder>/kode/info.json ke GitHub
    r1 = gh_put_json(f"api/komik/{folder}/kode/info.json", info_obj, f"Sync {title} (clean no-banner)", token)
    print("GitHub info.json:", "OK" if r1.get("content") else r1.get("message"))

    # 2. Update api/index.json agar langsung muncul di katalog depan
    idx_data = fetch_json(f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/api/index.json") or {}
    series_list = idx_data if isinstance(idx_data, list) else (idx_data.get("series") or [])
    entry = {
        "manga_id": manga_id,
        "title": title,
        "folder": folder,
        "cover": cover,
        "country_id": country,
        "rating": rating,
        "description": synopsis,
        "total_chapters": len(chapters_out)
    }
    updated = False
    for i, item in enumerate(series_list):
        if str(item.get("manga_id") or "") == manga_id or str(item.get("title") or "").lower() == title.lower():
            series_list[i] = entry
            updated = True
            break
    if not updated:
        series_list.insert(0, entry)

    if isinstance(idx_data, dict):
        idx_data["series"] = series_list
    else:
        idx_data = {"series": series_list}

    r2 = gh_put_json("api/index.json", idx_data, f"Update index.json: {title}", token)
    print("GitHub index.json:", "OK" if r2.get("content") else r2.get("message"))

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "https://s1.shinigami.mx/series/6db525c6-ef1e-4292-b169-dc4b6ade7484"
    sync_series(target)
