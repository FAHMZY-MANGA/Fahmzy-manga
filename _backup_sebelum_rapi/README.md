# FAHMZY MANGA di Vercel

Tampilan (public/), data dari repo GitHub sendiri (api/repo.py), login Google (api/auth.py).
Data didorong dari Termux ke repo GitHub dengan termux/fm_push.py; situs membaca data baru dalam sekitar 1 menit, tanpa deploy ulang.

## 1. Pasang di Vercel
1. Taruh isi folder ini di repo GitHub baru (misalnya fahmzy-manga-web), atau pakai `npm i -g vercel` lalu `vercel --prod` dari folder ini.
2. Vercel > Add New > Project > pilih repo itu. Framework Preset: Other. Build Command dan Output Directory dikosongkan.
3. Settings > Environment Variables:

| Nama | Isi |
|---|---|
| GITHUB_TOKEN | token fine-grained, hanya akses baca Contents ke repo data |
| GITHUB_REPO | storefahmzy7-os/fahmzy-manga-api |
| GITHUB_BRANCH | main |
| REPO_PUBLIC | 1 jika repo data publik (gambar langsung dari GitHub), kosongkan jika privat |
| SESSION_SECRET | acak minimal 32 karakter: `python -c "import secrets;print(secrets.token_hex(32))"` |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | dari Google Cloud |
| BASE_URL | https://NAMA-PROYEK.vercel.app (alamat produksi, tanpa garis miring di akhir) |
| ALLOWED_EMAILS | opsional, email yang boleh masuk, pisah koma |

4. Deploy ulang setelah mengisi variabel.

## 2. Login Google
Google Cloud Console > APIs & Services > Credentials > OAuth client (Web application) > Authorized redirect URIs:
`https://NAMA-PROYEK.vercel.app/auth/callback`
Kalau nanti pakai domain sendiri, tambahkan juga alamat barunya dan ubah BASE_URL.

## 3. Dorong data dari Termux
```
pkg install git python
git clone https://github.com/storefahmzy7-os/fahmzy-manga-api ~/fahmzy-manga-api
python fm_push.py series  --id 5 --title "Judul Komik" --cover cover.jpg --region indo
python fm_push.py chapter --series 5 --no 1 --title "Chapter 1" --pages ./hal_ch1 --push
```
Login git: pakai token GitHub sebagai kata sandi saat diminta (atau `git config --global credential.helper store`).

## Batasan
- Respons fungsi Vercel maksimal sekitar 4,5 MB. Dengan repo privat, gambar lebih besar dari itu tidak bisa dimuat; dengan REPO_PUBLIC=1 gambar tidak lewat fungsi sehingga tidak terbatas.
- Sesi login disimpan di cookie bertanda tangan. Tidak ada database pengguna; bookmark dan riwayat disimpan di browser masing-masing.
- Jangan unggah .env atau token ke repo.
