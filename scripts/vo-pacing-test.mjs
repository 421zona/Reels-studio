// Uji fungsi murni auto-pacing: rumus jumlah kata, kunci durasi rekaman,
// dan penskalaan saat durasi total dipilih manual.
import assert from 'node:assert/strict';
import {autoPacingMs, slideTargetMs, buildPacingBoundaries, countWords} from '../src/audio/vo-pacing.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok  - ' + name);
}

check('hitung kata mengabaikan spasi berlebih', () => {
  assert.equal(countWords('  satu   dua tiga '), 3);
  assert.equal(countWords(''), 0);
  assert.equal(countWords(null), 0);
});

check('rumus max(2,5 ; kata / 2,6), dibulatkan 0,1 dtk', () => {
  assert.equal(autoPacingMs(''), 2500);
  assert.equal(autoPacingMs('satu dua'), 2500);
  assert.equal(autoPacingMs(Array(10).fill('kata').join(' ')), 3800);
  assert.equal(autoPacingMs(Array(26).fill('kata').join(' ')), 10000);
});

check('slide dengan rekaman dikunci ke durasi audio + 0,3 dtk', () => {
  assert.equal(slideTargetMs('teks apa saja', 0), autoPacingMs('teks apa saja'));
  assert.equal(slideTargetMs('teks apa saja', 2.44), 2740);
  assert.equal(slideTargetMs('teks apa saja', 1.36), 1660);
});

check('batas adegan adalah akumulasi target per slide', () => {
  const built = buildPacingBoundaries([2500, 1660, 2500, 2500, 2500, 2500], {});
  assert.equal(built.totalMs, 14160);
  assert.deepEqual(built.boundaries, [0, 2500, 4160, 6660, 9160, 11660, 14160]);
  assert.equal(built.scaled, false);
});

check('durasi manual menskalakan semua slide proporsional', () => {
  const base = buildPacingBoundaries([2500, 2500, 2500, 2500, 2500, 2500], {});
  const scaled = buildPacingBoundaries([2500, 2500, 2500, 2500, 2500, 2500], {overrideMs: 30000});
  assert.equal(scaled.totalMs, 30000);
  assert.equal(scaled.scaled, true);
  assert.equal(base.totalMs, 15000);
  assert.deepEqual(scaled.boundaries, [0, 5000, 10000, 15000, 20000, 25000, 30000]);
});

check('total tidak pernah di bawah 8 dtk', () => {
  const built = buildPacingBoundaries([500, 500, 500, 500, 500, 500], {});
  assert.equal(built.totalMs, 8000);
  assert.equal(built.boundaries[built.boundaries.length - 1], 8000);
});

console.log(`vo-pacing-test: ${passed} kasus lolos`);
