import json, os, re, time, urllib.parse, urllib.request
from pathlib import Path

OWNER = "storefahmzy7-os"
REPO = "fahmzy-manga-api"
OUT_ROOT = Path("/sdcard/Download/FAHMZY_LABEL_ORIGINAL")
IMG_EXTS = (".jpg", ".jpeg", ".png", ".webp")

def sanitize_folder_name(name: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|]+', " ", name or "").strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned or "Tanpa Nama Komik"

def get_token() -> str:
    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
    if tok:
        return tok.strip()
    for env_p in [Path(".env"), Path("../.env"), Path.home() / ".env"]:
        if env_p.exists():
            for ln in env_p.read_text(encoding="utf-8", errors="ignore").splitlines():
                if ln.startswith(("GITHUB_TOKEN=", "GH_TOKEN=")):
                    return ln.split("=", 1)[1].strip().strip('"').strip("'")
    return ""

def http_get(url: str, token: str = "") -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()

def main():
    token = get_token()
    tree_url = f"https://api.github.com/repos/{OWNER}/{REPO}/git/trees/main?recursive=1"
    tree_json = json.loads(http_get(tree_url, token).decode("utf-8"))

    label_files = [
        item.get("path", "")
        for item in tree_json.get("tree", [])
        if item.get("type") == "blob"
        and "Label" in item.get("path", "").split("/")
        and item.get("path", "").lower().endswith(IMG_EXTS)
    ]

    print(f"Total file Label asli ditemukan: {len(label_files)}")
    OUT_ROOT.mkdir(parents=True, exist_ok=True)

    ok_count = 0
    fail_count = 0
    manifest = []

    for idx, repo_path in enumerate(label_files, 1):
        parts = repo_path.split("/")
        lbl_idx = parts.index("Label")
        comic_raw = parts[lbl_idx - 1] if lbl_idx >= 1 else "Tanpa Nama Komik"
        comic_name = sanitize_folder_name(comic_raw)
        file_name = parts[-1]

        target_dir = OUT_ROOT / f"{comic_name} - Label"
        dst_file = target_dir / file_name

        encoded_path = "/".join(urllib.parse.quote(p) for p in parts)
        raw_url = f"https://raw.githubusercontent.com/{OWNER}/{REPO}/main/{encoded_path}"

        try:
            raw_bytes = http_get(raw_url, token)
            target_dir.mkdir(parents=True, exist_ok=True)
            dst_file.write_bytes(raw_bytes)
            ok_count += 1
            manifest.append({
                "komik": comic_name,
                "folder": str(target_dir),
                "file": str(dst_file),
                "repo_path": repo_path,
            })
            print(f"[{idx}/{len(label_files)}] ASLI OK -> {target_dir.name}/{file_name}")
        except Exception as e:
            fail_count += 1
            print(f"[{idx}/{len(label_files)}] GAGAL -> {repo_path}: {e}")

        if idx % 20 == 0:
            time.sleep(0.5)

    (OUT_ROOT / "manifest_original.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"\nSelesai dikembalikan ke asli! Berhasil: {ok_count}, Gagal: {fail_count}")
    print(f"Folder asli tersimpan di: {OUT_ROOT}")

if __name__ == "__main__":
    main()
