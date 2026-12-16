// Data bank ikon: kategori, pustaka ikon SVG, peta id lama, pool kategori,
// dan blueprint ikon per tema. Dipakai pemetaan ikon di UI adegan.

export var ICON_CATEGORIES = [
  { id: 'kitchen', label: 'Dapur & Makan' },
  { id: 'home', label: 'Rumah & Beres-beres' },
  { id: 'kids', label: 'Anak & Rutinitas' },
  { id: 'time', label: 'Manajemen & Waktu' },
  { id: 'finance', label: 'Keuangan & Belanja' },
  { id: 'selfcare', label: 'Perawatan Diri' },
  { id: 'tips', label: 'Tips & Panduan' }
];

export var ICON_LIBRARY = [
  // 1. Dapur / Makan
  {
    id: 'utensils',
    label: 'Sendok & Garpu',
    category: 'kitchen',
    keywords: ['sendok', 'garpu', 'makan', 'makanan', 'menu', 'masak', 'resep', 'lauk', 'dapur', 'bumbu', 'sarapan'],
    shapes: [
      { t: 'path', d: 'M5 3 V9 C5 10.7 6.3 12 8 12 C9.7 12 11 10.7 11 9 V3', role: 'secondary' },
      { t: 'line', x1: 8, y1: 3, x2: 8, y2: 21, role: 'primary' },
      { t: 'path', d: 'M18 3 C15.8 3 14.5 5 14.5 7.5 C14.5 9.8 15.8 11.5 18 11.5 V21', role: 'primary' },
      { t: 'line', x1: 18, y1: 3, x2: 18, y2: 11.5, role: 'secondary' }
    ]
  },
  {
    id: 'bowl',
    label: 'Mangkuk Hangat',
    category: 'kitchen',
    keywords: ['mangkuk', 'makanan', 'lauk', 'masak', 'menu', 'hangat', 'sup', 'kuah', 'sederhana', 'olah', 'kulkas'],
    shapes: [
      { t: 'path', d: 'M3 12 H21 C21 17 17.5 20 12 20 C6.5 20 3 17 3 12 Z', role: 'secondary' },
      { t: 'line', x1: 8, y1: 21, x2: 16, y2: 21, role: 'secondary' },
      { t: 'path', d: 'M9 8.5 C9 7 10.5 6.8 10.5 5', role: 'primary' },
      { t: 'path', d: 'M14 8.5 C14 7 15.5 6.8 15.5 5', role: 'primary' }
    ]
  },
  {
    id: 'apple',
    label: 'Apel & Bahan Segar',
    category: 'kitchen',
    keywords: ['apel', 'buah', 'segar', 'bahan', 'kulkas', 'sehat', 'sayur', 'pokok', 'bekal', 'kesukaan'],
    shapes: [
      { t: 'path', d: 'M12 6.5 C9.5 5.2 5 6.8 5 12 C5 17 8 21 10.5 21 C11.3 21 11.7 20.5 12 20.5 C12.3 20.5 12.7 21 13.5 21 C16 21 19 17 19 12 C19 6.8 14.5 5.2 12 6.5 Z', role: 'secondary' },
      { t: 'path', d: 'M12 6.5 C12 4.5 13.2 3.2 15 2.8', role: 'primary' },
      { t: 'path', d: 'M12 6 C10.8 4.4 9.5 3.8 8.2 4.1', role: 'primary' }
    ]
  },
  {
    id: 'lunchbox',
    label: 'Kotak Bekal',
    category: 'kitchen',
    keywords: ['bekal', 'wadah', 'kotak bekal', 'simpan bahan', 'potong', 'persiapan', 'bento', 'makan siang'],
    shapes: [
      { t: 'rect', x: 3, y: 8, w: 18, h: 12, rx: 3, role: 'secondary' },
      { t: 'path', d: 'M9 8 V6 C9 4.9 9.9 4 11 4 H13 C14.1 4 15 4.9 15 6 V8', role: 'primary' },
      { t: 'line', x1: 3, y1: 13, x2: 21, y2: 13, role: 'primary' },
      { t: 'line', x1: 12, y1: 13, x2: 12, y2: 20, role: 'secondary' },
      { t: 'line', x1: 10.5, y1: 10.8, x2: 13.5, y2: 10.8, role: 'primary' }
    ]
  },
  {
    id: 'bottle',
    label: 'Botol Minum',
    category: 'kitchen',
    keywords: ['botol', 'minum', 'air', 'bekal', 'tumbler', 'minuman', 'sekolah'],
    shapes: [
      { t: 'rect', x: 9, y: 2.5, w: 6, h: 2.8, rx: 1, role: 'primary' },
      { t: 'path', d: 'M7.5 9.5 C7.5 8 8.6 7 10 7 H14 C15.4 7 16.5 8 16.5 9.5 V19.5 C16.5 20.6 15.6 21.5 14.5 21.5 H9.5 C8.4 21.5 7.5 20.6 7.5 19.5 Z', role: 'secondary' },
      { t: 'line', x1: 10, y1: 5.3, x2: 10, y2: 7, role: 'secondary' },
      { t: 'line', x1: 14, y1: 5.3, x2: 14, y2: 7, role: 'secondary' },
      { t: 'line', x1: 10, y1: 12, x2: 14, y2: 12, role: 'primary' },
      { t: 'line', x1: 10, y1: 16, x2: 13, y2: 16, role: 'primary' }
    ]
  },
  {
    id: 'timer',
    label: 'Timer Cepat',
    category: 'kitchen',
    keywords: ['timer', 'menit', '5 detik', 'cepat', 'mendadak', 'waktu', 'kilat', 'singkat', 'terburu'],
    shapes: [
      { t: 'line', x1: 10, y1: 2.5, x2: 14, y2: 2.5, role: 'secondary' },
      { t: 'line', x1: 12, y1: 2.5, x2: 12, y2: 5.5, role: 'secondary' },
      { t: 'line', x1: 18.2, y1: 6.8, x2: 19.8, y2: 5.2, role: 'primary' },
      { t: 'circle', cx: 12, cy: 13.5, r: 8, role: 'secondary' },
      { t: 'path', d: 'M12 9.5 V13.5 L15 15', role: 'primary' }
    ]
  },
  {
    id: 'cup',
    label: 'Cangkir Hangat',
    category: 'kitchen',
    keywords: ['cangkir', 'minuman', 'kopi', 'teh', 'tamu', 'hangat', 'santai', 'istirahat', 'tenang'],
    shapes: [
      { t: 'path', d: 'M4 9.5 H16 V15.5 C16 18.5 13.5 21 10 21 C6.5 21 4 18.5 4 15.5 Z', role: 'secondary' },
      { t: 'path', d: 'M16 10.5 H18.5 C19.9 10.5 21 11.6 21 13 C21 14.4 19.9 15.5 18.5 15.5 H16', role: 'secondary' },
      { t: 'path', d: 'M7.5 6.5 C7.5 5.2 8.8 5 8.8 3.5', role: 'primary' },
      { t: 'path', d: 'M12 6.5 C12 5.2 13.3 5 13.3 3.5', role: 'primary' }
    ]
  },
  {
    id: 'glass',
    label: 'Gelas Minum',
    category: 'kitchen',
    keywords: ['gelas', 'air', 'minum', 'kaca', 'segar', 'minuman', 'meja'],
    shapes: [
      { t: 'path', d: 'M6 4 H18 L16.6 19.5 C16.5 20.4 15.7 21 14.8 21 H9.2 C8.3 21 7.5 20.4 7.4 19.5 Z', role: 'secondary' },
      { t: 'path', d: 'M7 11.5 C9 10.5 11 12.5 13 11.5 C14.5 10.8 15.8 11.2 17 11.8', role: 'primary' },
      { t: 'line', x1: 10, y1: 15.8, x2: 14, y2: 15.8, role: 'primary' }
    ]
  },
  {
    id: 'plate',
    label: 'Piring Makan',
    category: 'kitchen',
    keywords: ['piring', 'hidangan', 'saji', 'cuci piring', 'keramik', 'meja makan', 'makan'],
    shapes: [
      { t: 'circle', cx: 12, cy: 12, r: 9, role: 'secondary' },
      { t: 'circle', cx: 12, cy: 12, r: 5.2, role: 'primary' },
      { t: 'path', d: 'M9.5 10.2 C10.4 9.2 12 8.8 13.5 9.2', role: 'primary' }
    ]
  },
  // 2. Rumah / Beres-beres
  {
    id: 'sparkles',
    label: 'Kilau Bersih',
    category: 'home',
    keywords: ['rapi', 'rapikan', 'bersih', 'beres', 'kilau', 'sparkle', 'hadiah', 'hadiah berkesan', 'apresiasi', 'spesial', 'cerita', 'ide', 'kerjaan', 'langkah kecil', 'buram', 'ganda'],
    shapes: [
      { t: 'path', d: 'M11.5 3 L13.3 8.8 L19 10.5 L13.3 12.2 L11.5 18 L9.7 12.2 L4 10.5 L9.7 8.8 Z', role: 'primary' },
      { t: 'line', x1: 18.5, y1: 3.5, x2: 18.5, y2: 6.5, role: 'secondary' },
      { t: 'line', x1: 17, y1: 5, x2: 20, y2: 5, role: 'secondary' },
      { t: 'line', x1: 5.5, y1: 16.5, x2: 5.5, y2: 19.5, role: 'secondary' },
      { t: 'line', x1: 4, y1: 18, x2: 7, y2: 18, role: 'secondary' }
    ]
  },
  {
    id: 'broom',
    label: 'Sapu Rumah',
    category: 'home',
    keywords: ['sapu', 'beres', 'ruangan', 'sudut', 'lantai', 'area', 'tamu', 'meja', 'lap', 'lap meja'],
    shapes: [
      { t: 'line', x1: 19.5, y1: 3.5, x2: 11, y2: 12, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 10.5, x2: 13.5, y2: 15.5, role: 'primary' },
      { t: 'path', d: 'M8.5 10.5 L4 16.2 L7.8 20 L13.5 15.5', role: 'secondary' },
      { t: 'line', x1: 6.5, y1: 17.8, x2: 9.2, y2: 15.1, role: 'secondary' },
      { t: 'line', x1: 9.2, y1: 18.2, x2: 11.4, y2: 16, role: 'secondary' }
    ]
  },
  {
    id: 'box',
    label: 'Kotak Penyimpanan',
    category: 'home',
    keywords: ['kotak', 'simpan', 'penyimpanan', 'wadah', 'folder', 'barang', 'sortir', 'salinan', 'foto', 'kemas'],
    shapes: [
      { t: 'rect', x: 3, y: 4, w: 18, h: 4, rx: 1.2, role: 'primary' },
      { t: 'path', d: 'M5 8 V19 C5 20.1 5.9 21 7 21 H17 C18.1 21 19 20.1 19 19 V8', role: 'secondary' },
      { t: 'line', x1: 10, y1: 12.5, x2: 14, y2: 12.5, role: 'primary' }
    ]
  },
  {
    id: 'hanger',
    label: 'Hanger & Cucian',
    category: 'home',
    keywords: ['hanger', 'cuci', 'cucian', 'setrika', 'baju', 'pakaian', 'lipat', 'kering', 'laundry'],
    shapes: [
      { t: 'path', d: 'M12 6 C12 4.3 13.1 3 14.5 3 C15.9 3 17 4.1 17 5.5 C17 6.5 16.2 7.2 15.2 7.6 L12 9.2', role: 'primary' },
      { t: 'path', d: 'M12 9.2 L3.8 15.6 C2.7 16.4 3.2 18 4.6 18 H19.4 C20.8 18 21.3 16.4 20.2 15.6 L12 9.2 Z', role: 'secondary' }
    ]
  },
  {
    id: 'home',
    label: 'Rumah Tenang',
    category: 'home',
    keywords: ['rumah', 'ruang', 'keluarga', 'pasangan', 'harian', 'pekerjaan', 'pintu', 'kamar'],
    shapes: [
      { t: 'path', d: 'M3 10.5 L12 3 L21 10.5', role: 'primary' },
      { t: 'path', d: 'M5 9 V20 C5 20.6 5.4 21 6 21 H18 C18.6 21 19 20.6 19 20 V9', role: 'secondary' },
      { t: 'path', d: 'M9.5 21 V14.5 C9.5 13.7 10.2 13 11 13 H13 C13.8 13 14.5 13.7 14.5 14.5 V21', role: 'primary' }
    ]
  },
  {
    id: 'basket',
    label: 'Keranjang Rapi',
    category: 'home',
    keywords: ['keranjang', 'cucian', 'baju', 'pasar', 'bahan', 'rapikan', 'tumpuk', 'menumpuk', 'sudut'],
    shapes: [
      { t: 'line', x1: 3, y1: 10, x2: 21, y2: 10, role: 'primary' },
      { t: 'path', d: 'M5 10 L6.8 19 C7 20.1 8 21 9.1 21 H14.9 C16 21 17 20.1 17.2 19 L19 10', role: 'secondary' },
      { t: 'line', x1: 8.5, y1: 10, x2: 10.8, y2: 4.5, role: 'primary' },
      { t: 'line', x1: 15.5, y1: 10, x2: 13.2, y2: 4.5, role: 'primary' },
      { t: 'line', x1: 9.5, y1: 14, x2: 9.5, y2: 17.5, role: 'secondary' },
      { t: 'line', x1: 12, y1: 14, x2: 12, y2: 17.5, role: 'secondary' },
      { t: 'line', x1: 14.5, y1: 14, x2: 14.5, y2: 17.5, role: 'secondary' }
    ]
  },
  {
    id: 'key',
    label: 'Kunci Rumah',
    category: 'home',
    keywords: ['kunci', 'gantungan', 'berangkat', 'keluar'],
    shapes: [
      { t: 'circle', cx: 8, cy: 12, r: 4.2, role: 'primary' },
      { t: 'line', x1: 12.2, y1: 12, x2: 21, y2: 12, role: 'secondary' },
      { t: 'line', x1: 17, y1: 12, x2: 17, y2: 15.5, role: 'secondary' },
      { t: 'line', x1: 20, y1: 12, x2: 20, y2: 14.8, role: 'primary' }
    ]
  },
  {
    id: 'switch',
    label: 'Saklar Lampu',
    category: 'home',
    keywords: ['saklar', 'lampu', 'matikan', 'nyalakan', 'hemat listrik', 'fokus', 'mode'],
    shapes: [
      { t: 'rect', x: 3, y: 7, w: 18, h: 10, rx: 5, role: 'secondary' },
      { t: 'circle', cx: 16, cy: 12, r: 3.1, role: 'primary' },
      { t: 'line', x1: 7.5, y1: 12, x2: 9.5, y2: 12, role: 'secondary' }
    ]
  },
  // 3. Anak / Rutinitas
  {
    id: 'blocks',
    label: 'Balok Mainan',
    category: 'kids',
    keywords: ['balok', 'mainan', 'main', 'permainan', 'rewel', 'bosan', 'layar', 'gawai', 'anak', 'area'],
    shapes: [
      { t: 'rect', x: 3, y: 13, w: 8, h: 8, rx: 1.5, role: 'secondary' },
      { t: 'rect', x: 13, y: 13, w: 8, h: 8, rx: 1.5, role: 'secondary' },
      { t: 'rect', x: 8, y: 3, w: 8, h: 8, rx: 1.5, role: 'primary' },
      { t: 'line', x1: 10.5, y1: 7, x2: 13.5, y2: 7, role: 'primary' }
    ]
  },
  {
    id: 'book',
    label: 'Buku & Belajar',
    category: 'kids',
    keywords: ['buku', 'pr', 'belajar', 'soal', 'dongeng', 'cerita', 'pelajaran', 'ulangan', 'ujian', 'baca', 'bacakan', 'bab', 'kuis', 'guru', 'dokumen', 'obat', 'book'],
    shapes: [
      { t: 'path', d: 'M2.5 5.5 C2.5 4.7 3.2 4 4 4 H8.5 C10.4 4 12 5.6 12 7.5 V20 C12 18.6 10.9 17.5 9.5 17.5 H4 C3.2 17.5 2.5 16.8 2.5 16 Z', role: 'secondary' },
      { t: 'path', d: 'M21.5 5.5 C21.5 4.7 20.8 4 20 4 H15.5 C13.6 4 12 5.6 12 7.5 V20 C12 18.6 13.1 17.5 14.5 17.5 H20 C20.8 17.5 21.5 16.8 21.5 16 Z', role: 'secondary' },
      { t: 'line', x1: 5.5, y1: 8.5, x2: 9, y2: 8.5, role: 'primary' },
      { t: 'line', x1: 15, y1: 8.5, x2: 18.5, y2: 8.5, role: 'primary' }
    ]
  },
  {
    id: 'moon-star',
    label: 'Tidur & Bintang',
    category: 'kids',
    keywords: ['tidur', 'tidur lebih awal', 'malam', 'dongeng', 'bintang', 'lembut', 'tenang', 'malam ini', 'sebelumnya'],
    shapes: [
      { t: 'path', d: 'M19.5 15.2 C18.2 15.7 16.8 16 15.3 16 C10.7 16 7 12.3 7 7.7 C7 6.2 7.3 4.8 7.8 3.5 C4.9 5 3 8 3 11.5 C3 16.5 7 20.5 12 20.5 C15.5 20.5 18.5 18.6 19.5 15.2 Z', role: 'secondary' },
      { t: 'line', x1: 17, y1: 4, x2: 17, y2: 8, role: 'primary' },
      { t: 'line', x1: 15, y1: 6, x2: 19, y2: 6, role: 'primary' },
      { t: 'circle', cx: 19.8, cy: 10.2, r: 0.9, role: 'primary' }
    ]
  },
  {
    id: 'sun',
    label: 'Matahari Pagi',
    category: 'kids',
    keywords: ['pagi', 'bangun', 'matahari', 'berangkat', 'besok pagi', 'cerah', 'rutinitas pagi'],
    shapes: [
      { t: 'circle', cx: 12, cy: 12, r: 4.2, role: 'primary' },
      { t: 'line', x1: 12, y1: 2.5, x2: 12, y2: 4.8, role: 'secondary' },
      { t: 'line', x1: 12, y1: 19.2, x2: 12, y2: 21.5, role: 'secondary' },
      { t: 'line', x1: 2.5, y1: 12, x2: 4.8, y2: 12, role: 'secondary' },
      { t: 'line', x1: 19.2, y1: 12, x2: 21.5, y2: 12, role: 'secondary' },
      { t: 'line', x1: 5.3, y1: 5.3, x2: 6.9, y2: 6.9, role: 'primary' },
      { t: 'line', x1: 17.1, y1: 17.1, x2: 18.7, y2: 18.7, role: 'primary' },
      { t: 'line', x1: 18.7, y1: 5.3, x2: 17.1, y2: 6.9, role: 'primary' },
      { t: 'line', x1: 6.9, y1: 17.1, x2: 5.3, y2: 18.7, role: 'primary' }
    ]
  },
  {
    id: 'backpack',
    label: 'Ransel Sekolah',
    category: 'kids',
    keywords: ['ransel', 'sekolah', 'bekal', 'tas', 'liburan', 'mudik', 'bawaan', 'kemas', 'perjalanan', 'kelas', 'berangkat'],
    shapes: [
      { t: 'path', d: 'M9.5 6 V4.5 C9.5 3.4 10.4 2.5 11.5 2.5 H12.5 C13.6 2.5 14.5 3.4 14.5 4.5 V6', role: 'primary' },
      { t: 'path', d: 'M5 10.5 C5 7.5 7.5 6 10.5 6 H13.5 C16.5 6 19 7.5 19 10.5 V19.5 C19 20.6 18.1 21.5 17 21.5 H7 C5.9 21.5 5 20.6 5 19.5 Z', role: 'secondary' },
      { t: 'rect', x: 8, y: 13.5, w: 8, h: 5, rx: 1.5, role: 'primary' },
      { t: 'line', x1: 8, y1: 10.5, x2: 16, y2: 10.5, role: 'secondary' }
    ]
  },
  // 4. Manajemen / Waktu
  {
    id: 'clock',
    label: 'Jam Analog',
    category: 'time',
    keywords: ['jam', 'waktu', 'menit', 'durasi', 'ritme', 'jadwal', 'jam kerja', 'jam bangun'],
    shapes: [
      { t: 'circle', cx: 12, cy: 12, r: 9, role: 'secondary' },
      { t: 'path', d: 'M12 7 V12 L15.5 14', role: 'primary' },
      { t: 'circle', cx: 12, cy: 12, r: 0.8, role: 'primary' }
    ]
  },
  {
    id: 'calendar',
    label: 'Kalender Jadwal',
    category: 'time',
    keywords: ['kalender', 'jadwal', 'tanggal', 'minggu', 'bulan', 'akhir pekan', 'hari', 'hari cuci', 'besok'],
    shapes: [
      { t: 'rect', x: 3, y: 5, w: 18, h: 16, rx: 2.2, role: 'secondary' },
      { t: 'line', x1: 3, y1: 10, x2: 21, y2: 10, role: 'secondary' },
      { t: 'line', x1: 8, y1: 2.5, x2: 8, y2: 6.5, role: 'primary' },
      { t: 'line', x1: 16, y1: 2.5, x2: 16, y2: 6.5, role: 'primary' },
      { t: 'line', x1: 8, y1: 14, x2: 9.8, y2: 14, role: 'primary' },
      { t: 'line', x1: 12, y1: 14, x2: 13.8, y2: 14, role: 'primary' },
      { t: 'line', x1: 16, y1: 14, x2: 17.5, y2: 14, role: 'primary' },
      { t: 'line', x1: 8, y1: 17.5, x2: 12.5, y2: 17.5, role: 'secondary' }
    ]
  },
  {
    id: 'list-checks',
    label: 'Checklist Bertahap',
    category: 'time',
    keywords: ['checklist', 'centang', 'daftar', 'urutan', 'tugas', 'langkah', 'visual', 'bagi tugas', 'ringkas'],
    shapes: [
      { t: 'path', d: 'M3.5 6.5 L5 8 L8 5', role: 'primary' },
      { t: 'line', x1: 11.5, y1: 6.5, x2: 20.5, y2: 6.5, role: 'secondary' },
      { t: 'path', d: 'M3.5 12 L5 13.5 L8 10.5', role: 'primary' },
      { t: 'line', x1: 11.5, y1: 12, x2: 20.5, y2: 12, role: 'secondary' },
      { t: 'path', d: 'M3.5 17.5 L5 19 L8 16', role: 'primary' },
      { t: 'line', x1: 11.5, y1: 17.5, x2: 17.5, y2: 17.5, role: 'secondary' }
    ]
  },
  {
    id: 'clipboard',
    label: 'Clipboard Nota',
    category: 'time',
    keywords: ['clipboard', 'catat', 'tulis', 'pesan', 'izin', 'alasan', 'alasan izin', 'jelas', 'ringkas', 'salin', 'kalimat', 'label', 'grup'],
    shapes: [
      { t: 'rect', x: 8.5, y: 2.5, w: 7, h: 3.5, rx: 1, role: 'primary' },
      { t: 'path', d: 'M15.5 4 H17.5 C18.6 4 19.5 4.9 19.5 6 V19.5 C19.5 20.6 18.6 21.5 17.5 21.5 H6.5 C5.4 21.5 4.5 20.6 4.5 19.5 V6 C4.5 4.9 5.4 4 6.5 4 H8.5', role: 'secondary' },
      { t: 'line', x1: 8.5, y1: 10.5, x2: 15.5, y2: 10.5, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 14, x2: 15.5, y2: 14, role: 'secondary' },
      { t: 'line', x1: 8.5, y1: 17.5, x2: 12.5, y2: 17.5, role: 'secondary' }
    ]
  },
  {
    id: 'check-circle',
    label: 'Centang Selesai',
    category: 'time',
    keywords: ['selesai', 'mulai', 'coba', 'terapkan', 'sepakati', 'pilih', 'kirim', 'cta'],
    shapes: [
      { t: 'circle', cx: 12, cy: 12, r: 9, role: 'secondary' },
      { t: 'path', d: 'M8.5 12.2 L11 14.7 L16 9.5', role: 'primary' }
    ]
  },
  {
    id: 'bookmark',
    label: 'Simpan & Tandai',
    category: 'time',
    keywords: ['simpan', 'bagikan', 'catat', 'besok', 'terlewat', 'mendesak', 'momen', 'tabungan', 'sisihkan'],
    shapes: [
      { t: 'path', d: 'M6 4.5 C6 3.7 6.7 3 7.5 3 H16.5 C17.3 3 18 3.7 18 4.5 V21 L12 17 L6 21 Z', role: 'secondary' },
      { t: 'line', x1: 9.5, y1: 7.5, x2: 14.5, y2: 7.5, role: 'primary' }
    ]
  },
  // 5. Keuangan / Belanja
  {
    id: 'shopping-bag',
    label: 'Tas Belanja',
    category: 'finance',
    keywords: ['belanja', 'pasar', 'tas belanja', 'beli', 'barang', 'bahan pokok', 'mingguan'],
    shapes: [
      { t: 'path', d: 'M5 7.5 H19 L18 19.5 C17.9 20.4 17.1 21 16.2 21 H7.8 C6.9 21 6.1 20.4 6 19.5 Z', role: 'secondary' },
      { t: 'path', d: 'M9 7.5 V6 C9 4.3 10.3 3 12 3 C13.7 3 15 4.3 15 6 V7.5', role: 'primary' },
      { t: 'line', x1: 9.5, y1: 12.5, x2: 14.5, y2: 12.5, role: 'primary' }
    ]
  },
  {
    id: 'coins',
    label: 'Koin Hemat',
    category: 'finance',
    keywords: ['koin', 'hemat', 'uang', 'gaji', 'keuangan', 'pos', 'batas', 'mubazir', 'bulanan', 'jajan'],
    shapes: [
      { t: 'circle', cx: 9.5, cy: 10, r: 5.5, role: 'primary' },
      { t: 'path', d: 'M15.8 9.2 C18.5 9.8 20.5 12.2 20.5 15 C20.5 18.3 17.8 21 14.5 21 C12.1 21 10.1 19.6 9.1 17.5', role: 'secondary' },
      { t: 'line', x1: 9.5, y1: 7.8, x2: 9.5, y2: 12.2, role: 'secondary' },
      { t: 'line', x1: 8, y1: 10, x2: 11, y2: 10, role: 'secondary' }
    ]
  },
  {
    id: 'calculator',
    label: 'Kalkulator',
    category: 'finance',
    keywords: ['kalkulator', 'anggaran', 'hitung', 'matematika', 'rumus', 'pengeluaran', 'budget', 'bagi 4', 'pos', 'pisahkan pos'],
    shapes: [
      { t: 'rect', x: 5, y: 2.5, w: 14, h: 19, rx: 2, role: 'secondary' },
      { t: 'rect', x: 8, y: 5.5, w: 8, h: 3.5, rx: 0.8, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 12.5, x2: 9.5, y2: 12.5, role: 'secondary' },
      { t: 'line', x1: 12, y1: 12.5, x2: 13, y2: 12.5, role: 'secondary' },
      { t: 'line', x1: 15.5, y1: 12.5, x2: 16, y2: 12.5, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 15.8, x2: 9.5, y2: 15.8, role: 'secondary' },
      { t: 'line', x1: 12, y1: 15.8, x2: 13, y2: 15.8, role: 'secondary' },
      { t: 'line', x1: 15.5, y1: 15.8, x2: 15.5, y2: 18.5, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 18.5, x2: 13, y2: 18.5, role: 'secondary' }
    ]
  },
  {
    id: 'receipt',
    label: 'Nota Belanja',
    category: 'finance',
    keywords: ['nota', 'struk', 'daftar belanja', 'pengeluaran', 'coret', 'anggaran', 'rutin'],
    shapes: [
      { t: 'path', d: 'M5 3.5 V20.5 L7.3 19 L9.6 20.5 L12 19 L14.4 20.5 L16.7 19 L19 20.5 V3.5 L16.7 5 L14.4 3.5 L12 5 L9.6 3.5 L7.3 5 Z', role: 'secondary' },
      { t: 'line', x1: 8.5, y1: 9.5, x2: 15.5, y2: 9.5, role: 'primary' },
      { t: 'line', x1: 8.5, y1: 13, x2: 15.5, y2: 13, role: 'secondary' },
      { t: 'line', x1: 8.5, y1: 16.2, x2: 12.5, y2: 16.2, role: 'secondary' }
    ]
  },
  // 6. Self-care & Tips
  {
    id: 'bell',
    label: 'Lonceng Pengingat',
    category: 'selfcare',
    keywords: ['lonceng', 'notifikasi', 'pengingat', 'alarm', 'bunyi', 'bell', 'notification', 'notifications', 'reminder', 'alert'],
    shapes: [
      { t: 'path', d: 'M18 8.5 C18 5.4 15.3 3 12 3 C8.7 3 6 5.4 6 8.5 V13.5 L4 16.5 H20 L18 13.5 Z', role: 'secondary' },
      { t: 'path', d: 'M9.8 19 C10.3 20.2 11.1 21 12 21 C12.9 21 13.7 20.2 14.2 19', role: 'primary' },
      { t: 'line', x1: 12, y1: 3, x2: 12, y2: 1.5, role: 'primary' }
    ]
  },
  {
    id: 'bell-off',
    label: 'Notifikasi Senyap',
    category: 'selfcare',
    keywords: ['matikan notifikasi', 'notifikasi', 'senyap', 'hening', 'mute', 'jangan ganggu', 'mode fokus', 'fokus', 'silent', 'do not disturb', 'dnd', 'notifications off', 'matikan', 'sebentar'],
    shapes: [
      { t: 'path', d: 'M18 8.5 C18 5.4 15.3 3 12 3 C8.7 3 6 5.4 6 8.5 V13.5 L4 16.5 H20 L18 13.5 Z', role: 'secondary' },
      { t: 'path', d: 'M9.8 19 C10.3 20.2 11.1 21 12 21 C12.9 21 13.7 20.2 14.2 19', role: 'primary' },
      { t: 'line', x1: 3.5, y1: 3.5, x2: 20.5, y2: 20.5, role: 'primary' }
    ]
  },
  {
    id: 'bed',
    label: 'Kasur Istirahat',
    category: 'selfcare',
    keywords: ['tidur', 'istirahat', 'kasur', 'bantal', 'tidur lebih awal', 'tidur cukup', 'tidur awal', 'anak tidur', 'anak', 'malam', 'bedtime', 'sleep', 'rest', 'bed', 'nap'],
    shapes: [
      { t: 'path', d: 'M4 18 V8', role: 'secondary' },
      { t: 'path', d: 'M4 12 H17.5 C19.4 12 21 13.6 21 15.5 V18', role: 'primary' },
      { t: 'rect', x: 5.5, y: 9.2, w: 6.5, h: 2.8, rx: 1, role: 'primary' },
      { t: 'line', x1: 3, y1: 18, x2: 21, y2: 18, role: 'secondary' },
      { t: 'line', x1: 4, y1: 15, x2: 21, y2: 15, role: 'secondary' }
    ]
  },
  {
    id: 'heart',
    label: 'Hati & Kasih',
    category: 'selfcare',
    keywords: ['hati', 'kasih', 'sayang', 'pantas', 'istirahat', 'tenang', 'peluk', 'diri sendiri', 'perawatan', 'skincare', 'selfcare', 'self-care', 'self care', 'berhak', 'jeda', 'puji', 'apresiasi', 'usaha', 'heart', 'deserve', 'peaceful', 'calm', 'praise'],
    shapes: [
      { t: 'path', d: 'M12 20.2 C11.2 19.5 4.5 15.2 4.5 9.8 C4.5 7.1 6.6 5 9.2 5 C10.5 5 11.7 5.6 12 6.9 C12.3 5.6 13.5 5 14.8 5 C17.4 5 19.5 7.1 19.5 9.8 C19.5 15.2 12.8 19.5 12 20.2 Z', role: 'primary' }
    ]
  },
  {
    id: 'smartphone',
    label: 'Ponsel',
    category: 'selfcare',
    keywords: ['ponsel', 'hp', 'smartphone', 'gawai', 'layar', 'telepon', 'phone', 'mobile', 'device', 'screen', 'scroll', 'scrolling'],
    shapes: [
      { t: 'rect', x: 6.5, y: 2.5, w: 11, h: 19, rx: 2, role: 'secondary' },
      { t: 'line', x1: 10.5, y1: 18.5, x2: 13.5, y2: 18.5, role: 'primary' },
      { t: 'line', x1: 10.5, y1: 5.5, x2: 13.5, y2: 5.5, role: 'secondary' }
    ]
  },
  {
    id: 'message',
    label: 'Pesan & Obrolan',
    category: 'selfcare',
    keywords: ['pesan', 'chat', 'grup', 'balas', 'kirim', 'obrolan', 'tanya', 'jawab', 'pertanyaan', 'tanggapan', 'message', 'messages', 'reply', 'text', 'group', 'dm'],
    shapes: [
      { t: 'path', d: 'M4 4.5 H20 C20.8 4.5 21.5 5.2 21.5 6 V15.5 C21.5 16.3 20.8 17 20 17 H10.5 L5 20.5 V17 H4 C3.2 17 2.5 16.3 2.5 15.5 V6 C2.5 5.2 3.2 4.5 4 4.5 Z', role: 'secondary' },
      { t: 'line', x1: 7, y1: 9.5, x2: 17, y2: 9.5, role: 'primary' },
      { t: 'line', x1: 7, y1: 13, x2: 13.5, y2: 13, role: 'primary' }
    ]
  },
  {
    id: 'leaf',
    label: 'Daun Santai',
    category: 'selfcare',
    keywords: ['santai', 'tenang', 'sejuk', 'segar', 'alam', 'napas', 'udara', 'udara pagi', 'pelan', 'ringan', 'tenaga', 'nada suara', 'calm', 'relax', 'leaf', 'nature', 'fresh', 'breathe', 'peace', 'slow', 'soft'],
    shapes: [
      { t: 'path', d: 'M11 20 C6.5 17.5 4 13 4 8.5 C4 5.5 6 3.5 9 3.5 C15 3.5 20 9.5 20 20 C16.5 20 13.5 20 11 20 Z', role: 'secondary' },
      { t: 'path', d: 'M4.5 20 C7 14 11 10 17 7.5', role: 'primary' }
    ]
  },
  {
    id: 'users',
    label: 'Keluarga & Teman',
    category: 'selfcare',
    keywords: ['keluarga', 'anak', 'pasangan', 'teman', 'grup', 'bersama', 'orang', 'komunitas', 'berbagi', 'bagikan', 'tamu', 'datang', 'tim', 'family', 'partner', 'team', 'community', 'friends', 'share', 'kids'],
    shapes: [
      { t: 'circle', cx: 9, cy: 7.5, r: 3, role: 'primary' },
      { t: 'path', d: 'M3 20 C3 16.5 5.5 14.5 9 14.5 C12.5 14.5 15 16.5 15 20', role: 'secondary' },
      { t: 'circle', cx: 17, cy: 9, r: 2.5, role: 'secondary' },
      { t: 'path', d: 'M16.5 14.8 C19 15 21 16.8 21 20', role: 'secondary' }
    ]
  }
];

export var ICON_BY_ID = {};
for (var icIdx = 0; icIdx < ICON_LIBRARY.length; icIdx++) {
  ICON_BY_ID[ICON_LIBRARY[icIdx].id] = ICON_LIBRARY[icIdx];
}

export var LEGACY_ICON_MAP = {
  'clock-child': 'timer',
  'house': 'home',
  'child-task': 'list-checks',
  'toybox': 'blocks',
  'simple-meal': 'bowl',
  'check-house': 'check-circle'
};

export var CATEGORY_ICON_POOLS = {
  kitchen: ['lunchbox', 'utensils', 'bowl', 'plate', 'apple', 'bottle', 'glass', 'timer', 'cup'],
  home: ['home', 'sparkles', 'broom', 'box', 'hanger', 'basket', 'key', 'switch'],
  kids: ['blocks', 'book', 'backpack', 'moon-star', 'sun'],
  time: ['clock', 'calendar', 'list-checks', 'clipboard', 'check-circle', 'bookmark'],
  finance: ['shopping-bag', 'coins', 'calculator', 'receipt'],
  selfcare: ['bell', 'bell-off', 'bed', 'heart', 'smartphone', 'message', 'leaf', 'users', 'moon-star', 'cup', 'book', 'sparkles'],
  tips: ['clipboard', 'list-checks', 'check-circle', 'bookmark', 'book', 'message', 'clock']
};

export var THEME_ICON_BLUEPRINTS = [
  { re: /\b(self[- ]?care|me[- ]?time|jeda|lelah|napas|istirahat|pantas|peluk|marah|skincare|recharge|rest)\b/i, icons: ['clock', 'bed', 'bell-off', 'book', 'bed', 'heart'] },
  { re: /\b(tips|sopan|balas pesan|format singkat|pesan guru|liburan|bawaan|foto kenangan|stok bahan|anti bocor)\b/i, icons: ['message', 'check-circle', 'clipboard', 'book', 'bookmark', 'leaf'] },
  { re: /\b(bekal|lunchbox|lunch\s+box|school\s+lunch)\b/i, icons: ['lunchbox', 'apple', 'utensils', 'bottle', 'backpack', 'bookmark'] },
  { re: /\b(cuci|cucian|setrika|laundry|ironing|folding)\b/i, icons: ['hanger', 'basket', 'calendar', 'sparkles', 'box', 'check-circle'] },
  { re: /\b(tidur|dongeng|bedtime|sleep)\b/i, icons: ['moon-star', 'book', 'sparkles', 'clock', 'cup', 'bookmark'] },
  { re: /\b(anggaran|gaji|keuangan|budget|spending|money|finance)\b/i, icons: ['coins', 'calculator', 'receipt', 'list-checks', 'shopping-bag', 'bookmark'] },
  { re: /\b(belanja|pasar|grocery|groceries|shopping)\b/i, icons: ['shopping-bag', 'receipt', 'coins', 'basket', 'list-checks', 'check-circle'] },
  { re: /\b(pr|matematika|ulangan|ujian|homework|quiz|test|study)\b/i, icons: ['book', 'calculator', 'clipboard', 'list-checks', 'backpack', 'bookmark'] },
  { re: /\b(kulkas|masak|lauk|bumbu|menu|fridge|meal|leftover|cooking|kitchen|produce)\b/i, icons: ['utensils', 'apple', 'bowl', 'timer', 'lunchbox', 'bookmark'] },
  { re: /\b(pagi|bangun|morning|wake)\b/i, icons: ['sun', 'clock', 'backpack', 'list-checks', 'calendar', 'check-circle'] },
  { re: /\b(liburan|mudik|bawaan|perjalanan|trip|packing|travel)\b/i, icons: ['backpack', 'clipboard', 'list-checks', 'calendar', 'box', 'bookmark'] },
  { re: /\b(tamu|guest|guests)\b/i, icons: ['timer', 'home', 'sparkles', 'broom', 'cup', 'bookmark'] },
  { re: /\b(tanpa layar|mainan|gawai|bosan|screen[\s-]?free|toys|play)\b/i, icons: ['blocks', 'sparkles', 'timer', 'book', 'box', 'check-circle'] },
  { re: /\b(beres|berantakan|rapikan rumah|ruangan|tidy|declutter|clean|house|chores)\b/i, icons: ['home', 'sparkles', 'broom', 'box', 'basket', 'check-circle'] },
  { re: /\b(grup|pesan|guru|izin|teacher|school\s+chat|messages)\b/i, icons: ['clipboard', 'list-checks', 'calendar', 'book', 'backpack', 'bookmark'] },
  { re: /\b(foto|galeri|sortir|photo|photos|gallery|memories)\b/i, icons: ['box', 'calendar', 'list-checks', 'sparkles', 'clipboard', 'check-circle'] },
  { re: /\b(hadiah|apresiasi|kejutan|gift|gifts|thoughtful)\b/i, icons: ['box', 'coins', 'calculator', 'clipboard', 'list-checks', 'bookmark'] }
];
