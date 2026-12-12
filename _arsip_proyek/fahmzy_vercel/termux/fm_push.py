#!/usr/bin/env python3
"""Dorong data komik dari Termux ke repo GitHub (yang dibaca situs lewat /repo-api/).

Persiapan sekali (Termux):
  pkg install git python
  git clone https://github.com/storefahmzy7-os/fahmzy-manga-api ~/fahmzy-manga-api
  (login git: pakai token GitHub sebagai kata sandi, atau  git config --global credential.helper store)

Contoh:
  python fm_push.py series  --id 5 --title "Judul Komik" --cover cover.jpg --region indo --status Ongoing
  python fm_push.py chapter --series 5 --no 1 --title "Chapter 1" --pages ./hal_ch1 --push
  python fm_push.py push

Struktur yang ditulis di <repo>/api/:
  index.json                 daftar komik (series[])
  komik/<id>.json            detail dan daftar chapter
  chapters/<id>-<no>.json    daftar halaman chapter
  img/<id>/...               sampul dan halaman
Berkas lama dipertahankan; hanya entri yang kamu tambah yang berubah.
"""
import argparse, json, os, re, shutil, subprocess, sys
from datetime import date

REPO_DIR = os.path.expanduser(os.environ.get("FM_REPO_DIR", "~/fahmzy-manga-api"))
API = os.path.join(REPO_DIR, "api")
IMG_EXT = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif")
SAFE_ID = re.compile(r"^[A-Za-z0-9._-]{1,60}$")


def die(msg):
    print("Galat:", msg)
    sys.exit(1)


def load(path, default):
    if os.path.isfile(path):
        with open(path, encoding="utf-8") as fp:
            return json.load(fp)
    return default


def save(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fp:
        json.dump(obj, fp, ensure_ascii=False, indent=2)
        fp.write("\n")


def natural(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]


def copy_img(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)
    if os.path.getsize(dst) > 4_000_000:
        print("Peringatan: %s lebih dari 4 MB; di Vercel dengan repo privat gambar sebesar ini tidak bisa dimuat." % os.path.basename(dst))


def rel(path):
    return "api/" + os.path.relpath(path, API).replace(os.sep, "/")


def index_list(idx):
    for k in ("series", "komik", "items"):
        if isinstance(idx.get(k), list):
            return idx[k]
    idx["series"] = []
    return idx["series"]


def cmd_series(a):
    if not SAFE_ID.match(a.id):
        die("id hanya boleh huruf, angka, titik, minus, garis bawah")
    entry_new = {"title_no": a.id, "title": a.title}
    if a.region:
        entry_new["region"] = a.region.lower()
    if a.status:
        entry_new["status"] = a.status
    if a.type:
        entry_new["type"] = a.type
    if a.synopsis:
        entry_new["synopsis"] = a.synopsis
    if a.cover:
        if not os.path.isfile(a.cover) or not a.cover.lower().endswith(IMG_EXT):
            die("sampul tidak ditemukan atau bukan gambar: " + a.cover)
        dst = os.path.join(API, "img", a.id, "cover" + os.path.splitext(a.cover)[1].lower())
        copy_img(a.cover, dst)
        entry_new["cover"] = rel(dst)
    path = os.path.join(API, "index.json")
    idx = load(path, {})
    lst = index_list(idx)
    for e in lst:
        if str(e.get("title_no", e.get("id", ""))) == a.id:
            e.update(entry_new)
            break
    else:
        lst.append(entry_new)
    save(path, idx)
    print("Komik tersimpan:", a.id, "-", a.title)


def cmd_chapter(a):
    if not SAFE_ID.match(a.series):
        die("id komik tidak valid")
    if not os.path.isdir(a.pages):
        die("folder halaman tidak ditemukan: " + a.pages)
    files = sorted([f for f in os.listdir(a.pages) if f.lower().endswith(IMG_EXT)], key=natural)
    if not files:
        die("tidak ada gambar di folder itu")
    cid = "%s-%s" % (a.series, a.no)
    if not SAFE_ID.match(cid):
        die("nomor chapter tidak valid")
    pages = []
    for i, f in enumerate(files, 1):
        dst = os.path.join(API, "img", a.series, cid, "%03d%s" % (i, os.path.splitext(f)[1].lower()))
        copy_img(os.path.join(a.pages, f), dst)
        pages.append(rel(dst))
    title = a.title or "Chapter %s" % a.no
    save(os.path.join(API, "chapters", cid + ".json"), {"title": title, "pages": pages})
    kp = os.path.join(API, "komik", a.series + ".json")
    k = load(kp, {})
    chs = k.setdefault("chapters", [])
    row = {"chapter_id": cid, "episode_no": float(a.no) if re.match(r"^\d+(\.\d+)?$", a.no) else a.no,
           "title": title, "date": a.date or date.today().isoformat()}
    for c in chs:
        if c.get("chapter_id") == cid:
            c.update(row)
            break
    else:
        chs.append(row)
    save(kp, k)
    print("Chapter tersimpan:", cid, "-", len(pages), "halaman")


def git(*args):
    r = subprocess.run(["git", "-C", REPO_DIR] + list(args), capture_output=True, text=True)
    if r.returncode != 0:
        die("git %s gagal:\n%s" % (args[0], (r.stderr or r.stdout).strip()))
    return r.stdout.strip()


def cmd_push(a):
    git("add", "-A")
    if not git("status", "--porcelain"):
        print("Tidak ada perubahan untuk didorong.")
        return
    git("commit", "-m", a.message or "Perbarui data komik")
    git("pull", "--rebase", "--autostash")
    git("push")
    print("Terdorong ke GitHub. Situs memperbarui datanya dalam sekitar 1 menit.")


def main():
    if not os.path.isdir(os.path.join(REPO_DIR, ".git")):
        die("repo lokal tidak ditemukan di %s (atur FM_REPO_DIR atau clone dulu)" % REPO_DIR)
    p = argparse.ArgumentParser(description="Dorong data FAHMZY MANGA ke GitHub")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("series")
    s.add_argument("--id", required=True); s.add_argument("--title", required=True)
    s.add_argument("--cover"); s.add_argument("--region"); s.add_argument("--status")
    s.add_argument("--type"); s.add_argument("--synopsis"); s.add_argument("--push", action="store_true")
    c = sub.add_parser("chapter")
    c.add_argument("--series", required=True); c.add_argument("--no", required=True)
    c.add_argument("--title"); c.add_argument("--pages", required=True); c.add_argument("--date")
    c.add_argument("--push", action="store_true")
    g = sub.add_parser("push"); g.add_argument("-m", "--message")
    a = p.parse_args()
    if a.cmd == "series":
        cmd_series(a)
    elif a.cmd == "chapter":
        cmd_chapter(a)
    if a.cmd == "push" or getattr(a, "push", False):
        a.message = getattr(a, "message", None) or ("Tambah %s" % (a.title or a.id if a.cmd == "series" else "chapter %s-%s" % (a.series, a.no) if a.cmd == "chapter" else "data"))
        cmd_push(a)


if __name__ == "__main__":
    main()
