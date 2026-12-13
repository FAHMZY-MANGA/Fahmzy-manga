import io, json, os, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OWNER = "storefahmzy7-os"
REPO = "fahmzy-manga-api"
OUT_ROOT = Path("/sdcard/Download/FAHMZY_LABEL_INPAINT")
IMG_EXTS = (".jpg", ".jpeg", ".png", ".webp")

# Area kotak/badge pojok kiri atas tempat logo & tulisan SHINIGAMI berada
BADGE_W_RATIO = 0.28
BADGE_H_RATIO = 0.13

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

def remove_badge_in_place(raw_bytes: bytes, ext: str) -> bytes:
    im = Image.open(io.BytesIO(raw_bytes))
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    work = im.convert("RGBA" if has_alpha else "RGB")
    w, h = work.size

    bw = max(16, int(w * BADGE_W_RATIO))
    bh = max(16, int(h * BADGE_H_RATIO))

    # Buat mask area badge dengan tepi halus (feather) agar tidak memotong/menggeser gambar
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle([0, 0, bw, bh], radius=min(bw, bh) // 4, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=5))

    # Ambil sampel piksel di tepi kanan & tepi bawah area badge untuk membangun tambalan yang menyatu
    px = work.load()
    patch = work.copy()
    p_px = patch.load()

    bottom_row = []
    for x in range(w):
        sy = min(h - 1, bh + 3)
        c = px[x, sy]
        bottom_row.append(c[:3])

    right_col = []
    for y in range(h):
        sx = min(w - 1, bw + 3)
        c = px[sx, y]
        right_col.append(c[:3])

    for y in range(bh + 8):
        for x in range(bw + 8):
            r_col = right_col[min(h - 1, y)]
            b_col = bottom_row[min(w - 1, x)]
            # Bobot lebih besar ke arah tepi terdekat (bawah/kanan)
            wy = min(1.0, (y + 1) / float(bh + 8))
            wx = min(1.0, (x + 1) / float(bw + 8))
            total_w = max(0.001, wx + wy)
            r = int((b_col[0] * wy + r_col[0] * wx) / total_w)
            g = int((b_col[1] * wy + r_col[1] * wx) / total_w)
            b = int((b_col[2] * wy + r_col[2] * wx) / total_w)
            if has_alpha:
                p_px[x, y] = (r, g, b, px[x, y][3])
            else:
                p_px[x, y] = (r, g, b)

    # Blur ringan pada patch agar transisi gradasi piksel mulus
    patch = patch.filter(ImageFilter.GaussianBlur(radius=4))
    out = Image.composite(patch, work, mask)

    buf = io.BytesIO()
    low_ext = ext.lower()
    if low_ext in (".jpg", ".jpeg"):
        out.convert("RGB").save(buf, format="JPEG", quality=95)
    elif low_ext == ".webp":
        out.save(buf, format="WEBP", quality=95)
    else:
        out.save(buf, format="PNG")
    return buf.getvalue()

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

    print(f"Total file Label ditemukan: {len(label_files)}")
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
        ext = Path(file_name).suffix

        target_dir = OUT_ROOT / f"{comic_name} - Label"
        dst_file = target_dir / file_name

        encoded_path = "/".join(urllib.parse.quote(p) for p in parts)
        raw_url = f"https://raw.githubusercontent.com/{OWNER}/{REPO}/main/{encoded_path}"

        try:
            raw_bytes = http_get(raw_url, token)
            cleaned_bytes = remove_badge_in_place(raw_bytes, ext)
            target_dir.mkdir(parents=True, exist_ok=True)
            dst_file.write_bytes(cleaned_bytes)
            ok_count += 1
            manifest.append({
                "komik": comic_name,
                "folder": str(target_dir),
                "file": str(dst_file),
                "repo_path": repo_path,
            })
            print(f"[{idx}/{len(label_files)}] OK -> {target_dir.name}/{file_name}")
        except Exception as e:
            fail_count += 1
            print(f"[{idx}/{len(label_files)}] GAGAL -> {repo_path}: {e}")

        if idx % 20 == 0:
            time.sleep(0.5)

    (OUT_ROOT / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"\nSelesai! Berhasil: {ok_count}, Gagal: {fail_count}")
    print(f"Hasil tersimpan di: {OUT_ROOT}")

if __name__ == "__main__":
    main()
