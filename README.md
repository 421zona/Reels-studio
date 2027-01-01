# Reel Studio (PWA)

Aplikasi studio motion graphic vertikal **9:16 (1080×1920)** untuk membuat Reels harian yang rapi, ringan, bebas musik (hanya Sound Kit & Icon Foley non-musik), siap pakai dalam Bahasa Indonesia & English, serta dapat dipasang sebagai **Progressive Web App (PWA)** di ponsel maupun desktop.

---

## Fitur Utama

- **Mode Harian & Mode Studio**: Pilihan tema siap pakai, *Surprise Me!*, kustomisasi teks/ikon/gaya visual, dan *Antrean 7 Hari*.
- **Tulis Naskah Sendiri**: Di Langkah 1, tepat di bawah tombol *Acak Ide*, ada tombol *Tulis naskah sendiri* yang membuka kotak naskah (maks 600 karakter, satu kalimat per baris). Tombol *Jadikan video* memecah naskah jadi 6 adegan lewat `src/lib/split-script.js`, mengisi teks, ikon otomatis, gambar, durasi, dan daftar periksa dengan jalur yang sama seperti tema bawaan, lalu memutar pratinjau. Aplikasi jujur soal hasil: menyebut adegan yang masih kosong (dan membuka Ubah teks di kolom itu), adegan yang lebih dari 6 kata, serta kalimat yang tidak muat — tanpa mengarang teks. Naskah tetap diperiksa QC Syariat (kata terlarang ditolak, teks lama utuh). Draf disimpan di `localStorage` perangkat (`mg_script_draft_v1`) dan tidak dikirim ke mana pun.
- **Audio Non-Musik (Web Audio API)**: Sound Motion Kit & 3-layer Icon Foley sintetis lokal di browser tanpa file eksternal.
- **Voice Over Opsional (Mode Studio → Suara & Alat)**:
  - *Rekam per slide (voice note)*: Tahan tombol "Tahan untuk Rekam" di kartu slide (teleprompter di atas tombol), izin mikrofon diminta saat pertama kali ditekan, dan track mikrofon langsung dihentikan setelah rekaman. Lepas jari di mana saja — termasuk di luar tombol, gestur batal, atau pindah aplikasi — menghentikan rekaman; tap singkat di bawah 0,4 dtk dibuang, dan satu slide dibatasi maksimal 30 dtk. Durasi slide otomatis dikunci ke durasi klip + 0,3 dtk (dan tidak pernah dipotong oleh durasi manual), lalu klip dijadwalkan di awal slide masing-masing saat ekspor dengan fade 40 ms (anti-pop) bersama Sound Kit. Hanya satu jalur suara aktif: rekam slide menggantikan file unggahan, begitu juga sebaliknya.
  - *Auto-pacing*: Slide tanpa rekaman memakai durasi otomatis dari jumlah kata (`maks 2,5 dtk ; kata / 2,6`), dihitung ulang saat teks berubah, saat *Surprise Me!*, atau saat rekaman slide dihapus.
  - *Cek Tempo Baca (Pratinjau)*: Alat bantu `speechSynthesis` untuk mengecek tempo baca — suaranya tidak masuk ke file MP4 dan tetap melewati validasi QC Syariat (70 istilah terlarang).
- **Ekspor MP4 Stereo 1080×1920**: Dirender langsung di browser (WebCodecs / MediaRecorder + `mp4-muxer`) beserta generator caption & hashtag.
- **Gambar Sesuai Naskah**: Tiap teks adegan dibaca (`src/pictures/read.js`, kata kunci ID & EN, tanpa jaringan), lalu ilustrasi bergeraknya dirakit dari perpustakaan benda SVG: tempat, benda, kondisi kotor/bersih, siang/malam, dan angka di naskah. Kosakata mencakup semua tema bawaan: dapur, rumah, anak & sekolah, keuangan, produktivitas, rawat diri, dan keluarga; naskah di luar itu memakai ikon adegan di gambar netral. Pratinjau, PNG, dan MP4 memakai renderer yang sama (`src/pictures/render.js`), dan suaranya mengikuti gambar (`src/pictures/cues.js`). Warna mengikuti *Palet Warna & Style*. Tampilan ikon lama tetap ada di Atur Lanjutan → Desain & Ikon.
- **QC Syariat & Riwayat Lokal**: Pemeriksaan konten otomatis dan penyimpanan riwayat & antrean secara lokal di `localStorage`.
- **Dwibahasa (ID | EN)**: Pergantian bahasa instan dan tersimpan otomatis.
- **PWA Siap Offline**: Dapat dipasang ke layar utama (*Add to Home Screen*) dan tetap bisa dibuka saat koneksi terputus.
- **Kirim Masukan**: Di lipatan *Opsi lainnya* ada kartu *Kirim masukan* (nama panggilan boleh kosong + isi masukan 3–1000 karakter). Isi dikirim lewat lembar Google Apps Script yang sama dengan Murajaah-play: hanya nama panggilan, isi masukan, versi aplikasi, dan ringkasan perangkat (mis. "Android 14, Chrome") — bukan video, suara, atau user agent utuh. Draf disimpan di `localStorage` (`reelstudio_masukan_draf_v1`); kalau gagal terkirim, tulisan tetap utuh. Mesin murni di `src/lib/masukan.js`, tes `npm run masukan-test`.

---

## Keamanan, Analitik & Privasi

- **Analitik Ringan (GoatCounter)**: Kami hanya menghitung jumlah kunjungan, tanpa cookie dan tanpa data pribadi.
- **100% Client-Side**: Reel Studio berjalan sepenuhnya di browser pengguna tanpa backend API dan tanpa panggilan LLM/server eksternal. Satu-satunya kiriman ke luar adalah formulir *Kirim masukan* (opsional, lewat Google Apps Script) dan hitungan kunjungan GoatCounter.
- **Tanpa API Key di Frontend**: Tidak ada API key, token, secret, atau kredensial apa pun yang tertanam di kode sumber maupun hasil build `dist/`.
- **Service Worker Aman**: `sw.js` hanya menyimpan cache *app shell* dan aset statis same-origin, serta secara eksplisit tidak menyimpan cache skrip analitik GoatCounter, endpoint `/api/`, `/auth/`, header `Authorization`, maupun permintaan sensitif.
- **CSP & SRI GoatCounter**: `index.html` memasang meta Content-Security-Policy dengan `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, dan `script-src` yang **tidak memakai `unsafe-inline`** — bootstrap kecil di `<head>` diizinkan lewat hash SHA-256, sedangkan seluruh logika aplikasi dimuat sebagai modul eksternal dari `src/studio.js`. Endpoint analitik dibatasi ke `gc.zgo.at` dan `reelstudio.goatcounter.com` (tanpa wildcard), dengan URL skrip `https://` eksplisit, `crossorigin="anonymous"`, dan SRI resmi `sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ`. `connect-src` juga mengizinkan `script.google.com` + `script.googleusercontent.com` untuk formulir *Kirim masukan*. Versi terpin tidak menerima pembaruan otomatis, jadi hash/URL perlu diperbarui manual saat upgrade. Catatan: meta CSP tidak bisa menetapkan `frame-ancestors`, jadi proteksi clickjacking bergantung pada header server.

---

## Proteksi Kode

- Build produksi memakai **minifikasi penuh** (JS & CSS, tanpa source map). Tidak ada obfuscator: repo ini publik, jadi obfuscation tidak melindungi apa pun — dulu memakan ~93% waktu build (16-18 dtk dari ~19 dtk) dan membuat debug produksi sulit. Sekarang build selesai ~1-2 dtk dan bundle ~366 kB (sebelumnya ~656 kB setelah obfuscate).
- Dependensi dipangkas hanya pada yang benar-benar dipakai: `mp4-muxer` untuk runtime; `vite`, `typescript`, `esbuild`, `@types/node` untuk build (semua di `devDependencies`). Tidak ada React, Tailwind, Express, dotenv, atau Gemini SDK.
- **Catatan jujur:** kode yang dijalankan di browser selalu bisa dibaca siapa pun yang membuka DevTools. Satu-satunya yang benar-benar melindungi adalah kode yang tidak dikirim ke browser (server) atau lisensi — bukan minifikasi.

---

## Struktur Proyek & Build

```text
.
├── index.html                  # Shell HTML + CSS + bootstrap; logika ada di src/studio.js
├── vite.config.ts              # Konfigurasi build Vite (base: './', minify esbuild)
├── LICENSE                     # Hak cipta (421zona)
├── package.json
├── scripts/
│   ├── verify-build.mjs        # Gate artefak dist/ (CSP, hash, SRI, https, kredensial)
│   └── smoke-test.mjs          # Smoke test runtime via Chrome headless + preview lokal
├── .github/workflows/
│   └── deploy.yml              # Build + verifikasi + deploy GitHub Pages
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
    ├── studio.js               # Seluruh logika aplikasi (dimuat sebagai modul, bukan inline)
    ├── lib/masukan.js          # Mesin kirim masukan (validasi, JSON, kirim, batas waktu)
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
    ├── index-*.js              # Bundle JS hasil build (minified, path relatif ./)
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
npm ci             # Install deterministik dari package-lock.json
npm run lint       # TypeScript check (tsc --noEmit)
npm run build      # Bangun folder dist/ siap deploy ke GitHub Pages
npm run verify     # Cek CSP, hash bootstrap, SRI, https, dan kebocoran kredensial
npm run smoke      # Uji runtime dist/ via Chrome headless (CHROME_BIN jika tidak di PATH; SMOKE_SANDBOX=1 untuk sandbox)
npm run picture-test # Uji pembaca naskah & cue gambar (tanpa browser)
npm run dev        # Jalankan mode pengembangan di http://localhost:3000
npm run preview    # Uji hasil build produksi secara lokal
```

---

## Cara Deploy ke GitHub Pages

Semua path pada hasil build sudah menggunakan path relatif (`./`), sehingga langsung bekerja baik di domain root maupun subpath repositori (`https://<username>.github.io/<nama-repo>/`).

### Opsi A — Upload Hasil Build (`dist/`) Secara Manual (Paling Cepat)

1. Jalankan perintah build di komputer Anda:
   ```bash
   npm ci
   npm run build
   npm run verify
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
2. Pastikan `.github/workflows/deploy.yml` memakai `npm ci`, `npm run lint`, `npm run build`, `npm run verify`, dan `npm run smoke` (semua action sudah dipin ke commit SHA):

```yaml
name: Deploy Reel Studio to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint
      - run: npm run build
      - run: npm run verify
      - run: npm run smoke
      - uses: actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4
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
Lihat berkas [`LICENSE`](./LICENSE) untuk rincian hak cipta, dan
[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) untuk pustaka pihak ketiga
(mp4-muxer, lisensi MIT) serta catatan skrip analitik GoatCounter.
