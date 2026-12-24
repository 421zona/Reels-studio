// Pembaca naskah: teks adegan → rencana gambar {recipe, place, dirty, count}.
// Murni dan tanpa jaringan: aturan kata kunci dua bahasa, bisa diuji di Node.

// Tiap aturan: [resep, bobot, pola]. Bobot tinggi = kata kerja/benda spesifik,
// bobot rendah = petunjuk umum. Aturan dengan bobot terbesar menang.
var RULES = [
  // Kegiatan liburan: donasi, berkarya, memasak, perpustakaan, merawat barang
  ['toybox', 13, /\b(mainan (numpuk|menumpuk)|toys piling)\b/],
  ['toysort', 13, /\b(jarang dimainkan|rarely played)\b/],
  ['toycheck', 13, /\b(mainan (masih )?(utuh|lengkap)|toys (still work|are complete))\b/],
  ['toywash', 13, /\b(cuci|lap|bersihkan|wash|clean|wipe)\b.*\b(mainan|toys)\b/],
  ['donate', 13, /\b(donasi|donasikan|disumbangkan|sumbangkan|donate|donation)\b/],
  ['donate', 13, /\b(buku|mainan|books?|toys?)\b.*\b(ke dalam kardus|into a box)\b/],
  ['deliver', 13, /\b(panti|taman baca|orphanage|reading corner|yang membutuhkan|those in need)\b/],
  ['bookshelf', 13, /\b(rak buku|bookshelf)\b/],
  ['booksort', 13, /\b(bagikan sisanya|share the rest)\b/],
  ['favbooks', 13, /\b(buku (kesayangan|favorit)|(best-loved|favorite) books|(memilih|pilih|choose|pick) \d+ (buku|books))\b/],
  ['bookmend', 13, /\b(halaman yang (lepas|sobek)|(loose|torn) pages)\b/],
  ['smallshirt', 13, /\b(kekecilan|too small|outgrown)\b/],
  ['sizebox', 13, /\b(ukuran baju|clothes by size)\b/],
  ['cardboard', 13, /\b(kardus bekas|that cardboard)\b/],
  ['boxhouse', 13, /\b(rumah mainan|rumah kardus|toy house|cardboard house)\b/],
  ['drawcard', 13, /\b(gambar pintu|draw a door)\b/],
  ['scissors', 13, /\b(gunting|menggunting|cut it out|scissors)\b/],
  ['crayons', 13, /\b(krayon|crayons?|mewarnai|gambar satu|draw one)\b/],
  ['photo', 13, /\b(foto hasil|photo of the result)\b/],
  ['apron', 13, /\b(ke dapur|to the kitchen)\b/],
  ['menu', 13, /\b(resep|recipes?)\b/],
  ['handwash', 13, /\b(cuci tangan|wash (your )?hands)\b/],
  ['mixbowl', 13, /\b(adonan|batter|dough)\b/],
  ['oven', 13, /\b(panggang bersama|memanggang|bake)\b/],
  ['muffins', 13, /\b(kuenya|kue bersama|muffins?|cupcakes?)\b/],
  ['library', 13, /\b(perpustakaan|library)\b/],
  ['read', 13, /\b(baca buku sepuasnya|read together)\b/],
  ['list', 13, /\b\d+ (kalimat tiap|sentences each)\b/],
  ['clock', 13, /\b(jam buka|opening hours)\b/],
  ['totebag', 13, /\b(tas kain|tote bag)\b/],
  ['calendar', 13, /\b(tepat waktu|on time|mumpung hari libur|during the break|pinjam \d+ hari|borrow for \d+ days)\b/],
  ['album', 13, /\b(kenangan|memories)\b/],
  ['journal', 13, /\b(jurnal|journal|daun kering|dry leaves)\b/],
  ['schoolgate', 13, /\b(saat masuk sekolah|when school starts)\b/],
  ['bagwash', 13, /\b(tas sekolah sudah|school bag looking|cuci tas|wash (the |your )?(school )?bags?)\b/],
  ['emptybag', 13, /\b(kosongkan|empty)\b.*\b(tas|bag|kantong|pocket)\b/],
  ['shoebrush', 13, /\b(sikat|cuci|scrub|wash|brush)\b.*\b(sepatu|shoes)\b/],
  ['drying', 13, /\b(tempat teduh|in the shade)\b/],
  ['school', 13, /\b(dipakai hari pertama|ready for the first day)\b/],
  ['phone', 13, /\b(tanpa layar\? bisa|screen-free)\b/],
  ['puzzlebox', 14, /\b(\d+ keping|\d+-piece)\b/],
  ['puzzle', 13, /\b(puzzle|bagian tepi|edge pieces)\b/],
  ['drink', 13, /\b(teh hangat|warm tea)\b/],
  ['moon', 13, /\b(malam ini juga|try it tonight)\b/],
  ['mushaf', 13, /\b(hafalan, yuk|surah?t? pendek|more surah|short surah)\b/],
  ['listen', 13, /\b(simak|dengarkan|listen)\b.*\b(bacaan\w*|recitation|ayat|surah?)\b/],
  ['sunrise', 13, /\b\d+ (ayat|verses)\b/],
  ['prayer', 13, /\b(saat salat|in your prayer)\b/],
  ['steps', 13, /\bsedikit demi sedikit\b/],
  ['swap', 13, /\b(tukar|bertukar|swap)\b/],
  ['play', 13, /\b(mainan yang masih bagus|toys in good shape)\b/],
  ['nametag', 13, /\b(nama pemilik\w*|its owner)\b/],
  ['phone', 13, /\b(kirim pesan|message the)\b/],
  ['care', 13, /\b(amanah|keep a trust)\b/],
  // Libur sekolah
  ['schoolgate', 12, /\b(anak bosan terus|already bored|sebelum masuk sekolah|before school starts)\b/],
  ['kite', 12, /\b(liburan ini|for the holidays|layang-layang|layangan|kites?)\b/],
  ['tent', 12, /^(?!.*\b(cerita|story)\b).*\b(kemah|berkemah|kemping|tenda|camping|tent)\b/],
  ['blankets', 12, /\b(selimut|bantal|blankets?|pillows?)\b/],
  ['flashlight', 12, /\b(senter|flashlight)\b/],
  ['picnic', 12, /\b(piknik|picnic)\b/],
  ['park', 12, /\b(taman (dekat|kota|bermain)|(nearby|city|the) park)\b/],
  ['bottles', 12, /\b(isi botol|botol minum|water bottles?|air putih secukupnya|drink enough water)\b/],
  ['trash', 12, /\b(sampah|litter|trash|garbage)\b/],
  ['duty', 12, /\b(anak bisa bantu|kids can help)\b/],
  ['list', 12, /\b(tugas kecil|small tasks|\d+ ide main|\d+ play ideas)\b/],
  ['watering', 12, /\b(siram|menyiram|water (the plants|lightly))\b/],
  ['garden', 12, /\b(berkebun|kebun|gardening|garden)\b/],
  ['pot', 12, /\b(pot|tanah gembur|loose soil|biji|benih|seeds?|lihat tumbuh|watch it grow|menunggu banyak|wait for plenty)\b/],
  ['calendar', 12, /\b(libur hampir habis|break almost over|puasa lebih dulu|missed fasts|asal rutin|coba akhir pekan|try it this weekend|sabtu ini|this saturday|as long as it is steady|cicil masak|spread cooking|pekan terakhir|final week)\b/],
  ['moon', 12, /\b(jam tidur bertahap|bedtime back)\b/],
  ['sleep', 12, /\b(tidur lebih awal|sleep (\d+ minutes )?earlier)\b/],
  ['school', 12, /\b(cek seragam|check uniforms)\b/],
  // Ramadhan
  ['iftar', 12, /\b(berbuka tidak|iftar does not)\b/],
  ['praise', 13, /\b(puji|praise)\b/],
  ['rantang', 12, /\b(ke tetangga|to a neighbou?r|rantang)\b/],
  ['suhoor', 12, /\b(siapkan sahur|prepare suhoor)\b/],
  ['alarm', 12, /\b(kesiangan|waking up late)\b/],
  ['calendar', 12, /\b(sahur besok|next suhoor)\b/],
  ['phone', 12, /\b(ingatkan keluarga|remind your family)\b/],
  ['piles', 12, /\b(masih layak|still good to wear)\b/],
  ['menu', 12, /\b(menu sahur|suhoor menu)\b/],
  ['ricecooker', 12, /\b(masak nasi|cook rice|rice cooker)\b/],
  ['dates', 12, /\b(kurma|dates and water)\b/],
  ['mosque', 13, /\b(sebelum salat id|before the eid prayer|masjid|mosque)\b/],
  ['mushaf', 12, /\b(tilawah|mushaf|satu halaman|single page|(read|reading) the quran|quran daily)\b/],
  ['pages', 12, /\b\d+ (halaman|pages)\b/],
  ['letter', 12, /\b(halaman terakhir|last page)\b/],
  ['phone', 13, /\b(jauhkan ponsel|letakkan ponsel|phone aside)\b/],
  ['prayer', 12, /\b(sajadah|mukena|prayer (corner|mats?)|sudut salat|salat magrib|pray maghrib)\b/],
  ['spotlight', 12, /\b(mulai satu hal|start with one thing)\b/],
  ['steps', 12, /\b(cicil persiapan|little by little|tanpa paksaan|without pressure)\b/],
  ['receipt', 12, /\b(belanja ramadhan|overspending on)\b/],
  ['shop', 12, /\b(belanja secukupnya|shop only)\b/],
  ['shelf', 12, /\b(cek stok|check pantry)\b/],
  ['market', 12, /\b(sebelum ke pasar|before the market)\b/],
  ['jars', 12, /\b2 (bumbu dasar|staple spice pastes)\b/],
  ['plate', 12, /\b(cukup itu nikmat|enough is a blessing)\b/],
  ['cleanplate', 12, /\b(habiskan|can finish)\b/],
  ['halfday', 12, /\b(setengah hari|half a day)\b/],
  ['charity', 12, /\b(sedekah|amil|charity|trusted collector)\b(?!.*\b(jar)\b)/],
  ['money', 12, /\b(celengan khusus|savings jar)\b/],
  ['care', 12, /\b(mulai dari yang ada|start with what you have)\b/],
  ['ramadhan', 11, /\b(ramadhan sebentar lagi|ramadan is near|belajar puasa|learning to fast)\b/],
  ['ramadhan', 5, /\b(ramadhan|ramadan|puasa|fasting)\b/],
  ['iftar', 5, /\b(berbuka|buka puasa|iftar)\b/],
  ['suhoor', 5, /\b(sahur|suhoor)\b/],
  ['ketupat', 5, /\b(lebaran|idul fitri|eid)\b/],
  // Lebaran
  ['zakat', 12, /\b(zakat|fitrah)\b/],
  ['shoes', 12, /\b(jumlah anggota|count your family)\b/],
  ['ricemeasure', 12, /\b(takaran|right measure)\b/],
  ['ketupat', 12, /\b(lebaran dekat|eid is near|selamat lebaran|ketupat)\b/],
  ['boilpot', 13, /\b(rebus ketupat|boil the rice cakes)\b/],
  ['house', 12, /\b(satu ruang per hari|one room per day)\b/],
  ['nook', 12, /\b(rapikan ruang tamu|start with the living room)\b/],
  ['cookies', 12, /\b(toples kue|kue kering|cookie jars?|cookies)\b/],
  ['outfit', 12, /\b((baju|pakaian) lebaran|eid outfits?)\b/],
  ['fold', 12, /\b(bersih dan rapi|clean and neat)\b/],
  ['iron', 12, /\b(setrika baju|iron clothes)\b/],
  ['roadtrip', 12, /\b(mudik bareng|driving home)\b/],
  ['suitcase', 12, /\b(cicil kemas|pack bags)\b/],
  ['folder', 12, /\b(obat dan dokumen|medicines and documents)\b/],
  ['unplug', 12, /\b(cabut listrik|unplug)\b/],
  ['route', 12, /\b(sampai tujuan|arrive safely)\b/],
  ['feast', 12, /\b(menu lebaran|eid menu)\b/],
  ['fridge', 12, /\b(simpan opor|curry in the fridge)\b/],
  ['hob', 12, /\b(hangatkan|reheat)\b/],
  ['door', 12, /\b(lama tidak menyapa|called home)\b/],
  ['teatable', 12, /\b(silaturahmi|family visits)\b/],
  ['letter', 12, /\b(ucapan maaf|apology)\b/],
  ['hamper', 12, /\b(hantaran|hampers?)\b/],
  ['greet', 12, /\b(sapa satu|greet one)\b/],
  // Kalimat spesifik: benda atau tindakannya jelas, jadi menang dari aturan umum.
  ['nook', 11, /\b(simpan kembali|pack everything away)\b/],
  ['hob', 11, /\b(bingung masak|what to cook)\b/],
  ['care', 11, /\b(rasakan bedanya|feel the shift)\b/],
  ['template', 11, /\b(tanya jawab|q&a|3 kalimat|3 lines)\b/],
  ['voice', 11, /\b(alasan|state the reason)\b/],
  ['letter', 11, /\b(format singkat|brief, clear|tulis salam|warm greeting)\b/],
  ['bouquet', 11, /\b(ucapan terima kasih|brief thank-you)\b/],
  ['suitcase', 11, /\b(bawaan mudik|forgetting on trips)\b/],
  ['drink', 11, /\bwater break\b/],
  ['bookmark', 11, /\b(hari yang berat|tiring days|when you need it)\b/],
  ['balance', 11, /\b(bagi ulang|redivide|cuma kamu|chores? alone)\b/],
  ['duty', 11, /\b(pembagian tugas|bagi tugas|responsibilities|split the chores)\b/],
  ['slots', 11, /\b(jam luang|waktu luang|free window)\b/],
  ['review', 11, /\b(evaluasi|tinjau|review your|check in gently)\b/],
  ['steps', 11, /\b(langkah kecil|sesi singkat|tiny steps|short blocks|small steps)\b/],
  ['route', 11, /\b(urutan pagi|urutan|morning order)\b/],
  ['weekline', 11, /\b(pecah jadwal cuci|jadwal cuci|laundry into)\b/],
  ['lamp', 11, /\b(redupkan|dim)\b/],
  ['moon', 11, /\b(ritme tenang|sebelum tidur|setelah anak tidur|wind-down|after bedtime)\b(?!.*\bdapur\b)/],
  ['costume', 11, /\b(main peran|pretend play)\b/],
  ['toybox', 11, /\b(keluarkan\b.*\bmainan|bring out\b.*\btoy)\b/],
  ['idea', 11, /\b(lebih cepat masuk|sticks? (much )?faster)\b/],
  ['pages', 11, /\b(pilih|pick)\b.*\b(bab|chapter)\b/],
  ['gradcap', 11, /\b(sebelum waktu ujian|temani belajar|before test day|study time\.)/],
  ['menu', 11, /\b(\d+ menu|menu rumahan|home-cooked meals)\b/],
  ['plate', 11, /\b(karbo|carb)\b/],
  ['cleanplate', 11, /\b(mubazir|food waste)\b/],
  ['jars', 11, /\b\d+ (bumbu|staple spice)\b/],
  ['receipt', 11, /\b(lewat batas|over budget)\b/],
  ['crossout', 11, /\b(coret|cross off)\b/],
  ['gauge', 11, /\b(batas anggaran|spending cap|comfortable budget)\b/],
  ['split', 11, /\b(pisahkan pos|sort categories|jatah uang|separate pouch)\b/],
  ['bills', 11, /\b(pengeluaran wajib|tagihan|monthly bills)\b/],
  ['snack', 11, /\b(jajan kecil|small treats)\b/],
  ['wait', 11, /\b(impulsif|impulse buys?)\b/],
  ['bouquet', 11, /\b(apresiasi tulus|sincere care)\b/],
  ['balloons', 11, /\b(momen apresiasi|family moments|ulang tahun|birthday)\b/],
  ['flood', 11, /\b(ratusan pesan|group chaos)\b/],
  ['clock', 11, /\b(jam khusus|set time)\b/],
  ['alarm', 11, /\b(bangun langsung|hektik|waking up in chaos|pagi tanpa drama|mornings a mess)\b/],
  ['pile', 11, /\b(sibuk tapi|busy but)\b/],
  ['podium', 11, /\b(paling berdampak|highest-impact)\b/],
  ['spotlight', 11, /\b(tanpa disambi|without multitasking)\b/],
  ['reminder', 11, /\b(pengingat|reminder)\b/],
  ['storm', 11, /\b(mau marah|about to snap)\b/],
  ['pause', 11, /\b(jeda \d+ detik|pause \d+ seconds)\b/],
  ['volume', 11, /\b(turunkan nada|lower your voice)\b/],
  ['candle', 11, /\b(istirahat tenang|peaceful rest)\b/],
  ['piles', 11, /\b(per anggota|by family member)\b/],
  ['key', 11, /\b(kunci pintu|locking the door)\b/],
  ['album', 11, /\b(mulai dari bulan ini|start with this month)\b/],
  ['sunrise', 11, /\b(pagi terasa|pagi tenang|calmer kitchen|smoother mornings)\b/],
  ['fridge', 11, /\b(simpan untuk akhir pekan|save for this weekend)\b/],
  ['timer', 9, /\b(pasang|setel|atur|nyalakan|set|start)\b.*\b(timer|alarm)\b|\btimer\b/],
  ['vegwash', 9, /\b(cuci|bilas|tiriskan|lap|keringkan|wash|rinse|drain|pat|dry)\b.*\b(sayur\w*|buah|veggies|vegetables?|greens|produce)\b/],
  ['box', 9, /\b(wadah|toples|kotak|container|containers|airtight)\b(?!\s*(mainan|toy))(?=.*\b(kering|rapat|label|berlabel|tanggal|tisu|kedap|dated?|towel|airtight|dry|label)\b)|\b(kering|tutup rapat|dated|airtight|seal|dry storage|line)\b.*\b(wadah|toples|kotak|container|containers|tanggal|date|freshness)\b/],
  ['calendar', 8, /\b(jadwal|kalender|schedule|calendar)\b|\b\d+\s+(hari|days?)\b|\b\d+\s+\w+\s+(laundry )?days\b|\blighter days\b/],
  ['sort', 8, /\b(pisahkan|pilah|sortir|kelompokkan|separate|sort)\b.*\b(baju|pakaian|cucian|sprei|clothes|wear|laundry|bedsheets?)\b/],
  ['fold', 8, /\b(lipat|setrika|gosok baju|jemur|fold|iron|ironing)\b/],
  ['wash', 8, /\b(cuci|bilas|gosok|sikat|wash|scrub|rinse)\b.*\b(piring|gelas|panci|wajan|alat makan|dish|dishes|plates?|pans?|cups?)\b/],
  ['wipe', 7, /\b(lap|seka|wipe)\b|\b(bersihkan|clean)\b.*\b(meja|kompor|table|counter|stove)\b/],
  ['sweep', 7, /\b(sapu|menyapu|pel|mengepel|vakum|sedot debu|debu|sweep|mop|vacuum|dust)\b/],
  ['basket', 7, /\b(keranjang|basket)\b|\b(kumpulkan|gather|collect)\b|\bkotak mainan\b|\btoy box\b/],
  ['shelf', 7, /\b(susun|tata|rapikan|line up|arrange|organize)\b.*\b(botol|gelas|cangkir|toples|bumbu|rak|lemari|cups?|bottles?|glasses|jars?|shelf|cabinet)\b|\brak\b|\bshelf\b|\bstok dapur\b|\bpantry staples\b/],
  ['cook', 7, /\b(tumis|goreng|rebus|kukus|panggang|stir-fry|saute|fry|boil|bake)\b/],
  ['cook', 6, /\b(masak cepat|memasak|cook in|cook)\b(?!\?)/],
  ['chop', 7, /\b(potong|iris|cincang|suwir|rajang|chop|slice|dice|shred|food prep)\b|\bprep \d+/],
  ['spice', 7, /\b(bumbu|rempah|sambal|spices?|seasonings?|paste|pastes)\b/],
  ['fridge', 6.5, /\b(kulkas|freezer|fridge|refrigerator)\b/],
  ['lunchbox', 7, /\b(bekal|kotak makan|lunchbox|lunch box|bento)\b|\bkarbo\b|\bcarb\b/],
  ['veg', 10, /\b(layu|wilt\w*)\b/],
  ['veg', 6, /\b(sayur\w*|buah|telur|veggies|vegetables?|greens|produce|eggs?)\b/],
  ['dish', 6, /\b(menu baru|lauk|makanan|sarapan|makan malam|hidangan|sup|leftovers?|meal|dish|breakfast|dinner|soup)\b/],
  ['drink', 7, /\b(minum|minuman|teh|kopi|tea|coffee|drink)\b/],
  ['shop', 9, /\b(market|grocery|shopping) trip\b/],
  ['shop', 6, /\b(belanja|pasar|supermarket|grocer(y|ies)|shopping|shop|market)\b/],
  ['money', 7, /\b(anggaran|uang|tabungan|gaji|amplop|hemat|budget|money|savings?|spending|salary|envelopes?)\b/],
  ['house', 7, /\b(\d+|satu|one|the)\s+(ruangan|ruang|room)\b/],
  ['list', 7, /\b(daftar|checklist|ceklis|catat|tulis|coret|centang|list|log|write|note|cross off|sketch|check off)\b|\b\d+\s+(menu|ide|hal|poin|tugas|simple|ideas?|things?|tasks?)\b/],
  ['list', 5, /\b(langkah|bagi kerjaan|pecah|steps?|break\b.*\binto)\b/],
  ['timer', 4, /\b\d+[\s-]*(menit|jam|detik|minutes?|hours?|seconds?)\b/],
  ['focus', 5, /\b(satu|one)\s+(sudut|titik|area|corner|spot)\b|\b(fokus|focus)\b/],
  ['door', 5, /\b(tamu|depan rumah|pintu|teras|guests?|front room|visitors?|door|visits)\b(?!\s+room)/],
  // anak & sekolah
  ['school', 9, /\b(seragam|ransel|tas sekolah|uniforms?|backpack|school bag)\b/],
  ['basket', 9, /\b(kotak mainan|simpan kembali|bereskan mainan|toy (box|bin)|pack everything away|put away)\b/],
  ['play', 8, /\b(bermain|mainan|sudut main|main (peran|bersama|di luar)|usai main|play|playtime|toys?)\b/],
  ['study', 8, /\b(pr|soal|ulangan|ujian|belajar|bab|latihan|tanya jawab|homework|tests?|exam|quiz|questions?|chapter|study|studying|q&a|light review)\b/],
  ['praise', 8, /\b(puji|pujian|usahanya|hebat|prestasi|praise|effort)\b/],
  ['read', 9, /\b(bacakan|baca buku|membaca|cerita|dongeng|story|stories|bedtime book|read a (book|few pages))\b/],
  ['sleep', 6.8, /\b(tidur|sleep|bedtime)\b/],
  // pesan
  ['letter', 9, /\b(izin|guru|surat|salam|sopan|doa|terima kasih|teachers?|letter|greeting|polite|thank[\s-]?you|gratitude note|heartfelt|state the reason)\b/],
  ['phone', 8, /\b(ponsel|hp|gawai|layar|notifikasi|chat|grup|pesan|phone|screens?|notifications?|alerts|mute|group (chaos|chats?)|messages?|notices)\b/],
  ['phone', 7, /\b(bagikan|share)\b/],
  ['voice', 8, /\b(nada suara|suara pelan|arahan|kalimat pendek|bicara|voice|guidance|speak|short words)\b/],
  // kenangan & perjalanan
  ['photo', 8, /\b(foto|galeri|album|momen terbaik|buram|photos?|camera roll|shots|blurry|special moments)\b/],
  ['folder', 9, /\b(folder|salinan|cadangan data|dokumen|back up|backup|documents?)\b/],
  ['suitcase', 8, /\b(koper|kemas|mudik|liburan|perjalanan|suitcase|travel|trip|vacation|pack(ing)? (your |the )?(bags?|list))\b/],
  ['gift', 8, /\b(hadiah|kado|gifts?)\b/],
  ['gift', 7, /\b(benda bermanfaat|item useful|useful item)\b/],
  // rawat diri
  ['breath', 8, /\b(tarik napas|napas dalam|breathe (first|before|in)|breath)\b/],
  ['care', 8, /\b(syukuri|bersyukur|peluk|grateful|give thanks|grace|hug)\b/],
  ['care', 6, /\b(berhak|pantas|sayangi|deserves?)\b/],
  ['rest', 6.5, /\b(istirahat|me-time|waktu sendiri|santai|skincare|tenaga|time for you|recharge|unwind|energy)\b/],
  ['rest', 3.9, /\b(jeda|lelah|capek|pause|rest|tired|tiring)\b/],
  ['sunrise', 9, /\b(buka jendela|udara pagi|open a window|morning air)\b/],
  ['sunrise', 5, /\b(pagi|bangun|morning|mornings|waking up|wake up)\b/],
  // rencana & uang
  ['target', 7.5, /\b(fokus|focus|berdampak|tanpa disambi|impact|without multitasking|single-task\w*)\b/],
  ['target', 6, /\b(prioritas|priority|priorities|goals?)\b/],
  ['list', 6.5, /\b(urutan|morning order|routine order)\b/],
  ['money', 6, /\b(dompet|boros|jajan|impulsif|pengeluaran|pisahkan pos|gajian|menabung|celengan|wallet|cash|impulse|expenses?|payday)\b/],
  ['calendar', 5.5, /\b(awal bulan|bulan ini|per satu bulan|hari minggu|this month|one month|start of the month|sunday)\b/],
  ['timer', 4, /\b\d+ [a-z]+ minutes?\b/],
  ['bookmark', 2, /\b(simpan|save)\b/],
  ['place', 3, /\b(dapur|kompor|wastafel|kitchen|sink|rumah|ruang|kamar|house|home|room|cucian|laundry|cuci)\b/]
];

var PLACES = [
  ['kitchen', /\b(dapur|kompor|wastafel|piring|kulkas|masak|memasak|bumbu|sayur\w*|lauk|bekal|menu|kitchen|sink|stove|dish(es)?|fridge|cook|lunchbox|veggies|produce|meals?|leftovers?|pantry|spices?|seasonings?)\b/g],
  ['laundry', /\b(cucian|cuci baju|setrika|jemuran|sprei|baju|pakaian|laundry|ironing|clothes|bedsheets?)\b/g],
  ['bedroom', /\b(kamar tidur|kamar|kasur|ranjang|bedroom|bed)\b/g],
  ['living', /\b(rumah|ruang tamu|ruang keluarga|ruangan|sofa|tamu|mainan|house|home|living room|room|guests?|toys?)\b/g]
];

// Hanya naskah bersih-bersih yang boleh memunculkan ruangan berantakan.
var TIDY = /\b(beres\w*|rapi\w*|merapikan|berantakan|bersih\w*|kotor|cuci\w*|setrika|lap|sapu|pel|numpuk|(kerjaan|tugas|pekerjaan rutin) rumah|reset|messy|clean\w*|tidy|laundry|chores?|wipe|dirty|declutter)\b/;
var DIRTY = /\b(kotor|berantakan|numpuk|menumpuk|berserakan|acak-acakan|bau|lengket|panik|mendadak|messy|dirty|piling|cluttered|chaos|mess)\b/;
var CLEAN = /\b(beres (semalam|semua)|sudah (beres|bersih|rapi)|lega|kinclong|reset tonight|calmer|already clean|sparkling)\b/;
var NIGHT = /\b(malam|semalam|sebelum tidur|tonight|night|bedtime)\b/;
var MAX_COUNT = { timer: 60, list: 5, calendar: 7, puzzlebox: 999 };

var WORD_COUNT = { breath: 1, study: 1, letter: 1 };
var WORDS = { dua: 2, tiga: 3, empat: 4, lima: 5, two: 2, three: 3, four: 4, five: 5 };
// Resep yang boleh mewakili pokok bahasan naskah untuk kalimat tanpa benda.
var TOPICS = { study: 1, play: 1, phone: 1, letter: 1, gift: 1, photo: 1, suitcase: 1, money: 1, sunrise: 1, rest: 1, breath: 1, target: 1, read: 1, sleep: 1, school: 1 };
// Petunjuk lembut kalah dari ruangan di naskah beres-beres dan masak.
var SOFT = { sunrise: 1, sleep: 1, rest: 1, care: 1, bookmark: 1, target: 1 };

// Pengganti yang maknanya sama, dipakai saat gambar utamanya sudah muncul.
export var ALIKE = {
  sunrise: ['alarm'], sleep: ['moon', 'lamp'], study: ['gradcap', 'idea'], gift: ['bouquet', 'balloons'], rest: ['candle'], target: ['spotlight', 'podium'], breath: ['pause'],
  suitcase: ['piles', 'bookmark'], photo: ['album'], 'basket:toys': ['toybox'], letter: ['template', 'bookmark'], bookmark: ['reminder'], care: ['bouquet'], lunchbox: ['plate'], dish: ['plate', 'cleanplate'],
  spice: ['jars'], calendar: ['review'], voice: ['volume'], 'place:kitchen': ['hob'], 'place:living': ['nook'], 'phone:check': ['clock'],
  market: ['shop'], ketupat: ['feast'], ramadhan: ['mosque'], prayer: ['mosque']
};
export function pictureKey(plan) {
  return plan.recipe + (plan.recipe === 'place' ? ':' + plan.place + (plan.dirty ? ':dirty' : '') : plan.detail ? ':' + plan.detail : '');
}
// Daftar, timer, dan kalender punya beberapa bentuk, jadi boleh muncul dua kali.
var TWICE = { list: 1, timer: 1, calendar: 1 };

function lower(s) {
  return ' ' + String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
}

export function detectPlace(text) {
  var low = lower(text);
  var best = null;
  var bestN = 0;
  PLACES.forEach(function (p) {
    var n = (low.match(p[1]) || []).length;
    if (n > bestN) {
      best = p[0];
      bestN = n;
    }
  });
  return best;
}

function rank(low) {
  var scores = {};
  RULES.forEach(function (r) {
    if (r[2].test(low)) scores[r[0]] = Math.max(scores[r[0]] || 0, r[1]);
  });
  return Object.keys(scores).map(function (k) { return { recipe: k, score: scores[k] }; })
    .sort(function (a, b) { return b.score - a.score; });
}

// Angka yang benar-benar tertulis di naskah; 0 kalau tidak ada.
export function readCount(recipe, text) {
  var low = lower(text);
  var m = recipe === 'timer'
    ? low.match(/(\d+)[\s-]*(?:[a-z]+ )?(menit|minutes?)\b/)
    : low.match(/\b(\d+)\b(?![\s-]*(menit|minutes?|jam|hours?|%))/) || (WORD_COUNT[recipe] ? low.match(/\b(dua|tiga|empat|lima|two|three|four|five)\b/) : null);
  var n = m ? Number(m[1]) || WORDS[m[1]] || 0 : 0;
  return n > 0 && n <= (MAX_COUNT[recipe] || 9) ? n : 0;
}

function readTopic(title, list) {
  var fromTitle = rank(lower(title)).filter(function (p) { return TOPICS[p.recipe] && p.score > 3; })[0];
  if (fromTitle) return fromTitle.recipe;
  var hits = {};
  var best = '';
  list.forEach(function (text) {
    rank(lower(text)).forEach(function (p) {
      if (!TOPICS[p.recipe] || p.score < 5) return;
      hits[p.recipe] = (hits[p.recipe] || 0) + 1;
      if (hits[p.recipe] >= 2 && hits[p.recipe] > (hits[best] || 0)) best = p.recipe;
    });
  });
  return best;
}

function readDetail(recipe, low, all) {
  if (recipe === 'donate') {
    // Isi kardus: dari kalimatnya, kalau tidak disebut dari pokok naskahnya.
    var kinds = [['books', /\b(buku|books?)\b/g], ['toys', /\b(mainan|toys?)\b/g], ['clothes', /\b(baju|pakaian|clothes)\b/g]];
    var here = kinds.filter(function (d) { return low.match(d[1]); });
    if (here.length) return here.length === 1 ? here[0][0] : '';
    var top = kinds.map(function (d) { return [d[0], (all.match(d[1]) || []).length]; }).sort(function (a, b) { return b[1] - a[1]; });
    return top[0][1] > top[1][1] ? top[0][0] : '';
  }
  if (recipe === 'puzzle') return /\b(tepi|pinggir|edges?)\b/.test(low) ? 'edge' : '';
  if (recipe === 'journal') return /\b(tempel|daun|tiket|paste|tickets?|leaves)\b/.test(low) ? 'open' : '';
  if (recipe === 'phone') {
    if (/\b(bagikan|share|ingatkan|remind)\b/.test(low)) return 'share';
    if (/\b(bintang|tandai|star)\b/.test(low)) return 'star';
    if (/\b(notifikasi|notifications?|alerts|mute|senyap)\b/.test(low)) return 'mute';
    if (/\b(letakkan|jauhkan|matikan|simpan (hp|ponsel)|tanpa layar|screen-free|aside|turn off|screens? off|off)\b/.test(low)) return 'off';
    return /\b(cek|check|sekali|once)\b/.test(low) ? 'check' : '';
  }
  if (recipe === 'pot') return /\b(tanah|soil)\b/.test(low) ? 'soil' : /\b(biji|benih|seeds?)\b/.test(low) ? 'seed' : /\b(tumbuh|grow|menunggu|wait)\b/.test(low) ? 'grow' : '';
  if (recipe === 'mushaf') return /\b(satu halaman|single page|surah?t? pendek|short surah)\b/.test(low) ? 'open' : '';
  if (recipe === 'basket') return /\b(mainan|main|toys?|pack everything away)\b/.test(low) ? 'toys' : '';
  if (recipe === 'letter') return /\b(terima kasih|doa|salam|thank|heartfelt|greeting)/.test(low) ? 'thanks' : 'write';
  if (recipe === 'voice') return /\b(pendek|singkat|short|alasan|reason)\b/.test(low) ? 'short' : 'calm';
  if (recipe === 'study') return /\b(soal|ulangan|tanya jawab|ujian|questions?|q&a|quiz|tests?|exam)\b/.test(low) ? 'sheet' : 'book';
  if (recipe === 'photo') return /\b(hapus|buram|ganda|delete|blurry)\b/.test(low) ? 'delete' : /\b(terbaik|favorite|special|pilih)\b/.test(low) ? 'best' : '';
  if (recipe === 'folder') return /\b(obat|medicines?|dokumen|documents?)\b/.test(low) ? 'medicine' : 'backup';
  if (recipe === 'gift') return /\b(bermanfaat|useful)\b/.test(low) ? 'useful' : '';
  if (recipe === 'rest') return /\bskincare\b/.test(low) ? 'skincare' : '';
  if (recipe === 'money') return /\b(tabungan|menabung|celengan|sisihkan|hemat|savings?|save|set aside)\b/.test(low) ? 'save' : /\b(boros|jajan|menguras|bocor|impulsif|habis|draining|leaks?|impulse|gone|vanish\w*)\b/.test(low) ? 'leak' : '';
  if (recipe === 'veg') return /\b(layu|wilt\w*|delicate)\b/.test(low) ? 'wilt' : 'fresh';
  if (recipe === 'vegwash') return /\b(lap|keringkan|pat|dry)\b/.test(low) ? 'dry' : 'rinse';
  if (recipe !== 'box') return '';
  if (/\b(tisu|towel)\b/.test(low)) return 'tissue';
  return /\b(label|berlabel|tanggal|dated?|rapat|seal)\b/.test(low) ? 'label' : 'open';
}

// texts: 6 teks adegan. Hasil selalu 6 rencana; naskah di luar kosakata
// memakai 'neutral' (ikon adegan di atas meja), bukan gambar yang salah.
export function planPictures(texts, title) {
  var list = Array.isArray(texts) ? texts : [];
  var home = detectPlace(String(title || '') + ' ' + list.join(' '));
  var all = lower(String(title || '') + ' ' + list.join(' '));
  var tidy = TIDY.test(all);
  // Tempat boleh jadi gambar cadangan hanya kalau memang inti naskahnya.
  var placeOk = !!home && (tidy || home === 'kitchen' || home === 'bedroom');
  var topic = readTopic(title, list);
  var prev = '';
  var repeat = 0;
  var plans = [];
  var used = {};
  for (var i = 0; i < 6; i++) {
    var low = lower(list[i]);
    var place = detectPlace(low) || home;
    if (place === 'living' && home && home !== 'living' && !/\b(ruang|living|front)\b/.test(low)) place = home;
    var clean = CLEAN.test(low) || i === 5;
    var dirty = tidy && !!home && !clean && (DIRTY.test(low) || i < 3);
    var picks = rank(low).filter(function (p) {
      if (p.recipe === 'focus' && !placeOk) return false;
      return !(placeOk && SOFT[p.recipe] && p.score < 8);
    });
    var recipe = '';
    if (i === 0 && dirty && DIRTY.test(low) && placeOk && (!picks[0] || picks[0].score < 6)) recipe = 'place';
    if (i === 5 && placeOk && (!picks[0] || picks[0].score < 6)) recipe = 'place';
    // Hindari gambar yang sama berturut-turut kalau naskah punya calon lain.
    for (var k = 0; !recipe && k < picks.length; k++) {
      var next = picks[k + 1];
      if (picks[k].score > 10 || picks[k].recipe !== prev || !next || next.score < 5) recipe = picks[k].recipe;
    }
    // Penutup "Simpan…": pokok bahasan dulu, pembatas buku kalau baru dipakai.
    if (recipe === 'bookmark' && topic && topic !== prev) recipe = topic;
    if (!recipe) recipe = 'place';
    if (recipe === 'sort' && topic === 'suitcase') recipe = 'suitcase';
    if (recipe === 'place' && !placeOk) recipe = topic || 'neutral';
    var detail = readDetail(recipe, low, all);
    var plan = { recipe: recipe, place: place || 'living', dirty: dirty, detail: detail };
    var key = pictureKey(plan);
    if ((used[key] || 0) >= (TWICE[recipe] ? 2 : 1)) {
      var other = (ALIKE[key] || ALIKE[recipe] || []).filter(function (r) { return !used[r]; })[0];
      if (other) {
        recipe = key = other;
        detail = '';
      }
    }
    used[key] = (used[key] || 0) + 1;
    repeat = recipe === prev && detail === plans[i - 1].detail ? repeat + 1 : 0;
    plans.push({ recipe: recipe, place: place || 'living', dirty: dirty, night: NIGHT.test(place === 'bedroom' ? all : low), count: readCount(recipe, low), detail: detail, repeat: repeat });
    prev = recipe;
  }
  return plans;
}
