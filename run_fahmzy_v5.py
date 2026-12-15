#!/usr/bin/env python3
# Jalankan: python3 -u run_fahmzy_v5.py
import os, sys, io, re, json, struct, zlib, hashlib, importlib
import urllib.parse as _up, urllib.request as _ur

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ["FAHMZY_BASE_DIR"] = HERE

BANNER_FILE = os.path.join(HERE, "banner_hashes.json")
IMG_EXT = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif")
SKIP_PARTS = ("/label/", "/border/", "/avatar", "/cover")
MIN_RATIO, MAX_H = 0.22, 260
BANNERS, SEEN = set(), {}
try:
    BANNERS = set(json.load(open(BANNER_FILE, encoding="utf-8")))
except Exception:
    pass


def _chunk(t, d):
    return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)


def blank_png():
    raw = b"\x00" + b"\x00\x00\x00\x00" * 1000
    return (b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", struct.pack(">IIBBBBB", 1000, 1, 8, 6, 0, 0, 0))
            + _chunk(b"IDAT", zlib.compress(raw)) + _chunk(b"IEND", b""))


BLANK = blank_png()


def dims(b):
    try:
        if b[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", b[16:24]); return w, h
        if b[:2] == b"\xff\xd8":
            i = 2
            while i < len(b) - 9:
                if b[i] != 0xFF:
                    i += 1; continue
                m = b[i + 1]
                if m in (0xD8, 0x01) or 0xD0 <= m <= 0xD7:
                    i += 2; continue
                if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack(">HH", b[i + 5:i + 9]); return w, h
                i += 2 + struct.unpack(">H", b[i + 2:i + 4])[0]
        if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
            c = b[12:16]
            if c == b"VP8X":
                return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
            if c == b"VP8 ":
                w, h = struct.unpack("<HH", b[26:30]); return w & 0x3fff, h & 0x3fff
            if c == b"VP8L":
                bits = int.from_bytes(b[21:25], "little"); return (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1
    except Exception:
        pass
    return 0, 0


def is_ad(data, path):
    if path.lower().endswith(".gif") or data[:4] == b"GIF8":
        return True
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP" and data[12:16] == b"VP8X" and len(data) > 20 and data[20] & 2:
        return True
    if data[:8] == b"\x89PNG\r\n\x1a\n" and b"acTL" in data[:2048]:
        return True
    h = hashlib.md5(data).hexdigest()
    if h in BANNERS:
        return True
    w, hh = dims(data)
    if w and hh and hh / w < MIN_RATIO and hh < MAX_H:
        return True
    s = SEEN.setdefault(h, set())
    s.add(path)
    if len(s) >= 3:
        BANNERS.add(h)
        try:
            json.dump(sorted(BANNERS), open(BANNER_FILE, "w", encoding="utf-8"))
        except Exception:
            pass
        return True
    return False


class Cap:
    def __init__(self):
        self.code, self.hdrs, self.wfile = 200, [], io.BytesIO()

    def send_response(self, code, msg=None): self.code = code
    def send_header(self, k, v): self.hdrs.append((k, v))
    def end_headers(self): pass


UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)


def build_merged_catalog():
    merged = {}
    for rel in ("web/fahmzy_local_catalog.json", "web/index.json", "api/index.json"):
        fp = os.path.join(HERE, rel)
        if not os.path.isfile(fp):
            continue
        try:
            d = json.load(open(fp, encoding="utf-8"))
            arr = d if isinstance(d, list) else (d.get("series") or d.get("items") or d.get("komik") or d.get("data") or [])
            for item in arr:
                if not isinstance(item, dict):
                    continue
                k = str(item.get("manga_id") or item.get("id") or item.get("folder") or item.get("title") or "").strip().lower()
                if k and k not in merged:
                    merged[k] = item
        except Exception:
            pass
    return list(merged.values())


def chapter_pages(mod, cid):
    raw = mod._shngm_get(mod.SHNGM_API + "/chapter/detail/" + _up.quote(str(cid)))[0]
    d = json.loads(raw.decode("utf-8", "ignore")).get("data") or {}
    ch = d.get("chapter") or {}
    base = (d.get("base_url") or ch.get("base_url") or "https://delivery.shngm.id").rstrip("/")
    path = (ch.get("path") or "").strip("/")
    out = []
    for fn in (ch.get("data") or []):
        fstr = str(fn).strip()
        if not fstr:
            continue
        full_u = fstr if fstr.startswith(("http://", "https://")) else (base + "/" + path + "/" + fstr.lstrip("/"))
        out.append("/shngm-img/" + _up.quote(full_u, safe=""))
    return out


def id_from_info(mod, title, key):
    info = {}
    try:
        cap = Cap()
        mod._fahmzy_proxy_repo(cap, "komik/" + title + "/kode/info.json")
        if cap.code == 200 and cap.wfile.getvalue():
            info = json.loads(cap.wfile.getvalue())
    except Exception:
        pass
    if not info.get("chapters"):
        try:
            u = "https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/komik/" + _up.quote(title) + "/kode/info.json"
            req = _ur.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            with _ur.urlopen(req, timeout=10) as r:
                info = json.loads(r.read().decode("utf-8", "ignore"))
        except Exception:
            pass
    n = re.sub(r"^cp", "", key, flags=re.I).replace("_", ".")
    for c in info.get("chapters") or []:
        cid = c.get("chapter_id") or c.get("id")
        fol = str(c.get("folder_chapter") or c.get("folder") or "")
        num = str(c.get("chapter_number") or c.get("number") or "")
        if cid and (fol == key or (n and (num == n or num.rstrip("0").rstrip(".") == n.rstrip("0").rstrip(".")))):
            return str(cid)
    return None


def install(mod):
    orig_get = mod.Handler.do_GET

    def reply(self, code, ctype, body, cache):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_get(self):
        path = _up.unquote(_up.urlsplit(self.path).path)
        low = path.lower()
        segs = [x for x in path.split("/") if x]

        # 1. Gabungkan semua katalog (530+ judul) untuk /index.json & /repo-api/index.json
        if low in ("/index.json", "/fahmzy_local_catalog.json", "/repo-api/index.json", "/api/index.json"):
            items = build_merged_catalog()
            if items:
                body = json.dumps({"series": items, "items": items, "total": len(items)}, ensure_ascii=False).encode("utf-8")
                return reply(self, 200, "application/json; charset=utf-8", body, "no-store")

        # 2. Baca chapter langsung lewat chapter_id tanpa butuh cpN.json
        if low.startswith("/repo-api/") and low.endswith(".json") and "/kode/" in low and not low.endswith("/info.json") and len(segs) >= 5:
            key = segs[-1][:-5]
            try:
                cid = key if UUID.fullmatch(key) else id_from_info(mod, segs[2], key)
                pages = chapter_pages(mod, cid) if cid else []
            except Exception:
                pages = []
            if pages:
                body = json.dumps({"ok": True, "chapter_id": cid, "pages": pages, "images": pages}, ensure_ascii=False).encode("utf-8")
                return reply(self, 200, "application/json; charset=utf-8", body, "no-store")

        # 3. Filter iklan pada gambar /shngm-img/ dan /repo-api/ (sama seperti v4)
        is_img = low.endswith(IMG_EXT) and not any(p in low for p in SKIP_PARTS)
        if is_img and low.startswith("/shngm-img/"):
            try:
                data, ctype = mod.handle_shinigami_proxy(self.path)
            except Exception:
                return reply(self, 404, "image/jpeg", b"", "no-store")
            if is_ad(data, path):
                return reply(self, 200, "image/png", BLANK, "public, max-age=3600")
            return reply(self, 200, ctype, data, "public, max-age=3600")
        if is_img and low.startswith("/repo-api/"):
            cap = Cap()
            mod._fahmzy_proxy_repo(cap, _up.urlsplit(self.path).path[len("/repo-api/"):])
            body = cap.wfile.getvalue()
            ctype = dict((k.lower(), v) for k, v in cap.hdrs).get("content-type", "image/jpeg")
            if cap.code == 200 and body and is_ad(body, path):
                return reply(self, 200, "image/png", BLANK, "public, max-age=3600")
            return reply(self, cap.code, ctype, body, "public, max-age=3600")

        # 4. Endpoint lainnya (/shngm-api/, halaman web, dll) ditangani asli oleh app_fahmzy.py seperti v4
        return orig_get(self)

    mod.Handler.do_GET = do_get


if __name__ == "__main__":
    sys.path.insert(0, HERE)
    m = importlib.import_module("app_fahmzy")
    install(m)
    print("FAHMZY MANGA v5 (530+ katalog + chapter ID + filter iklan) aktif di", m.BASE_URL)
    m.ThreadingHTTPServer(("127.0.0.1", m.PORT), m.Handler).serve_forever()
