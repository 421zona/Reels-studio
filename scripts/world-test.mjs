// Uji Dunia Vektor: event & cue tetap waras di berbagai panjang adegan.
import assert from 'node:assert/strict';
import {altitudeAt, buildWorldEvents, travelAt} from '../src/world/timeline.js';
import {buildWorldCues} from '../src/world/cues.js';

let n = 0;
function test(name, fn) {
  fn();
  n += 1;
  console.log('ok  - ' + name);
}
function scenes(durs) {
  let t = 0;
  return durs.map((d) => ({startMs: t, endMs: (t += d)}));
}
const cases = {pendek: [1300, 1300, 1300, 1300, 1300, 1500], normal: Array(6).fill(2500), panjang: [6000, 20000, 30000, 20000, 30000, 14000]};

for (const [label, durs] of Object.entries(cases)) {
  const sc = scenes(durs);
  test(`${label}: event berurutan dan perjalanan 0 → 1`, () => {
    const ev = buildWorldEvents(sc);
    const order = [ev.accentMs, ev.boardMs, ev.departMs, ...ev.steps.flatMap((s) => [s.startMs, s.checkMs]), ev.wireMs, ev.ctaMs, ev.ctaPillMs, ev.endMs];
    order.forEach((v, i) => i && assert.ok(v > order[i - 1], `event ${i}: ${v} <= ${order[i - 1]}`));
    let prev = 0;
    for (let ms = 0; ms <= ev.endMs; ms += 33) {
      const p = travelAt(ev, ms);
      assert.ok(p >= prev && p <= 1);
      prev = p;
    }
    assert.equal(travelAt(ev, 0), 0);
    assert.equal(prev, 1);
    assert.equal(altitudeAt('udara', 0), 0);
    assert.equal(altitudeAt('udara', 1), 0);
  });
  test(`${label}: cue berjarak ≥155 ms (batas pratinjau), id unik, centang selalu bunyi`, () => {
    for (const world of ['udara', 'darat']) {
      let prevCount = 0;
      for (const density of ['minimal', 'balanced', 'full']) {
        const cues = buildWorldCues(world, sc, density, 'snappy');
        cues.forEach((c, i) => i && assert.ok(c.ms - cues[i - 1].ms >= 155));
        assert.equal(new Set(cues.map((c) => c.id)).size, cues.length);
        for (const k of [1, 2, 3]) assert.ok(cues.some((c) => c.id === `w-check-${k}`));
        assert.ok(cues.length >= prevCount, 'kepadatan naik');
        prevCount = cues.length;
      }
    }
  });
}
console.log(`world-test: ${n} kasus lolos`);
