// Uji mesin kirim masukan (tanpa tampilan): pemeriksaan isian, penyusun JSON,
// id tetap untuk isi yang sama, ringkasan perangkat, dan pengiriman.
// Semua jawaban server tiruan; tidak ada permintaan ke alamat asli.
import assert from 'node:assert/strict';
import {
  ALAMAT_MASUKAN,
  BATAS_MASUKAN,
  BATAS_NAMA,
  BATAS_WAKTU_MS,
  JENIS_ISI,
  NAMA_APLIKASI,
  buatIsiJSON,
  buatPengirim,
  idUntukIsi,
  periksaIsian,
  ringkasPerangkat,
} from '../src/lib/masukan.js';

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log('ok  - ' + name);
}

const UA_ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const UA_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const navigatorTiruan = (onLine = true, userAgent = UA_ANDROID) => ({ onLine, userAgent });

function fetchTiruan(jawaban, catat = []) {
  const fn = async (alamat, opsi) => {
    catat.push({ alamat, opsi });
    if (typeof jawaban === 'function') return jawaban(alamat, opsi);
    return { text: async () => jawaban };
  };
  fn.panggilan = catat;
  return fn;
}

await check('isian: masukan kosong / pendek ditolak, nama boleh kosong', () => {
  const kosong = periksaIsian({ nama: '', masukan: '' });
  assert.equal(kosong.sah, false);
  assert.equal(kosong.galat.masukan, 'terlalu-pendek');
  const pendek = periksaIsian({ masukan: 'ab' });
  assert.equal(pendek.galat.masukan, 'terlalu-pendek');
  const sah = periksaIsian({ nama: '', masukan: '  Tambah tema baru  ' });
  assert.equal(sah.sah, true);
  assert.deepEqual(sah.nilai, { nama: '', masukan: 'Tambah tema baru' });
});

await check('isian: nama > 40 dan masukan > 1000 ditolak, batas dibaca dari konstanta', () => {
  const nama = periksaIsian({ nama: 'x'.repeat(BATAS_NAMA + 1), masukan: 'halo' });
  assert.equal(nama.galat.nama, 'nama-panjang');
  const panjang = periksaIsian({ masukan: 'y'.repeat(BATAS_MASUKAN + 1) });
  assert.equal(panjang.galat.masukan, 'terlalu-panjang');
  assert.equal(periksaIsian({ nama: 'x'.repeat(BATAS_NAMA), masukan: 'halo' }).sah, true);
  assert.equal(periksaIsian({ masukan: 'y'.repeat(BATAS_MASUKAN) }).sah, true);
});

await check('JSON: field lengkap, aplikasi Reels-studio, user agent utuh tidak ikut', () => {
  const teks = buatIsiJSON({ nama: ' Ari ', masukan: ' Mantap ', versi: 'reel-studio-v4', userAgent: UA_ANDROID });
  const isi = JSON.parse(teks);
  assert.deepEqual(Object.keys(isi), ['id', 'aplikasi', 'nama', 'masukan', 'versi', 'perangkat', 'jebakan']);
  assert.equal(isi.aplikasi, 'Reels-studio');
  assert.equal(NAMA_APLIKASI, 'Reels-studio');
  assert.equal(isi.nama, 'Ari');
  assert.equal(isi.masukan, 'Mantap');
  assert.equal(isi.versi, 'reel-studio-v4');
  assert.equal(isi.perangkat, 'Android 14, Chrome');
  assert.equal(isi.jebakan, '');
  assert.ok(typeof isi.id === 'string' && isi.id.length >= 16);
  assert.ok(!teks.includes('Mozilla/5.0'), 'user agent utuh tidak ikut terkirim');
});

await check('id tetap untuk isi yang sama, beda untuk isi lain', () => {
  const a = idUntukIsi({ nama: 'A', masukan: 'sama', versi: 'v1' });
  const b = idUntukIsi({ nama: 'A', masukan: 'sama', versi: 'v1' });
  const c = idUntukIsi({ nama: 'A', masukan: 'beda', versi: 'v1' });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

await check('ringkas perangkat tanpa nomor versi peramban', () => {
  assert.equal(ringkasPerangkat(UA_ANDROID), 'Android 14, Chrome');
  assert.equal(ringkasPerangkat(UA_IPHONE), 'iOS 17, Safari');
  assert.equal(ringkasPerangkat('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0'), 'Windows, Chrome');
  assert.equal(ringkasPerangkat(''), 'Tidak diketahui');
});

await check('jawaban ok true → terkirim, header dan isi sesuai', async () => {
  const catat = [];
  const kirim = buatPengirim({
    fetchFn: fetchTiruan('{"ok":true,"pesan":"Tersimpan"}', catat),
    navigatorObj: navigatorTiruan(),
  });
  const hasil = await kirim({ nama: 'Ari', masukan: 'Mohon tambah tema', versi: 'reel-studio-v4' });
  assert.equal(hasil.status, 'terkirim');
  assert.equal(catat.length, 1);
  assert.equal(catat[0].alamat, ALAMAT_MASUKAN);
  assert.equal(catat[0].opsi.method, 'POST');
  assert.equal(catat[0].opsi.headers['Content-Type'], JENIS_ISI);
  assert.equal(JENIS_ISI, 'text/plain;charset=utf-8');
  const isi = JSON.parse(catat[0].opsi.body);
  assert.equal(isi.aplikasi, 'Reels-studio');
  assert.equal(isi.masukan, 'Mohon tambah tema');
  assert.equal(BATAS_WAKTU_MS, 20_000);
});

await check('jawaban ok false → ditolak', async () => {
  const kirim = buatPengirim({
    fetchFn: fetchTiruan('{"ok":false,"pesan":"Terlalu banyak"}'),
    navigatorObj: navigatorTiruan(),
  });
  const hasil = await kirim({ masukan: 'halo dunia' });
  assert.equal(hasil.status, 'ditolak');
  assert.equal(hasil.jawaban.ok, false);
});

await check('isian tidak sah → gagal tanpa memanggil fetch', async () => {
  const catat = [];
  const kirim = buatPengirim({ fetchFn: fetchTiruan('{"ok":true}', catat), navigatorObj: navigatorTiruan() });
  const hasil = await kirim({ masukan: '' });
  assert.equal(hasil.status, 'gagal');
  assert.equal(hasil.sebab, 'isian tidak sah');
  assert.equal(catat.length, 0);
});

await check('offline → gagal dengan sebab offline; galat lain → sebab jaringan', async () => {
  const offline = buatPengirim({
    fetchFn: async () => {
      throw new TypeError('Failed to fetch');
    },
    navigatorObj: navigatorTiruan(false),
  });
  assert.deepEqual(await offline({ masukan: 'halo dunia' }), { status: 'gagal', sebab: 'offline' });

  const jaringan = buatPengirim({
    fetchFn: async () => {
      throw new TypeError('Failed to fetch');
    },
    navigatorObj: navigatorTiruan(true),
  });
  assert.deepEqual(await jaringan({ masukan: 'halo dunia' }), { status: 'gagal', sebab: 'jaringan' });
});

await check('jawaban bukan JSON → sebab bukan json', async () => {
  for (const teks of ['<html>login</html>', '']) {
    const kirim = buatPengirim({ fetchFn: fetchTiruan(teks), navigatorObj: navigatorTiruan() });
    assert.equal((await kirim({ masukan: 'halo dunia' })).sebab, 'bukan json');
  }
});

await check('lewat batas waktu → sebab batas waktu', async () => {
  const kirim = buatPengirim({
    fetchFn: () => new Promise(() => {}),
    navigatorObj: navigatorTiruan(),
    batasWaktuMs: 30,
  });
  assert.deepEqual(await kirim({ masukan: 'halo dunia' }), { status: 'gagal', sebab: 'batas waktu' });
});

await check('dua panggilan saat mengirim hanya satu permintaan', async () => {
  let selesai;
  const tunda = new Promise((res) => {
    selesai = res;
  });
  const catat = [];
  const kirim = buatPengirim({
    fetchFn: async (alamat, opsi) => {
      catat.push({ alamat, opsi });
      await tunda;
      return { text: async () => '{"ok":true}' };
    },
    navigatorObj: navigatorTiruan(),
  });
  const p1 = kirim({ masukan: 'halo dunia' });
  const p2 = kirim({ masukan: 'halo dunia' });
  selesai();
  const [h1, h2] = await Promise.all([p1, p2]);
  assert.equal(h1.status, 'terkirim');
  assert.equal(h2.status, 'terkirim');
  assert.equal(catat.length, 1);
});

console.log(`masukan-test: ${passed} kasus lolos`);
