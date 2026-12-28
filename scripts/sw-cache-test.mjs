// Aplikasi di 421zona.github.io berbagi Cache Storage. Saat service worker baru aktif,
// yang boleh terhapus hanya cache versi lama milik Reels-studio sendiri.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const kode = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const versi = kode.match(/CACHE_VERSION = '([^']+)'/)[1];
const lain = ['hafalan-juz30-cache-v81', 'hafalan-juz30-audio-v1', 'hafalan-juz30-surah-v1', 'aplikasi-lain-v1'];
const lama = ['reel-studio-v1', 'reel-studio-v2-shell', 'reel-studio-v2-static', 'reel-studio-v3-shell', 'reel-studio-v3-static'];
const sekarang = [`${versi}-shell`, `${versi}-static`];
const cache = new Set([...lain, ...lama, ...sekarang]);
const pendengar = {};
const self = {
  addEventListener: (jenis, fn) => { pendengar[jenis] = fn; },
  location: new URL('https://421zona.github.io/Reels-studio/sw.js'),
  registration: { scope: 'https://421zona.github.io/Reels-studio/' },
  clients: { claim: async () => {} },
  skipWaiting: async () => {},
};
const caches = { keys: async () => [...cache], delete: async (nama) => cache.delete(nama) };
vm.runInNewContext(kode, { self, caches, URL, Promise, console });
let tunggu;
pendengar.activate({ waitUntil: (p) => { tunggu = p; } });
await tunggu;

const lainHilang = lain.filter((n) => !cache.has(n));
const lamaSisa = lama.filter((n) => cache.has(n));
console.log(`cache aplikasi lain terhapus: ${lainHilang.length} dari ${lain.length}, versi lama sendiri tersisa: ${lamaSisa.length}`);
assert.deepEqual(lainHilang, [], 'cache aplikasi lain ikut terhapus');
assert.deepEqual(lamaSisa, [], 'cache versi lama masih tersisa');
assert.deepEqual(sekarang.filter((n) => !cache.has(n)), [], 'cache yang dipakai ikut terhapus');
console.log('LOLOS');
