// Wake Lock layar selama ekspor video. Penolakan diabaikan tanpa pesan.
// Semua state masuk lewat env; tidak membaca variabel global.
export function createExportWakeLock(env) {
  var nav = env && env.navigator ? env.navigator : null;
  var doc = env && env.document ? env.document : null;
  var lock = null;
  var active = false;
  var hiddenDuringExport = false;

  function releaseLock() {
    if (!lock) return;
    var held = lock;
    lock = null;
    try {
      if (held && typeof held.release === 'function') {
        var p = held.release();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (_) {}
  }

  function request() {
    if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== 'function') return;
    try {
      var pending = nav.wakeLock.request('screen');
      if (!pending || typeof pending.then !== 'function') return;
      pending.then(function (sentinel) {
        if (!active) {
          try {
            if (sentinel && typeof sentinel.release === 'function') {
              var r = sentinel.release();
              if (r && typeof r.catch === 'function') r.catch(function () {});
            }
          } catch (_) {}
          return;
        }
        lock = sentinel || null;
        if (sentinel && typeof sentinel.addEventListener === 'function') {
          sentinel.addEventListener('release', function () {
            if (lock === sentinel) lock = null;
          });
        }
      }, function () {});
    } catch (_) {}
  }

  function onVisibilityChange() {
    if (!active || !doc) return;
    if (doc.visibilityState === 'hidden') {
      hiddenDuringExport = true;
      return;
    }
    // Halaman kembali terlihat saat ekspor masih jalan: minta lagi.
    releaseLock();
    request();
  }

  function start() {
    if (active) return;
    active = true;
    hiddenDuringExport = false;
    request();
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', onVisibilityChange);
    }
  }

  function stop() {
    if (!active) return;
    active = false;
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', onVisibilityChange);
    }
    releaseLock();
  }

  return {
    start: start,
    stop: stop,
    wasHidden: function () { return hiddenDuringExport; },
    isHeld: function () { return !!lock; },
    isActive: function () { return active; }
  };
}
