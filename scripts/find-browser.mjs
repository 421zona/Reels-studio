// Cari Chrome/Chromium yang bisa dipakai tes browser (smoke-test, vo-upload-test).
// Urutan: CHROME_BIN → Chrome/Chromium di PATH sistem → chromium bawaan
// Playwright (termasuk build penuh di PLAYWRIGHT_BROWSERS_PATH / cache), supaya
// tes tidak gagal hanya karena chromium_headless_shell belum terpasang.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const COMMANDS = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
const RELATIVE_BINARIES = [
  'chrome-linux64/chrome',
  'chrome-linux/chrome',
  'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
  'chrome-win/chrome.exe',
];

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

function playwrightRoots() {
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH];
  if (process.env.HOME) {
    roots.push(path.join(process.env.HOME, '.cache', 'ms-playwright'));
  }
  try {
    roots.push(path.join(os.homedir(), '.cache', 'ms-playwright'));
  } catch { /* opsional */ }
  return roots.filter((root) => !!root);
}

function playwrightCandidates() {
  const out = [];
  for (const root of playwrightRoots()) {
    let entries = [];
    try {
      entries = fs.readdirSync(root);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (!/^chromium-\d+$/.test(name)) continue;
      for (const rel of RELATIVE_BINARIES) {
        const candidate = path.join(root, name, rel);
        if (isFile(candidate)) out.push(candidate);
      }
    }
  }
  return out;
}

export function findBrowser() {
  const fromEnv = process.env.CHROME_BIN;
  if (fromEnv && isFile(fromEnv)) return fromEnv;
  for (const command of COMMANDS) {
    const found = spawnSync('which', [command], {encoding: 'utf8'});
    if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
  }
  const bundled = playwrightCandidates();
  return bundled.length ? bundled[bundled.length - 1] : null;
}
