// Uji karakter suara: nada bergeser, durasi dan jeda tetap.
import assert from 'node:assert/strict';
import {maskSamples, VO_MASKS} from '../src/audio/vo-mask.js';

const sr = 48000;
// Mirip suara: nada dasar 160 Hz + harmonik, dengan jeda hening di tengah.
const voice = Float32Array.from({ length: sr * 3 }, (_, i) => {
  const t = i / sr;
  if (t > 1.4 && t < 1.8) return 0;
  let v = 0;
  for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * 160 * h * t) / h;
  return v * 0.25;
});
const pitchOf = (x, from) => {
  let best = 0;
  let lag = 0;
  for (let l = Math.round(sr / 300); l < sr / 80; l++) {
    let dot = 0;
    for (let i = 0; i < 9600; i++) dot += x[from + i] * x[from + i + l];
    if (dot > best * 1.02) { best = dot; lag = l; }
  }
  return sr / lag;
};
for (const [id, ratio] of Object.entries(VO_MASKS)) {
  const t0 = Date.now();
  const out = maskSamples(voice, sr, ratio);
  assert.equal(out.length, voice.length);
  assert.ok(out.every((v) => Number.isFinite(v) && Math.abs(v) <= 1), id);
  const got = pitchOf(out, sr * 0.5);
  assert.ok(Math.abs(got / (160 * ratio) - 1) < 0.03, `${id}: ${got} Hz`);
  assert.ok(out.slice(sr * 1.47, sr * 1.73).every((v) => Math.abs(v) < 0.02), `${id}: jeda hilang`);
  assert.ok(Date.now() - t0 < 4000, `${id} terlalu lambat`);
}
console.log(`vo-mask-test: ${Object.keys(VO_MASKS).length} karakter lolos`);
