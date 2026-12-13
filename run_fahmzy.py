#!/usr/bin/env python3
import importlib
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

patch_path = os.path.join(here, "shinigami_patch.py")
if os.path.exists(patch_path):
    with open(patch_path, "r", encoding="utf-8") as f:
        exec(compile(f.read(), "shinigami_patch.py", "exec"), mod.__dict__)

setattr(mod, "overwrite_file", overwrite_file)

_orig_get = mod.Handler.do_GET


def _do_get(self):
    if hasattr(mod, "_fz_sh_route") and mod._fz_sh_route(self):
        return
    return _orig_get(self)


mod.Handler.do_GET = _do_get

host = getattr(mod, "HOST", "127.0.0.1")
port = getattr(mod, "PORT", 8080)
base_url = getattr(mod, "BASE_URL", f"http://{host}:{port}")

print(f"FAHMZY MANGA (sumber: Shinigami) aktif di {base_url}")
mod.ThreadingHTTPServer((host, port), mod.Handler).serve_forever()
