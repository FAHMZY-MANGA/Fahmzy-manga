from pathlib import Path
import subprocess
import urllib.request
import urllib.error

files = [
    "web/fahmzy_ghpages_bridge.js",
    "web/fahmzy.js",
    "web/fahmzy_borders_loader.js",
    "public/fahmzy_ghpages_bridge.js",
    "public/fahmzy.js",
    "public/fahmzy_borders_loader.js",
]

print("=== 1. CEK SINTAKS (node --check) ===")
all_ok = True
for rel in files:
    p = Path(rel)
    if not p.exists():
        print(f"MISSING : {rel}")
        all_ok = False
        continue
    res = subprocess.run(["node", "--check", rel], capture_output=True, text=True)
    if res.returncode == 0:
        print(f"PASS    : {rel} ({len(p.read_text(encoding='utf-8', errors='ignore').splitlines())} baris)")
    else:
        print(f"FAIL    : {rel}")
        print(res.stderr.strip())
        all_ok = False

print("\n=== 2. CEK HTTP SERVER (127.0.0.1:8080) ===")
urls = [
    "http://127.0.0.1:8080/",
    "http://127.0.0.1:8080/Fahmzy-manga/fahmzy_ghpages_bridge.js",
    "http://127.0.0.1:8080/Fahmzy-manga/fahmzy.js",
    "http://127.0.0.1:8080/Fahmzy-manga/fahmzy_borders_loader.js",
]
for u in urls:
    try:
        with urllib.request.urlopen(u, timeout=3) as resp:
            body = resp.read()
            print(f"HTTP {resp.status}: {u} ({len(body)} bytes)")
    except urllib.error.URLError as e:
        print(f"DOWN    : {u} -> {e.reason}")
        break

print("\nHASIL AKHIR:", "SIAP DIJALANKAN" if all_ok else "MASIH ADA ERROR")
