# ============================================================================
# FAHMZY x SHINIGAMI - sumber komik tunggal (GitHub api/komik tidak dipakai lagi)
#
# CARA PASANG di app_fahmzy.py (2 langkah):
#   1) Tempel SELURUH blok di bawah garis ini tepat SEBELUM baris:
#          if __name__ == "__main__":
#   2) Di dalam class Handler, method do_GET, tambahkan SATU baris paling atas:
#          if _fz_sh_route(self): return
#
# Yang TIDAK diubah: login, forum, profil, bingkai (api/border tetap dari GitHub).
# Memakai fungsi yang sudah ada di file: _shngm_get, _map_shngm_manga, SHNGM_API,
# handle_shinigami_proxy, _json, _uparse.
# ============================================================================
import os
import time
import json
import os
import time
import json
import hashlib as _hl

_FZ_SH_CACHE = {"index": (0, None), "info": {}}
_FZ_MD5 = {}
_FZ_BANNER_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "banner_hashes.json")
try:
    _FZ_BANNERS = set(json.load(open(_FZ_BANNER_FILE, encoding="utf-8")))
except Exception:
    _FZ_BANNERS = set()


def _fz_sh_json(url):
    raw, _ = _shngm_get(url)
    return _json.loads(raw.decode("utf-8", "ignore"))


def _fz_sh_index(q="", force=False):
    now = time.time()
    if not q and not force:
        ts, payload = _FZ_SH_CACHE["index"]
        if payload and now - ts < 600:
            return payload
    items = {}
    page = 1
    max_page = 1 if q else 40
    while page <= max_page:
        url = f"{SHNGM_API}/manga/list?page={page}&page_size=48&sort=latest&sort_order=desc"
        if q:
            url += "&q=" + _uparse.quote(q)
        try:
            rows = _fz_sh_json(url).get("data") or []
        except Exception:
            break
        added = 0
        for r in rows:
            m = _map_shngm_manga(r)
            if m["manga_id"] and m["manga_id"] not in items:
                items[m["manga_id"]] = m
                added += 1
        if not rows or added == 0:
            break
        page += 1
    if not items:
        raise RuntimeError("Katalog Shinigami kosong")
    lst = list(items.values())
    payload = _json.dumps({"komik": lst, "series": lst}, ensure_ascii=False).encode("utf-8")
    if not q:
        _FZ_SH_CACHE["index"] = (now, payload)
    return payload


def _fz_sh_info(mid):
    hit = _FZ_SH_CACHE["info"].get(mid)
    if hit and time.time() - hit[0] < 300:
        return hit[1]
    q = _uparse.quote(mid)
    det = _fz_sh_json(f"{SHNGM_API}/manga/detail/{q}").get("data") or {}
    rows = _fz_sh_json(
        f"{SHNGM_API}/chapter/{q}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=desc"
    ).get("data") or []
    chapters = []
    for c in rows:
        cid = str(c.get("chapter_id") or "")
        n = c.get("chapter_number") or 0
        ch_title = c.get("chapter_title") or f"Chapter {n}"
        chapters.append({
            "id": cid,
            "chapter_id": cid,
            "folder_chapter": f"cp{n}",
            "chapter_number": n,
            "number": n,
            "label": f"Chapter {n}",
            "name": f"Chapter {n}",
            "title": ch_title,
            "folder": f"cp{n}",
            "label_image": str(c.get("label_image") or ""),
            "total_pages": int(c.get("total_pages") or 0),
            "created_at": c.get("release_date") or "",
        })
    base_info = _map_shngm_manga(det) if callable(globals().get("_map_shngm_manga")) else {}
    title_val = str(
        base_info.get("title")
        or det.get("title")
        or det.get("name")
        or mid
    )
    folder_val = str(base_info.get("folder") or title_val)
    desc_val = str(
        base_info.get("description")
        or det.get("description")
        or det.get("synopsis")
        or ""
    )
    info = dict(base_info)
    info.update({
        "manga_id": str(base_info.get("manga_id") or det.get("manga_id") or mid),
        "title": title_val,
        "folder": folder_val,
        "cover": str(
            base_info.get("cover")
            or det.get("cover")
            or f"api/komik/{folder_val}/Label/cover.jpg"
        ),
        "country_id": str(
            base_info.get("country_id")
            or det.get("country_id")
            or det.get("country")
            or ""
        ),
        "rating": str(
            base_info.get("rating")
            or det.get("rating")
            or ""
        ),
        "description": desc_val,
        "total_chapters": len(chapters) if chapters else int(
            base_info.get("total_chapters") or det.get("total_chapters") or 0
        ),
        "chapters": chapters,
        "synopsis": str(
            det.get("synopsis")
            or base_info.get("synopsis")
            or desc_val
        ),
    })
    _FZ_SH_CACHE["info"][mid] = (time.time(), info)
    return info

def _fz_sh_chapter_images(cid):
    d = _fz_sh_json(f"{SHNGM_API}/chapter/detail/{_uparse.quote(str(cid))}").get("data") or {}
    ch = d.get("chapter") or {}
    base = (d.get("base_url") or "https://delivery.shngm.id").rstrip("/")
    path = (ch.get("path") or "").strip("/")
    return [base + "/" + path + "/" + fn for fn in (ch.get("data") or [])]


def _fz_md5(url):
    if url not in _FZ_MD5:
        data, _ = _shngm_get(url)
        _FZ_MD5[url] = _hl.md5(data).hexdigest()
    return _FZ_MD5[url]


def _fz_strip_banners(urls, get_sibling):
    """Buang banner awal & akhir. Banner dikenali dari hash gambar: gambar yang
    sama persis di ujung dua chapter berbeda = banner. Hash disimpan di
    banner_hashes.json supaya chapter berikutnya langsung bersih."""
    if len(urls) < 3:
        return urls
    ends = [0, len(urls) - 1]
    hs = {}
    for i in ends:
        try:
            hs[i] = _fz_md5(urls[i])
        except Exception:
            hs[i] = ""
    if any(h and h not in _FZ_BANNERS for h in hs.values()):
        sib = None
        try:
            sib = get_sibling()
        except Exception:
            sib = None
        if sib and len(sib) >= 3:
            changed = False
            for i, j in ((0, 0), (len(urls) - 1, len(sib) - 1)):
                try:
                    if hs[i] and hs[i] not in _FZ_BANNERS and _fz_md5(sib[j]) == hs[i]:
                        _FZ_BANNERS.add(hs[i])
                        changed = True
                except Exception:
                    pass
            if changed:
                try:
                    with open(_FZ_BANNER_FILE, "w", encoding="utf-8") as f:
                        json.dump(sorted(_FZ_BANNERS), f)
                except Exception:
                    pass
    return [u for idx, u in enumerate(urls) if not (idx in ends and hs.get(idx) in _FZ_BANNERS)]


def _fz_sh_pages(mid, key):
    chs = _fz_sh_info(mid).get("chapters") or []
    target = next((c for c in chs if c["chapter_id"] == key or c["folder_chapter"] == key), None)
    if not target:
        return []
    imgs = _fz_sh_chapter_images(target["chapter_id"])

    def _sib():
        if len(chs) < 2:
            return None
        k = chs.index(target)
        other = chs[k + 1] if k + 1 < len(chs) else chs[k - 1]
        return _fz_sh_chapter_images(other["chapter_id"])

    imgs = _fz_strip_banners(imgs, _sib)
    return ["/shngm-img/" + _uparse.quote(u, safe="") for u in imgs]


def _fz_sh_route(handler):
    p = _uparse.urlsplit(handler.path)
    path = _uparse.unquote(p.path)
    qs = dict(_uparse.parse_qsl(p.query))

    def out(data, ctype="application/json; charset=utf-8", code=200, cache="no-store"):
        if isinstance(data, (dict, list)):
            data = _json.dumps(data, ensure_ascii=False).encode("utf-8")
        handler.send_response(code)
        handler.send_header("Content-Type", ctype)
        handler.send_header("Content-Length", str(len(data)))
        handler.send_header("Cache-Control", cache)
        handler.end_headers()
        try:
            handler.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass
        return True

    if path.startswith("/shngm-img/"):
        try:
            data, ctype = handle_shinigami_proxy(handler.path)
            return out(data, ctype, 200, "public, max-age=86400")
        except Exception:
            return out(b"", "image/jpeg", 404)

    rel = None
    if path.startswith("/repo-api/"):
        rel = path[len("/repo-api/"):]
    elif path in ("/api/komik", "/api/index.json", "/index.json"):
        rel = "index.json"
    if rel is None:
        return False
    rel = rel.lstrip("/")
    if rel.startswith("api/"):
        rel = rel[4:]
    if rel.startswith("border"):
        return False  # bingkai tetap lewat jalur lama (api/border di GitHub)
    segs = [s for s in rel.split("/") if s]
    try:
        if not segs or (segs[-1] == "index.json" and len(segs) <= 2):
            return out(_fz_sh_index(qs.get("q", "").strip(), qs.get("refresh", "").lower() in ("1", "true", "yes")))
        if segs[0] == "komik":
            segs = segs[1:]
        if not segs:
            return out(_fz_sh_index())
        mid = segs[0]
        if len(segs) >= 3 and segs[1] == "kode":
            name = segs[2][:-5] if segs[2].lower().endswith(".json") else segs[2]
            if name.lower() == "info":
                return out(_fz_sh_info(mid))
            return out({"pages": _fz_sh_pages(mid, name)})
        if len(segs) == 1:
            return out(_fz_sh_info(mid))
        return out({"ok": False, "error": "tidak dikenali"}, code=404)
    except Exception as e:
        return out({"ok": False, "error": str(e)}, code=502)
# === END FAHMZY x SHINIGAMI ===
