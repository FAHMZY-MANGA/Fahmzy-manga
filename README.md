# FAHMZY MANGA

<div align="center">

**Aplikasi Web Pembaca Komik / Manga dengan Sinkronisasi Katalog Otomatis dari GitHub**

![Python](https://img.shields.io/badge/Backend-Python%20HTTP-3776AB?style=for-the-badge&logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Termux](https://img.shields.io/badge/Runtime-Termux%20Ready-121212?style=for-the-badge&logo=linux&logoColor=white)
![Catalog](https://img.shields.io/badge/Katalog-98%20Folder%20GitHub-00B894?style=for-the-badge)

</div>

---

## Ringkasan Proyek

**FAHMZY MANGA** adalah web pembaca manga/manhwa/manhua berbasis **Python** dan **Web Frontend (`web/` & `public/`)** yang dirancang untuk berjalan ringan di **Termux** (`127.0.0.1:8080`) serta mengambil data katalog, label, dan chapter langsung dari repositori API [`storefahmzy7-os/fahmzy-manga-api`](https://github.com/storefahmzy7-os/fahmzy-manga-api).

### Fitur Utama
- **Sinkronisasi Katalog Otomatis (98+ Judul)**: Menggabungkan pembacaan pohon repositori dengan fallback langsung ke `/contents/api/komik` agar daftar judul tidak terpotong oleh batas `git/trees` (`truncated: true`) dan hanya menampilkan folder komik yang benar-benar tersedia di GitHub.
- **Proxy Aman ke Repo API**: Melayani permintaan katalog dan aset melalui `/repo-api/*` dengan dukungan token GitHub di `.env`.
- **Antarmuka Web Responsif**: Navigasi Home, Daftar Komik, Pustaka, Komunitas, dan Profil dengan aset UI di folder `web/` dan `public/`.
- **Siap Dijalankan di Termux**: Ringan tanpa ketergantungan framework berat.

---

## Struktur Folder

```text
FAHMZY_MANGA_WEB/
├── .github/workflows/   # Otomatisasi workflow GitHub
├── public/              # Aset & halaman statis publik
├── tools/               # Skrip utilitas pembersihan label, cover & sinkronisasi
├── web/                 # Berkas antarmuka web utama (HTML, CSS, JS)
├── app_fahmzy.py        # Server utama & proxy sinkronisasi katalog GitHub
├── Procfile             # Konfigurasi proses deployment
└── requirements.txt     # Daftar dependensi Python
```

---

## Menjalankan di Termux

1. **Masuk ke direktori proyek**
   ```bash
   cd /sdcard/Download/FAHMZY_MANGA_WEB
   ```

2. **Siapkan berkas `.env` (tidak ikut di-push ke Git)**
   ```env
   GITHUB_TOKEN=<GITHUB_TOKEN_KAMU>
   GITHUB_REPO=storefahmzy7-os/fahmzy-manga-api
   GITHUB_BRANCH=main
   PORT=8080
   ```

3. **Jalankan server**
   ```bash
   python -u app_fahmzy.py
   ```

4. **Buka di browser**
   Akses **`http://127.0.0.1:8080`** melalui Chrome atau browser lokal.

---

## Update Kode ke GitHub

```bash
cd /sdcard/Download/FAHMZY_MANGA_WEB
git add .
git commit -m "Update FAHMZY Manga"
git push origin main
```

---

<div align="center">
  Dibuat dan dikelola oleh <b>storefahmzy7-os</b> · Katalog terhubung ke <b>fahmzy-manga-api</b>
</div>
