// Data tema bawaan: meta default, grup tema, bank 28 tema, dan preset hook.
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
  { id: 'tips', label: 'Tips Praktis' }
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
