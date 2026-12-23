// Campuran audio offline (Web Audio OfflineAudioContext) untuk jalur ekspor.
// Semua state masuk lewat satu objek params; tidak membaca variabel global.
import {attachMasterBus, normalizeBufferPeak} from '../audio/mastering.js';
import {buildDuckingEnvelope, scheduleDuckEnvelope} from '../audio/vo-sync.js';

// Tanpa narasi, efek gambar naskah tidak didorong sampai puncak penuh.
var SOFT_PEAK_DB = -7.5;

export function renderMixedVideoAudioBuffer(params) {
  var TOTAL_DURATION_MS = params.totalDurationMs;
  var soundEnabled = params.soundEnabled;
  var getEffectiveSoundKitGain = params.getEffectiveSoundKitGain;
  var buildDynamicSfxTimeline = params.buildDynamicSfxTimeline;
  var scheduleFoleyOnContext = params.scheduleFoleyOnContext;
  var uploadedNarrationBuffer = params.uploadedNarrationBuffer;
  var hasActiveRecordedVoiceOver = params.hasActiveRecordedVoiceOver;
  var recordedVoiceOverBuffer = params.recordedVoiceOverBuffer;
  var voiceOverVolume = params.voiceOverVolume;
  var sampleRate = params.sampleRate;
  return new Promise(function (resolve) {
    var OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (typeof OfflineCtx !== 'function') {
      resolve(null);
      return;
    }
    try {
      var sr = sampleRate === 44100 ? 44100 : 48000;
      var durationSec = TOTAL_DURATION_MS / 1000;
      var frameCount = Math.ceil(sr * durationSec);
      var offline = new OfflineCtx(2, frameCount, sr);
      var masterInput = attachMasterBus(offline, params.masterProfile);

      // Satu sumber suara narasi: unggahan menang atas klip slide.
      var voBuffer = uploadedNarrationBuffer ||
        (hasActiveRecordedVoiceOver() ? recordedVoiceOverBuffer : null);
      // Voice note per slide: [{buffer, startMs}] — tiap klip dijadwalkan
      // tepat di awal slide-nya, dengan fade linear 40 ms di awal & akhir.
      var voSlideClips = Array.isArray(params.voSlideClips) ? params.voSlideClips : [];
      var hasVoice = (!!voBuffer || voSlideClips.length > 0) && voiceOverVolume > 0.001;

      // Build true 2-channel stereo noise buffers for non-musical ambience, ripple & 1-per-transition whoosh
      var effectiveKitGain = getEffectiveSoundKitGain();
      if (soundEnabled && effectiveKitGain > 0.001) {
        var offKitGain = offline.createGain();
        offKitGain.gain.setValueAtTime(effectiveKitGain, 0);
        if (voBuffer) {
          // Ducking -8 dB (attack 60 ms, release 250 ms) dengan kurva yang sama
          // seperti pratinjau. Tanpa VO, jalur audio lama tidak berubah.
          var duckNode = offline.createGain();
          duckNode.gain.setValueAtTime(1, 0);
          offKitGain.connect(duckNode);
          duckNode.connect(masterInput);
          scheduleDuckEnvelope(duckNode.gain, buildDuckingEnvelope(voBuffer), 0, 0, null);
        } else {
          offKitGain.connect(masterInput);
        }

        var noiseLen = Math.floor(sr * 2);
        var whiteBuf = offline.createBuffer(2, noiseLen, sr);
        var pinkBuf = offline.createBuffer(2, noiseLen, sr);
        var wL = whiteBuf.getChannelData(0);
        var wR = whiteBuf.numberOfChannels > 1 ? whiteBuf.getChannelData(1) : wL;
        var pL = pinkBuf.getChannelData(0);
        var pR = pinkBuf.numberOfChannels > 1 ? pinkBuf.getChannelData(1) : pL;
        var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (var i = 0; i < noiseLen; i++) {
          var white = Math.random() * 2 - 1;
          wL[i] = white;
          if (wR !== wL) wR[i] = white;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          var pinkVal = Math.max(-0.98, Math.min(0.98, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14));
          pL[i] = pinkVal;
          if (pR !== pL) pR[i] = pinkVal;
          b6 = white * 0.115926;
        }

        // Kit-tailored room-air ambience around -28 dB (strictly non-musical)
        var offAmbCfg = params.getRoomAir();
        var ambSrc = offline.createBufferSource();
        ambSrc.buffer = pinkBuf;
        ambSrc.loop = true;
        var hp = offline.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = offAmbCfg.hp;
        var lp = offline.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(offAmbCfg.lp * 0.62, 0);
        lp.frequency.linearRampToValueAtTime(offAmbCfg.lp, 3.2);
        lp.frequency.linearRampToValueAtTime(offAmbCfg.lp * 1.18, durationSec * 0.55);
        lp.frequency.linearRampToValueAtTime(offAmbCfg.lp, durationSec * 0.8);
        var ambGain = offline.createGain();
        // Ambience bernapas: masuk pelan 1,4 dtk, menguat 16% di tengah,
        // lalu menutup 1,1 dtk terakhir — tidak lagi datar sepanjang video.
        var ambBase = offAmbCfg.gain;
        var ambMid = durationSec * 0.52;
        ambGain.gain.setValueAtTime(0.0001, 0);
        ambGain.gain.linearRampToValueAtTime(ambBase * 0.55, 0.55);
        ambGain.gain.linearRampToValueAtTime(ambBase, 1.4);
        ambGain.gain.linearRampToValueAtTime(ambBase * 1.16, ambMid);
        ambGain.gain.linearRampToValueAtTime(ambBase, Math.min(durationSec - 1.1, ambMid + 3.4));
        ambGain.gain.setValueAtTime(ambBase, Math.max(0.5, durationSec - 1.1));
        ambGain.gain.linearRampToValueAtTime(0.0001, durationSec);
        ambSrc.connect(hp);
        hp.connect(lp);
        lp.connect(ambGain);
        ambGain.connect(offKitGain);
        ambSrc.start(0);
        ambSrc.stop(durationSec);

        // Schedule complete dynamic Sound Motion Kit foley suite (identical to MediaStreamDestination live mix)
        var offlineCues = buildDynamicSfxTimeline();
        for (var c = 0; c < offlineCues.length; c++) {
          var cueSec = offlineCues[c].ms / 1000;
          if (cueSec >= durationSec - 0.05) continue;
          scheduleFoleyOnContext(offline, offKitGain, whiteBuf, pinkBuf, offlineCues[c].sfx, cueSec, null, offlineCues[c]);
        }
      }

      // Suara narasi utuh dari t = 0. Tidak dipotong lagi: durasi video
      // dihitung dari durasi VO + 0,6 dtk ekor (lihat vo-sync.js).
      if (voBuffer && voiceOverVolume > 0.001) {
        var voSrc = offline.createBufferSource();
        voSrc.buffer = voBuffer;
        var voGain = offline.createGain();
        voGain.gain.setValueAtTime(voiceOverVolume, 0);
        voSrc.connect(voGain);
        voGain.connect(masterInput);
        voSrc.start(0);
      }

      // Klip voice note per slide. Fade 40 ms (anti-pop) di kedua ujung;
      // mimeType rekaman (webm/mp4) sudah didekode jadi AudioBuffer sebelum ini.
      // Sound Kit sudah turun lewat getEffectiveSoundKitGain() saat VO aktif.
      if (voSlideClips.length && voiceOverVolume > 0.001) {
        var clipFade = 0.04;
        for (var vc = 0; vc < voSlideClips.length; vc++) {
          var clip = voSlideClips[vc];
          if (!clip || !clip.buffer || !(clip.buffer.duration > 0)) continue;
          var clipStart = Math.max(0, (Number(clip.startMs) || 0) / 1000);
          var clipDur = clip.buffer.duration;
          if (clipStart >= durationSec) continue;
          if (clipStart + clipDur > durationSec) clipDur = Math.max(0.05, durationSec - clipStart);
          var clipSrc = offline.createBufferSource();
          clipSrc.buffer = clip.buffer;
          var clipGain = offline.createGain();
          var fadeInEnd = clipStart + Math.min(clipFade, clipDur / 2);
          var fadeOutStart = Math.max(fadeInEnd, clipStart + clipDur - clipFade);
          clipGain.gain.setValueAtTime(0, clipStart);
          clipGain.gain.linearRampToValueAtTime(voiceOverVolume, fadeInEnd);
          clipGain.gain.setValueAtTime(voiceOverVolume, fadeOutStart);
          clipGain.gain.linearRampToValueAtTime(0, clipStart + clipDur);
          clipSrc.connect(clipGain);
          clipGain.connect(masterInput);
          clipSrc.start(clipStart, 0, clipDur);
        }
      }

      var resolved = false;
      function finalize(buf) {
        if (!buf) {
          resolve(null);
          return;
        }
        resolve(normalizeBufferPeak(buf, params.masterProfile === 'dynamic' && !hasVoice ? SOFT_PEAK_DB : -1));
      }
      offline.oncomplete = function (ev) {
        if (resolved) return;
        resolved = true;
        finalize(ev && ev.renderedBuffer ? ev.renderedBuffer : null);
      };
      var p = offline.startRendering();
      if (p && typeof p.then === 'function') {
        p.then(function (buf) {
          if (resolved) return;
          resolved = true;
          finalize(buf);
        }, function () {
          if (resolved) return;
          resolved = true;
          resolve(null);
        });
      }
    } catch (_) {
      resolve(null);
    }
  });
}
