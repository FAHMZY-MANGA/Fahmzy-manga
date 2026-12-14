import base64
import json
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API_BASE = "https://api.shinigami.io/v1"
OWNER = "storefahmzy7-os"
REPO = "fahmzy-manga-api"
BRANCH = "main"
PAGES_TO_SCAN = 3      # Cek 3 halaman terbaru/populer (~60-75 judul) tiap siklus
MAX_PUSH_PER_RUN = 15  # Maksimal judul baru di-push per siklus agar aman rate-limit GitHub
INTERVAL_SEC = 1800    # Ulangi otomatis tiap 30 menit selama server hidup


def _get_token():
    tok = os.environ.get("GITHUB_TOKEN", "").strip()
    if tok:
        return tok
    for p in [
        Path(".env"),
        Path(__file__).resolve().parent / ".env",
        Path.home() / ".env",
        Path("/storage/emulated/0/Download/FAHMZY_MANGA_WEB/.env"),
    ]:
        if p.exists():
            for line in p.read_text(encoding="utf-8", errors="ignore").splitlines():
                if "=" in line and not line.strip().startswith("#"):
                    k, v = line.split("=", 1)
                    if k.strip() in {"GITHUB_TOKEN", "GH_TOKEN", "TOKEN"} and v.strip():
                        return v.strip().strip('"').strip("'")
    return ""


SHNGM_HDR = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 15; POCO M7 Pro) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
    "Referer": "https://s1.shinigami.mx/",
    "Origin": "https://s1.shinigami.mx",
    "Accept": "application/json, text/plain, */*",
}


def _http_json(url, headers, method="GET", payload=None, timeout=25):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def _http_bytes(url, headers, timeout=25):
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def _clean_folder(name):
    s = re.sub(r'[\\/:*?"<>|]+', "", str(name or "")).strip()
    return re.sub(r"\s+", " ", s)


def _detect_ext(url, raw):
    m = re.search(r"\.(png|webp|jpe?g)(\?|$)", str(url or ""), re.I)
    if m:
        e = m.group(1).lower()
        return "jpg" if e == "jpeg" else e
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "webp"
    return "jpg"


def _fetch_chapters(mid):
    url = f"{API_BASE}/chapter/{urllib.parse.quote(str(mid))}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=asc"
    res = _http_json(url, SHNGM_HDR)
    raw = res.get("data")
    rows = raw.get("list") if isinstance(raw, dict) else (raw or [])
    out = []
    for idx, c in enumerate(rows):
        if not isinstance(c, dict):
            continue
        cid = str(c.get("chapter_id") or c.get("id") or "").strip()
        if not cid:
            continue
        num = c.get("chapter_number")
        if num is None:
            num = idx + 1
        slug = str(num).replace(".", "_")
        out.append({
            "chapter_id": cid,
            "chapter_number": num,
            "label": c.get("chapter_title") or f"Chapter {num}",
            "folder": f"cp{slug}",
            "total_pages": int(c.get("total_pages") or 0),
        })
    return out


def sync_once():
    token = _get_token()
    if not token:
        print("[AUTO-GH] Skip: GITHUB_TOKEN belum ada di .env")
        return

    gh_hdr = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "FAHMZY-AUTO-SYNC",
    }

    try:
        ref = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/git/ref/heads/{BRANCH}", gh_hdr)
        head_sha = ref["object"]["sha"]
        commit = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/git/commits/{head_sha}", gh_hdr)
        base_tree = commit["tree"]["sha"]
        tree_res = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/git/trees/{base_tree}?recursive=1", gh_hdr)
    except Exception as e:
        print(f"[AUTO-GH] Gagal baca tree GitHub: {e}")
        return

    existing_folders = set()
    for node in tree_res.get("tree", []):
        p = str(node.get("path") or "")
        if p.startswith("api/komik/") and p.endswith("/kode/info.json"):
            parts = p.split("/")
            if len(parts) == 5:
                existing_folders.add(parts[2].strip().lower())

    # Ambil daftar komik terbaru dari Shinigami API
    candidates = []
    seen_mid = set()
    for page in range(1, PAGES_TO_SCAN + 1):
        try:
            url = f"{API_BASE}/manga/list?page={page}&page_size=24&sort_by=latest&sort_order=desc"
            res = _http_json(url, SHNGM_HDR)
            raw = res.get("data")
            rows = raw.get("list") if isinstance(raw, dict) else (raw or [])
            for item in rows:
                if not isinstance(item, dict):
                    continue
                mid = str(item.get("manga_id") or item.get("id") or "").strip()
                title = str(item.get("title") or "").strip()
                fld = _clean_folder(title)
                if not mid or not fld or mid in seen_mid:
                    continue
                seen_mid.add(mid)
                if fld.lower() not in existing_folders:
                    candidates.append((mid, title, fld, item))
        except Exception as e:
            print(f"[AUTO-GH] Gagal fetch list page {page}: {e}")

    if not candidates:
        print("[AUTO-GH] Semua komik terbaru sudah ada di GitHub.")
        return

    candidates = candidates[:MAX_PUSH_PER_RUN]
    print(f"[AUTO-GH] Menemukan {len(candidates)} komik baru, mulai siapkan Label/cover + kode/info.json...")

    blobs_to_add = []
    index_additions = []

    for mid, title, fld, item in candidates:
        try:
            det_res = _http_json(f"{API_BASE}/manga/detail/{urllib.parse.quote(mid)}", SHNGM_HDR)
            det = det_res.get("data") if isinstance(det_res, dict) else {}
            if not isinstance(det, dict):
                det = item

            chapters = _fetch_chapters(mid)
            if not chapters:
                continue

            cov_url = str(
                det.get("cover_image_url")
                or det.get("cover_portrait_url")
                or det.get("cover")
                or item.get("cover_image_url")
                or ""
            ).strip()
            if not cov_url:
                continue

            cov_bytes = _http_bytes(cov_url, SHNGM_HDR)
            if not cov_bytes:
                continue

            ext = _detect_ext(cov_url, cov_bytes)
            cov_path = f"api/komik/{fld}/Label/cover.{ext}"
            info_path = f"api/komik/{fld}/kode/info.json"

            genres = []
            tax = det.get("taxonomy") or {}
            if isinstance(tax, dict) and isinstance(tax.get("Genre"), list):
                genres = [str(g.get("name") or g.get("slug") or "") for g in tax["Genre"] if g]
            elif isinstance(det.get("genres"), list):
                genres = [str(g.get("name") if isinstance(g, dict) else g) for g in det["genres"] if g]

            info_obj = {
                "manga_id": mid,
                "title": title,
                "folder": fld,
                "cover": cov_path,
                "country_id": str(det.get("country_id") or "KR"),
                "genres": [g for g in genres if g],
                "rating": str(det.get("user_rate") or det.get("rating") or "8.6"),
                "description": re.sub(r"\s+", " ", str(det.get("description") or det.get("synopsis") or "")).strip(),
                "total_chapters": len(chapters),
                "chapters": chapters,
            }

            for rel_p, raw_b in [
                (cov_path, cov_bytes),
                (info_path, json.dumps(info_obj, indent=2, ensure_ascii=False).encode("utf-8")),
            ]:
                b_res = _http_json(
                    f"https://api.github.com/repos/{OWNER}/{REPO}/git/blobs",
                    gh_hdr,
                    method="POST",
                    payload={"content": base64.b64encode(raw_b).decode("ascii"), "encoding": "base64"},
                )
                blobs_to_add.append({
                    "path": rel_p,
                    "mode": "100644",
                    "type": "blob",
                    "sha": b_res["sha"],
                })

            index_additions.append({
                "manga_id": mid,
                "title": title,
                "folder": fld,
                "cover": cov_path,
                "country_id": info_obj["country_id"],
                "rating": info_obj["rating"],
                "total_chapters": len(chapters),
            })
            print(f"   + Siap push: {fld} ({len(chapters)} ch)")
        except Exception as e:
            print(f"   ! Skip {fld}: {e}")

    if not blobs_to_add:
        return

    # Update api/index.json jika ada
    try:
        idx_file = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/contents/api/index.json?ref={BRANCH}", gh_hdr)
        idx_data = json.loads(base64.b64decode(idx_file["content"]).decode("utf-8"))
        k_list = idx_data.get("komik") if isinstance(idx_data.get("komik"), list) else []
        by_fld = {str(x.get("folder") or x.get("title") or "").lower(): x for x in k_list}
        for add in index_additions:
            by_fld[add["folder"].lower()] = add
        merged = list(by_fld.values())
        idx_data["komik"] = merged
        idx_data["total_komik"] = len(merged)
        idx_bytes = json.dumps(idx_data, indent=2, ensure_ascii=False).encode("utf-8")
        b_idx = _http_json(
            f"https://api.github.com/repos/{OWNER}/{REPO}/git/blobs",
            gh_hdr,
            method="POST",
            payload={"content": base64.b64encode(idx_bytes).decode("ascii"), "encoding": "base64"},
        )
        blobs_to_add.append({
            "path": "api/index.json",
            "mode": "100644",
            "type": "blob",
            "sha": b_idx["sha"],
        })
    except Exception as e:
        print(f"[AUTO-GH] Warn update index.json: {e}")

    try:
        ref2 = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/git/ref/heads/{BRANCH}", gh_hdr)
        latest_head = ref2["object"]["sha"]
        c2 = _http_json(f"https://api.github.com/repos/{OWNER}/{REPO}/git/commits/{latest_head}", gh_hdr)
        latest_tree = c2["tree"]["sha"]

        new_tree = _http_json(
            f"https://api.github.com/repos/{OWNER}/{REPO}/git/trees",
            gh_hdr,
            method="POST",
            payload={"base_tree": latest_tree, "tree": blobs_to_add},
        )
        new_commit = _http_json(
            f"https://api.github.com/repos/{OWNER}/{REPO}/git/commits",
            gh_hdr,
            method="POST",
            payload={
                "message": f"Auto-sync {len(index_additions)} komik baru (Label/cover + kode/info.json)",
                "tree": new_tree["sha"],
                "parents": [latest_head],
            },
        )
        _http_json(
            f"https://api.github.com/repos/{OWNER}/{REPO}/git/refs/heads/{BRANCH}",
            gh_hdr,
            method="PATCH",
            payload={"sha": new_commit["sha"], "force": True},
        )
        print(f"[AUTO-GH] SUKSES push {len(index_additions)} komik baru ke {OWNER}/{REPO}!")
    except Exception as e:
        print(f"[AUTO-GH] Gagal commit ke GitHub: {e}")


def start_background_sync():
    def _worker():
        time.sleep(3)
        while True:
            try:
                sync_once()
            except Exception as err:
                print(f"[AUTO-GH] Loop error: {err}")
            time.sleep(INTERVAL_SEC)

    t = threading.Thread(target=_worker, name="fahmzy-auto-gh", daemon=True)
    t.start()
