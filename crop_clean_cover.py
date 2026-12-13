import sys
from pathlib import Path
from PIL import Image

def crop_clean(src_path: Path, dst_path: Path, trim_left_ratio=0.26, trim_top_ratio=0.13):
    im = Image.open(src_path).convert("RGB")
    w, h = im.size

    # Pangkas area pojok kiri atas tempat badge berada, lalu kembalikan ke ukuran semula
    left = int(w * trim_left_ratio)
    top = int(h * trim_top_ratio)
    cropped = im.crop((left, top, w, h))
    cleaned = cropped.resize((w, h), Image.Resampling.LANCZOS)

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    cleaned.save(dst_path, quality=95)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python crop_clean_cover.py <input.jpg> <output.jpg>")
        sys.exit(1)
    crop_clean(Path(sys.argv[1]), Path(sys.argv[2]))
    print("Selesai crop bersih ke:", sys.argv[2])
