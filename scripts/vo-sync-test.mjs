// Tes sinkronisasi VO: jeda adegan, fallback proporsional, dan kurva ducking.
// Audio sintetis murni (tanpa file), jadi bisa dijalankan di Node mana pun.
//
//   node scripts/vo-sync-test.mjs
import assert from 'node:assert/strict';
import {
  detectSceneBreaks,
  proportionalStarts,
  buildVoBoundaries,
  buildDuckingEnvelope,
  computeFrameRms,
  scheduleDuckEnvelope
} from '../src/audio/vo-sync.js';
import {validateVoFileMeta, isVoDurationAllowed, VO_MAX_UPLOAD_BYTES} from '../src/audio/vo-limits.js';

const SR = 8000;

// Bangun AudioBuffer palsu: blok sine dengan amplitudo tertentu.
function makeBuffer(durationMs, blocks) {
  const n = Math.round((durationMs / 1000) * SR);
  const data = new Float32Array(n);
  for (const b of blocks) {
    const from = Math.round((b.fromMs / 1000) * SR);
    const to = Math.min(n, Math.round((b.toMs / 1000) * SR));
    const freq = b.freq || 220;
    const amp = b.amp == null ? 0.4 : b.amp;
    for (let i = from; i < to; i++) {
      data[i] = amp * Math.sin((2 * Math.PI * freq * i) / SR);
    }
  }
  return {
    sampleRate: SR,
    numberOfChannels: 1,
    length: n,
    duration: n / SR,
    getChannelData: () => data
  };
}

function near(actual, expected, tolerance, label) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: dapat ${actual}, harusnya ${expected} +-${tolerance}`
  );
}

let passed = 0;

// ---------------------------------------------------------------- kasus 1
// 6 blok nada + 5 jeda dengan panjang berbeda, plus hening di awal/akhir
// yang harus diabaikan.
{
  const blocks = [
    {fromMs: 300, toMs: 1500},     // jeda awal 300 ms (diabaikan)
    {fromMs: 2000, toMs: 3300},    // jeda 500 ms
    {fromMs: 4200, toMs: 5400},    // jeda 900 ms
    {fromMs: 5900, toMs: 7100},    // jeda 500 ms
    {fromMs: 8200, toMs: 9400},    // jeda 1100 ms
    {fromMs: 9900, toMs: 11100}    // sisa 400 ms (diabaikan)
  ];
  const buf = makeBuffer(11500, blocks);
  const res = detectSceneBreaks(buf, 6);
  assert.equal(res.usedSilence, true, '6 blok + 5 jeda harus terdeteksi');
  assert.equal(res.startsMs.length, 6);
  // Batas = awal suara lagi setelah tiap jeda.
  const exp = [0, 2000, 4200, 5900, 8200, 9900];
  for (let i = 0; i < exp.length; i++) {
    near(res.startsMs[i], exp[i], 50, `starts[${i}]`);
  }
  // Semua naik monoton.
  for (let i = 1; i < res.startsMs.length; i++) {
    assert.ok(res.startsMs[i] > res.startsMs[i - 1], 'batas harus naik');
  }
  // Ujung adegan terakhir = durasi VO.
  near(res.durationMs, 11500, 5, 'duration');
  passed++;
  console.log(`ok 1 – 6 blok, 5 jeda: ${JSON.stringify(res.startsMs)}`);
}

// ---------------------------------------------------------------- kasus 2
// Hanya 3 jeda: tidak boleh memaksa, harus fallback.
{
  const buf = makeBuffer(9000, [
    {fromMs: 0, toMs: 1500},
    {fromMs: 1900, toMs: 3400},
    {fromMs: 4000, toMs: 5500},
    {fromMs: 6000, toMs: 8000}
  ]);
  const res = detectSceneBreaks(buf, 6);
  assert.equal(res.usedSilence, false, '3 jeda harus fallback');
  assert.equal(res.startsMs, null);
  const starts = proportionalStarts([10, 20, 30, 40, 50, 60], res.durationMs);
  assert.equal(starts.length, 6);
  assert.equal(starts[0], 0);
  near(starts[5], (9000 * 150) / 210, 5, 'proporsional[5]');
  passed++;
  console.log(`ok 2 – 3 jeda fallback proporsional: ${JSON.stringify(starts)}`);
}

// ---------------------------------------------------------------- kasus 3
// Hening penuh: tidak ada suara sama sekali.
{
  const buf = makeBuffer(8000, []);
  const res = detectSceneBreaks(buf, 6);
  assert.equal(res.usedSilence, false);
  assert.equal(res.startsMs, null);
  assert.equal(res.gaps.length, 0, 'hening penuh tidak boleh dianggap 5 jeda');
  const starts = proportionalStarts([1, 1, 1, 1, 1, 1], res.durationMs);
  assert.deepEqual(starts, [0, 1333, 2667, 4000, 5333, 6667]);
  passed++;
  console.log('ok 3 – hening penuh: fallback proporsional seragam');
}

// ---------------------------------------------------------------- kasus 4
// 7 jeda: ambil 5 terpanjang, terurut waktu.
{
  const buf = makeBuffer(12000, [
    {fromMs: 0, toMs: 800},
    {fromMs: 900, toMs: 1700},   // gap 100 ms (terlalu pendek)
    {fromMs: 1900, toMs: 2800},  // gap 200 ms
    {fromMs: 3100, toMs: 3800},  // gap 300
    {fromMs: 4400, toMs: 5000},  // gap 600
    {fromMs: 5600, toMs: 6200},  // gap 600
    {fromMs: 7000, toMs: 7600},  // gap 800
    {fromMs: 8200, toMs: 8800},  // gap 600
    {fromMs: 9600, toMs: 10200}  // gap 800
  ]);
  const res = detectSceneBreaks(buf, 6);
  assert.equal(res.usedSilence, true);
  assert.equal(res.startsMs.length, 6);
  for (let i = 1; i < res.startsMs.length; i++) {
    assert.ok(res.startsMs[i] > res.startsMs[i - 1]);
  }
  passed++;
  console.log(`ok 4 – 7 jeda, ambil 5 terpanjang: ${JSON.stringify(res.startsMs)}`);
}

// ---------------------------------------------------------------- kasus 5
// Batas penuh: ekor 0,6 dtk, batas aman 8 dtk, tolak > 120 dtk.
{
  const full = buildVoBoundaries([0, 2000, 4000, 6000, 8000, 10000], 25000);
  assert.equal(full.length, 7);
  assert.equal(full[6], 25600);
  const clamped = buildVoBoundaries([0, 1000, 2000, 3000, 4000, 5000], 6000);
  assert.equal(clamped[6], 8000, 'minimum 8 dtk');
  assert.equal(buildVoBoundaries([0, 2000, 4000, 6000, 8000, 10000], 120000), null);
  passed++;
  console.log('ok 5 – batas penuh + ekor 0,6 dtk + clamp 8-120 dtk');
}

// ---------------------------------------------------------------- kasus 6
// Ducking: -8 dB saat VO bersuara, kembali ke 1 setelah jeda.
{
  const buf = makeBuffer(4200, [
    {fromMs: 0, toMs: 2000},
    {fromMs: 2600, toMs: 4200}
  ]);
  const env = buildDuckingEnvelope(buf);
  const values = env.values;
  assert.ok(values.length > 100);
  const target = Math.pow(10, -8 / 20);
  near(values[20], target, 0.01, 'duck saat VO aktif');
  // Di dalam jeda 2000-2600 ms, gain sudah naik lagi.
  const gapIdx = Math.round(2450 / 20);
  assert.ok(values[gapIdx] > target + 0.2, 'harus release saat jeda');
  // Setelah 250 ms hening, gain kembali penuh.
  const settled = Math.round(2450 / 20);
  if (settled < values.length) near(values[settled], 1, 0.02, 'release 250 ms');
  passed++;
  console.log('ok 6 – kurva ducking -8 dB, attack 60 ms, release 250 ms');
}

// ---------------------------------------------------------------- kasus 7
// Hening penuh tidak boleh membuat ducking bekerja.
{
  const env = buildDuckingEnvelope(makeBuffer(2000, []));
  assert.ok(env.values.every((v) => v === 1));
  assert.ok(computeFrameRms(makeBuffer(1000, [{fromMs: 0, toMs: 500}]), 20).length === 50);
  passed++;
  console.log('ok 7 – ducking netral pada audio hening');
}

// ---------------------------------------------------------------- kasus 8
// Penjadwalan kurva ke AudioParam: pratinjau & ekspor pakai event yang sama.
{
  const buf = makeBuffer(2400, [{fromMs: 0, toMs: 2400}]);
  const env = buildDuckingEnvelope(buf);
  const calls = [];
  const param = {
    cancelScheduledValues: (t) => calls.push(['cancel', t]),
    setValueAtTime: (v, t) => calls.push(['set', v, t]),
    linearRampToValueAtTime: (v, t) => calls.push(['ramp', v, t])
  };
  // Mulai di tengah VO (offset 1 dtk) dan berhenti di 2 dtk.
  assert.equal(scheduleDuckEnvelope(param, env, 5, 1, 2), true);
  assert.deepEqual(calls[0], ['cancel', 5]);
  assert.equal(calls[1][0], 'set');
  near(calls[1][2], 5, 0.001, 'waktu mulai');
  const last = calls[calls.length - 1];
  assert.equal(last[0], 'ramp');
  near(last[1], 1, 0.001, 'kembali ke gain penuh');
  // 2 dtk - 1 dtk = 1 dtk, lalu release 250 ms.
  near(last[2], 6.25, 0.301, 'akhir release');
  passed++;
  console.log('ok 8 – penjadwalan ducking identik untuk pratinjau/ekspor');
}

// ---------------------------------------------------------------- kasus 9
// Batas unggah VO: tipe/ekstensi dan ukuran diplomasikan sebelum decode,
// durasi > 120 dtk ditolak setelah decode.
{
  assert.equal(validateVoFileMeta({ name: 'nyata.mp3', type: 'audio/mpeg', size: 1024 }), null);
  assert.equal(validateVoFileMeta({ name: 'palsu.mp3', type: 'text/plain', size: 1024 }), 'type');
  assert.equal(validateVoFileMeta({ name: 'audio.exe', type: 'audio/mpeg', size: 1024 }), 'type');
  assert.equal(validateVoFileMeta({ name: 'besar.mp3', type: 'audio/mpeg', size: 30 * 1024 * 1024 }), 'size');
  assert.equal(validateVoFileMeta({ name: 'pas.mp3', type: 'audio/mpeg', size: VO_MAX_UPLOAD_BYTES }), null);
  assert.equal(isVoDurationAllowed(150), false);
  assert.equal(isVoDurationAllowed(120), true);
  assert.equal(isVoDurationAllowed(120.01), false);
  passed++;
  console.log('ok 9 – batas unggah VO (tipe/ekstensi, 25 MB, 120 dtk)');
}

console.log(`\nvo-sync-test: ${passed} kasus lolos`);
