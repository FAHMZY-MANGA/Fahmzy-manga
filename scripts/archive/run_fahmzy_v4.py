#!/usr/bin/env python3
# Runner terpadu FAHMZY MANGA:
# - Memuat shinigami_patch.py & shinigami_patch_v2.py ke app_fahmzy
# - Menyaring banner/iklan/GIF di /shngm-img/ dan /repo-api/ menjadi PNG transparan 1000x1
# Jalankan: python3 -u run_fahmzy_v4.py
import os, sys, io, json, struct, zlib, hashlib, importlib
import urllib.parse as _up

HERE = os.path.dirname(os.path.abspath(__file__))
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


def install(mod):
    if not hasattr(mod, "_FZ_BANNERS"):
        mod._FZ_BANNERS = BANNERS
    if not hasattr(mod, "_fz_md5"):
        def _fz_md5(u):
            try:
                raw, _ = mod._shngm_get(u)
                return hashlib.md5(raw).hexdigest() if raw else ""
            except Exception:
                return ""
        mod._fz_md5 = _fz_md5

    for p_name in ("shinigami_patch.py", "shinigami_patch_v2.py"):
        p_path = os.path.join(HERE, p_name)
        if os.path.isfile(p_path):
            try:
                exec(compile(open(p_path, encoding="utf-8").read(), p_name, "exec"), mod.__dict__)
            except Exception as e:
                print("[patch warn]", p_name, e)

    if hasattr(mod, "_fz_sh_index"):
        mod._build_pure_github_index = lambda: mod._fz_sh_index()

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
        clean_path = self.path.split("?")[0]
        if clean_path == "/_fz_status":
            try:
                n = len(json.loads(mod._fz_sh_index())["komik"]) if hasattr(mod, "_fz_sh_index") else 0
                body = {"sumber": "shinigami+filter", "judul": n, "hash_banner": len(BANNERS)}
            except Exception as e:
                body = {"sumber": "shinigami+filter", "error": str(e)}
            raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
            return reply(self, 200, "application/json; charset=utf-8", raw, "no-cache")

        if hasattr(mod, "_fz_sh_route") and mod._fz_sh_route(self):
            return

        path = _up.unquote(_up.urlsplit(self.path).path)
        low = path.lower()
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
        return orig_get(self)

    mod.Handler.do_GET = do_get


if __name__ == "__main__":
    sys.path.insert(0, HERE)
    m = importlib.import_module("app_fahmzy")
    install(m)
    print("FAHMZY MANGA (terpadu + filter iklan) aktif di", m.BASE_URL, "| hash banner:", len(BANNERS))
    m.ThreadingHTTPServer(("127.0.0.1", m.PORT), m.Handler).serve_forever()
