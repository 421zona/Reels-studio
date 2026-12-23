// Cue suara Dunia Vektor, diturunkan dari event gambar (timeline.js).
// Format sama dengan buildDynamicSfxTimeline, jadi pratinjau & ekspor memakai
// jalur audio yang sudah ada. Semua non-musik: noise dan transien pendek.
import {buildWorldEvents} from './timeline.js';

// prioritas 1 = selalu ada (Minimal), 2 = Seimbang, 3 = hanya Penuh.
var DENSITY_LEVEL = { minimal: 1, balanced: 2, full: 3 };

export function buildWorldCues(worldId, scenes, density, kitId) {
  var ev = buildWorldEvents(scenes);
  var level = DENSITY_LEVEL[density] || 2;
  var travelSec = Math.max(0.6, (ev.arriveMs - ev.departMs) / 1000);
  var air = worldId === 'udara';
  var raw = [
    { id: 'w-hook', ms: ev.accentMs, sfx: 'world_pop', prio: 1, vol: 1, pan: 0, moment: 'Judul muncul' },
    { id: 'w-pass', ms: ev.accentMs + 260, sfx: 'world_pass', prio: 2, vol: 0.8, pan: -0.25, moment: 'Kendaraan melintas' },
    { id: 'w-flap-1', ms: ev.boardMs + 30, sfx: 'world_flap', prio: 1, vol: 1, pan: -0.1, moment: 'Papan status berputar' },
    { id: 'w-cards', ms: ev.boardMs + 230, sfx: 'world_cards', prio: 2, vol: 1, pan: 0.12, moment: 'Kartu masuk berurutan' },
    { id: 'w-depart', ms: ev.departMs - 120, sfx: 'world_depart', prio: 2, vol: air ? 1 : 0.7, pan: -0.15, moment: air ? 'Lepas landas' : 'Mulai jalan' },
    { id: 'w-bed', ms: ev.departMs + 200, sfx: air ? 'world_wind' : 'world_road', prio: 1, vol: 1, pan: 0, bedSec: travelSec, moment: 'Suasana perjalanan' }
  ];
  ev.steps.forEach(function (s, i) {
    raw.push({ id: 'w-flap-' + (i + 2), ms: s.startMs + 30, sfx: 'world_flap', prio: 2, vol: 0.7, pan: -0.12, moment: 'Papan langkah ' + (i + 1) });
    raw.push({ id: 'w-icon-' + (i + 1), ms: s.startMs + 320, sfx: 'world_draw', prio: 3, vol: 0.9, pan: 0.28, moment: 'Ikon digambar' });
    raw.push({ id: 'w-check-' + (i + 1), ms: s.checkMs, sfx: 'world_check', prio: 1, vol: 1, pan: -0.24, moment: 'Langkah ' + (i + 1) + ' tercentang' });
  });
  raw.push({ id: 'w-arrive', ms: ev.arriveMs - 160, sfx: 'world_touch', prio: 2, vol: 1, pan: -0.08, moment: 'Sampai' });
  raw.push({ id: 'w-wire', ms: ev.wireMs, sfx: 'world_scan', prio: 2, vol: 1, pan: 0.1, bedSec: ev.wireDurMs / 1000, moment: 'Berubah jadi garis' });
  raw.push({ id: 'w-cta', ms: ev.ctaPillMs, sfx: 'world_pop', prio: 1, vol: 1.15, pan: 0, moment: 'Tombol CTA' });

  raw.sort(function (a, b) { return a.ms - b.ms; });
  var out = [];
  var last = -999;
  raw.forEach(function (c) {
    if (c.prio > level) return;
    // Pemutar pratinjau menolak cue yang berjarak < 155 ms, jadi geser di sini
    // supaya pratinjau dan ekspor berbunyi sama.
    var ms = Math.max(0, Math.round(Math.max(c.ms, last + 175)));
    if (ms > ev.endMs - 180) return;
    last = ms;
    out.push({ id: c.id, ms: ms, sfx: c.sfx, moment: c.moment, kit: kitId, volMul: c.vol, durMul: 1, pitchMul: 1, pan: c.pan, bedSec: c.bedSec });
  });
  return out;
}
