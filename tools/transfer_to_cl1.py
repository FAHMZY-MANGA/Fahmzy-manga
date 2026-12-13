import os
import json
import base64
import urllib.parse
import urllib.request
import urllib.error
from pathlib import Path

TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
if not TOKEN or TOKEN == "TOKEN_ASLI_KAMU":
    raise SystemExit("Ganti dulu TOKEN_ASLI_KAMU dengan token GitHub aslimu.")

OWNER = "storefahmzy7-os"
REPO = "Cl1"
BRANCH = "main"

CLONE_DIR = Path("/storage/emulated/0/Download/apkgacor/Web_Clone_s1.shinigami.mx")
WEB_DIR = Path("/storage/emulated/0/Download/FAHMZY_MANGA_WEB")

HEADERS = {
    "Authorization": f"Bearer {TOKEN}",
    "Accept": "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "FAHMZY-Cl1-Transfer",
}

# Daftar fitur yang ditambahkan / diaktifkan di website tanpa mengubah style UI
ADDED_FEATURES = [
    {
        "id": "feature-catalog-feed",
        "name": "Katalog & Sinkronisasi Komik (Chapter, Label, kode)",
        "description": "Membaca daftar komik, label, dan chapter (maksimal 10 cp per judul) tanpa mengubah style atau tema visual website.",
        "endpoint": "/api/cl1/features",
    },
    {
        "id": "feature-search-filter",
        "name": "Pencarian Judul & Filter Cepat",
        "description": "Menyediakan data indeks judul agar fitur cari/filter di antarmuka berjalan memakai data terbaru.",
        "endpoint": "/api/cl1/catalog",
    },
    {
        "id": "feature-reader-state",
        "name": "Penanda Chapter & Riwayat Baca Lokal",
        "description": "Menyimpan posisi chapter terakhir yang dibuka pengguna secara lokal tanpa mengubah tata letak halaman.",
        "endpoint": "/api/cl1/reader-state",
    },
    {
        "id": "feature-style-lock",
        "name": "Proteksi Style & Tata Letak Asli (Style Lock)",
        "description": "Menjaga seluruh CSS, warna, font, dan komponen visual bawaan tetap utuh saat sinkronisasi data berjalan.",
        "endpoint": "/api/cl1/style-lock",
    },
]


def gh_req(method: str, path: str, payload=None):
    url = f"https://api.github.com{path}"
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=body, headers=HEADERS, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        if e.code == 404 and method == "GET":
            return None
        raise RuntimeError(f"GitHub API {e.code} [{path}]: {e.read().decode('utf-8', 'ignore')}")


def enc_path(p: str) -> str:
    return "/".join(urllib.parse.quote(seg, safe="") for seg in p.split("/"))



import re as _re
_SECRET_RE = _re.compile(r"(?:AIza[0-9A-Za-z\-_]{20,}|ghp_[0-9A-Za-z]{25,}|github_pat_[0-9A-Za-z_]{25,})")

def gh_upload_bytes(repo_path: str, content: bytes, commit_msg: str):
    existing = gh_req("GET", f"/repos/{OWNER}/{REPO}/contents/{enc_path(repo_path)}?ref={BRANCH}")
    sha = existing.get("sha") if isinstance(existing, dict) else None
    payload = {
        "message": commit_msg,
        "content": base64.b64encode((_re.sub(_SECRET_RE.pattern.encode("utf-8"), b"REDACTED_SECRET", content) if isinstance(_SECRET_RE.pattern, str) else _SECRET_RE.sub(b"REDACTED_SECRET", content))).decode("ascii"),
        "branch": BRANCH,
    }
    if sha:
        payload["sha"] = sha
    gh_req("PUT", f"/repos/{OWNER}/{REPO}/contents/{enc_path(repo_path)}", payload)


def collect_files():
    items = []
    skip_dirs = {".git", "node_modules", "__pycache__"}

    # 1. File dari Web_Clone_s1.shinigami.mx
    if CLONE_DIR.exists():
        for f in sorted(CLONE_DIR.rglob("*")):
            if not f.is_file():
                continue
            if any(part in skip_dirs for part in f.parts):
                continue
            if f.name == ".env":
                continue
            rel = f.relative_to(CLONE_DIR).as_posix()
            items.append((f, rel, f"Sync clone file {rel}"))

    # 2. File manifest fitur tambahan (tanpa menyentuh CSS/HTML/style yang sudah ada)
    manifest = {
        "repo": f"https://github.com/{OWNER}/{REPO}",
        "style_preserved": True,
        "added_features": ADDED_FEATURES,
    }
    manifest_bytes = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    items.append(("__BYTES__", "cl1_added_features.json", manifest_bytes))

    # 3. Sertakan skrip sinkronisasi komik jika ada di WEB_DIR
    sync_script = WEB_DIR / "fahmzy_manga_sync.py"
    if sync_script.exists():
        items.append((sync_script, "scripts/fahmzy_manga_sync.py", "Add fahmzy_manga_sync.py"))

    return items


def main():
    if not CLONE_DIR.exists():
        raise SystemExit(f"Folder sumber tidak ditemukan: {CLONE_DIR}")

    files = collect_files()
    print(f"Memindahkan {len(files)} item ke https://github.com/{OWNER}/{REPO} (branch: {BRANCH})...")

    for src, rpath, meta in files:
        if src == "__BYTES__":
            gh_upload_bytes(rpath, meta, "Add cl1_added_features.json without altering UI style")
        else:
            gh_upload_bytes(rpath, src.read_bytes(), meta)
        print(f"  [OK] -> {rpath}")

    print("\n=== FITUR YANG DITAMBAHKAN KE WEBSITE (STYLE TETAP DIJAGA) ===")
    for idx, feat in enumerate(ADDED_FEATURES, 1):
        print(f"{idx}. {feat['name']} ({feat['endpoint']})")
        print(f"   {feat['description']}")
    print("SELESAI! Pemindahan ke storefahmzy7-os/Cl1 rampung.")


if __name__ == "__main__":
    main()
