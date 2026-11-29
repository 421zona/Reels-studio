# Reel Studio (PWA)

Aplikasi studio motion graphic vertikal **9:16 (1080×1920)** untuk membuat Reels harian yang rapi, ringan, bebas musik (hanya Sound Kit & Icon Foley non-musik), siap pakai dalam Bahasa Indonesia & English, serta dapat dipasang sebagai **Progressive Web App (PWA)** di ponsel maupun desktop.

---

## Fitur Utama

- **Mode Harian & Mode Studio**: Pilihan tema siap pakai, *Surprise Me!*, kustomisasi teks/ikon/gaya visual, dan *Antrean 7 Hari*.
- **Audio Non-Musik (Web Audio API)**: Sound Motion Kit & 3-layer Icon Foley sintetis lokal di browser tanpa file eksternal.
- **Ekspor MP4 Stereo 1080×1920**: Dirender langsung di browser (WebCodecs / MediaRecorder + `mp4-muxer`) beserta generator caption & hashtag.
- **QC Syariat & Riwayat Lokal**: Pemeriksaan konten otomatis dan penyimpanan riwayat & antrean secara lokal di `localStorage`.
- **Dwibahasa (ID | EN)**: Pergantian bahasa instan dan tersimpan otomatis.
- **PWA Siap Offline**: Dapat dipasang ke layar utama (*Add to Home Screen*) dan tetap bisa dibuka saat koneksi terputus.

---

## Keamanan & Privasi

- **100% Client-Side**: Reel Studio berjalan sepenuhnya di browser pengguna tanpa backend API dan tanpa panggilan LLM/server eksternal.
- **Tanpa API Key di Frontend**: Tidak ada API key, token, secret, atau kredensial apa pun yang tertanam di kode sumber maupun hasil build `dist/`.
- **Service Worker Aman**: `sw.js` hanya menyimpan cache *app shell* dan aset statis same-origin, tidak pernah menyimpan endpoint `/api/`, `/auth/`, header `Authorization`, atau permintaan sensitif.

---

## Struktur Proyek & Build

```text
.
├── index.html                  # Aplikasi utama (entry point)
├── vite.config.ts              # Konfigurasi build Vite (base: './' untuk GitHub Pages)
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
    ├── index-*.js              # Bundle JS hasil build (dirujuk dengan path relatif ./)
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
npm install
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
   npm install
   npm run build
   ```
2. Buat repositori publik baru di GitHub (misalnya `reel-studio`).
3. Unggah **seluruh isi folder `dist/`** (bukan foldernya, melainkan file `index.html`, `manifest.json`, `sw.js`, `offline.html`, `.nojekyll`, dan folder `assets/`) ke branch `main` (atau branch `gh-pages`).
4. Buka tab **Settings → Pages** di repositori GitHub Anda.
5. Pada bagian **Build and deployment**:
   - **Source**: pilih **Deploy from a branch**.
   - **Branch**: pilih `main` (atau `gh-pages`) dengan folder `/ (root)`, lalu klik **Save**.
6. Tunggu 1–2 menit hingga tautan `https://<username>.github.io/<nama-repo>/` aktif (HTTPS aktif otomatis untuk fitur PWA & Service Worker).

### Opsi B — Deploy Otomatis dengan GitHub Actions

1. Push seluruh kode sumber proyek ini ke repositori GitHub Anda.
2. Buat file `.github/workflows/deploy.yml` dengan isi berikut:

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
      - run: npm ci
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
