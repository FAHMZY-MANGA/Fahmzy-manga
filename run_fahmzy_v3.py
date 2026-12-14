#!/usr/bin/env python3
# Jalankan:   python -u run_fahmzy_v3.py
# Satu folder dengan app_fahmzy.py, shinigami_patch.py, shinigami_patch_v2.py.
# Semua jalur katalog lama (GitHub) dialihkan ke API Shinigami.
import importlib
import json
import os
import sys


def overwrite_file(target_path, content, encoding="utf-8"):
    parent = os.path.dirname(os.path.abspath(target_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(target_path, "w", encoding=encoding) as fp:
        fp.write(content)
    return target_path


here = os.path.dirname(os.path.abspath(__file__))
if here not in sys.path:
    sys.path.insert(0, here)
mod = importlib.import_module("app_fahmzy")

for name in ("shinigami_patch.py", "shinigami_patch_v2.py"):
    patch_file = os.path.join(here, name)
    if os.path.exists(patch_file):
        with open(patch_file, encoding="utf-8") as f:
            exec(compile(f.read(), name, "exec"), mod.__dict__)

setattr(mod, "overwrite_file", overwrite_file)

# Alihkan SEMUA pembuat katalog lama ke Shinigami, apa pun jalur yang dipakai tampilan.
if hasattr(mod, "_fz_sh_index"):
    mod._build_pure_github_index = lambda: mod._fz_sh_index()

_orig_get = mod.Handler.do_GET


def _do_get(self):
    if self.path.split("?")[0] == "/_fz_status":
        try:
            n = len(json.loads(mod._fz_sh_index())["komik"])
            body = {"sumber": "shinigami", "judul": n, "hash_banner": len(getattr(mod, "_FZ_BANNERS", []))}
        except Exception as e:
            body = {"sumber": "shinigami", "error": str(e)}
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
        return
    if hasattr(mod, "_fz_sh_route") and mod._fz_sh_route(self):
        return
    return _orig_get(self)


mod.Handler.do_GET = _do_get

try:
    mod._shngm_get(mod.SHNGM_API + "/manga/list?page=1&page_size=1")
    n = len(json.loads(mod._fz_sh_index(force=True))["komik"])
    print("[fahmzy] Katalog Shinigami:", n, "judul")
except Exception as e:
    print("[fahmzy] GAGAL ambil katalog Shinigami:", e)

host = getattr(mod, "HOST", "127.0.0.1")
port = getattr(mod, "PORT", 8080)
base_url = getattr(mod, "BASE_URL", f"http://{host}:{port}")

print("FAHMZY MANGA (sumber: Shinigami) aktif di", base_url)

# === OVERRIDE KATALOG 530 JUDUL LOKAL ===
import json as _fz_j530, os as _fz_o530
def _fz_local_530_bytes():
    for _cand in ("public/fahmzy_local_catalog.json", "web/fahmzy_local_catalog.json", "public/index.json", "web/index.json"):
        if _fz_o530.path.exists(_cand):
            with open(_cand, "rb") as _f:
                return _f.read()
    return b'{"komik":[],"series":[]}'


# === AUTO-SYNC KATALOG BARU DARI GITHUB SETIAP 10 MENIT ===
import time as _fz_t530, urllib.request as _fz_ur530
_FZ_LAST_GH_SYNC = [0.0]

def _fz_maybe_refresh_catalog():
    now = _fz_t530.time()
    if now - _FZ_LAST_GH_SYNC[0] < 600:
        return
    _FZ_LAST_GH_SYNC[0] = now
    try:
        req = _fz_ur530.Request(
            "https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/index.json",
            headers={"User-Agent": "fahmzy-auto-sync"}
        )
        with _fz_ur530.urlopen(req, timeout=10) as r:
            gh_d = _fz_j530.loads(r.read().decode("utf-8", "ignore"))
        gh_arr = gh_d.get("komik") or gh_d.get("series") or (gh_d if isinstance(gh_d, list) else [])
        if not gh_arr:
            return
        cur_d = _fz_j530.loads(_fz_local_530_bytes().decode("utf-8", "ignore"))
        cur_arr = cur_d.get("komik") or cur_d.get("series") or []
        by_key = {}
        for item in cur_arr + gh_arr:
            if not isinstance(item, dict):
                continue
            k = str(item.get("folder") or item.get("title") or "").strip().lower().replace("’", "'")
            if not k or "shinigami rank" in k:
                continue
            if k not in by_key:
                by_key[k] = item
            else:
                by_key[k].update({kk: vv for kk, vv in item.items() if vv})
        merged_list = sorted(by_key.values(), key=lambda x: str(x.get("title") or "").lower())
        if len(merged_list) > len(cur_arr):
            new_raw = _fz_j530.dumps({"komik": merged_list, "series": merged_list, "total_komik": len(merged_list)}, ensure_ascii=False).encode("utf-8")
            for _out in ("public/fahmzy_local_catalog.json", "web/fahmzy_local_catalog.json", "public/index.json", "web/index.json"):
                if _fz_o530.path.exists(_out):
                    with open(_out, "wb") as _wf:
                        _wf.write(new_raw)
            print(f"[fahmzy] Auto-sync katalog bertambah: {len(cur_arr)} -> {len(merged_list)} judul")
    except Exception:
        pass

def _fz_sh_index_530(q="", force=False):
    _fz_maybe_refresh_catalog()
    raw = _fz_local_530_bytes()
    if not q:
        return raw
    d = _fz_j530.loads(raw.decode("utf-8", "ignore"))
    arr = d.get("komik") or d.get("series") or []
    ql = q.strip().lower()
    filt = [x for x in arr if ql in str(x.get("title") or x.get("folder") or "").lower()]
    return _fz_j530.dumps({"komik": filt, "series": filt, "total_komik": len(filt)}, ensure_ascii=False).encode("utf-8")

mod._fz_sh_index = _fz_sh_index_530
mod._build_pure_github_index = lambda: _fz_sh_index_530().decode("utf-8", "ignore")

mod.ThreadingHTTPServer((host, port), mod.Handler).serve_forever()
