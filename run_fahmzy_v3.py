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
mod.ThreadingHTTPServer((host, port), mod.Handler).serve_forever()
