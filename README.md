# Reel Studio (PWA)

Aplikasi studio motion graphic vertikal **9:16 (1080×1920)** untuk membuat Reels harian yang rapi, ringan, bebas musik (hanya Sound Kit & Icon Foley non-musik), siap pakai dalam Bahasa Indonesia & English, serta dapat dipasang sebagai **Progressive Web App (PWA)** di ponsel maupun desktop.

---

## Fitur Utama

- **Mode Harian & Mode Studio**: Pilihan tema siap pakai, *Surprise Me!*, kustomisasi teks/ikon/gaya visual, dan *Antrean 7 Hari*.
- **Audio Non-Musik (Web Audio API)**: Sound Motion Kit & 3-layer Icon Foley sintetis lokal di browser tanpa file eksternal.
- **Voice Over Opsional (Mode Studio → Suara & Alat)**:
  - *Mode A (Rekam Suara)*: Rekam suara langsung dari mikrofon (`MediaRecorder`), izin mikrofon hanya diminta saat tombol Rekam ditekan, dan dapat digabung ke ekspor MP4 bersama Sound Kit dengan kontrol volume terpisah.
  - *Mode B (Teks-ke-Suara)*: Narasi pratinjau lewat `speechSynthesis` (khusus pratinjau, tidak masuk ke file MP4) dengan validasi QC Syariat (59 istilah terlarang).
- **Ekspor MP4 Stereo 1080×1920**: Dirender langsung di browser (WebCodecs / MediaRecorder + `mp4-muxer`) beserta generator caption & hashtag.
- **QC Syariat & Riwayat Lokal**: Pemeriksaan konten otomatis dan penyimpanan riwayat & antrean secara lokal di `localStorage`.
- **Dwibahasa (ID | EN)**: Pergantian bahasa instan dan tersimpan otomatis.
- **PWA Siap Offline**: Dapat dipasang ke layar utama (*Add to Home Screen*) dan tetap bisa dibuka saat koneksi terputus.

---

## Keamanan, Analitik & Privasi

- **Analitik Ringan (GoatCounter)**: Kami hanya menghitung jumlah kunjungan, tanpa cookie dan tanpa data pribadi.
- **100% Client-Side**: Reel Studio berjalan sepenuhnya di browser pengguna tanpa backend API dan tanpa panggilan LLM/server eksternal.
- **Tanpa API Key di Frontend**: Tidak ada API key, token, secret, atau kredensial apa pun yang tertanam di kode sumber maupun hasil build `dist/`.
- **Service Worker Aman**: `sw.js` hanya menyimpan cache *app shell* dan aset statis same-origin, serta secara eksplisit tidak menyimpan cache skrip analitik GoatCounter, endpoint `/api/`, `/auth/`, header `Authorization`, maupun permintaan sensitif.
- **CSP & SRI GoatCounter**: `index.html` memasang meta Content-Security-Policy yang mengizinkan `self`, `gc.zgo.at`, dan `goatcounter.com` untuk skrip/koneksi analitik, dengan `unsafe-inline` untuk skrip inline aplikasi yang sudah ada. Skrip analitik memakai versi stabil `count.v5.js` + `crossorigin="anonymous"` + hash SRI resmi `sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ`. SRI tidak bisa dipakai pada URL `count.js` yang terus berubah; versi terpin juga tidak menerima pembaruan otomatis, jadi hash/URL perlu diperbarui manual jika upgrading.

---

## Proteksi Kode

- Build produksi menggunakan **minifikasi penuh** (JS & CSS tanpa source map) dan **obfuscation JavaScript ringan** melalui plugin Vite agar performa animasi, audio, ekspor MP4, dan Service Worker tetap optimal.
- **Catatan jujur:** Obfuscation hanya menyulitkan penyalinan atau pembacaan kode secara langsung, **bukan enkripsi penuh**. Karena aplikasi web dijalankan di sisi browser, kode tetap dapat dianalisis oleh pihak yang memiliki alat *reverse-engineering*.

---

## Struktur Proyek & Build

```text
.
├── index.html                  # Aplikasi utama (entry point)
├── vite.config.ts              # Konfigurasi build Vite (base: './', minify & obfuscation ringan)
├── LICENSE                     # Hak cipta (421zona)
├── package.json
├── public/                     # Aset statis PWA (disalin otomatis ke dist/ saat build)
│   ├── manifest.json           # Web App Manifest (path relatif ./)
│   ├── sw.js                   # Service Worker (cache shell + fallback offline)
│   ├── offline.html            # Halaman fallback offline dwibahasa
│   ├── .nojekyll               # Menonaktifkan pemrosesan Jekyll di GitHub Pages
│   └── assets/icons/
│       ├── icon-192.png
│       ├── icon-512.png
│       ├── icon-maskable-512.png
│       ├── apple-touch-icon.png
│       └── icon.svg
└── src/
    ├── i18n/                   # Kamus Bahasa Indonesia (id.json) & English (en.json)
    ├── i18n-bridge.ts
    └── video-muxer-bridge.ts
```

Setelah menjalankan `npm run build`, seluruh file siap unggah tersedia di folder `dist/`:

```text
dist/
├── index.html
├── manifest.json
├── sw.js
├── offline.html
├── .nojekyll
└── assets/
    ├── index-*.js              # Bundle JS hasil build (minified & obfuscated ringan, path relatif ./)
    └── icons/
        ├── icon-192.png
        ├── icon-512.png
        ├── icon-maskable-512.png
        ├── apple-touch-icon.png
        └── icon.svg
```

---

## Menjalankan & Build Lokal

```bash
npm install --legacy-peer-deps
npm run dev      # Jalankan mode pengembangan di http://localhost:3000
npm run build    # Bangun folder dist/ siap deploy ke GitHub Pages
npm run preview  # Uji hasil build produksi secara lokal
```

---

## Cara Deploy ke GitHub Pages

Semua path pada hasil build sudah menggunakan path relatif (`./`), sehingga langsung bekerja baik di domain root maupun subpath repositori (`https://<username>.github.io/<nama-repo>/`).

### Opsi A — Upload Hasil Build (`dist/`) Secara Manual (Paling Cepat)

1. Jalankan perintah build di komputer Anda:
   ```bash
   npm install --legacy-peer-deps
   npm run build
   ```
2. Buat repositori publik baru di GitHub (misalnya `reel-studio`).
3. Unggah **seluruh isi folder `dist/`** (bukan foldernya, melainkan file `index.html`, `manifest.json`, `sw.js`, `offline.html`, `.nojekyll`, dan folder `assets/`) ke branch `main` (atau branch `gh-pages`).
4. Buka tab **Settings → Pages** di repositori GitHub Anda.
5. Pada bagian **Build and deployment**:
   - **Source**: pilih **Deploy from a branch**.
   - **Branch**: pilih `main` (atau `gh-pages`) dengan folder `/ (root)`, lalu klik **Save**.
6. Tunggu 1–2 menit hingga tautan `https://<username>.github.io/<nama-repo>/` aktif (HTTPS aktif otomatis untuk fitur PWA, mikrofon, & Service Worker).

### Opsi B — Deploy Otomatis dengan GitHub Actions

1. Push seluruh kode sumber proyek ini ke repositori GitHub Anda.
2. Pastikan file `.github/workflows/deploy.yml` menggunakan langkah instalasi `npm install --legacy-peer-deps` sebelum `npm run build`:

```yaml
name: Deploy Reel Studio to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm install --legacy-peer-deps
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

3. Buka **Settings → Pages** → pilih **Source: GitHub Actions**.
4. Setiap push ke branch `main` akan otomatis membangun dan memublikasikan Reel Studio ke GitHub Pages.

---

## Memasang Sebagai Aplikasi (PWA)

- **Android (Chrome / Edge)**: Buka URL GitHub Pages, lalu tekan tombol **Pasang / Install** di banner atas atau menu browser → *Install app*.
- **iPhone / iPad (Safari)**: Buka URL GitHub Pages, tekan tombol **Bagikan (Share)** → **Tambahkan ke Layar Utama (Add to Home Screen)**.
- **Desktop (Chrome / Edge)**: Klik ikon instalasi di bilah alamat browser.

---

## Lisensi & Hak Cipta

Copyright (c) 2026 421zona. All rights reserved.  
Lihat berkas [`LICENSE`](./LICENSE) untuk rincian hak cipta.
