// Data tema bawaan: meta default, grup tema, bank tema harian dan musiman, dan preset hook.
// Dipakai panel tema, Surprise Me!, audit ikon, dan pemeriksaan ekspor.

export var DEFAULT_THEME_META = {
  title: 'Merapikan rumah saat anak rewel',
  meta: '15 menit · Contoh awal',
  formula: 'Problem → Solusi'
};

export var THEME_GROUPS = [
  { id: 'rumah', label: 'Rumah & Beres-beres' },
  { id: 'parenting', label: 'Parenting & Rutinitas Anak' },
  { id: 'dapur', label: 'Dapur & Menu' },
  { id: 'keuangan', label: 'Keuangan & Belanja' },
  { id: 'produktivitas', label: 'Produktivitas & Waktu' },
  { id: 'selfcare', label: 'Self-care & Ketenangan' },
  { id: 'tips', label: 'Tips Praktis' },
  { id: 'usaha', label: 'Usaha Kecil' },
  { id: 'kantor', label: 'Kerja Kantor' },
  { id: 'belajar', label: 'Belajar' },
  { id: 'libur', label: 'Libur Sekolah' },
  { id: 'ramadhan', label: 'Ramadhan' },
  { id: 'lebaran', label: 'Lebaran' }
];

export var THEME_BANK = [
  // 1. Rumah & Beres-beres
  {
    id: 'bank-06',
    group: 'rumah',
    formula: 'Problem → Solusi',
    title: 'Jadwal Beres Rumah 20 Menit',
    duration: '20 menit',
    icons: ['home', 'sparkles', 'broom', 'timer', 'basket', 'check-circle'],
    hook: 'Rumah berantakan? Cukup 20 menit.',
    mainMessage: 'Bagi kerjaan jadi langkah kecil.',
    steps: ['Pilih 1 ruangan paling perlu rapi', 'Pasang timer 20 menit saja', 'Kerjakan satu sudut tanpa terburu'],
    cta: 'Mulai dari satu sudut.'
  },
  {
    id: 'bank-14',
    group: 'rumah',
    formula: '3 Langkah Cepat',
    title: 'Atur Jadwal Cuci dan Setrika',
    duration: '15 menit',
    hook: 'Cucian numpuk? Jangan tunggu akhir pekan.',
    mainMessage: 'Pecah jadwal cuci lebih ringan.',
    steps: ['Tentukan 3 hari cuci tetap', 'Pisahkan baju harian dan sprei', 'Lipat segera begitu baju kering'],
    cta: 'Coba mulai pekan ini.'
  },
  {
    id: 'bank-15',
    group: 'rumah',
    formula: 'Tips 15 Menit',
    title: 'Persiapan Tamu Datang Mendadak',
    duration: '15 menit',
    hook: 'Tamu datang 15 menit lagi? Tenang.',
    mainMessage: 'Fokus area depan rumah dulu.',
    steps: ['Kumpulkan barang ke satu keranjang', 'Lap cepat meja ruang tamu', 'Siapkan minuman hangat paling praktis'],
    cta: 'Simpan buat momen mendadak.'
  },
  {
    id: 'bank-21',
    group: 'rumah',
    formula: 'Kebiasaan Kecil',
    title: 'Beres Dapur 10 Menit Sebelum Tidur',
    duration: '10 menit',
    hook: 'Dapur beres semalam, pagi tidak panik.',
    mainMessage: 'Cukup reset dapur 10 menit.',
    steps: ['Cuci piring terakhir selesai makan', 'Lap meja kompor dan wastafel', 'Susun botol dan gelas kering'],
    cta: 'Pagi terasa jauh lebih lega.'
  },

  // 2. Parenting & Rutinitas Anak
  {
    id: 'bank-19',
    group: 'parenting',
    formula: 'Problem → Solusi',
    title: 'Rutinitas Pagi Anak Tanpa Drama',
    duration: '15 menit',
    hook: 'Pagi tanpa drama? Mulai malam ini.',
    mainMessage: 'Susun urutan pagi yang jelas.',
    steps: ['Siapkan seragam dan tas malamnya', 'Buat 3 ceklis gambar untuk anak', 'Beri jeda 10 menit sebelum berangkat'],
    cta: 'Terapkan mulai besok pagi.'
  },
  {
    id: 'bank-05',
    group: 'parenting',
    formula: 'Kebiasaan Kecil',
    title: 'Rutinitas Tidur Anak Lebih Tenang',
    duration: '15 menit',
    hook: 'Anak susah tidur? Coba ritme 30 menit.',
    mainMessage: 'Mulai ritme tenang sebelum tidur.',
    steps: ['Matikan layar 30 menit sebelumnya', 'Redupkan lampu kamar pelan-pelan', 'Bacakan cerita singkat suara lembut'],
    cta: 'Coba malam ini ya.'
  },
  {
    id: 'bank-08',
    group: 'parenting',
    formula: 'Problem → Solusi',
    title: 'Ide Main Tanpa Layar di Rumah',
    duration: '15 menit',
    hook: 'Anak minta gawai lagi? Coba kotak mainan.',
    mainMessage: 'Siapkan sudut main sederhana.',
    steps: ['Keluarkan 1 kotak mainan saja', 'Ajak main peran 15 menit', 'Simpan kembali bersama usai main'],
    cta: 'Bagikan ke pasangan juga.'
  },
  {
    id: 'bank-04',
    group: 'parenting',
    formula: '3 Langkah Cepat',
    title: 'Temani PR Anak Tanpa Emosi',
    duration: '20 menit',
    hook: 'Temani PR tanpa naik emosi? Bisa.',
    mainMessage: 'Pecah belajar jadi sesi singkat.',
    steps: ['Mulai dari soal paling mudah', 'Beri jeda minum setiap 15 menit', 'Puji usahanya bukan cuma nilai'],
    cta: 'Simpan buat temani belajar.'
  },
  {
    id: 'bank-16',
    group: 'parenting',
    formula: '3 Langkah Cepat',
    title: 'Latihan Soal Ulangan Anak di Rumah',
    duration: '20 menit',
    hook: 'Ulangan besok? Latihan 5 soal cukup.',
    mainMessage: 'Latihan ringan lebih cepat masuk.',
    steps: ['Pilih 1 bab utama malam ini', 'Buat 5 tanya jawab singkat', 'Akhiri dengan tidur cukup awal'],
    cta: 'Coba sebelum waktu ujian.'
  },

  // 3. Dapur & Menu
  {
    id: 'bank-01',
    group: 'dapur',
    formula: 'Problem → Solusi',
    title: 'Menu Masak Seminggu dari Isi Kulkas',
    duration: '15 menit',
    hook: 'Bingung masak? Kulkas punya jawabannya.',
    mainMessage: 'Mulai dari bahan di kulkas.',
    steps: ['Catat sisa bahan di kulkas', 'Susun 5 menu rumahan sederhana', 'Dahulukan sayur yang cepat layu'],
    cta: 'Simpan untuk belanja besok.'
  },
  {
    id: 'bank-02',
    group: 'dapur',
    formula: 'Tips 15 Menit',
    title: 'Ide Bekal Sekolah Anak Cepat',
    duration: '15 menit',
    hook: 'Bekal pagi ribet? Siapkan malam ini.',
    mainMessage: 'Siapkan sebagian sejak malam.',
    steps: ['Pilih 1 karbo dan 1 lauk', 'Potong bahan dan simpan kulkas', 'Masak cepat 15 menit di pagi hari'],
    cta: 'Simpan biar pagi tenang.'
  },
  {
    id: 'bank-10',
    group: 'dapur',
    formula: 'Sebelum → Sesudah',
    title: 'Olah Sisa Lauk Kemarin',
    duration: '15 menit',
    hook: 'Sisa lauk kemarin? Jadi menu baru.',
    mainMessage: 'Ubah jadi menu baru hangat.',
    steps: ['Suwir atau potong kecil lauk sisa', 'Tambahkan sayur segar dan telur', 'Tumis cepat dengan bumbu rumahan'],
    cta: 'Simpan biar tidak mubazir.'
  },
  {
    id: 'bank-17',
    group: 'dapur',
    formula: '3 Langkah Cepat',
    title: 'Food Prep Akhir Pekan 30 Menit',
    duration: '30 menit',
    hook: 'Hari kerja padat? Prep 30 menit akhir pekan.',
    mainMessage: 'Siapkan bumbu dasar di akhir pekan.',
    steps: ['Buat 2 bumbu dasar favorit', 'Cuci bersih sayur lalu tiriskan', 'Simpan dalam kotak berlabel tanggal'],
    cta: 'Simpan untuk akhir pekan.'
  },

  // 4. Keuangan & Belanja
  {
    id: 'bank-03',
    group: 'keuangan',
    formula: 'Checklist Harian',
    title: 'Daftar Belanja Mingguan Hemat',
    duration: '15 menit',
    hook: 'Belanja mingguan lewat batas? Ini sebabnya.',
    mainMessage: 'Bawa daftar belanja sebelum pergi.',
    steps: ['Cek stok dapur sebelum belanja', 'Tentukan batas anggaran minggu ini', 'Coret barang yang belum mendesak'],
    cta: 'Coba sebelum ke pasar.'
  },
  {
    id: 'bank-09',
    group: 'keuangan',
    formula: 'Problem → Solusi',
    title: 'Susun Anggaran Rumah Tangga Bulanan',
    duration: '20 menit',
    hook: 'Gaji habis tapi bingung ke mana?',
    mainMessage: 'Pisahkan pos sejak awal bulan.',
    steps: ['Tulis pengeluaran wajib bulan ini', 'Bagi ke 4 amplop mingguan', 'Sisihkan tabungan di hari pertama'],
    cta: 'Coba di awal bulan.'
  },
  {
    id: 'bank-22',
    group: 'keuangan',
    formula: 'Problem → Solusi',
    title: 'Atur Uang Belanja Harian Anti Bocor',
    duration: '15 menit',
    hook: 'Jajan kecil diam-diam menguras uang.',
    mainMessage: 'Catat pengeluaran cepat tiap malam.',
    steps: ['Siapkan jatah uang harian terpisah', 'Tunggu 1 hari sebelum beli impulsif', 'Evaluasi catatan tiap hari Minggu'],
    cta: 'Simpan biar makin hemat.'
  },
  {
    id: 'bank-18',
    group: 'keuangan',
    formula: '3 Langkah Cepat',
    title: 'Menyiapkan Hadiah Sederhana untuk Keluarga',
    duration: '20 menit',
    hook: 'Hadiah berkesan tanpa boros? Bisa kok.',
    mainMessage: 'Apresiasi tulus tak perlu kemewahan.',
    steps: ['Tentukan batas anggaran yang wajar', 'Pilih benda bermanfaat sehari-hari', 'Sertakan catatan doa dan terima kasih'],
    cta: 'Simpan untuk momen apresiasi.'
  },

  // 5. Produktivitas & Waktu
  {
    id: 'bank-13',
    group: 'produktivitas',
    formula: 'Problem → Solusi',
    title: 'Bagi Tugas Rumah Bareng Pasangan',
    duration: '15 menit',
    hook: 'Kerjaan rumah cuma kamu? Bagi ulang.',
    mainMessage: 'Sepakati pembagian tugas yang jelas.',
    steps: ['Tulis daftar pekerjaan rutin rumah', 'Pilih tugas sesuai jam luang', 'Evaluasi ringan tiap akhir pekan'],
    cta: 'Bagikan ke pasangan malam ini.'
  },
  {
    id: 'bank-07',
    group: 'produktivitas',
    formula: 'Tips 15 Menit',
    title: 'Ringkas Pesan Grup Sekolah Anak',
    duration: '15 menit',
    hook: 'Grup kelas ratusan pesan? Cek sekali sehari.',
    mainMessage: 'Cukup cek di jam khusus.',
    steps: ['Cek grup sekali di sore hari', 'Catat tanggal tugas di kalender', 'Tandai pesan penting pakai bintang'],
    cta: 'Simpan agar tak terlewat.'
  },
  {
    id: 'bank-23',
    group: 'produktivitas',
    formula: '3 Langkah Cepat',
    title: 'Ritme Pagi Ibu Sebelum Anak Bangun',
    duration: '15 menit',
    hook: 'Bangun langsung hektik? Ambil 15 menit dulu.',
    mainMessage: 'Ambil 15 menit tenang duluan.',
    steps: ['Minum segelas air putih hangat', 'Tulis 3 prioritas hari ini', 'Buka jendela hirup udara pagi'],
    cta: 'Rasakan bedanya besok pagi.'
  },
  {
    id: 'bank-24',
    group: 'produktivitas',
    formula: 'Checklist Harian',
    title: 'Tutup Hari Lebih Tenang dengan 3 Prioritas',
    duration: '15 menit',
    hook: 'Sibuk tapi belum selesai? Pilih 3 tugas.',
    mainMessage: 'Fokus 3 hal utama saja.',
    steps: ['Pilih 3 tugas paling berdampak', 'Kerjakan 1 tugas tanpa disambi', 'Syukuri progres kecil hari ini'],
    cta: 'Simpan buat pengingat harian.'
  },

  // 6. Self-care & Ketenangan
  {
    id: 'bank-25',
    group: 'selfcare',
    formula: 'Problem → Solusi',
    title: 'Jeda 10 Menit Saat Lelah Mengurus Rumah',
    duration: '10 menit',
    hook: 'Lelah tapi belum selesai? Jeda 10 menit.',
    mainMessage: 'Ibu juga berhak ambil jeda.',
    steps: ['Letakkan ponsel selama 10 menit', 'Duduk tenang sambil minum hangat', 'Lanjutkan pelan setelah tenaga kembali'],
    cta: 'Simpan buat hari yang berat.'
  },
  {
    id: 'bank-26',
    group: 'selfcare',
    formula: 'Sebelum → Sesudah',
    title: 'Tarik Napas Sebelum Marah ke Anak',
    duration: '15 menit',
    hook: 'Mau marah ke anak? Tarik napas dulu.',
    mainMessage: 'Beri jeda 5 detik sebelum bicara.',
    steps: ['Tarik napas dalam tiga hitungan', 'Turunkan nada suara lebih pelan', 'Ucapkan arahan dengan kalimat pendek'],
    cta: 'Peluk diri sendiri hari ini.'
  },
  {
    id: 'bank-27',
    group: 'selfcare',
    formula: 'Kebiasaan Kecil',
    title: 'Me-Time Singkat Ibu di Malam Hari',
    duration: '15 menit',
    hook: 'Kapan terakhir punya waktu sendiri?',
    mainMessage: 'Cukup 15 menit setelah anak tidur.',
    steps: ['Matikan notifikasi grup sebentar', 'Baca buku atau skincare santai', 'Tidur lebih awal tanpa beban'],
    cta: 'Kamu pantas istirahat tenang.'
  },

  // 7. Tips Praktis
  {
    id: 'bank-11',
    group: 'tips',
    formula: 'Tips 15 Menit',
    title: 'Balas Pesan Guru dengan Sopan',
    duration: '15 menit',
    hook: 'Pesan izin ke guru? Pakai 3 kalimat ini.',
    mainMessage: 'Gunakan format singkat dan sopan.',
    steps: ['Tulis salam dan nama anak', 'Sebutkan alasan izin dengan jelas', 'Akhiri ucapan terima kasih singkat'],
    cta: 'Simpan untuk saat mendesak.'
  },
  {
    id: 'bank-12',
    group: 'tips',
    formula: 'Checklist Harian',
    title: 'Daftar Barang Bawaan Liburan Keluarga',
    duration: '20 menit',
    hook: 'Sering lupa bawaan mudik? Pakai checklist.',
    mainMessage: 'Pakai checklist sebelum kemas tas.',
    steps: ['Kelompokkan baju per anggota keluarga', 'Pisahkan obat dan dokumen penting', 'Centang ulang sebelum kunci pintu'],
    cta: 'Simpan sebelum kemas tas.'
  },
  {
    id: 'bank-20',
    group: 'tips',
    formula: '3 Langkah Cepat',
    title: 'Rapikan Foto Kenangan Keluarga',
    duration: '20 menit',
    hook: 'Galeri penuh foto keluarga? Sortir 1 bulan.',
    mainMessage: 'Sortir pelan per satu bulan.',
    steps: ['Hapus foto buram dan ganda', 'Pilih 10 momen terbaik sebulan', 'Simpan salinan di folder aman'],
    cta: 'Mulai dari bulan ini.'
  },
  {
    id: 'bank-28',
    group: 'tips',
    formula: 'Tips 15 Menit',
    title: 'Simpan Stok Bahan Dapur Lebih Awet',
    duration: '15 menit',
    hook: 'Sayur cepat layu? Kuncinya wadah kering.',
    mainMessage: 'Kunci awet ada di wadah kering.',
    steps: ['Lap kering sayur sebelum disimpan', 'Alasi kotak dengan tisu dapur', 'Tutup rapat lalu beri tanggal'],
    cta: 'Simpan biar belanja lebih awet.'
  },

  // Libur Sekolah (musiman)
  {
    id: 'bank-29',
    group: 'libur',
    formula: 'Checklist Harian',
    title: 'Jadwal Libur Sekolah Tanpa Bosan',
    duration: '15 menit',
    icons: ['backpack', 'calendar', 'list-checks', 'book', 'clock', 'bookmark'],
    hook: 'Libur sekolah, anak bosan terus?',
    mainMessage: 'Buat jadwal libur yang ringan.',
    steps: ['Tulis 5 ide main di rumah', 'Selipkan 20 menit baca buku', 'Batasi layar di jam khusus'],
    cta: 'Simpan buat liburan ini.'
  },
  {
    id: 'bank-30',
    group: 'libur',
    formula: '3 Langkah Cepat',
    title: 'Kemah Seru di Dalam Rumah',
    duration: '20 menit',
    icons: ['home', 'box', 'bed', 'switch', 'book', 'calendar'],
    hook: 'Libur di rumah? Kemah saja.',
    mainMessage: 'Satu ruangan di rumah cukup.',
    steps: ['Siapkan selimut dan bantal', 'Siapkan senter dan camilan', 'Baca cerita bersama di tenda'],
    cta: 'Coba akhir pekan ini.'
  },
  {
    id: 'bank-31',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Piknik Hemat Bareng Anak',
    duration: '30 menit',
    icons: ['basket', 'leaf', 'lunchbox', 'bottle', 'box', 'calendar'],
    hook: 'Piknik seru tanpa boros? Bisa.',
    mainMessage: 'Cukup taman dekat rumah.',
    steps: ['Bawa bekal dari rumah', 'Isi botol minum masing-masing', 'Pungut sampah sebelum pulang'],
    cta: 'Ajak anak Sabtu ini.'
  },
  {
    id: 'bank-32',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Tugas Rumah Ringan Saat Libur',
    duration: '15 menit',
    icons: ['clipboard', 'list-checks', 'leaf', 'hanger', 'blocks', 'heart'],
    hook: 'Libur panjang, anak bisa bantu.',
    mainMessage: 'Beri tugas kecil sesuai umur.',
    steps: ['Siram tanaman setiap pagi', 'Lipat baju sendiri', 'Rapikan mainan usai bermain'],
    cta: 'Puji usahanya hari ini.'
  },
  {
    id: 'bank-33',
    group: 'libur',
    formula: 'Checklist Harian',
    title: 'Siap Masuk Sekolah Lagi',
    duration: '15 menit',
    icons: ['calendar', 'moon-star', 'bed', 'backpack', 'lunchbox', 'bookmark'],
    hook: 'Libur hampir habis? Siapkan pelan.',
    mainMessage: 'Kembalikan jam tidur bertahap.',
    steps: ['Tidur lebih awal 15 menit', 'Cek seragam dan sepatu', 'Rencanakan bekal hari pertama'],
    cta: 'Simpan sebelum masuk sekolah.'
  },
  {
    id: 'bank-34',
    group: 'libur',
    formula: '3 Langkah Cepat',
    title: 'Berkebun Kecil Bersama Anak',
    duration: '20 menit',
    icons: ['leaf', 'heart', 'box', 'leaf', 'glass', 'sun'],
    hook: 'Anak bosan di rumah? Ajak berkebun.',
    mainMessage: 'Satu pot kecil sudah cukup.',
    steps: ['Isi pot dengan tanah gembur', 'Tanam biji kangkung', 'Siram tipis setiap pagi'],
    cta: 'Lihat tumbuh tiap hari.'
  },
  {
    id: 'bank-48',
    group: 'libur',
    formula: 'Checklist Harian',
    title: 'Sortir Mainan untuk Donasi',
    duration: '20 menit',
    icons: ['blocks', 'blocks', 'check-circle', 'sparkles', 'box', 'heart'],
    hook: 'Mainan numpuk di rumah?',
    mainMessage: 'Pilih yang jarang dimainkan.',
    steps: ['Cek mainan masih utuh', 'Cuci mainan sampai bersih', 'Masukkan ke kardus donasi'],
    cta: 'Titipkan ke panti terdekat.'
  },
  {
    id: 'bank-49',
    group: 'libur',
    formula: '3 Langkah Cepat',
    title: 'Kurasi Buku Anak untuk Donasi',
    duration: '20 menit',
    icons: ['book', 'heart', 'book', 'clipboard', 'box', 'heart'],
    hook: 'Rak buku anak sudah penuh?',
    mainMessage: 'Simpan favorit, bagikan sisanya.',
    steps: ['Pilih 5 buku kesayangan', 'Perbaiki halaman yang lepas', 'Kemas buku ke dalam kardus'],
    cta: 'Kirim ke taman baca.'
  },
  {
    id: 'bank-50',
    group: 'libur',
    formula: 'Sebelum → Sesudah',
    title: 'Baju Kekecilan Jadi Manfaat',
    duration: '20 menit',
    icons: ['hanger', 'heart', 'hanger', 'sparkles', 'box', 'heart'],
    hook: 'Baju anak sudah kekecilan?',
    mainMessage: 'Masih bagus? Donasikan saja.',
    steps: ['Pisahkan baju yang masih layak', 'Cuci bersih lalu lipat rapi', 'Kemas sesuai ukuran baju'],
    cta: 'Antar ke yang membutuhkan.'
  },
  {
    id: 'bank-51',
    group: 'libur',
    formula: '3 Langkah Cepat',
    title: 'Kreasi Kardus Bekas Bareng Anak',
    duration: '30 menit',
    icons: ['box', 'home', 'clipboard', 'blocks', 'sparkles', 'heart'],
    hook: 'Kardus bekas jangan dibuang.',
    mainMessage: 'Ubah jadi rumah mainan.',
    steps: ['Gambar pintu dan jendela', 'Gunting bersama orang tua', 'Warnai pakai krayon'],
    cta: 'Foto hasil karyanya.'
  },
  {
    id: 'bank-52',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Bikin Kue Bareng Anak',
    duration: '30 menit',
    icons: ['utensils', 'list-checks', 'sparkles', 'bowl', 'timer', 'plate'],
    hook: 'Libur? Ajak anak ke dapur.',
    mainMessage: 'Mulai dari resep mudah.',
    steps: ['Cuci tangan lebih dulu', 'Aduk adonan di mangkuk', 'Panggang bersama orang tua'],
    cta: 'Nikmati kuenya bersama.'
  },
  {
    id: 'bank-53',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Liburan Hemat ke Perpustakaan',
    duration: '30 menit',
    icons: ['book', 'book', 'clock', 'book', 'shopping-bag', 'calendar'],
    hook: 'Libur hemat? Ke perpustakaan.',
    mainMessage: 'Baca buku sepuasnya bersama.',
    steps: ['Cek jam buka dulu', 'Biarkan anak memilih 3 buku', 'Bawa tas kain dan minum'],
    cta: 'Kembalikan buku tepat waktu.'
  },
  {
    id: 'bank-54',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Jurnal Liburan Anak',
    duration: '15 menit',
    icons: ['heart', 'book', 'leaf', 'sparkles', 'list-checks', 'backpack'],
    hook: 'Kenangan libur cepat terlupa?',
    mainMessage: 'Simpan di satu buku jurnal.',
    steps: ['Tempel tiket dan daun kering', 'Gambar satu momen seru', 'Tulis 3 kalimat tiap malam'],
    cta: 'Baca lagi saat masuk sekolah.'
  },
  {
    id: 'bank-55',
    group: 'libur',
    formula: '3 Langkah Cepat',
    title: 'Cuci Tas dan Sepatu Sekolah',
    duration: '30 menit',
    icons: ['backpack', 'calendar', 'backpack', 'sparkles', 'sun', 'check-circle'],
    hook: 'Tas sekolah sudah kusam?',
    mainMessage: 'Cuci mumpung hari libur.',
    steps: ['Kosongkan semua kantong tas', 'Sikat sepatu dengan sabun', 'Jemur di tempat teduh'],
    cta: 'Siap dipakai hari pertama.'
  },
  {
    id: 'bank-56',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Malam Puzzle Keluarga',
    duration: '30 menit',
    icons: ['bell-off', 'blocks', 'box', 'blocks', 'cup', 'moon-star'],
    hook: 'Malam tanpa layar? Bisa.',
    mainMessage: 'Susun puzzle sekeluarga.',
    steps: ['Pilih puzzle 100 keping', 'Mulai dari bagian tepi', 'Siapkan teh hangat'],
    cta: 'Coba malam ini juga.'
  },
  {
    id: 'bank-57',
    group: 'libur',
    formula: 'Kebiasaan Kecil',
    title: 'Hafalan Surat Pendek Saat Libur',
    duration: '10 menit',
    icons: ['book', 'book', 'bell', 'sun', 'home', 'bookmark'],
    hook: 'Libur, tambah satu hafalan, yuk.',
    mainMessage: 'Satu surat pendek saja.',
    steps: ['Simak bacaannya dulu', 'Ulangi 3 ayat tiap pagi', 'Baca lagi saat salat'],
    cta: 'Sedikit demi sedikit, hafal.'
  },
  {
    id: 'bank-58',
    group: 'libur',
    formula: 'Problem → Solusi',
    title: 'Tukar Mainan dengan Teman',
    duration: '15 menit',
    icons: ['blocks', 'calendar', 'blocks', 'clipboard', 'message', 'heart'],
    hook: 'Bosan mainan lama? Tukar saja.',
    mainMessage: 'Pinjam 7 hari, lalu kembalikan.',
    steps: ['Pilih mainan yang masih bagus', 'Tempel nama pemiliknya', 'Kirim pesan ke orang tua teman'],
    cta: 'Belajar menjaga amanah.'
  },

  // Ramadhan (musiman)
  {
    id: 'bank-35',
    until: 'ramadhan',
    group: 'ramadhan',
    formula: 'Checklist Harian',
    title: 'Persiapan Ramadhan dari Sekarang',
    duration: '15 menit',
    icons: ['moon-star', 'list-checks', 'calendar', 'home', 'clipboard', 'check-circle'],
    hook: 'Ramadhan sebentar lagi. Sudah siap?',
    mainMessage: 'Cicil persiapan dari sekarang.',
    steps: ['Lunasi utang puasa lebih dulu', 'Rapikan sudut salat di rumah', 'Tulis target ibadah harian'],
    cta: 'Mulai satu hal hari ini.'
  },
  {
    id: 'bank-36',
    group: 'ramadhan',
    formula: 'Problem → Solusi',
    title: 'Belanja Ramadhan Tanpa Boros',
    duration: '20 menit',
    icons: ['receipt', 'shopping-bag', 'bottle', 'bowl', 'utensils', 'bookmark'],
    hook: 'Belanja Ramadhan bikin boros?',
    mainMessage: 'Belanja secukupnya saja.',
    steps: ['Cek stok dapur dulu', 'Siapkan kurma dan air putih', 'Buat 2 bumbu dasar'],
    cta: 'Simpan sebelum ke pasar.'
  },
  {
    id: 'bank-37',
    group: 'ramadhan',
    formula: 'Problem → Solusi',
    title: 'Sahur Praktis Tanpa Panik',
    duration: '15 menit',
    icons: ['clock', 'moon-star', 'utensils', 'bed', 'bottle', 'bookmark'],
    hook: 'Sahur sering kesiangan?',
    mainMessage: 'Siapkan sahur sejak malam.',
    steps: ['Masak nasi dan lauk malamnya', 'Tidur lebih awal dari biasanya', 'Minum air putih secukupnya'],
    cta: 'Coba untuk sahur besok.'
  },
  {
    id: 'bank-38',
    group: 'ramadhan',
    formula: 'Kebiasaan Kecil',
    title: 'Berbuka Sederhana dan Cukup',
    duration: '20 menit',
    icons: ['bowl', 'plate', 'apple', 'home', 'bowl', 'check-circle'],
    hook: 'Berbuka tidak harus mewah.',
    mainMessage: 'Sederhana dan cukup itu nikmat.',
    steps: ['Awali dengan kurma dan air', 'Salat Magrib dulu, lalu makan', 'Sajikan sup hangat secukupnya'],
    cta: 'Ambil seperlunya, habiskan.'
  },
  {
    id: 'bank-39',
    group: 'ramadhan',
    formula: 'Kebiasaan Kecil',
    title: 'Anak Belajar Puasa Pelan-pelan',
    duration: '15 menit',
    icons: ['moon-star', 'list-checks', 'sun', 'utensils', 'heart', 'smartphone'],
    hook: 'Anak mulai belajar puasa?',
    mainMessage: 'Latih pelan, tanpa paksaan.',
    steps: ['Mulai dari setengah hari', 'Ajak anak pilih menu sahur', 'Puji usahanya saat berbuka'],
    cta: 'Bagikan ke sesama orang tua.'
  },
  {
    id: 'bank-40',
    group: 'ramadhan',
    formula: 'Kebiasaan Kecil',
    title: 'Rutin Tilawah di Ramadhan',
    duration: '10 menit',
    icons: ['book', 'calendar', 'home', 'smartphone', 'clipboard', 'bookmark'],
    hook: 'Ingin rutin tilawah tiap hari?',
    mainMessage: 'Sedikit, asal rutin.',
    steps: ['Baca 4 halaman setelah salat', 'Jauhkan ponsel saat membaca', 'Catat halaman terakhir'],
    cta: 'Mulai dari satu halaman.'
  },
  {
    id: 'bank-41',
    group: 'ramadhan',
    formula: 'Kebiasaan Kecil',
    title: 'Sedekah Kecil Setiap Hari',
    duration: '10 menit',
    icons: ['heart', 'leaf', 'coins', 'bowl', 'hanger', 'check-circle'],
    hook: 'Sedekah kecil tiap hari, yuk.',
    mainMessage: 'Tidak harus menunggu banyak.',
    steps: ['Siapkan celengan khusus', 'Kirim makanan berbuka ke tetangga', 'Pilih pakaian yang masih layak'],
    cta: 'Mulai dari yang ada.'
  },

  // Lebaran (musiman)
  {
    id: 'bank-42',
    until: 'lebaran',
    group: 'lebaran',
    formula: 'Checklist Harian',
    title: 'Zakat Fitrah Tepat Waktu',
    duration: '10 menit',
    icons: ['calendar', 'moon-star', 'users', 'bowl', 'heart', 'bell'],
    hook: 'Zakat fitrah jangan mepet.',
    mainMessage: 'Tunaikan sebelum salat Id.',
    steps: ['Hitung jumlah anggota keluarga', 'Siapkan beras sesuai takaran', 'Serahkan lewat amil tepercaya'],
    cta: 'Ingatkan keluarga hari ini.'
  },
  {
    id: 'bank-43',
    until: 'lebaran',
    group: 'lebaran',
    formula: 'Checklist Harian',
    title: 'Rumah Siap Menyambut Lebaran',
    duration: '20 menit',
    icons: ['broom', 'home', 'sparkles', 'box', 'home', 'bookmark'],
    hook: 'Lebaran dekat, rumah belum siap?',
    mainMessage: 'Beres satu ruang per hari.',
    steps: ['Rapikan ruang tamu dulu', 'Susun toples kue di meja', 'Siapkan sajadah untuk tamu'],
    cta: 'Simpan buat pekan terakhir.'
  },
  {
    id: 'bank-44',
    until: 'lebaran',
    group: 'lebaran',
    formula: 'Problem → Solusi',
    title: 'Baju Lebaran Rapi Tanpa Boros',
    duration: '15 menit',
    icons: ['hanger', 'sparkles', 'list-checks', 'hanger', 'calculator', 'coins'],
    hook: 'Baju Lebaran harus baru?',
    mainMessage: 'Bersih dan rapi sudah cukup.',
    steps: ['Catat yang benar-benar perlu', 'Setrika baju sehari sebelumnya', 'Tentukan batas anggaran'],
    cta: 'Tampil rapi tetap hemat.'
  },
  {
    id: 'bank-45',
    until: 'lebaran',
    group: 'lebaran',
    formula: 'Checklist Harian',
    title: 'Mudik Tenang Bersama Anak',
    duration: '30 menit',
    icons: ['backpack', 'box', 'clipboard', 'lunchbox', 'key', 'check-circle'],
    hook: 'Mudik bareng anak? Jangan panik.',
    mainMessage: 'Cicil kemas sejak sepekan.',
    steps: ['Pisahkan obat dan dokumen penting', 'Bawa bekal dan air minum', 'Cabut listrik sebelum berangkat'],
    cta: 'Semoga selamat sampai tujuan.'
  },
  {
    id: 'bank-46',
    until: 'lebaran',
    group: 'lebaran',
    formula: '3 Langkah Cepat',
    title: 'Masak Menu Lebaran Tanpa Lelah',
    duration: '30 menit',
    icons: ['utensils', 'calendar', 'bowl', 'box', 'bowl', 'plate'],
    hook: 'Menu Lebaran tanpa begadang? Bisa.',
    mainMessage: 'Cicil masak sejak 2 hari.',
    steps: ['Rebus ketupat sehari sebelumnya', 'Simpan opor di kulkas', 'Hangatkan, lalu sajikan'],
    cta: 'Secukupnya, jangan mubazir.'
  },
  {
    id: 'bank-47',
    group: 'lebaran',
    formula: 'Kebiasaan Kecil',
    title: 'Silaturahmi Hangat Saat Lebaran',
    duration: '15 menit',
    icons: ['message', 'home', 'message', 'box', 'smartphone', 'cup'],
    hook: 'Lama tidak menyapa keluarga?',
    mainMessage: 'Lebaran saatnya silaturahmi.',
    steps: ['Kirim ucapan maaf lebih dulu', 'Bawa hantaran sederhana', 'Letakkan ponsel saat mengobrol'],
    cta: 'Sapa satu keluarga hari ini.'
  },


  // Usaha Kecil
  {
    id: 'bank-59',
    group: 'usaha',
    formula: 'Tips 15 Menit',
    title: 'Foto Produk dengan Cahaya Jendela',
    duration: '15 menit',
    icons: ['box', 'sparkles', 'broom', 'glass', 'sun', 'bookmark'],
    hook: 'Foto produk pakai cahaya jendela.',
    mainMessage: 'Bersihkan meja dulu.',
    steps: ['Atur posisi produk di meja.', 'Susun produk di rak kaca.', 'Manfaatkan cahaya pagi yang cerah.'],
    cta: 'Catat, lalu coba hari ini.'
  },
  {
    id: 'bank-60',
    group: 'usaha',
    formula: 'Kebiasaan Kecil',
    title: 'Catat Stok Keluar',
    duration: '10 menit',
    icons: ['clipboard', 'receipt', 'calculator', 'box', 'message', 'bookmark'],
    hook: 'Stok keluar tercatat? Mulai catat.',
    mainMessage: 'Coret barang yang sudah habis.',
    steps: ['Hitung sisa barang di rak.', 'Simpan catatan stok di folder.', 'Pesan stok pengganti tiap sore.'],
    cta: 'Simpan catatan ini.'
  },
  {
    id: 'bank-61',
    group: 'usaha',
    formula: '3 Langkah Cepat',
    title: 'Balas Chat Pembeli Cepat',
    duration: '15 menit',
    icons: ['message', 'timer', 'bookmark', 'list-checks', 'switch', 'clipboard'],
    hook: 'Chat pembeli menumpuk? Balas segera.',
    mainMessage: 'Tulis jawaban singkat yang sopan.',
    steps: ['Catat topik yang sering muncul.', 'Bagi tugas balas chat pembeli.', 'Fokus ke tugas yang penting.'],
    cta: 'Pakai 3 kalimat balasan cepat.'
  },
  {
    id: 'bank-62',
    group: 'usaha',
    formula: 'Tips 15 Menit',
    title: 'Tulis Harga dengan Jelas',
    duration: '15 menit',
    icons: ['clipboard', 'box', 'shopping-bag', 'bookmark', 'book', 'check-circle'],
    hook: 'Harga sering ditanya? Tulis jelas.',
    mainMessage: 'Simpan daftar harga di folder.',
    steps: ['Cek harga saat belanja.', 'Simpan label harga di buku.', 'Baca label harga di rak.'],
    cta: 'Mulai hemat dengan harga jelas.'
  },
  {
    id: 'bank-63',
    group: 'usaha',
    formula: 'Kebiasaan Kecil',
    title: 'Pisahkan Uang Usaha',
    duration: '10 menit',
    icons: ['coins', 'calculator', 'receipt', 'calendar', 'box', 'check-circle'],
    hook: 'Uang usaha tercampur? Pisahkan dulu.',
    mainMessage: 'Pisahkan pos usaha pakai amplop.',
    steps: ['Catat pengeluaran usaha tiap hari.', 'Evaluasi anggaran tiap akhir bulan.', 'Simpan struk di folder khusus.'],
    cta: 'Bagi ulang uang usaha mulai sekarang.'
  },

  // Kerja Kantor
  {
    id: 'bank-64',
    group: 'kantor',
    formula: '3 Langkah Cepat',
    title: 'Rapat 30 Menit',
    duration: '30 menit',
    icons: ['timer', 'clipboard', 'box', 'switch', 'message', 'bookmark'],
    hook: 'Rapat mulai? Pasang timer 30 menit.',
    mainMessage: 'Tulis satu tujuan rapat yang jelas.',
    steps: ['Simpan agenda rapat di folder.', 'Fokus ke keputusan rapat saja.', 'Kirim surat ringkas hasil rapat.'],
    cta: 'Simpan aturan rapat ini.'
  },
  {
    id: 'bank-65',
    group: 'kantor',
    formula: 'Tips 15 Menit',
    title: 'Judul Email yang Jelas',
    duration: '10 menit',
    icons: ['clipboard', 'sparkles', 'message', 'box', 'timer', 'bookmark'],
    hook: 'Judul email sering kabur? Tulis jelas.',
    mainMessage: 'Tulis judul email rapi dan sopan.',
    steps: ['Mulai dengan inti pesan.', 'Simpan draf email di folder.', 'Cek dalam 5 menit sebelum kirim.'],
    cta: 'Simpan templat email ini.'
  },
  {
    id: 'bank-66',
    group: 'kantor',
    formula: 'Checklist Harian',
    title: 'Serah Terima Sebelum Cuti',
    duration: '15 menit',
    icons: ['clipboard', 'box', 'clipboard', 'users', 'key', 'timer'],
    hook: 'Mau cuti? Tulis surat serah terima.',
    mainMessage: 'Simpan daftar tugas di folder.',
    steps: ['Catat berkas penting di buku.', 'Beri jadwal ke tim pengganti.', 'Simpan kunci kantor di laci.'],
    cta: 'Cicil serah terima tiap 10 menit.'
  },
  {
    id: 'bank-67',
    group: 'kantor',
    formula: 'Checklist Harian',
    title: 'Daftar Tugas 3 Prioritas',
    duration: '10 menit',
    icons: ['check-circle', 'calendar', 'switch', 'list-checks', 'bookmark', 'check-circle'],
    hook: 'Sibuk tapi bingung? Pilih tiga tugas.',
    mainMessage: 'Tulis tiga prioritas hari ini.',
    steps: ['Fokus ke yang paling penting dulu.', 'Centang lalu tinjau ulang sore.', 'Simpan sisa tugas untuk nanti.'],
    cta: 'Mulai dari tugas pertama.'
  },
  {
    id: 'bank-68',
    group: 'kantor',
    formula: 'Kebiasaan Kecil',
    title: 'Rapikan Folder Kerja',
    duration: '15 menit',
    icons: ['sparkles', 'list-checks', 'box', 'calendar', 'box', 'bookmark'],
    hook: 'Folder kerja berantakan? Rapikan dulu.',
    mainMessage: 'Buat daftar proyek aktif.',
    steps: ['Simpan dokumen lama di kardus bekas.', 'Tinjau label folder tiap bulan.', 'Susun barang rapi di rak.'],
    cta: 'Simpan panduan ini mulai sekarang.'
  },

  // Belajar
  {
    id: 'bank-69',
    group: 'belajar',
    formula: 'Kebiasaan Kecil',
    title: 'Belajar 25 Menit',
    duration: '25 menit',
    icons: ['book', 'clipboard', 'timer', 'list-checks', 'sun', 'calendar'],
    hook: 'Belajar? Cukup 25 menit dulu.',
    mainMessage: 'Siapkan buku dan catatan dulu.',
    steps: ['Pasang timer, lalu kerjakan.', 'Kerjakan satu tugas dulu.', 'Ulangi catatan besok pagi.'],
    cta: 'Simpan jadwal belajar ini.'
  },
  {
    id: 'bank-70',
    group: 'belajar',
    formula: 'Tips 15 Menit',
    title: 'Catatan Satu Halaman',
    duration: '15 menit',
    icons: ['clipboard', 'clipboard', 'book', 'bookmark', 'message', 'check-circle'],
    hook: 'Catatan menumpuk? Pakai satu halaman.',
    mainMessage: 'Tulis daftar poin penting saja.',
    steps: ['Pilih satu bab penting dulu.', 'Tandai lalu simpan istilah penting.', 'Siapkan tanya jawab singkat.'],
    cta: 'Mulai dalam 5 menit saja.'
  },
  {
    id: 'bank-71',
    group: 'belajar',
    formula: 'Kebiasaan Kecil',
    title: 'Ulang Materi Besok Pagi',
    duration: '10 menit',
    icons: ['sun', 'book', 'book', 'clipboard', 'calendar', 'check-circle'],
    hook: 'Materi cepat lupa? Ulang besok pagi.',
    mainMessage: 'Baca ulang catatan singkat tadi.',
    steps: ['Tutup buku, lalu tinjau bareng.', 'Catat bagian yang belum paham.', 'Buat jadwal ulang besok pagi.'],
    cta: 'Coba ulang dalam 5 menit.'
  },
  {
    id: 'bank-72',
    group: 'belajar',
    formula: 'Kebiasaan Kecil',
    title: 'Siapkan Meja Belajar',
    duration: '15 menit',
    icons: ['book', 'sparkles', 'box', 'switch', 'glass', 'check-circle'],
    hook: 'Meja belajar berantakan? Bereskan.',
    mainMessage: 'Bersihkan meja dari barang sisa.',
    steps: ['Simpan buku rapi di rak.', 'Pasang lampu yang cukup terang.', 'Siapkan air minum di meja.'],
    cta: 'Coba siapkan meja belajar besok.'
  },
  {
    id: 'bank-73',
    group: 'belajar',
    formula: 'Checklist Harian',
    title: 'Tanya Satu Hal ke Guru',
    duration: '10 menit',
    icons: ['book', 'message', 'clipboard', 'bookmark', 'sun', 'check-circle'],
    hook: 'Tulis satu pertanyaan untuk guru.',
    mainMessage: 'Catat pertanyaan sebelum kelas.',
    steps: ['Siapkan 3 kalimat tanya jawab.', 'Simpan jawaban di buku catatan.', 'Ulangi di rumah besok pagi.'],
    cta: 'Coba dalam 5 menit saja.'
  }
];

export var HOOK_PRESETS = [
  {
    text: 'Anak rewel? Waktu hanya 15 menit?',
    lines: [
      { text: 'Anak rewel?', color: '#2E261F', accent: false },
      { text: 'Waktu hanya', color: '#8A6A4F', accent: true },
      { text: '15 menit?', color: '#8A6A4F', accent: true }
    ]
  },
  {
    text: 'Rumah berantakan? Mulai dari satu area saja.',
    lines: [
      { text: 'Rumah berantakan?', color: '#2E261F', accent: false },
      { text: 'Mulai dari', color: '#8A6A4F', accent: true },
      { text: 'satu area saja.', color: '#8A6A4F', accent: true }
    ]
  },
  {
    text: 'Hari ini tidak harus sempurna.',
    lines: [
      { text: 'Hari ini', color: '#2E261F', accent: false },
      { text: 'tidak harus', color: '#8A6A4F', accent: true },
      { text: 'sempurna.', color: '#8A6A4F', accent: true }
    ]
  }
];
