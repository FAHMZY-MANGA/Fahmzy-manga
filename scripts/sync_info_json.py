import json
import glob
import os

updated = 0
for path in glob.glob("api/komik/*/kode/info.json"):
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"SKIP {path}: {e}")
        continue

    total = int(data.get("total_chapters") or data.get("last_chapter") or 0)
    chapters = data.get("chapters")
    if not isinstance(chapters, list):
        chapters = []

    # Kumpulkan nomor chapter yang sudah ada
    existing = {}
    for c in chapters:
        if isinstance(c, dict):
            no = c.get("no") if c.get("no") is not None else c.get("chapter_number")
            if no is not None:
                try:
                    existing[int(float(no))] = c
                except Exception:
                    pass

    # Cek juga apakah total_chapters kurang dari chapter terbesar yang ada
    max_existing = max(existing.keys()) if existing else 0
    if max_existing > total:
        total = max_existing

    # Lengkapi 1..total jika masih kurang
    changed = False
    if total > 0 and len(existing) < total:
        cover = data.get("cover") or ""
        new_chapters = []
        for i in range(1, total + 1):
            if i in existing:
                new_chapters.append(existing[i])
            else:
                new_chapters.append({
                    "id": f"cp{i}",
                    "no": i,
                    "title": f"Chapter {i}",
                    "date": "",
                    "thumb": cover,
                    "pages": None
                })
        data["chapters"] = new_chapters
        data["total_chapters"] = total
        changed = True

    if changed:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        updated += 1

print(f"SELESAI: {updated} file info.json berhasil diperbarui.")
