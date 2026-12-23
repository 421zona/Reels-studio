// Peta waktu "Dunia Vektor". Satu sumber untuk gambar DAN suara: renderer dan
// pembuat cue sama-sama membaca event dari sini, jadi keduanya tidak bisa geser.

export const WORLD_ORDER = ['off', 'udara', 'darat'];

export function isWorldActive(id) {
  return id === 'udara' || id === 'darat';
}

export const WORLD_LENGTH = 5600;

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smooth(v) {
  var p = clamp01(v);
  return p * p * (3 - 2 * p);
}

// scenes: 6 adegan {startMs, endMs}. Semua event dihitung relatif terhadap
// panjang adegan, jadi durasi otomatis, manual, maupun VO tetap sinkron.
export function buildWorldEvents(scenes) {
  function at(i, frac) {
    return scenes[i].startMs + (scenes[i].endMs - scenes[i].startMs) * frac;
  }
  var lastDur = scenes[4].endMs - scenes[4].startMs;
  var wireDur = Math.min(900, lastDur * 0.3);
  return {
    accentMs: Math.min(420, at(0, 0.2)),
    boardMs: scenes[1].startMs,
    departMs: at(1, 0.42),
    arriveMs: at(4, 0.5),
    steps: [2, 3, 4].map(function (i) {
      return { startMs: scenes[i].startMs, midMs: at(i, i === 4 ? 0.3 : 0.5), checkMs: at(i, i === 4 ? 0.56 : 0.72) };
    }),
    wireMs: scenes[4].endMs - wireDur,
    wireDurMs: wireDur,
    ctaMs: scenes[5].startMs,
    ctaPillMs: scenes[5].startMs + Math.min(260, (scenes[5].endMs - scenes[5].startMs) * 0.12),
    endMs: scenes[5].endMs
  };
}

// 0..1 sepanjang perjalanan: diam, melaju, lalu mengerem di tujuan.
export function travelAt(ev, ms) {
  var p = clamp01((ms - ev.departMs) / Math.max(1, ev.arriveMs - ev.departMs));
  return p * 0.35 + smooth(p) * 0.65;
}

export function altitudeAt(worldId, travel) {
  if (worldId !== 'udara') return 0;
  return smooth((travel - 0.07) / 0.24) * (1 - smooth((travel - 0.72) / 0.23));
}
