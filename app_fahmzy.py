
FAHMZY_BORDER_API_URL = "https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/border/borders.json"
# === SHINIGAMI LIVE API BRIDGE (CURL TLS + FULL CATALOG) ===
import json as _json
import subprocess as _subp
import urllib.parse as _uparse

SHNGM_API = "https://api.shinigami.io/v1"

def _shngm_get(url):
    cmd = [
        "curl", "-sL", "--compressed", "--max-time", "15",
        "-H", "User-Agent: Mozilla/5.0 (Linux; Android 14; POCO M7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
        "-H", "Accept: application/json, image/webp, image/apng, */*",
        "-H", "Origin: https://s1.shinigami.mx",
        "-H", "Referer: https://s1.shinigami.mx/",
        url
    ]
    res = _subp.run(cmd, capture_output=True)
    if res.returncode != 0 or not res.stdout:
        raise RuntimeError(f"curl gagal: {res.stderr.decode('utf-8', 'ignore')}")
    ctype = "image/jpeg" if "/shngm-img/" in url or any(url.lower().endswith(ext) for ext in (".jpg",".jpeg",".png",".webp")) else "application/json; charset=utf-8"
    return res.stdout, ctype

def _map_shngm_manga(item, forced_type=""):
    mid = str(item.get("manga_id") or item.get("id") or "")
    tax = item.get("taxonomy") if isinstance(item.get("taxonomy"), dict) else {}
    fmt_list = tax.get("Format") or tax.get("Type") or []
    fmt = (fmt_list[0].get("name", "") if fmt_list and isinstance(fmt_list[0], dict) else "")
    raw_cid = str(item.get("country_id") or "").upper()
    if forced_type in ("manhwa", "manhua", "manga"):
        t_final = forced_type
    elif "manhua" in fmt.lower() or raw_cid in ("CN", "ZH", "TW", "HK"):
        t_final = "manhua"
    elif "manga" in fmt.lower() or raw_cid in ("JP", "JA"):
        t_final = "manga"
    else:
        t_final = "manhwa"
    cid = "CN" if t_final == "manhua" else ("JP" if t_final == "manga" else "KR")
    cov = item.get("cover_image_url") or item.get("cover_portrait_url") or ""
    if cov.startswith("http"):
        cov_proxied = "/shngm-img/" + _uparse.quote(cov, safe="")
    else:
        cov_proxied = cov
    latest_ch = item.get("latest_chapter_number") or 1
    return {
        "manga_id": mid,
        "id": mid,
        "folder": mid,
        "title": item.get("title") or "Untitled",
        "cover": cov_proxied,
        "rating": str(item.get("user_rate") or item.get("rating") or "8.6"),
        "total_chapters": latest_ch,
        "latest_chapter": latest_ch,
        "country_id": cid,
        "type": t_final,
        "is_project": bool(item.get("is_recommended") or item.get("project") or float(item.get("user_rate") or 0) >= 8.7),
        "synopsis": item.get("description") or item.get("synopsis") or "",
        "status": "Ongoing" if str(item.get("status", "1")) == "1" else "Completed",
    }



# _GH_PURE_SYNC_INSTALLED_
_GH_PURE_CACHE = {"ts": 0, "payload": None}

def _gh_api_headers():
    import os
    h = {"User-Agent": "FAHMZY-MANGA/1.0", "Accept": "application/vnd.github+json"}
    tok = os.environ.get("GITHUB_TOKEN", "").strip()
    if tok:
        h["Authorization"] = f"Bearer {tok}"
    return h



def _clean_series_title(raw_val, fallback_folder=""):
    import re as _r
    s = str(raw_val or "").strip()
    if not s:
        return str(fallback_folder or "").strip()
    # Potong jika teks judul tersambung dengan blok info/sinopsis panjang
    s = _r.split(r"(Manhua|Manhwa|Manga)\s*[·•/]", s, maxsplit=1)[0].strip()
    if len(s) > 120 and ("Di dunia " in s or "Chapter " in s or "#" in s):
        s = _r.split(r"(Di dunia\s+|Chapter\s+\d+|#\d+)", s, maxsplit=1)[0].strip()
    return s or str(fallback_folder or "").strip()

def _sync_chapters_from_gh_tree(tree_paths, title_dir, existing_chapters=None):
    import re as _r
    prefix = f"api/komik/{title_dir}/Chapter/"
    cp_map = {}
    alt_prefix = f"api/komik/{title_dir}/"
    for pth in (tree_paths or []):
        if pth.startswith(prefix):
            rest = pth[len(prefix):]
            parts = rest.split("/")
            if len(parts) >= 2:
                m = _r.match(r"^cp(\d+)$", parts[0], _r.I)
                if m:
                    num = int(m.group(1))
                    cp_map.setdefault(num, []).append(f"api/komik/{title_dir}/Chapter/{parts[0]}/{parts[-1]}")
        elif pth.startswith(alt_prefix):
            rest2 = pth[len(alt_prefix):]
            parts2 = rest2.split("/")
            if len(parts2) >= 2:
                m2 = _r.match(r"^cp(\d+)$", parts2[0], _r.I)
                if m2:
                    num2 = int(m2.group(1))
                    cp_map.setdefault(num2, []).append(f"api/komik/{title_dir}/{parts2[0]}/{parts2[-1]}")

    if not cp_map:
        return existing_chapters or []

    ex_by_num = {}
    for ch in (existing_chapters or []):
        if isinstance(ch, dict):
            try:
                n = int(ch.get("chapter_number") or 0)
                if n > 0:
                    ex_by_num[n] = ch
            except Exception:
                pass

    out = []
    for num in sorted(cp_map.keys()):
        prev = ex_by_num.get(num, {})
        imgs = sorted(cp_map[num])
        out.append({
            "chapter_id": str(prev.get("chapter_id") or f"cp-{num}"),
            "chapter_number": num,
            "label": str(prev.get("label") or f"Chapter {num}"),
            "folder": f"cp{num}",
            "total_pages": len(imgs) if imgs else int(prev.get("total_pages") or 0),
        })
    return out



def _normalize_typo_folder(fld):
    s = str(fld or "").strip()
    if s.lower() == "demonic emperror":
        return "Demonic Emperor"
    return s

def _sanitize_gh_folder_name(name):
    import re as _r
    s = str(name or "").strip()
    if not s:
        return s
    # Potong bagian metadata/sinopsis/chapter yang menempel pada nama folder
    s = _r.split(r"(Manhua|Manhwa|Manga)\s*[·•/]", s, maxsplit=1)[0].strip()
    if len(s) > 100:
        s = _r.split(r"(Di dunia\s+|Chapter\s+\d+|#\d+|\d+\.\d+)", s, maxsplit=1)[0].strip()
    return s or str(name or "").strip()

def _build_pure_github_index():
    import os, re as _re, time as _t, urllib.request as _ur, urllib.parse as _up, json as _js
    now = _t.time()
    if _GH_PURE_CACHE["payload"] is not None and now - _GH_PURE_CACHE["ts"] < 10:
        return _GH_PURE_CACHE["payload"]

    tok = os.environ.get("GITHUB_TOKEN", "").strip()
    if not tok and os.path.isfile(".env"):
        for ln in open(".env", encoding="utf-8", errors="ignore"):
            if ln.startswith("GITHUB_TOKEN="):
                tok = ln.split("=", 1)[1].strip().strip(chr(34) + chr(39))
                break

    hdr = {"User-Agent": "FAHMZY-MANGA/1.0", "Accept": "application/vnd.github+json"}
    if tok:
        hdr["Authorization"] = f"Bearer {tok}"

    tree_url = "https://api.github.com/repos/storefahmzy7-os/fahmzy-manga-api/git/trees/main?recursive=1"
    req_t = _ur.Request(tree_url, headers=hdr)
    with _ur.urlopen(req_t, timeout=15) as r:
        tdata = _js.loads(r.read().decode("utf-8"))

    ignore_names = {"komik serupa", "border", "img", "assets"}
    valid_dirs = []
    seen_dir = set()
    dir_files = {}
    for it in tdata.get("tree", []):
        pth = it.get("path", "")
        if not pth.startswith("api/komik/"):
            continue
        parts = pth.split("/")
        if len(parts) >= 3:
            fld = _normalize_typo_folder(_sanitize_gh_folder_name(parts[2]))
            if fld.strip().lower() in ignore_names:
                continue
            if fld not in seen_dir:
                seen_dir.add(fld)
                valid_dirs.append(fld)
            dir_files.setdefault(fld, []).append("/".join(parts[3:]))

    try:
        cnt_url = "https://api.github.com/repos/storefahmzy7-os/fahmzy-manga-api/contents/api/komik?ref=main"
        req_c = _ur.Request(cnt_url, headers=hdr)
        with _ur.urlopen(req_c, timeout=15) as rc:
            cdata = _js.loads(rc.read().decode("utf-8"))
        if isinstance(cdata, list):
            for entry in cdata:
                if isinstance(entry, dict) and entry.get("type") == "dir":
                    cfld = _normalize_typo_folder(_sanitize_gh_folder_name(entry.get("name") or "")).strip()
                    if cfld and cfld.lower() not in ignore_names and cfld not in seen_dir:
                        seen_dir.add(cfld)
                        valid_dirs.append(cfld)
    except Exception:
        pass
    valid_set = set(valid_dirs)

    def _chapters_from_rel_files(fld_name, rel_list):
        cp_imgs = {}
        cp_kode = set()
        for rel_f in (rel_list or []):
            m_img = _re.match(r"^(?:chapter/)?cp(\d+)/([^/]+)$", rel_f, _re.I)
            if m_img:
                n = int(m_img.group(1))
                cp_imgs.setdefault(n, []).append(f"api/komik/{fld_name}/{rel_f}")
            m_kd = _re.match(r"^kode/cp(\d+)\.json$", rel_f, _re.I)
            if m_kd:
                cp_kode.add(int(m_kd.group(1)))
        nums = sorted(set(cp_imgs.keys()) | cp_kode)
        out_chs = []
        for n in nums:
            imgs = sorted(cp_imgs.get(n, []))
            out_chs.append({
                "id": f"cp{n}",
                "folder_chapter": f"cp{n}",
                "chapter_number": n,
                "label": f"Chapter {n}",
                "title": f"Chapter {n}",
                "pages": imgs,
            })
        return out_chs

    idx_url = "https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/index.json"
    req_i = _ur.Request(idx_url, headers={"User-Agent": "FAHMZY-MANGA/1.0"})
    with _ur.urlopen(req_i, timeout=15) as r:
        raw_idx = _js.loads(r.read().decode("utf-8"))

    base_wrapper = raw_idx if isinstance(raw_idx, dict) else None
    arr = (raw_idx.get("series") or raw_idx.get("komik") or raw_idx.get("items") or raw_idx.get("data") or []) if isinstance(raw_idx, dict) else (raw_idx if isinstance(raw_idx, list) else [])

    idx_map = {}
    for it in arr:
        if not isinstance(it, dict):
            continue
        raw_fld = it.get("folder") or it.get("title") or ""
        fld = _normalize_typo_folder(_sanitize_gh_folder_name(raw_fld)).strip()
        if fld in valid_set and fld not in idx_map:
            idx_map[fld] = it

    final_list = []
    seen = set()

    def _enrich_item(fld_name, base_it, info_d=None):
        item = dict(base_it or {})
        if isinstance(info_d, dict) and info_d:
            for k, v in info_d.items():
                if v not in (None, "", []):
                    item.setdefault(k, v)
            if info_d.get("manga_id"):
                item["manga_id"] = info_d["manga_id"]
            if info_d.get("description") and not item.get("synopsis"):
                item["synopsis"] = info_d["description"]
        item["folder"] = fld_name
        item["title"] = _clean_series_title(item.get("title"), fld_name)
        files = dir_files.get(fld_name, [])
        cov_cand = next((f for f in files if f.lower().startswith("label/cover.")), None) or next((f for f in files if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")) and "chapter" not in f.lower()), None)
        if cov_cand:
            item["cover"] = f"api/komik/{fld_name}/{cov_cand}"
        elif not item.get("cover"):
            item["cover"] = f"api/komik/{fld_name}/Label/cover.jpg"
        chs = _chapters_from_rel_files(fld_name, files)
        if chs:
            item["chapters"] = chs
            item["total_chapters"] = len(chs)
        else:
            item.setdefault("chapters", [])
            cp_files = [f for f in files if _re.match(r"^kode/cp\d+\.json$", f, _re.I)]
            if cp_files and not item.get("total_chapters"):
                item["total_chapters"] = len(cp_files)
        return item

    for fld, it in idx_map.items():
        seen.add(fld)
        final_list.append(_enrich_item(fld, it))

    for fld in valid_dirs:
        if fld in seen:
            continue
        seen.add(fld)
        info_obj = {}
        try:
            q_fld = _up.quote(fld)
            info_url = f"https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/komik/{q_fld}/kode/info.json"
            with _ur.urlopen(_ur.Request(info_url, headers={"User-Agent": "FAHMZY-MANGA/1.0"}), timeout=10) as r:
                info_obj = _js.loads(r.read().decode("utf-8"))
        except Exception:
            info_obj = {}
        final_list.append(_enrich_item(fld, {}, info_obj))

    seen_mids = set()
    for _it in final_list:
        _fld = str(_it.get("folder") or "").strip()
        _mid = str(_it.get("manga_id") or "").strip()
        if not _mid or _mid in seen_mids:
            _it["manga_id"] = _fld
        else:
            seen_mids.add(_mid)

    if isinstance(base_wrapper, dict):
        out_obj = dict(base_wrapper)
        for k in ("series", "komik", "items", "data"):
            if k in out_obj and isinstance(out_obj[k], list):
                out_obj[k] = final_list
                break
        else:
            out_obj["series"] = final_list
    else:
        out_obj = final_list
    payload = _js.dumps(out_obj, ensure_ascii=False).encode("utf-8")
    _GH_PURE_CACHE["ts"] = now
    _GH_PURE_CACHE["payload"] = payload
    return payload
# === FAHMZY GH PURE CACHE FAST SYNC ===
def fz_invalidate_gh_cache():
    try:
        if "_GH_PURE_CACHE" in globals() and isinstance(globals()["_GH_PURE_CACHE"], dict):
            globals()["_GH_PURE_CACHE"]["ts"] = 0
            globals()["_GH_PURE_CACHE"]["payload"] = None
    except Exception:
        pass

def handle_shinigami_proxy(raw_path):
    parsed_u = _uparse.urlsplit(raw_path)
    clean = _uparse.unquote(parsed_u.path)
    qs = dict(_uparse.parse_qsl(parsed_u.query))

    if clean.startswith("/shngm-img/"):
        target_url = _uparse.unquote(clean[len("/shngm-img/"):])
        if not target_url.startswith("http"):
            target_url = "https://" + target_url.lstrip("/")
        data, _ = _shngm_get(target_url)
        ctype = "image/webp" if ".webp" in target_url.lower() else ("image/png" if ".png" in target_url.lower() else "image/jpeg")
        return data, ctype

    if clean.endswith("/index.json"):
        q_search = qs.get("q", "").strip()
        if q_search:
            raw, _ = _shngm_get(f"{SHNGM_API}/manga/list?page=1&page_size=40&q={_uparse.quote(q_search)}")
            rows = (_json.loads(raw.decode("utf-8", "ignore")).get("data") or [])
            mapped = [_map_shngm_manga(x) for x in rows]
            return _json.dumps({"komik": mapped, "series": mapped}, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8"

        # Tarik katalog lengkap dari Shinigami: Latest + Manhwa + Manhua + Manga
        seen = {}
        endpoints = [
            (f"{SHNGM_API}/manga/list?page=1&page_size=48&sort=latest&sort_order=desc", ""),
            (f"{SHNGM_API}/manga/list?page=1&page_size=36&type=manhwa&sort=latest&sort_order=desc", "manhwa"),
            (f"{SHNGM_API}/manga/list?page=1&page_size=36&type=manhua&sort=latest&sort_order=desc", "manhua"),
            (f"{SHNGM_API}/manga/list?page=1&page_size=36&type=manga&sort=latest&sort_order=desc", "manga"),
        ]
        for ep, ftype in endpoints:
            try:
                raw, _ = _shngm_get(ep)
                rows = (_json.loads(raw.decode("utf-8", "ignore")).get("data") or [])
                for r in rows:
                    m = _map_shngm_manga(r, ftype)
                    if m["manga_id"] and m["manga_id"] not in seen:
                        seen[m["manga_id"]] = m
            except Exception:
                continue
        if not seen:
            raise RuntimeError("Katalog Shinigami kosong")
        all_items = list(seen.values())
        return _json.dumps({"komik": all_items, "series": all_items}, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8"

    parts = [p for p in clean.replace("/repo-api/", "").strip("/").split("/") if p]
    if parts:
        mid = parts[0]
        raw_d, _ = _shngm_get(f"{SHNGM_API}/manga/detail/{_uparse.quote(mid)}")
        det = (_json.loads(raw_d.decode("utf-8", "ignore")).get("data") or {})
        raw_c, _ = _shngm_get(f"{SHNGM_API}/chapter/{_uparse.quote(mid)}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=desc")
        ch_rows = (_json.loads(raw_c.decode("utf-8", "ignore")).get("data") or [])
        chapters = []
        for c in ch_rows:
            cid = str(c.get("chapter_id") or "")
            cnum = c.get("chapter_number") or 0
            chapters.append({
                "id": cid,
                "chapter_id": cid,
                "name": f"Chapter {cnum}",
                "title": c.get("chapter_title") or f"Chapter {cnum}",
                "number": cnum,
                "created_at": c.get("release_date") or "",
            })
        info = _map_shngm_manga(det)
        info["chapters"] = chapters
        if len(parts) >= 2 and parts[1].startswith("cp"):
            target_ch = next((x for x in chapters if str(x["id"]) == parts[1][2:] or f"cp{x['number']}" == parts[1]), chapters[0] if chapters else None)
            if target_ch:
                raw_p, _ = _shngm_get(f"{SHNGM_API}/chapter/detail/{_uparse.quote(str(target_ch['id']))}")
                pdata = (_json.loads(raw_p.decode("utf-8", "ignore")).get("data") or {})
                ch_obj = pdata.get("chapter") or {}
                base_cdn = (pdata.get("base_url") or "https://delivery.shngm.id").rstrip("/")
                path_cdn = (ch_obj.get("path") or "").strip("/")
                imgs = [f"/shngm-img/{_uparse.quote(base_cdn + '/' + path_cdn + '/' + fn, safe='')}" for fn in (ch_obj.get("data") or [])]
                return _json.dumps({"pages": imgs, "images": imgs}).encode("utf-8"), "application/json; charset=utf-8"
        return _json.dumps(info, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8"

    return b"{}", "application/json"




import os, json, time, random, smtplib, urllib.parse
from email.message import EmailMessage
from pathlib import Path as _Path

_env_f = _Path(__file__).resolve().parent / ".env"

# ==== FAHMZY SQLite Auth + OTP Database ====
import sqlite3, hashlib, hmac, secrets

DB_USER_PATH = str(_Path(__file__).resolve().parent / "fahmzy_users.db")
OTP_STORE = {}

def _db():
    conn = sqlite3.connect(DB_USER_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            pw_hash TEXT NOT NULL,
            display_name TEXT NOT NULL,
            avatar TEXT DEFAULT '',
            genres TEXT DEFAULT '[]',
            aura INTEGER DEFAULT 0,
            onboarding_done INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL
        )
    ''')
    conn.commit()
    return conn

def _hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salt.encode("utf-8"), 120000).hex()
    return f"{salt}${dk}"

def _check_pw(pw, stored):
    try:
        salt, _ = stored.split("$", 1)
        return hmac.compare_digest(_hash_pw(pw, salt), stored)
    except Exception:
        return False

def _user_dict(row):
    return {
        "id": row["id"],
        "username": row["username"],
        "email": row["email"],
        "name": row["display_name"],
        "avatar": row["avatar"] or "",
        "genres": json.loads(row["genres"] or "[]"),
        "aura": row["aura"] or 0,
        "onboarding_done": bool(row["onboarding_done"])
    }

if _env_f.exists():
    for _line in _env_f.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

import smtplib, random
from email.message import EmailMessage
#!/usr/bin/env python3
"""FAHMZY MANGA - server lokal. Data hanya dari repo GitHub milik sendiri (proxy /repo-api/*).

Berkas .env di BASE_DIR:
  GITHUB_TOKEN, GITHUB_REPO=storefahmzy7-os/fahmzy-manga-api, GITHUB_BRANCH=main
  GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BASE_URL, ALLOWED_EMAILS, SESSION_SECRET, PORT
Hanya pustaka standar Python.
"""
import os, re, ssl, json, time, hmac, hashlib, secrets, sqlite3, base64, threading, mimetypes
import urllib.parse, urllib.request, urllib.error
from collections import OrderedDict, defaultdict, deque
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

BASE_DIR = os.environ.get("FAHMZY_BASE_DIR", "/sdcard/Download/apkgacor/FAHMZY_MANGA_WEB")
WEB_DIR = '/storage/emulated/0/Download/FAHMZY_MANGA_WEB/web'
USERS_DB = os.path.join(BASE_DIR, "users.db")



def _fahmzy_proxy_repo(handler, raw_path):
    rel = urllib.parse.unquote(raw_path).lstrip("/")
    if rel.startswith("api/"):
        rel = rel[4:]
    if rel.startswith("komik/"):
        _rp = rel.split("/")
        if len(_rp) >= 2:
            _rp[1] = _normalize_typo_folder(_sanitize_gh_folder_name(_rp[1]))
            rel = "/".join(_rp)
    # Cek file lokal terlebih dahulu (kecuali index.json agar selalu murni dari GitHub)
    for cand in (() if rel.strip("/") == "index.json" else (os.path.join(BASE_DIR, "api", rel), os.path.join("api", rel))):
        if os.path.isfile(cand):
            ext = os.path.splitext(cand)[1].lower()
            ct = {".json": "application/json; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"}.get(ext, "application/octet-stream")
            data = open(cand, "rb").read()
            handler.send_response(200)
            handler.send_header("Content-Type", ct)
            handler.send_header("Content-Length", str(len(data)))
            handler.send_header("Cache-Control", "public, max-age=3600")
            handler.end_headers()
            handler.wfile.write(data)
            return True
    # Sinkronisasi murni GitHub api/komik untuk index.json (tanpa sumber luar)
    if rel.strip("/") == "index.json":
        try:
            data = _build_pure_github_index()
            handler.send_response(200)
            handler.send_header("Content-Type", "application/json; charset=utf-8")
            handler.send_header("Content-Length", str(len(data)))
            handler.send_header("Cache-Control", "no-cache")
            handler.end_headers()
            handler.wfile.write(data)
            return True
        except Exception:
            pass

    # Proxy langsung ke GitHub storefahmzy7-os/fahmzy-manga-api/main/api/<rel>
    quoted_rel = "/".join(urllib.parse.quote(seg) for seg in rel.split("/"))
    gh_url = f"https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/{quoted_rel}"
    try:
        req = urllib.request.Request(gh_url, headers={"User-Agent": "FAHMZY-MANGA/1.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = resp.read()
            ext = os.path.splitext(rel)[1].lower()
            ct = {".json": "application/json; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"}.get(ext, resp.headers.get("Content-Type", "application/octet-stream"))
            handler.send_response(200)
            handler.send_header("Content-Type", ct)
            handler.send_header("Content-Length", str(len(data)))
            handler.send_header("Cache-Control", "public, max-age=3600")
            handler.end_headers()
            handler.wfile.write(data)
            return True
    except Exception as e:
        err = json.dumps({"ok": False, "error": str(e), "url": gh_url}).encode("utf-8")
        handler.send_response(404)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(err)))
        handler.end_headers()
        try:
            handler.wfile.write(err)
        except (BrokenPipeError, ConnectionResetError):
            pass
        return True



# ==============================================================================
# FORUM KOMUNITAS FAHMZY MANGA (Pengumuman, Info Komik, Review, Tanya, Teori, Polling, Off-topic)
# ==============================================================================
def _init_forum_db():
    os.makedirs(os.path.dirname(USERS_DB) or ".", exist_ok=True)
    con = sqlite3.connect(USERS_DB)
    con.execute("""
        CREATE TABLE IF NOT EXISTS forum_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            comic_id TEXT DEFAULT '',
            comic_title TEXT DEFAULT '',
            comic_cover TEXT DEFAULT '',
            rating INTEGER DEFAULT 0,
            is_spoiler INTEGER DEFAULT 0,
            is_pinned INTEGER DEFAULT 0,
            images_json TEXT DEFAULT '[]',
            poll_json TEXT DEFAULT '',
            author_email TEXT DEFAULT '',
            author_name TEXT DEFAULT '',
            author_avatar TEXT DEFAULT '',
            author_frame TEXT DEFAULT '',
            author_badge TEXT DEFAULT '',
            likes_json TEXT DEFAULT '[]',
            created_at INTEGER NOT NULL
        )
    """)
    con.execute("""
        CREATE TABLE IF NOT EXISTS forum_replies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            author_email TEXT DEFAULT '',
            author_name TEXT DEFAULT '',
            author_avatar TEXT DEFAULT '',
            author_frame TEXT DEFAULT '',
            created_at INTEGER NOT NULL
        )
    """)
    cnt = con.execute("SELECT COUNT(*) FROM forum_posts").fetchone()[0]
    if cnt == 0:
        now = int(time.time())
        seeds = [
            ("pengumuman", "Pemberitahuan Kepada Semua Hunter",
             "Halo, Hunter! Selamat datang di Forum Komunitas FAHMZY MANGA. Gunakan fitur Teori, Tanya, Rekomendasi, Polling, dan Review untuk berdiskusi seputar komik favoritmu dengan tertib.",
             "", "", "", 0, 0, 1, "[]", "", "system@fahmzy", "FAHMZY Admin", "", "fr-monarch", "ADMIN", "[]", now - 7200),
            ("info-komik", "INFO UPDATE KATALOG KOMIK",
             "Seluruh koleksi komik terbaru sudah terhubung langsung ke repositori API GitHub. Silakan tulis rekomendasi atau tanya jadwal rilis di forum ini.",
             "", "", "", 0, 0, 1, "[]", "", "system@fahmzy", "FAHMZY Staff", "", "fr-toska", "MOD", "[]", now - 3600)
        ]
        con.executemany("""
            INSERT INTO forum_posts (category, title, body, comic_id, comic_title, comic_cover, rating, is_spoiler, is_pinned, images_json, poll_json, author_email, author_name, author_avatar, author_frame, author_badge, likes_json, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, seeds)
    con.commit()
    con.close()

try:
    _init_forum_db()
except Exception:
    pass

def _get_session_user(handler):
    try:
        cookie = handler.headers.get("Cookie", "")
        m = re.search(r"fahmzy_sid=([^;]+)", cookie)
        if not m:
            return None
        sid = m.group(1).strip()
        con = sqlite3.connect(USERS_DB)
        con.row_factory = sqlite3.Row
        row = con.execute("SELECT u.* FROM sessions s JOIN users u ON s.email=u.email WHERE s.sid=?", (sid,)).fetchone()
        con.close()
        return dict(row) if row else None
    except Exception:
        return None

def _handle_forum_api(handler, method, path, body_bytes=b""):
    _init_forum_db()
    parsed = urllib.parse.urlparse(path)
    qs = urllib.parse.parse_qs(parsed.query)
    p = parsed.path

    def _json_out(code, obj):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        handler.send_response(code)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(raw)))
        handler.end_headers()
        handler.wfile.write(raw)
        return True

    user = _get_session_user(handler)
    u_email = (user or {}).get("email", "guest@local")
    u_name = (user or {}).get("name") or (user or {}).get("display_name") or "Hunter Tamu"
    u_ava = (user or {}).get("avatar") or (user or {}).get("picture") or ""
    u_frame = (user or {}).get("frame") or "fr-none"

    con = sqlite3.connect(USERS_DB)
    con.row_factory = sqlite3.Row

    if method == "GET" and p == "/api/forum/posts":
        cat = (qs.get("category", ["semua"])[0] or "semua").lower()
        sort = (qs.get("sort", ["baru"])[0] or "baru").lower()
        q = (qs.get("q", [""])[0] or "").strip().lower()
        rows = con.execute("SELECT * FROM forum_posts ORDER BY is_pinned DESC, created_at DESC").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            if cat not in ("semua", "all", "") and d["category"].lower() != cat:
                continue
            if q and q not in d["title"].lower() and q not in d["body"].lower() and q not in d["comic_title"].lower():
                continue
            likes = json.loads(d.get("likes_json") or "[]")
            rep_cnt = con.execute("SELECT COUNT(*) FROM forum_replies WHERE post_id=?", (d["id"],)).fetchone()[0]
            d["likes_count"] = len(likes)
            d["liked_by_me"] = u_email in likes
            d["replies_count"] = rep_cnt
            d["images"] = json.loads(d.get("images_json") or "[]")
            d["poll"] = json.loads(d["poll_json"]) if d.get("poll_json") else None
            out.append(d)
        if sort == "hot":
            out.sort(key=lambda x: (x["is_pinned"], x["likes_count"] + x["replies_count"], x["created_at"]), reverse=True)
        con.close()
        return _json_out(200, {"ok": True, "posts": out})

    if method == "GET" and re.match(r"^/api/forum/posts/(\d+)$", p):
        pid = int(re.match(r"^/api/forum/posts/(\d+)$", p).group(1))
        r = con.execute("SELECT * FROM forum_posts WHERE id=?", (pid,)).fetchone()
        if not r:
            con.close()
            return _json_out(404, {"ok": False, "error": "Post tidak ditemukan"})
        d = dict(r)
        likes = json.loads(d.get("likes_json") or "[]")
        d["likes_count"] = len(likes)
        d["liked_by_me"] = u_email in likes
        d["images"] = json.loads(d.get("images_json") or "[]")
        d["poll"] = json.loads(d["poll_json"]) if d.get("poll_json") else None
        reps = [dict(x) for x in con.execute("SELECT * FROM forum_replies WHERE post_id=? ORDER BY created_at ASC", (pid,)).fetchall()]
        con.close()
        return _json_out(200, {"ok": True, "post": d, "replies": reps})

    if method == "POST":
        try:
            payload = json.loads(body_bytes.decode("utf-8") or "{}")
        except Exception:
            payload = {}

        if p == "/api/forum/posts":
            cat = str(payload.get("category") or "tanya").strip().lower()
            title = str(payload.get("title") or "").strip()[:140]
            body = str(payload.get("body") or "").strip()[:4000]
            if not title or not body:
                con.close()
                return _json_out(400, {"ok": False, "error": "Judul dan isi wajib diisi"})
            comic_id = str(payload.get("comic_id") or "")
            comic_title = str(payload.get("comic_title") or "")
            comic_cover = str(payload.get("comic_cover") or "")
            rating = max(0, min(10, int(payload.get("rating") or 0)))
            is_spoiler = 1 if payload.get("is_spoiler") else 0
            imgs = payload.get("images") if isinstance(payload.get("images"), list) else []
            imgs = [str(x) for x in imgs[:4]]
            poll_obj = None
            if cat == "polling" and isinstance(payload.get("poll_options"), list):
                opts = [str(o).strip()[:80] for o in payload["poll_options"] if str(o).strip()][:6]
                days = int(payload.get("poll_days") or 3)
                if len(opts) >= 2:
                    poll_obj = {
                        "days": days,
                        "expires_at": int(time.time()) + days * 86400,
                        "options": [{"text": o, "votes": []} for o in opts]
                    }
            cur = con.execute("""
                INSERT INTO forum_posts (category, title, body, comic_id, comic_title, comic_cover, rating, is_spoiler, is_pinned, images_json, poll_json, author_email, author_name, author_avatar, author_frame, author_badge, likes_json, created_at)
                VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?)
            """, (cat, title, body, comic_id, comic_title, comic_cover, rating, is_spoiler,
                  json.dumps(imgs), json.dumps(poll_obj) if poll_obj else "",
                  u_email, str(payload.get("author_name") or u_name),
                  str(payload.get("author_avatar") or u_ava),
                  str(payload.get("author_frame") or u_frame),
                  "MEMBER", "[]", int(time.time())))
            con.commit()
            new_id = cur.lastrowid
            con.close()
            return _json_out(200, {"ok": True, "id": new_id})

        m_like = re.match(r"^/api/forum/posts/(\d+)/like$", p)
        if m_like:
            pid = int(m_like.group(1))
            r = con.execute("SELECT likes_json FROM forum_posts WHERE id=?", (pid,)).fetchone()
            if not r:
                con.close()
                return _json_out(404, {"ok": False})
            likes = json.loads(r["likes_json"] or "[]")
            if u_email in likes:
                likes.remove(u_email)
            else:
                likes.append(u_email)
            con.execute("UPDATE forum_posts SET likes_json=? WHERE id=?", (json.dumps(likes), pid))
            con.commit()
            con.close()
            return _json_out(200, {"ok": True, "likes_count": len(likes), "liked_by_me": u_email in likes})

        m_vote = re.match(r"^/api/forum/posts/(\d+)/vote$", p)
        if m_vote:
            pid = int(m_vote.group(1))
            opt_idx = int(payload.get("option_index", -1))
            r = con.execute("SELECT poll_json FROM forum_posts WHERE id=?", (pid,)).fetchone()
            if not r or not r["poll_json"]:
                con.close()
                return _json_out(400, {"ok": False})
            poll = json.loads(r["poll_json"])
            already = any(u_email in o.get("votes", []) for o in poll["options"])
            if not already and 0 <= opt_idx < len(poll["options"]):
                poll["options"][opt_idx].setdefault("votes", []).append(u_email)
                con.execute("UPDATE forum_posts SET poll_json=? WHERE id=?", (json.dumps(poll), pid))
                con.commit()
            con.close()
            return _json_out(200, {"ok": True, "poll": poll})

        m_rep = re.match(r"^/api/forum/posts/(\d+)/reply$", p)
        if m_rep:
            pid = int(m_rep.group(1))
            body = str(payload.get("body") or "").strip()[:2000]
            if not body:
                con.close()
                return _json_out(400, {"ok": False, "error": "Balasan kosong"})
            con.execute("""
                INSERT INTO forum_replies (post_id, body, author_email, author_name, author_avatar, author_frame, created_at)
                VALUES (?,?,?,?,?,?,?)
            """, (pid, body, u_email, str(payload.get("author_name") or u_name),
                  str(payload.get("author_avatar") or u_ava),
                  str(payload.get("author_frame") or u_frame), int(time.time())))
            con.commit()
            con.close()
            return _json_out(200, {"ok": True})

    con.close()
    return _json_out(404, {"ok": False, "error": "Endpoint forum tidak dikenali"})


def load_env(path):
    out = {}
    if os.path.isfile(path):
        for line in open(path, encoding="utf-8"):
            s = line.strip()
            if s and not s.startswith("#") and "=" in s:
                k, v = s.split("=", 1)
                out[k.strip()] = v.strip().strip("\"'")
    return out


ENV = load_env(os.path.join(BASE_DIR, ".env"))
cfg = lambda k, d="": os.environ.get(k) or ENV.get(k) or d

PORT = int(cfg("PORT", "8090"))
REPO = cfg("GITHUB_REPO", "storefahmzy7-os/fahmzy-manga-api")
BRANCH = cfg("GITHUB_BRANCH", "main")
TOKEN = cfg("GITHUB_TOKEN")
GOOGLE_CLIENT_ID = cfg("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = cfg("GOOGLE_CLIENT_SECRET")
BASE_URL = cfg("BASE_URL", "http://127.0.0.1:%d" % PORT).rstrip("/")
ORIGINS = {BASE_URL, "http://127.0.0.1:%d" % PORT, "http://localhost:%d" % PORT}
ALLOWED_EMAILS = {e.strip().lower() for e in cfg("ALLOWED_EMAILS").split(",") if e.strip()}
COOKIE_SECURE = BASE_URL.startswith("https://")
SESSION_TTL = 7 * 24 * 3600
UA = "FahmzyManga/1.0 (+local)"
LAST_ERRORS = []


def log(*a):
    print("[fahmzy]", *a, flush=True)


def note_error(msg):
    log(msg)
    LAST_ERRORS.append(msg)
    del LAST_ERRORS[:-15]


def _secret():
    s = cfg("SESSION_SECRET")
    if len(s) >= 32:
        return s.encode()
    p = os.path.join(BASE_DIR, ".session_secret")
    if not os.path.isfile(p):
        with open(p, "w") as fp:
            fp.write(secrets.token_hex(32))
        try:
            os.chmod(p, 0o600)
        except OSError:
            pass
    return open(p).read().strip().encode()


SECRET = _secret()


# ---------- token sesi ----------
def b64e(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def b64d(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def sign(payload):
    body = b64e(json.dumps(payload, separators=(",", ":")).encode())
    return body + "." + b64e(hmac.new(SECRET, body.encode(), hashlib.sha256).digest())


def unsign(token):
    try:
        body, mac = token.split(".", 1)
        if not hmac.compare_digest(mac, b64e(hmac.new(SECRET, body.encode(), hashlib.sha256).digest())):
            return None
        data = json.loads(b64d(body))
        return data if data.get("exp", 0) >= time.time() else None
    except Exception:
        return None


DB_LOCK = threading.Lock()


def upsert_user(sub, email, name, picture):
    now = int(time.time())
    with DB_LOCK:
        con = sqlite3.connect(USERS_DB)
        con.execute("CREATE TABLE IF NOT EXISTS users (sub TEXT PRIMARY KEY, email TEXT NOT NULL,"
                    " name TEXT, picture TEXT, created INTEGER, last_login INTEGER)")
        con.execute("INSERT INTO users(sub,email,name,picture,created,last_login) VALUES(?,?,?,?,?,?) "
                    "ON CONFLICT(sub) DO UPDATE SET email=excluded.email,name=excluded.name,"
                    "picture=excluded.picture,last_login=excluded.last_login",
                    (sub, email, name, picture, now, now))
        con.commit()
        con.close()


HITS = defaultdict(deque)
HITS_LOCK = threading.Lock()


def allow(key, limit, window):
    now = time.time()
    with HITS_LOCK:
        q = HITS[key]
        while q and q[0] < now - window:
            q.popleft()
        if len(q) >= limit:
            return False
        q.append(now)
        return True


# ---------- koneksi keluar (hanya host tetap) ----------
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


STRICT = urllib.request.build_opener(NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context()))
_loose_ctx = ssl.create_default_context()
_loose_ctx.check_hostname = False
_loose_ctx.verify_mode = ssl.CERT_NONE
LOOSE = urllib.request.build_opener(NoRedirect, urllib.request.HTTPSHandler(context=_loose_ctx))
_warned = []
GH_HOSTS = ("api.github.com", "raw.githubusercontent.com", "objects.githubusercontent.com",
            "github.com", "media.githubusercontent.com")
MAX_BYTES = 25 * 1024 * 1024


def gh_open(req):
    try:
        return STRICT.open(req, timeout=15)
    except urllib.error.URLError as e:
        if isinstance(getattr(e, "reason", None), ssl.SSLError):
            if not _warned:
                _warned.append(1)
                log("sertifikat HTTPS tidak terverifikasi (umum di Termux): lanjut tanpa verifikasi ke GitHub")
            return LOOSE.open(req, timeout=15)
        raise


def gh_get(url, headers):
    for _ in range(4):
        host = urllib.parse.urlparse(url).hostname or ""
        if host not in GH_HOSTS:
            raise ValueError("host ditolak: " + host)
        h = dict(headers)
        if host not in ("api.github.com", "raw.githubusercontent.com"):
            h.pop("Authorization", None)  # token tidak ikut ke host lain
        try:
            resp = gh_open(urllib.request.Request(url, headers=h))
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and e.headers.get("Location"):
                url = urllib.parse.urljoin(url, e.headers["Location"])
                continue
            raise
        data = resp.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("berkas terlalu besar")
        return data
    raise ValueError("terlalu banyak redirect")


EXT = {"json": "application/json; charset=utf-8", "png": "image/png", "jpg": "image/jpeg",
       "jpeg": "image/jpeg", "webp": "image/webp", "gif": "image/gif", "avif": "image/avif",
       "txt": "text/plain; charset=utf-8"}
SAFE_PATH = re.compile(r"^[A-Za-z0-9._\-/ ()\[\]+]{1,300}$")
CACHE = OrderedDict()
CACHE_LOCK = threading.Lock()
CACHE_MAX = 80 * 1024 * 1024
cache_size = [0]


def cache_put(key, data):
    with CACHE_LOCK:
        if key in CACHE:
            cache_size[0] -= len(CACHE.pop(key)[1])
        CACHE[key] = (time.time(), data)
        cache_size[0] += len(data)
        while cache_size[0] > CACHE_MAX and CACHE:
            _, (t, d) = CACHE.popitem(last=False)
            cache_size[0] -= len(d)


def repo_file(rel):
    """Ambil api/<rel> dari repo GitHub. Mengembalikan (data, ext)."""
    ext = rel.rsplit(".", 1)[-1].lower() if "." in rel else ""
    ttl = 60 if ext in ("json", "txt") else 3600
    with CACHE_LOCK:
        hit = CACHE.get(rel)
        if hit:
            CACHE.move_to_end(rel)
    if hit and time.time() - hit[0] < ttl:
        return hit[1], ext
    q = urllib.parse.quote(rel, safe="/-_.~")
    api = "https://api.github.com/repos/%s/contents/api/%s?ref=%s" % (REPO, q, urllib.parse.quote(BRANCH))
    h1 = {"User-Agent": UA, "Accept": "application/vnd.github.raw+json", "X-GitHub-Api-Version": "2022-11-28"}
    raw = "https://raw.githubusercontent.com/%s/%s/api/%s" % (REPO, urllib.parse.quote(BRANCH), q)
    h2 = {"User-Agent": UA}
    if TOKEN:
        h1["Authorization"] = "Bearer " + TOKEN
        h2["Authorization"] = "token " + TOKEN
    last = None
    for url, hd in ((api, h1), (raw, h2)):
        try:
            data = gh_get(url, hd)
            cache_put(rel, data)
            return data, ext
        except urllib.error.HTTPError as e:
            last = e
        except Exception as e:
            last = e
    if hit:  # lebih baik data lama daripada kosong
        return hit[1], ext
    code = getattr(last, "code", None)
    note_error("repo %s -> %s %s" % (rel[:80], code or type(last).__name__, "" if code else last))
    raise FileNotFoundError(rel)



_FZ_HEAD = re.compile(r'^(.*?)(Manhwa|Manhua|Manga)\s*·\s*(Ongoing|Completed|Tamat|Hiatus)', re.S | re.I)
_FZ_SYN = re.compile(r'#\d+\s*·\s*[\d.,KkMm]+\s*·\s*\d+(?:\.\d+)?(.*?)Chapter\s*\d+\s*·.*$', re.S)

def _fz_walk(o):
    if isinstance(o, dict):
        for k in ("title", "name"):
            v = o.get(k)
            if isinstance(v, str) and _FZ_HEAD.match(v):
                if not o.get("synopsis") and not o.get("description"):
                    m = _FZ_SYN.search(v)
                    if m:
                        o["synopsis"] = m.group(1).strip()
                o[k] = _FZ_HEAD.match(v).group(1).strip()
        for v in o.values():
            _fz_walk(v)
    elif isinstance(o, list):
        for v in o:
            _fz_walk(v)

def _fz_clean_json_bytes(body):
    try:
        txt = body.decode("utf-8")
        if "·" not in txt:
            return body
        data = json.loads(txt)
        _fz_walk(data)
        return json.dumps(data, ensure_ascii=False).encode("utf-8")
    except Exception:
        return body

class Handler(SimpleHTTPRequestHandler):
    server_version = "FahmzyManga"
    sys_version = ""

    def __init__(self, *a, **k):
        super().__init__(*a, directory=WEB_DIR, **k)

    def log_message(self, *a):
        pass  # [REQ] disembunyikan saat server jalan

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        o = self.headers.get("Origin")
        if o and o in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Vary", "Origin")
        super().end_headers()

    def ip(self):
        return self.client_address[0]

    def send_bytes(self, code, body, ctype, extra=None):
        if "json" in ctype:
            body = _fz_clean_json_bytes(body)
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra or []):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, code, obj, extra=None):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_bytes(code, data, "application/json; charset=utf-8", extra)

    def redirect(self, loc, extra=None):
        hdrs = [("Location", loc)] + list(extra or [])
        self.send_bytes(302, b"", "text/plain; charset=utf-8", hdrs)

    def set_cookie(self, name, val, max_age):
        return ("Set-Cookie", f"{name}={val}; Path=/; Max-Age={max_age}; HttpOnly; SameSite=Lax")

    def do_POST(self):
        if _fahmzy_handle_border_post(self): return
        if urllib.parse.urlparse(self.path).path.startswith('/api/forum/'):
            _ln = int(self.headers.get('Content-Length', 0) or 0)
            _bd = self.rfile.read(_ln) if _ln > 0 else b''
            return _handle_forum_api(self, 'POST', self.path, _bd)
        if urllib.parse.urlparse(self.path).path.startswith('/api/forum/'):
            _ln = int(self.headers.get('Content-Length', 0) or 0)
            _bd = self.rfile.read(_ln) if _ln > 0 else b''
            return _handle_forum_api(self, 'POST', self.path, _bd)
        p = urllib.parse.urlparse(self.path).path
        if p.startswith('/repo-api/'):
            return self.handle_repo_api(p[len('/repo-api/'):])
        ln = int(self.headers.get('Content-Length', 0) or 0)
        raw = self.rfile.read(ln) if ln > 0 else b'{}'
        try:
            payload = json.loads(raw.decode('utf-8')) if raw else {}
        except Exception:
            payload = {}
        conn = _db()
        try:
            if p == '/auth/otp-send':
                mode = str(payload.get('mode', 'login')).strip().lower()
                email = str(payload.get('email', '')).strip().lower()
                raw_user = str(payload.get('username', '')).strip() or (email.split('@')[0] if '@' in email else '')
                username = re.sub(r'[^a-zA-Z0-9_.]', '', raw_user)
                password = str(payload.get('password', '')).strip()
                if '@' not in email or '.' not in email:
                    return self.send_json(400, {'ok': False, 'error': 'Masukkan alamat Gmail yang valid'})
                if len(username) < 2:
                    username = 'fahmzy_user'
                ex_u = conn.execute('SELECT * FROM users WHERE lower(email)=? OR lower(username)=?', (email, username.lower())).fetchone()
                if mode == 'register' and ex_u:
                    return self.send_json(400, {'ok': False, 'error': 'Username atau Gmail sudah terdaftar, silakan Masuk'})
                if mode != 'register' and not ex_u:
                    return self.send_json(404, {'ok': False, 'error': 'Akun belum terdaftar, silakan pindah ke tab Daftar'})
                if mode == 'register' and len(password) < 4:
                    return self.send_json(400, {'ok': False, 'error': 'Password minimal 4 karakter'})
                code = f'{random.randint(100000, 999999)}'
                effective_user = ex_u['username'] if ex_u else username
                OTP_STORE[email] = {'code': code, 'username': effective_user, 'password': password, 'mode': mode, 'exp': time.time() + 300}
                print(f'[FAHMZY OTP] Mode: {mode} | User: {effective_user} | Email: {email} | Kode OTP: {code}', flush=True)
                smtp_user = os.getenv('SMTP_EMAIL', '').strip()
                smtp_pass = os.getenv('SMTP_APP_PASSWORD', '').strip()
                sent_email, smtp_err = False, ''
                if smtp_user and smtp_pass:
                    try:
                        msg = EmailMessage()
                        msg['Subject'] = f'Kode OTP FAHMZY MANGA: {code}'
                        msg['From'] = f'FAHMZY MANGA <{smtp_user}>'
                        msg['To'] = email
                        msg.set_content(f'Halo {effective_user},\nKode OTP FAHMZY MANGA kamu adalah: {code}\nBerlaku selama 5 menit.')
                        with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=15) as s:
                            s.login(smtp_user, smtp_pass)
                            s.send_message(msg)
                        sent_email = True
                    except Exception as ex:
                        smtp_err = str(ex)
                        print(f'[FAHMZY OTP] SMTP Error: {ex}', flush=True)
                return self.send_json(200, {'ok': True, 'sent_email': sent_email, 'otp_code': ('' if sent_email else code), 'msg': f'Kode OTP terkirim ke {email}!' if sent_email else f'Kode OTP lokal kamu: {code}'})
            if p == '/auth/otp-verify':
                email = str(payload.get('email', '')).strip().lower()
                code = str(payload.get('code', '')).strip()
                rec = OTP_STORE.get(email)
                if not rec or time.time() > rec['exp']:
                    return self.send_json(400, {'ok': False, 'error': 'Kode OTP kedaluwarsa atau belum diminta'})
                if rec['code'] != code:
                    return self.send_json(400, {'ok': False, 'error': 'Kode OTP salah'})
                del OTP_STORE[email]
                uname = rec['username']
                pwh = _hash_pw(rec['password']) if rec.get('password') else ''
                row = conn.execute('SELECT * FROM users WHERE lower(email)=? OR lower(username)=?', (email, uname.lower())).fetchone()
                if row:
                    if pwh:
                        conn.execute('UPDATE users SET pw_hash=? WHERE id=?', (pwh, row['id']))
                        conn.commit()
                    row = conn.execute('SELECT * FROM users WHERE id=?', (row['id'],)).fetchone()
                else:
                    conn.execute('INSERT INTO users (username, email, pw_hash, display_name, aura, onboarding_done, created_at) VALUES (?, ?, ?, ?, 50, 0, ?)', (uname, email, pwh or _hash_pw('fahmzy123'), uname, int(time.time())))
                    conn.commit()
                    row = conn.execute('SELECT * FROM users WHERE lower(email)=?', (email,)).fetchone()
                uobj = _user_dict(row)
                hdrs = []
                if 'sign' in globals() and hasattr(self, 'set_cookie'):
                    ttl = globals().get('SESSION_TTL', 86400 * 30)
                    tok = sign({'sub': 'db:' + str(uobj['id']), 'email': uobj['email'], 'name': uobj['name'], 'exp': time.time() + ttl})
                    hdrs.append(self.set_cookie('fm_session', tok, ttl))
                return self.send_json(200, {'ok': True, 'user': uobj}, hdrs)
            if p == '/auth/login':
                ident = str(payload.get('ident', '')).strip().lower()
                pw = str(payload.get('password', '')).strip()
                row = conn.execute('SELECT * FROM users WHERE lower(username)=? OR lower(email)=?', (ident, ident)).fetchone()
                if not row or not _check_pw(pw, row['pw_hash']):
                    return self.send_json(401, {'ok': False, 'error': 'Username/Gmail atau password salah'})
                uobj = _user_dict(row)
                hdrs = []
                if 'sign' in globals() and hasattr(self, 'set_cookie'):
                    ttl = globals().get('SESSION_TTL', 86400 * 30)
                    tok = sign({'sub': 'db:' + str(uobj['id']), 'email': uobj['email'], 'name': uobj['name'], 'exp': time.time() + ttl})
                    hdrs.append(self.set_cookie('fm_session', tok, ttl))
                return self.send_json(200, {'ok': True, 'user': uobj}, hdrs)
            if p == '/auth/profile-save':
                uid = int(payload.get('id', 0) or 0)
                dname = str(payload.get('name', '')).strip()[:40]
                uname = re.sub(r'[^a-zA-Z0-9_.]', '', str(payload.get('username', '')).strip())[:30]
                avatar = str(payload.get('avatar', '')).strip()
                frame = str(payload.get('frame', '')).strip()[:60]
                banner = str(payload.get('banner', '')).strip()
                genres = json.dumps(payload.get('genres', []))
                done = 1 if payload.get('onboarding_done', True) else 0
                for col_sql in ("ALTER TABLE users ADD COLUMN frame TEXT DEFAULT 'fr-none'", "ALTER TABLE users ADD COLUMN banner TEXT DEFAULT ''"):
                    try:
                        conn.execute(col_sql)
                    except Exception:
                        pass
                row = conn.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
                if not row:
                    return self.send_json(404, {'ok': False, 'error': 'Akun tidak ditemukan'})
                cur_frame = row['frame'] if 'frame' in row.keys() else 'fr-none'
                cur_banner = row['banner'] if 'banner' in row.keys() else ''
                conn.execute('UPDATE users SET display_name=?, username=?, avatar=?, frame=?, banner=?, genres=?, onboarding_done=?, aura=MAX(aura, 100) WHERE id=?', (dname or row['display_name'], uname or row['username'], avatar if avatar else row['avatar'], frame if frame else cur_frame, banner if banner else cur_banner, genres, done, uid))
                conn.commit()
                row2 = conn.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
                return self.send_json(200, {'ok': True, 'user': _user_dict(row2)})
            if p == '/auth/logout':
                hdrs = [self.set_cookie('fm_session', '', 0)] if hasattr(self, 'set_cookie') else []
                return self.send_json(200, {'ok': True}, hdrs)
            return self.send_json(404, {'ok': False, 'error': 'Endpoint tidak ditemukan'})
        finally:
            conn.close()


    _GH_TREE_CACHE = None

    def _get_gh_tree(self):
        if getattr(self.__class__, "_GH_TREE_CACHE", None) is not None:
            return self.__class__._GH_TREE_CACHE
        try:
            url = "https://api.github.com/repos/storefahmzy7-os/fahmzy-manga-api/git/trees/main?recursive=1"
            req = urllib.request.Request(url, headers={"User-Agent": "FAHMZY-MANGA/1.0"})
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                paths = [it["path"] for it in data.get("tree", []) if it.get("type") == "blob"]
                self.__class__._GH_TREE_CACHE = paths
                return paths
        except Exception:
            return []

    def _read_repo_bytes(self, api_rel):
        clean = re.sub(r"^/?api/", "", api_rel).lstrip("/")
        for cand in (Path("api") / clean, Path(clean)):
            if cand.is_file():
                return cand.read_bytes()
        gu = f"https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/{urllib.parse.quote(clean)}"
        req = urllib.request.Request(gu, headers={"User-Agent": "FAHMZY-MANGA/1.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            return resp.read()

    def handle_repo_api(self, rel_path):
        rel = urllib.parse.unquote(rel_path).lstrip("/")
        rel = re.sub(r"^api/", "", rel)
        if rel.strip("/") == "index.json":
            try:
                data = _build_pure_github_index()
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-cache")
                self.end_headers()
                self.wfile.write(data)
                return
            except Exception as _e:
                print("ERR pure_github_index:", _e)


        # 1. Permintaan daftar halaman chapter: komik/<Judul>/kode/<cp_atau_uuid>.json
        m_cp = re.match(r"^komik/([^/]+)/kode/([^/]+)\.json$", rel, re.I)
        if m_cp and m_cp.group(2).lower() != "info":
            title_dir, cp_key = m_cp.group(1), m_cp.group(2)
            cp_folder = cp_key if re.match(r"^cp\d+$", cp_key, re.I) else ""

            # Cek info.json untuk mencocokkan UUID chapter_id -> folder_chapter / nomor cpX
            try:
                info_raw = self._read_repo_bytes(f"komik/{title_dir}/kode/info.json")
                info_data = json.loads(info_raw.decode("utf-8"))
                chs = info_data.get("chapters") or info_data.get("chapter_list") or []
                for idx, c in enumerate(chs):
                    if not isinstance(c, dict):
                        continue
                    cid = str(c.get("chapter_id") or c.get("id") or c.get("folder_chapter") or c.get("slug") or "")
                    if cid == cp_key or str(c.get("folder_chapter") or "") == cp_key:
                        if c.get("pages"):
                            return self.send_json(200, {"pages": c["pages"]})
                        if c.get("images"):
                            return self.send_json(200, {"pages": c["images"]})
                        fc = str(c.get("folder_chapter") or "")
                        if fc:
                            cp_folder = fc
                        else:
                            lbl = str(c.get("chapter_number") or c.get("no") or c.get("label") or c.get("title") or "")
                            m_n = re.search(r"(\d+)", lbl)
                            cp_folder = f"cp{m_n.group(1)}" if m_n else f"cp{idx + 1}"
                        break
            except Exception:
                pass

            if not cp_folder:
                m_n2 = re.search(r"(\d+)", cp_key)
                cp_folder = f"cp{m_n2.group(1)}" if m_n2 else cp_key

            # Coba baca kode/<cp_folder>.json (misal kode/cp1.json)
            for json_try in (f"komik/{title_dir}/kode/{cp_folder}.json", f"komik/{title_dir}/kode/{cp_key}.json"):
                try:
                    raw_j = self._read_repo_bytes(json_try)
                    obj_j = json.loads(raw_j.decode("utf-8"))
                    if isinstance(obj_j, list) and obj_j:
                        return self.send_json(200, {"pages": obj_j})
                    if isinstance(obj_j, dict):
                        pg = obj_j.get("pages") or obj_j.get("images") or obj_j.get("data") or []
                        if pg:
                            return self.send_json(200, {"pages": pg})
                except Exception:
                    pass

            # Jika JSON tidak berisi array halaman, kumpulkan seluruh 001.jpg, 002.jpg... dari Chapter/<cp_folder>/
            img_exts = (".jpg", ".jpeg", ".png", ".webp", ".gif")
            found = []
            local_ch = Path("api") / "komik" / title_dir / "Chapter" / cp_folder
            if local_ch.is_dir():
                for fp in local_ch.iterdir():
                    if fp.is_file() and fp.suffix.lower() in img_exts:
                        found.append(f"komik/{title_dir}/Chapter/{cp_folder}/{fp.name}")
            if not found:
                prefix = f"api/komik/{title_dir}/Chapter/{cp_folder}/"
                for gp in self._get_gh_tree():
                    if gp.startswith(prefix) and gp.lower().endswith(img_exts):
                        found.append(gp[4:])
            if found:
                found.sort(key=lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)])
                return self.send_json(200, {"pages": found})

            # Fallback otomatis ke API Shinigami jika chapter belum ada di lokal / repo tree
            try:
                m_num = re.search(r"(\d+)", str(cp_folder or cp_key))
                target_num = int(m_num.group(1)) if m_num else None
                sh_bases = [SHNGM_API, "https://api.shinigami.io/v1"]
                search_q = urllib.parse.quote(title_dir.replace("_", " "))
                for sb in sh_bases:
                    if not sb:
                        continue
                    try:
                        raw_m, _ = _shngm_get(f"{sb.rstrip('/')}/manga/list?page=1&page_size=10&q={search_q}")
                        m_rows = (json.loads(raw_m.decode("utf-8", "ignore")).get("data") or [])
                        if not isinstance(m_rows, list) or not m_rows:
                            continue
                        picked_m = next((x for x in m_rows if str(x.get("title") or "").strip().lower() == title_dir.strip().lower()), m_rows[0])
                        mid = str(picked_m.get("manga_id") or picked_m.get("id") or "")
                        if not mid:
                            continue
                        raw_c, _ = _shngm_get(f"{sb.rstrip('/')}/chapter/{urllib.parse.quote(mid)}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=asc")
                        c_raw = json.loads(raw_c.decode("utf-8", "ignore")).get("data")
                        c_list = c_raw.get("list") if isinstance(c_raw, dict) else (c_raw or [])
                        if not isinstance(c_list, list) or not c_list:
                            continue
                        ch_hit = None
                        for c_item in c_list:
                            if not isinstance(c_item, dict):
                                continue
                            c_id = str(c_item.get("chapter_id") or c_item.get("id") or "")
                            if c_id and c_id == cp_key:
                                ch_hit = c_item
                                break
                            if target_num is not None:
                                try:
                                    if int(float(c_item.get("chapter_number") or -1)) == target_num:
                                        ch_hit = c_item
                                        break
                                except Exception:
                                    pass
                        if not ch_hit and target_num is not None and 1 <= target_num <= len(c_list):
                            ch_hit = c_list[target_num - 1]
                        if not ch_hit:
                            continue
                        cid = str(ch_hit.get("chapter_id") or ch_hit.get("id") or "")
                        if not cid:
                            continue
                        raw_p, _ = _shngm_get(f"{sb.rstrip('/')}/chapter/detail/{urllib.parse.quote(cid)}")
                        pdata = (json.loads(raw_p.decode("utf-8", "ignore")).get("data") or {})
                        ch_obj = pdata.get("chapter") if isinstance(pdata, dict) else {}
                        if not isinstance(ch_obj, dict):
                            ch_obj = {}
                        base_cdn = str(pdata.get("base_url") or ch_obj.get("base_url") or "https://delivery.shngm.id").rstrip("/")
                        path_cdn = str(ch_obj.get("path") or pdata.get("path") or "").strip("/")
                        raw_imgs = ch_obj.get("data") or ch_obj.get("images") or pdata.get("images") or []
                        imgs = []
                        if isinstance(raw_imgs, list):
                            for fn in raw_imgs:
                                u = str(fn.get("url") if isinstance(fn, dict) else fn or "").strip()
                                if not u:
                                    continue
                                if not u.startswith("http"):
                                    full_u = f"{base_cdn}/{path_cdn}/{u.lstrip('/')}" if path_cdn else f"{base_cdn}/{u.lstrip('/')}"
                                else:
                                    full_u = u
                                imgs.append("/shngm-img/" + urllib.parse.quote(full_u, safe=""))
                        if imgs:
                            return self.send_json(200, {"pages": imgs, "images": imgs})
                    except Exception:
                        continue
            except Exception:
                pass

        # 2. Aset gambar / JSON langsung (misal komik/A Bad Person/Chapter/cp1/001.jpg atau Label/cover.webp)
        try:
            body = self._read_repo_bytes(rel)
            ext = Path(rel).suffix.lower()
            ct = {
                ".json": "application/json; charset=utf-8",
                ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
                ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"
            }.get(ext, "application/octet-stream")
            return self.send_bytes(200, body, ct, [("Cache-Control", "public, max-age=3600")])
        except Exception:
            return self.send_json(404, {"ok": False, "error": "Berkas tidak ditemukan", "path": rel})


    def do_GET(self):
        if _fz_serve_komik_api(self): return
        if _fahmzy_handle_border_get(self): return
        if urllib.parse.urlparse(self.path).path.startswith('/api/forum/'):
            return _handle_forum_api(self, 'GET', self.path)
        if urllib.parse.urlparse(self.path).path.startswith('/api/forum/'):
            return _handle_forum_api(self, 'GET', self.path)
        _p_repo = urllib.parse.urlparse(self.path).path
        if _p_repo.startswith('/repo-api/'):
            return _fahmzy_proxy_repo(self, _p_repo[len('/repo-api/'):])
        p = urllib.parse.urlparse(self.path)
        path = p.path
        if path.startswith('/shngm-api/'):
            import subprocess
            target_u = 'https://api.shinigami.io/v1/' + path[len('/shngm-api/'):]
            qs = urllib.parse.urlsplit(self.path).query
            if qs:
                target_u += '?' + qs
            cmd = [
                'curl', '-sL', '--compressed', '--max-time', '20',
                '-H', 'User-Agent: Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
                '-H', 'Accept: application/json, text/plain, */*',
                '-H', 'Origin: https://s1.shinigami.mx',
                '-H', 'Referer: https://s1.shinigami.mx/',
                target_u
            ]
            res = subprocess.run(cmd, capture_output=True)
            out = res.stdout.strip()
            if res.returncode == 0 and (out.startswith(b'{') or out.startswith(b'[')):
                return self.send_bytes(200, out, 'application/json; charset=utf-8')
            return self.send_bytes(502, b'{"error":"shngm_api_unavailable"}', 'application/json; charset=utf-8')
        if path.startswith("/auth/"):
            if not allow("auth:" + self.ip(), 30, 60):
                return self.send_json(429, {"error": "terlalu banyak permintaan"})
            return self.auth(path, urllib.parse.parse_qs(p.query))
        if path.startswith("/repo-api/"):
            return self.repo_api(urllib.parse.unquote(path[len("/repo-api/"):]))
        if path == "/api/leaderboard":
            conn = _db()
            try:
                for col_sql in ("ALTER TABLE users ADD COLUMN frame TEXT DEFAULT 'fr-none'", "ALTER TABLE users ADD COLUMN banner TEXT DEFAULT ''"):
                    try:
                        conn.execute(col_sql)
                    except Exception:
                        pass
                rows = conn.execute("SELECT id, username, display_name, avatar, frame, aura FROM users ORDER BY COALESCE(aura, 0) DESC, id ASC LIMIT 100").fetchall()
                items = []
                for idx, r in enumerate(rows, 1):
                    au = int(r["aura"] or 0)
                    if au >= 50000:
                        badge, bcls = "MYTHICAL", "myth"
                    elif au >= 12000:
                        badge, bcls = "LEGENDARY", "leg"
                    elif au >= 5000:
                        badge, bcls = "EPIC", "epic"
                    elif au >= 500:
                        badge, bcls = "RARE", "rare"
                    else:
                        badge, bcls = "HUNTER", "com"
                    items.append({
                        "id": r["id"],
                        "rank": idx,
                        "name": r["display_name"] or r["username"] or "Pengguna",
                        "username": r["username"] or "",
                        "ava": r["avatar"] or "",
                        "frame": (r["frame"] if "frame" in r.keys() and r["frame"] else "fr-none"),
                        "aura": au,
                        "badge": badge,
                        "bcls": bcls
                    })
                return self.send_json(200, {"ok": True, "users": items})
            finally:
                conn.close()
        if path == "/_diag":
            return self.diag()
        # FAHMZY_SPA_CHAPTER_ROUTE: arahkan /chapter/<id> ke public/index.html agar router JS berjalan
        try:
            import urllib.parse as _up
            _raw_path = _up.unquote(_up.urlsplit(self.path).path)
            if _raw_path.startswith("/chapter/") and "." not in _raw_path.rsplit("/", 1)[-1]:
                _idx = Path(__file__).resolve().parent / "public" / "index.html"
                if _idx.exists():
                    _data = _idx.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(_data)))
                    self.end_headers()
                    try:
                        self.wfile.write(_data)
                    except (BrokenPipeError, ConnectionResetError):
                        pass
                    return
        except Exception:
            pass
        return self.static(path)

    # ---- /repo-api/ : hanya membaca dari repo GitHub sendiri ----

    def repo_api(self, rel):
        if rel.strip("/").endswith("index.json"):
            try:
                data = _build_pure_github_index()
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-cache")
                self.end_headers()
                self.wfile.write(data)
                return
            except Exception as _e:
                print("ERR repo_api index:", _e)
        if not allow("repo:" + self.ip(), 900, 60):
            return self.send_json(429, {"error": "terlalu banyak permintaan"})
        rel = rel.strip("/")
        ext = rel.rsplit(".", 1)[-1].lower() if "." in rel else ""
        if not rel or ".." in rel or "//" in rel or not SAFE_PATH.match(rel) or ext not in EXT:
            return self.send_json(404, {})
        try:
            data, _ = repo_file(rel)
        except FileNotFoundError:
            if ext == "json":
                return self.send_json(404, {})
            return self.send_bytes(404, b"", EXT[ext])
        self.send_bytes(200, data, EXT[ext], [("Cache-Control", "public, max-age=60" if ext == "json" else "public, max-age=3600")])

    def diag(self):
        if self.ip() not in ("127.0.0.1", "::1"):
            return self.send_json(403, {"error": "hanya lokal"})
        out = {"repo": REPO, "branch": BRANCH, "token_terisi": bool(TOKEN), "port": PORT,
               "web_dir": WEB_DIR, "index_html_ada": os.path.isfile(os.path.join(WEB_DIR, "index.html")),
               "google_siap": bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)}
        try:
            data, _ = repo_file("index.json")
            j = json.loads(data.decode("utf-8", "ignore"))
            out["index_json"] = {"byte": len(data), "tipe": type(j).__name__}
            if isinstance(j, dict):
                out["index_json"]["kunci"] = list(j.keys())[:20]
                for k, v in j.items():
                    if isinstance(v, list) and v and isinstance(v[0], dict):
                        out["index_json"]["daftar"] = {"kunci": k, "jumlah": len(v), "kunci_item": list(v[0].keys())[:25]}
                        break
        except Exception as ex:
            out["index_json"] = "gagal: %s %s" % (type(ex).__name__, ex)
        out["galat_terakhir"] = LAST_ERRORS[-8:]
        self.send_bytes(200, json.dumps(out, ensure_ascii=False, indent=1).encode(), "application/json; charset=utf-8",
                        [("Cache-Control", "no-store")])

    # ---- login Google ----
    def auth(self, path, qs):
        if path == "/auth/me":
            u = self.user()
            if u:
                return self.send_json(200, {"login": True, "name": u["name"], "email": u["email"]})
            return self.send_json(200, {"login": False, "ready": bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)})
        if not (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET):
            return self.send_json(503, {"error": "GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum diisi di .env"})
        if path == "/auth/google":
            state, verifier = secrets.token_urlsafe(24), secrets.token_urlsafe(64)
            tx = sign({"s": state, "v": verifier, "exp": time.time() + 600})
            q = urllib.parse.urlencode({
                "client_id": GOOGLE_CLIENT_ID, "redirect_uri": BASE_URL + "/auth/callback",
                "response_type": "code", "scope": "openid email profile", "state": state,
                "code_challenge": b64e(hashlib.sha256(verifier.encode()).digest()),
                "code_challenge_method": "S256", "prompt": "select_account"})
            return self.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + q, [self.set_cookie("fm_tx", tx, 600)])
        if path == "/auth/callback":
            tx = unsign(self.cookie("fm_tx")) if self.cookie("fm_tx") else None
            code, state = (qs.get("code") or [""])[0], (qs.get("state") or [""])[0]
            if not tx or not code or not hmac.compare_digest(tx["s"], state):
                return self.send_json(400, {"error": "state tidak valid, ulangi login"})
            try:
                body = urllib.parse.urlencode({
                    "code": code, "client_id": GOOGLE_CLIENT_ID, "client_secret": GOOGLE_CLIENT_SECRET,
                    "redirect_uri": BASE_URL + "/auth/callback", "grant_type": "authorization_code",
                    "code_verifier": tx["v"]}).encode()
                req = urllib.request.Request("https://oauth2.googleapis.com/token", data=body,
                                             headers={"Content-Type": "application/x-www-form-urlencoded"})
                tok = json.loads(STRICT.open(req, timeout=12).read())
                req = urllib.request.Request("https://openidconnect.googleapis.com/v1/userinfo",
                                             headers={"Authorization": "Bearer " + tok["access_token"]})
                info = json.loads(STRICT.open(req, timeout=12).read())
            except Exception as ex:
                note_error("login google gagal: %s %s" % (type(ex).__name__, ex))
                return self.send_json(502, {"error": "gagal menghubungi Google"})
            email = (info.get("email") or "").lower()
            if not info.get("email_verified") or not email:
                return self.send_json(403, {"error": "email Google belum terverifikasi"})
            if ALLOWED_EMAILS and email not in ALLOWED_EMAILS:
                return self.send_json(403, {"error": "akun ini tidak diizinkan"})
            name = (info.get("name") or email.split("@")[0])[:80]
            upsert_user(info["sub"], email, name, info.get("picture", ""))
            sess = sign({"sub": info["sub"], "email": email, "name": name, "exp": time.time() + SESSION_TTL})
            return self.redirect("/", [self.set_cookie("fm_session", sess, SESSION_TTL), self.set_cookie("fm_tx", "", 0)])
        self.send_json(404, {"error": "tidak ada"})

    # ---- berkas tampilan ----
    def static(self, path):
        rel = urllib.parse.unquote(path).lstrip("/")
        if any(seg.startswith(".") for seg in rel.split("/") if seg):
            return self.send_bytes(404, b"tidak ada", "text/plain; charset=utf-8")
        if rel == 'Fahmzy-manga':
            rel = ''
        elif rel.startswith('Fahmzy-manga/'):
            rel = rel[len('Fahmzy-manga/'):]
        full = os.path.realpath(os.path.join(WEB_DIR, rel))
        if rel and full.startswith(WEB_DIR + os.sep) and os.path.isfile(full):
            ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype.endswith("javascript"):
                ctype += "; charset=utf-8"
            return self.send_bytes(200, open(full, "rb").read(), ctype, [("Cache-Control", "no-cache")])
        if re.search(r"\.[a-z0-9]{2,5}$", rel, re.I):
            return self.send_bytes(404, b"tidak ada", "text/plain; charset=utf-8")
        idx = os.path.join(WEB_DIR, "index.html")
        if not os.path.isfile(idx):
            return self.send_bytes(500, ("Folder tampilan tidak ditemukan: %s" % WEB_DIR).encode(), "text/plain; charset=utf-8")
        self.send_bytes(200, open(idx, "rb").read(), "text/html; charset=utf-8", [("Cache-Control", "no-store")])


# === FAHMZY PNG BORDERS HTTP HANDLER HELPER ===
def _fahmzy_handle_border_get(handler):
    import urllib.parse, urllib.request
    parsed = urllib.parse.urlparse(handler.path)
    path = parsed.path
    if not path.startswith("/api/border/"):
        return False
    rel = urllib.parse.unquote(path[len("/api/border/"):]).lstrip("/")
    if not rel or ".." in rel:
        handler.send_bytes(403, b"Akses ditolak", "text/plain; charset=utf-8")
        return True
    b_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "api", "border")
    os.makedirs(b_dir, exist_ok=True)
    fp = os.path.join(b_dir, rel)
    if not os.path.isfile(fp):
        tok = os.environ.get("GITHUB_TOKEN", "").strip()
        repo = os.environ.get("GITHUB_REPO", "storefahmzy7-os/fahmzy-manga-api").strip()
        for branch in ("main", "master"):
            try:
                raw_u = f"https://raw.githubusercontent.com/{repo}/{branch}/api/border/{rel}"
                hdrs = {"User-Agent": "Mozilla/5.0"}
                if tok:
                    hdrs["Authorization"] = f"Bearer {tok}"
                req = urllib.request.Request(raw_u, headers=hdrs)
                with urllib.request.urlopen(req, timeout=12) as r:
                    data = r.read()
                    if data:
                        with open(fp, "wb") as out:
                            out.write(data)
                        break
            except Exception:
                continue
    if os.path.isfile(fp) and os.path.getsize(fp) > 0:
        ctype = "image/png"
        low = rel.lower()
        if low.endswith(".webp"):
            ctype = "image/webp"
        elif low.endswith((".jpg", ".jpeg")):
            ctype = "image/jpeg"
        elif low.endswith(".gif"):
            ctype = "image/gif"
        elif low.endswith(".svg"):
            ctype = "image/svg+xml"
        with open(fp, "rb") as f:
            handler.send_bytes(200, f.read(), ctype)
        return True
    handler.send_bytes(404, b"Border tidak ditemukan", "text/plain; charset=utf-8")
    return True

# === FAHMZY LIVE KOMIK API HOOK (LOCAL ONLY) ===
def _fz_serve_komik_api(handler):
    import json as _j
    import urllib.parse as _up
    raw_path = getattr(handler, "path", "") or ""
    parsed = _up.urlparse(raw_path)
    path_only = parsed.path or ""
    if path_only not in ("/api/komik", "/api/index.json", "/index.json"):
        return False
    qs = _up.parse_qs(parsed.query or "")
    if qs.get("refresh", [""])[0].lower() in ("1", "true", "yes"):
        try:
            _GH_PURE_CACHE["ts"] = 0
            _GH_PURE_CACHE["payload"] = None
        except Exception:
            pass
    try:
        payload = _build_pure_github_index()
        if isinstance(payload, str):
            payload = payload.encode("utf-8")
        handler.send_response(200)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Cache-Control", "no-store, max-age=0")
        handler.send_header("Content-Length", str(len(payload)))
        handler.end_headers()
        handler.wfile.write(payload)
        return True
    except Exception as e:
        err_body = _j.dumps({"error": str(e)}).encode("utf-8")
        handler.send_response(502)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(err_body)))
        handler.end_headers()
        handler.wfile.write(err_body)
        return True
# === END FAHMZY LIVE KOMIK API HOOK ===

def _fahmzy_handle_border_post(handler):
    import urllib.parse
    p = urllib.parse.urlparse(handler.path).path
    if p == "/api/fahmzy/border":
        base_dir = os.path.dirname(os.path.abspath(__file__))
        sfile = os.path.join(base_dir, "border", "equipped_border.json")
        clen = int(handler.headers.get("Content-Length", "0") or 0)
        body_raw = handler.rfile.read(clen) if clen > 0 else b"{}"
        with open(sfile, "wb") as f:
            f.write(body_raw)
        resp = b'{"ok":true}'
        handler.send_response(200)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(resp)))
        handler.end_headers()
        handler.wfile.write(resp)
        return True
    return False

if __name__ == "__main__":
    print("FAHMZY MANGA aktif di", BASE_URL)
    print("Repo:", REPO, "| token:", "terisi" if TOKEN else "KOSONG (hanya repo publik)",
          "| login Google:", "siap" if GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET else "belum diatur")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
