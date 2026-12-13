# Fahmzy AI Dashboard

Project dari percakapan Gemini (share) — AI chat, SPSS-style stats, image Pollinations (Fahmzy warm amber), market analysis, Google mock auth, admin pantau tugas/streak.

## Cara jalanin

```bash
npm install
npm run dev
```

Buka http://localhost:5173

## Struktur

- `src/lib/server/ai.ts` — AI prompt, SPSS, image, media
- `src/lib/server/market.ts` — analisis keuangan (PER/PBV/ROE/DER)
- `src/lib/auth/client.ts` — mock Google sign-in
- `src/lib/auth/server.ts` — data pantau admin (tugas + streak)
- `src/routes/index.tsx` — UI dashboard

## Perintah AI cepat

- `/img [deskripsi]` — generate gambar
- `/spss 12, 15, 18, 22` — statistik
- `/mp4 [link]` / `/mp3 [link]` — media downloader
