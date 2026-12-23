// Foley prosedural non-musik: menjadwalkan cue Web Audio murni di atas
// AudioContext/OfflineAudioContext yang diberikan. Dipakai ekspor & SoundEngine.
import {isWhooshSfx} from './cue-rules.js';
import {scheduleExtraFoley} from './extra-foley.js';
import {schedulePictureFoley} from '../pictures/foley.js';
import {getIconProfile} from './icon-profiles.js';

export function scheduleFoleyOnContext(targetCtx, destNode, whiteNoiseBuf, pinkNoiseBuf, type, startTime, trackList, opts) {
  if (!targetCtx || !destNode || !whiteNoiseBuf) return;
  var t = Math.max(0, startTime);
  var volMul = opts && typeof opts.volMul === 'number' ? opts.volMul : 1.0;
  var durMul = opts && typeof opts.durMul === 'number' ? opts.durMul : 1.0;
  var pitchMul = opts && typeof opts.pitchMul === 'number' ? opts.pitchMul : 1.0;
  var panVal = opts && typeof opts.pan === 'number' ? Math.max(-0.45, Math.min(0.45, opts.pan)) : 0;

  var voiceDest = destNode;
  if (Math.abs(panVal) > 0.01 && typeof targetCtx.createStereoPanner === 'function') {
    try {
      var panner = targetCtx.createStereoPanner();
      panner.pan.setValueAtTime(panVal, t);
      panner.connect(destNode);
      voiceDest = panner;
    } catch (_) {
      voiceDest = destNode;
    }
  }

  // Gambar naskah: ujung tajamnya dibulatkan supaya terdengar halus.
  if (opts && opts.soft && typeof targetCtx.createBiquadFilter === 'function') {
    try {
      var softLp = targetCtx.createBiquadFilter();
      softLp.type = 'lowpass';
      softLp.frequency.setValueAtTime(5200, t);
      softLp.Q.setValueAtTime(0.5, t);
      softLp.connect(voiceDest);
      voiceDest = softLp;
    } catch (_) {}
  }

  // Semua suara whoosh/swish/riser/swell dihaluskan: low-pass 3,5 kHz,
  // gain 6 dB di bawah cue utama, dan fade-in minimal 40 ms.
  if (isWhooshSfx(type) && typeof targetCtx.createBiquadFilter === 'function' && typeof targetCtx.createGain === 'function') {
    try {
      var whooshLp = targetCtx.createBiquadFilter();
      whooshLp.type = 'lowpass';
      whooshLp.frequency.setValueAtTime(3500, t);
      whooshLp.Q.setValueAtTime(0.7, t);
      var whooshGain = targetCtx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, t);
      whooshGain.gain.linearRampToValueAtTime(0.501187, t + 0.04);
      whooshLp.connect(whooshGain);
      whooshGain.connect(voiceDest);
      voiceDest = whooshLp;
    } catch (_) {}
  }

  function clampFreq(hz) {
    return Math.max(36, Math.min(12000, hz * pitchMul));
  }

  // Keempat karakter klik dasar (A-D) dipakai sebagai kosakata bersama.
  // Tujuannya supaya cue berjajar tidak terdengar persis sama berulang.
  function clickVoice(variant, base) {
    var b = base || 0;
    if (variant === 1) {
      burst(b, 0.014, 'bandpass', 1850, 1150, 2.4, 0.40, false);
      percussiveBody(b, 0.02, 380, 170, 0.16);
    } else if (variant === 2) {
      burst(b, 0.01, 'highpass', 2900, 2100, 1.3, 0.46, false);
      burst(b + 0.016, 0.009, 'bandpass', 2200, 1500, 2.6, 0.30, false);
    } else if (variant === 3) {
      burst(b, 0.016, 'bandpass', 2750, 1750, 1.5, 0.42, false);
      percussiveBody(b + 0.004, 0.024, 240, 118, 0.2);
    } else {
      burst(b, 0.012, 'bandpass', 2350, 1420, 1.7, 0.44, false);
      percussiveBody(b, 0.014, 330, 148, 0.17);
    }
  }

  function tapVoice(variant, base) {
    var b = base || 0;
    if (variant === 1) {
      percussiveBody(b, 0.036, 215, 104, 0.27);
      burst(b, 0.03, 'lowpass', 740, 280, 1.15, 0.34, true);
    } else if (variant === 2) {
      burst(b, 0.018, 'bandpass', 1650, 900, 2.1, 0.38, false);
      percussiveBody(b, 0.03, 255, 108, 0.24);
    } else if (variant === 3) {
      percussiveBody(b, 0.026, 175, 82, 0.3);
      burst(b + 0.014, 0.02, 'lowpass', 560, 210, 1.1, 0.3, true);
    } else {
      percussiveBody(b, 0.028, 195, 92, 0.26);
      burst(b, 0.024, 'lowpass', 680, 250, 1.1, 0.36, true);
    }
  }

  function tickVoice(variant, base) {
    var b = base || 0;
    if (variant === 1) {
      burst(b, 0.011, 'bandpass', 3050, 1900, 2.5, 0.42, false);
    } else if (variant === 2) {
      burst(b, 0.013, 'bandpass', 2400, 1450, 1.9, 0.4, false);
      percussiveBody(b + 0.002, 0.016, 360, 165, 0.16);
    } else if (variant === 3) {
      burst(b, 0.009, 'highpass', 3300, 2400, 1.2, 0.44, false);
    } else {
      burst(b, 0.012, 'bandpass', 2700, 1600, 2.1, 0.42, false);
      percussiveBody(b, 0.015, 420, 190, 0.15);
    }
  }

  // Varian per cue diturunkan dari waktu cue lewat hash 32-bit (Math.imul),
  // jadi deterministik: ekspor selalu identik, tapi tidak berpola berulang.
  var cueMs = Math.round((typeof startTime === 'number' ? startTime : 0) * 1000);
  var cueVariant = (Math.imul(cueMs ^ (cueMs >>> 3), 2654435761) >>> 0) % 4;

  function burst(at, dur, fType, fStart, fEnd, qVal, peak, usePink, riseRamp) {
    var d = Math.max(0.008, dur * durMul);
    var p = Math.max(0.002, Math.min(0.88, peak * volMul));
    var src = targetCtx.createBufferSource();
    src.buffer = usePink && pinkNoiseBuf ? pinkNoiseBuf : whiteNoiseBuf;
    src.loop = true;

    var flt = targetCtx.createBiquadFilter();
    flt.type = fType;
    flt.Q.value = qVal || 1.2;
    var sHz = clampFreq(fStart);
    var eHz = fEnd ? clampFreq(fEnd) : sHz;
    flt.frequency.setValueAtTime(sHz, at);
    if (eHz !== sHz) {
      flt.frequency.exponentialRampToValueAtTime(eHz, at + d);
    }

    var g = targetCtx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    if (riseRamp) {
      g.gain.exponentialRampToValueAtTime(p, at + Math.max(0.02, d * 0.8));
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    } else {
      // Crisp short attack (2-8ms) & fast clean release so foley is clear (-12..-18 dBFS) without hiss
      g.gain.linearRampToValueAtTime(p, at + Math.min(0.008, d * 0.22));
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    }

    src.connect(flt);
    flt.connect(g);
    g.connect(voiceDest);
    src.start(at, (at * 0.37) % 1.2, d + 0.02);
    if (trackList) trackList.push(src);
  }

  // Strictly ultra-short non-musical percussive transient (<= 95ms pitch-drop thud/tap/pop, zero melodic notes)
  function percussiveBody(at, dur, fStart, fEnd, peak) {
    if (typeof targetCtx.createOscillator !== 'function') return;
    var d = Math.max(0.014, Math.min(0.105, dur * durMul));
    var p = Math.max(0.002, Math.min(0.68, peak * volMul));
    var osc = targetCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(clampFreq(fStart), at);
    osc.frequency.exponentialRampToValueAtTime(clampFreq(fEnd), at + d);

    var g = targetCtx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(p, at + Math.min(0.004, d * 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);

    osc.connect(g);
    g.connect(voiceDest);
    osc.start(at);
    osc.stop(at + d + 0.012);
    if (trackList) trackList.push(osc);
  }

  // Calibrated main foley accents around -12 to -18 dBFS (distinct tactile character per kit, zero musical melody)
  // --- 1. SNAPPY / URGENT ---
  if (type === 'mech_click') {
    burst(t, 0.014, 'bandpass', 3600, 1950, 1.8, 0.62, false);
    percussiveBody(t, 0.018, 420, 165, 0.24);
  } else if (type === 'short_whoosh') {
    burst(t, 0.14, 'bandpass', 520, 2450, 1.0, 0.56, true);
    burst(t + 0.018, 0.045, 'highpass', 2400, 1400, 1.1, 0.28, false);
  } else if (type === 'fast_tick') {
    burst(t, 0.012, 'bandpass', 3300, 1800, 2.2, 0.56, false);
    percussiveBody(t, 0.014, 520, 220, 0.18);
  } else if (type === 'double_shutter') {
    burst(t, 0.016, 'bandpass', 3400, 1600, 1.6, 0.64, false);
    percussiveBody(t, 0.02, 260, 105, 0.26);
    burst(t + 0.052, 0.018, 'bandpass', 2700, 1250, 1.8, 0.58, false);
    percussiveBody(t + 0.052, 0.022, 210, 90, 0.24);

  // --- 2. CALM / COZY ---
  } else if (type === 'wood_tap') {
    percussiveBody(t, 0.042, 245, 98, 0.36);
    burst(t, 0.032, 'lowpass', 820, 260, 1.2, 0.44, true);
  } else if (type === 'low_pop') {
    percussiveBody(t, 0.052, 150, 310, 0.31);
    burst(t, 0.036, 'bandpass', 560, 300, 1.5, 0.34, true);
  } else if (type === 'paper_brush') {
    burst(t, 0.145, 'bandpass', 780, 1580, 0.95, 0.48, true);
    burst(t + 0.016, 0.064, 'bandpass', 1780, 1080, 1.2, 0.22, false);
  } else if (type === 'soft_tap') {
    percussiveBody(t, 0.032, 185, 88, 0.28);
    burst(t, 0.028, 'lowpass', 620, 220, 1.1, 0.36, true);

  // --- 3. TACTILE / PLANNER ---
  } else if (type === 'toggle_switch') {
    burst(t, 0.012, 'bandpass', 2600, 1450, 1.8, 0.48, false);
    burst(t + 0.024, 0.017, 'bandpass', 1750, 820, 1.5, 0.56, false);
    percussiveBody(t + 0.022, 0.026, 230, 95, 0.28);
  } else if (type === 'pencil_tick') {
    burst(t, 0.022, 'bandpass', 2650, 1580, 1.8, 0.44, false);
    burst(t + 0.008, 0.042, 'bandpass', 1240, 2050, 1.3, 0.42, true);
  } else if (type === 'stamp_thud') {
    percussiveBody(t, 0.082, 134, 46, 0.52);
    burst(t, 0.072, 'lowpass', 390, 125, 1.1, 0.56, true);
    burst(t, 0.018, 'bandpass', 1520, 740, 1.4, 0.34, false);

  // --- 4. PLAYFUL / FUN ---
  } else if (type === 'light_pop') {
    percussiveBody(t, 0.044, 240, 590, 0.34);
    burst(t, 0.03, 'bandpass', 1320, 740, 1.6, 0.34, true);
  } else if (type === 'short_bounce') {
    percussiveBody(t, 0.038, 195, 370, 0.32);
    burst(t, 0.026, 'bandpass', 920, 500, 1.5, 0.28, true);
    percussiveBody(t + 0.058, 0.026, 250, 420, 0.22);
    burst(t + 0.058, 0.02, 'bandpass', 1180, 640, 1.5, 0.2, true);
  } else if (type === 'plastic_click') {
    burst(t, 0.013, 'bandpass', 3150, 1750, 1.8, 0.52, false);
    percussiveBody(t + 0.002, 0.019, 460, 210, 0.24);
  } else if (type === 'card_swish') {
    burst(t, 0.125, 'bandpass', 1120, 2780, 1.1, 0.54, true);
    burst(t + 0.018, 0.026, 'highpass', 2550, 1520, 1.2, 0.28, false);

  // --- 5. CLEAN / MINIMAL ---
  } else if (type === 'short_swish') {
    burst(t, 0.115, 'bandpass', 640, 1720, 1.0, 0.46, true);
  } else if (type === 'soft_click') {
    // Empat karakter klik berotasi per cue supaya tidak monoton.
    clickVoice(cueVariant, t);
  } else if (type === 'gentle_tap') {
    tapVoice(cueVariant, t);
  } else if (type === 'counter_tick') {
    tickVoice(cueVariant, t);
  } else if (type === 'clean_lock') {
    burst(t, 0.012, 'bandpass', 2380, 1380, 1.7, 0.42, false);
    percussiveBody(t, 0.016, 280, 130, 0.18);
    burst(t + 0.048, 0.014, 'bandpass', 1880, 1080, 1.7, 0.38, false);

  // --- 6. DRAMATIC / IMPACT ---
  } else if (type === 'heavy_stamp') {
    percussiveBody(t, 0.095, 112, 36, 0.62);
    burst(t, 0.092, 'lowpass', 290, 88, 1.05, 0.68, true);
    burst(t, 0.022, 'bandpass', 1750, 820, 1.4, 0.38, false);
  } else if (type === 'deep_whoosh') {
    burst(t, 0.215, 'bandpass', 220, 1260, 0.95, 0.62, true);
    burst(t + 0.008, 0.175, 'lowpass', 340, 140, 1.0, 0.46, true);
  } else if (type === 'noise_riser') {
    burst(t, 0.215, 'bandpass', 390, 2250, 1.15, 0.52, true, true);
  } else if (type === 'final_thud') {
    percussiveBody(t, 0.095, 102, 34, 0.6);
    burst(t, 0.088, 'lowpass', 300, 92, 1.0, 0.64, true);
    burst(t + 0.004, 0.02, 'bandpass', 2200, 1040, 1.5, 0.4, false);

  // --- 7. REDESIGNED 3-LAYER ICON FOLEY (0.8-2.5s Recognizable Physical Object Textures: Main + Material Texture + Room Tone) ---
  // Strictly non-musical, non-melodic, routed identically to Live AudioContext (speakers + MediaStreamDestination) & OfflineAudioContext
  } else if (String(type || '').indexOf('icon_') === 0) {
    var dScale = Math.max(0.45, Math.min(1.25, durMul));
    var iconKitId = (opts && opts.kit) || (typeof getActiveSoundKitConfig === 'function' ? getActiveSoundKitConfig().id : '');
    var iconProfile = getIconProfile(iconKitId);

    // Karakter kit + batas durasi 0,6 dtk: filter/gain per kit dan
    // fade-out halus di ujung (bukan pemotongan mendadak).
    if (typeof targetCtx.createGain === 'function') {
      var iconMasterOut = voiceDest;
      var iconMasterGain = targetCtx.createGain();
      var iconFadeStart = t + Math.max(0.03, iconProfile.maxDur - iconProfile.fadeOut);
      iconMasterGain.gain.setValueAtTime(iconProfile.gain, t);
      iconMasterGain.gain.setValueAtTime(iconProfile.gain, iconFadeStart);
      iconMasterGain.gain.exponentialRampToValueAtTime(0.0001, t + iconProfile.maxDur);
      iconMasterGain.connect(iconMasterOut);
      var iconStageIn = iconMasterGain;
      if (iconProfile.lowpass && typeof targetCtx.createBiquadFilter === 'function') {
        var iconLp = targetCtx.createBiquadFilter();
        iconLp.type = 'lowpass';
        iconLp.frequency.setValueAtTime(iconProfile.lowpass, t);
        iconLp.Q.setValueAtTime(0.7, t);
        iconLp.connect(iconStageIn);
        iconStageIn = iconLp;
      }
      if (iconProfile.highpass && typeof targetCtx.createBiquadFilter === 'function') {
        var iconHp = targetCtx.createBiquadFilter();
        iconHp.type = 'highpass';
        iconHp.frequency.setValueAtTime(iconProfile.highpass, t);
        iconHp.Q.setValueAtTime(0.7, t);
        iconHp.connect(iconStageIn);
        iconStageIn = iconHp;
      }
      voiceDest = iconStageIn;
    }

    // Helper A: Subtle room-tone ambience layer so every icon object lives naturally in a quiet physical space
    var iconRoomBed = function (totalDur, hpHz, lpHz, level) {
      var bedDur = Math.max(0.85, Math.min(2.45, totalDur * dScale));
      var bedPeak = Math.max(0.004, Math.min(0.055, (level || 0.036) * volMul));
      var src = targetCtx.createBufferSource();
      src.buffer = pinkNoiseBuf || whiteNoiseBuf;
      src.loop = true;
      var hp = targetCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(hpHz || 95, t);
      var lp = targetCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpHz || 780, t);
      var g = targetCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(bedPeak, t + Math.min(0.14, bedDur * 0.14));
      g.gain.setValueAtTime(bedPeak, t + Math.max(0.2, bedDur - 0.26));
      g.gain.exponentialRampToValueAtTime(0.0001, t + bedDur);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(voiceDest);
      src.start(t, (t * 0.19) % 1.1, bedDur + 0.03);
      if (trackList) trackList.push(src);
    };

    // Helper B: Shaped multi-point filtered noise gesture for continuous friction, squeaks, page flips, cloth swishes, pencil strokes, cardboard flaps
    var iconTextureSweep = function (offset, dur, fType, fStart, fMid, fEnd, qVal, peak, usePink, attackFrac, holdFrac) {
      var at = t + offset * dScale;
      var d = Math.max(0.035, dur * dScale);
      var p = Math.max(0.002, Math.min(0.46, peak * volMul));
      var src = targetCtx.createBufferSource();
      src.buffer = usePink && pinkNoiseBuf ? pinkNoiseBuf : whiteNoiseBuf;
      src.loop = true;

      var flt = targetCtx.createBiquadFilter();
      flt.type = fType || 'bandpass';
      flt.Q.setValueAtTime(qVal || 1.6, at);
      var sHz = clampFreq(fStart);
      var mHz = clampFreq(fMid || fStart);
      var eHz = clampFreq(fEnd || mHz);
      flt.frequency.setValueAtTime(sHz, at);
      flt.frequency.exponentialRampToValueAtTime(mHz, at + d * 0.45);
      flt.frequency.exponentialRampToValueAtTime(eHz, at + d);

      var atk = Math.max(0.006, d * (typeof attackFrac === 'number' ? attackFrac : 0.18));
      var holdEnd = Math.min(d - 0.012, atk + d * (typeof holdFrac === 'number' ? holdFrac : 0.32));
      var g = targetCtx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(p, at + atk);
      if (holdEnd > atk + 0.005) {
        g.gain.linearRampToValueAtTime(p * 0.82, at + holdEnd);
      }
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);

      src.connect(flt);
      flt.connect(g);
      g.connect(voiceDest);
      src.start(at, (at * 0.53) % 1.3, d + 0.03);
      if (trackList) trackList.push(src);
    };

    // Helper C: Inharmonic physical object resonance (glass, ceramic, metallic coins/keys) driven purely by high-Q resonant filtered noise (zero musical chords/melodies)
    var iconModalRing = function (offset, dur, freqs, qVals, peaks) {
      var at = t + offset * dScale;
      var d = Math.max(0.08, dur * dScale);
      for (var m = 0; m < freqs.length; m++) {
        var p = Math.max(0.002, Math.min(0.36, (peaks[m] || 0.16) * volMul));
        var src = targetCtx.createBufferSource();
        src.buffer = whiteNoiseBuf;
        src.loop = true;

        var bp = targetCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(qVals[m] || 22, at);
        var f0 = clampFreq(freqs[m]);
        bp.frequency.setValueAtTime(f0, at);
        bp.frequency.exponentialRampToValueAtTime(Math.max(80, f0 * 0.985), at + d);

        var g = targetCtx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(p, at + 0.006);
        g.gain.exponentialRampToValueAtTime(p * 0.34, at + d * 0.32);
        g.gain.exponentialRampToValueAtTime(0.0001, at + d);

        src.connect(bp);
        bp.connect(g);
        g.connect(voiceDest);
        src.start(at, (at * 0.71 + m * 0.23) % 1.2, d + 0.03);
        if (trackList) trackList.push(src);
      }
    };

    // Helper D: Hollow physical cavity resonance (bottle chamber, cardboard box, basket body, table settle, book cover air thump)
    var iconHollowBody = function (offset, dur, fStart, fEnd, peak) {
      var at = t + offset * dScale;
      var d = Math.max(0.06, Math.min(0.38, dur * dScale));
      var p = Math.max(0.002, Math.min(0.34, peak * volMul));
      // Low-mid resonant cavity noise
      iconTextureSweep(offset, dur, 'bandpass', fStart * 1.4, fStart * 1.05, fEnd * 0.9, 3.2, peak * 0.85, true, 0.08, 0.2);
      if (typeof targetCtx.createOscillator === 'function') {
        var osc = targetCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(clampFreq(fStart), at);
        osc.frequency.exponentialRampToValueAtTime(clampFreq(fEnd), at + d);
        var g = targetCtx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(p * 0.65, at + Math.min(0.014, d * 0.14));
        g.gain.exponentialRampToValueAtTime(0.0001, at + d);
        osc.connect(g);
        g.connect(voiceDest);
        osc.start(at);
        osc.stop(at + d + 0.02);
        if (trackList) trackList.push(osc);
      }
    };

    if (type === 'icon_bottle') {
      // 1. BOTOL (1.60s): twist cap friction + squeak plastik saat diremas + crinkle plastik + klik tutup & resonansi plastik berongga
      iconRoomBed(1.60, 100, 740, 0.036);
      // Cap unscrew ribbed twist
      iconTextureSweep(0.00, 0.28, 'bandpass', 1850, 3150, 1600, 3.8, 0.24, false, 0.14, 0.34);
      // Bottle plastic squeeze squeak (narrow rubbing resonance glide) + hollow chamber flex
      iconTextureSweep(0.30, 0.56, 'bandpass', 920, 1740, 780, 9.5, 0.28, false, 0.18, 0.42);
      iconHollowBody(0.34, 0.32, 310, 210, 0.20);
      // Material texture: plastic wall crinkle buckling micro-pops
      iconTextureSweep(0.38, 0.08, 'bandpass', 3600, 2400, 1900, 3.2, 0.17, false, 0.1, 0.2);
      iconTextureSweep(0.52, 0.09, 'bandpass', 4200, 2900, 2100, 3.6, 0.16, false, 0.1, 0.2);
      iconTextureSweep(0.70, 0.11, 'bandpass', 3200, 2100, 1500, 3.0, 0.18, false, 0.12, 0.25);
      iconTextureSweep(0.88, 0.14, 'bandpass', 2700, 3400, 1800, 4.2, 0.15, false, 0.15, 0.28);
      // Cap click & hollow plastic resonance settle
      iconTextureSweep(1.12, 0.10, 'bandpass', 2800, 1850, 1200, 2.8, 0.25, false, 0.08, 0.15);
      iconHollowBody(1.14, 0.34, 295, 165, 0.24);
      iconModalRing(1.15, 0.38, [680, 1490], [14, 16], [0.14, 0.10]);

    } else if (type === 'icon_book') {
      // 2. BUKU (1.80s): page flip berlapis + gesekan serat kertas + halaman menutup dengan hembusan udara lembut
      iconRoomBed(1.80, 85, 680, 0.038);
      // Layered page flip 1 & 2 (airy rising & falling paper arcs)
      iconTextureSweep(0.00, 0.42, 'bandpass', 620, 1780, 980, 1.3, 0.27, true, 0.22, 0.34);
      iconTextureSweep(0.36, 0.54, 'bandpass', 520, 2150, 1080, 1.4, 0.31, true, 0.20, 0.36);
      iconTextureSweep(0.84, 0.42, 'bandpass', 1480, 1120, 680, 1.5, 0.24, true, 0.18, 0.30);
      // Material texture: fine paper fiber friction grain across flips
      iconTextureSweep(0.10, 0.30, 'bandpass', 2400, 1850, 1400, 2.0, 0.14, false, 0.2, 0.35);
      iconTextureSweep(0.50, 0.36, 'bandpass', 2600, 2050, 1500, 2.2, 0.15, false, 0.2, 0.35);
      iconTextureSweep(0.96, 0.28, 'bandpass', 2100, 1600, 1200, 2.0, 0.12, false, 0.2, 0.30);
      // Book cover softly closing (air puff + damped paper-stack thump)
      iconTextureSweep(1.30, 0.38, 'lowpass', 720, 420, 180, 1.2, 0.28, true, 0.14, 0.24);
      iconHollowBody(1.34, 0.36, 175, 76, 0.24);

    } else if (type === 'icon_glass') {
      // 3. GELAS (1.70s): sentuhan kaca + resonansi kaca kristalin halus + gelas diletakkan di meja
      iconRoomBed(1.70, 110, 820, 0.034);
      // Delicate glass touch & crystalline inharmonic resonance tail (non-melodic physical modes)
      iconTextureSweep(0.00, 0.12, 'bandpass', 3200, 4800, 3600, 4.5, 0.20, false, 0.1, 0.2);
      iconModalRing(0.02, 1.02, [2480, 5730, 8420], [32, 36, 30], [0.26, 0.18, 0.11]);
      // Material texture: subtle glass surface glint/finger brush
      iconTextureSweep(0.18, 0.52, 'bandpass', 5400, 6600, 4900, 7.5, 0.10, false, 0.24, 0.36);
      // Glass gently set down on table (lower ceramic/glass rim resonance + warm wooden table cavity)
      iconModalRing(1.12, 0.52, [1620, 3740, 6180], [24, 28, 24], [0.22, 0.15, 0.09]);
      iconHollowBody(1.13, 0.34, 215, 92, 0.22);
      iconTextureSweep(1.16, 0.26, 'bandpass', 2200, 1450, 920, 2.4, 0.13, true, 0.12, 0.25);

    } else if (type === 'icon_basket') {
      // 4. KERANJANG (1.75s): plastik keranjang bergerak + item masuk + gesekan jaring plastik + klik keranjang
      iconRoomBed(1.75, 95, 760, 0.036);
      // Plastic basket lift & sway rub
      iconTextureSweep(0.00, 0.44, 'bandpass', 580, 1480, 860, 2.0, 0.26, true, 0.20, 0.35);
      iconTextureSweep(0.12, 0.24, 'bandpass', 2400, 3100, 1900, 3.2, 0.16, false, 0.15, 0.30);
      // Item dropped/placed inside basket (package rustle + hollow plastic wall settle)
      iconTextureSweep(0.50, 0.42, 'bandpass', 920, 2150, 1280, 1.5, 0.28, true, 0.16, 0.34);
      iconHollowBody(0.62, 0.30, 285, 130, 0.24);
      iconTextureSweep(0.66, 0.22, 'bandpass', 2900, 2200, 1600, 2.6, 0.16, false, 0.12, 0.25);
      // Basket handle/rim settle & plastic click
      iconTextureSweep(1.20, 0.28, 'bandpass', 1800, 2650, 1400, 3.0, 0.23, false, 0.12, 0.25);
      iconHollowBody(1.24, 0.34, 260, 122, 0.21);
      iconModalRing(1.25, 0.36, [820, 1790], [12, 14], [0.13, 0.09]);

    } else if (type === 'icon_key') {
      // 5. KUNCI (1.55s): gemerincing logam berurutan + gesekan kunci masuk lubang kunci + bunyi kait logam
      iconRoomBed(1.55, 110, 840, 0.034);
      // Keychain metallic cascade (staggered inharmonic metal clinks with natural shimmer)
      iconModalRing(0.00, 0.42, [4320, 6940, 9120], [26, 30, 24], [0.22, 0.16, 0.10]);
      iconModalRing(0.16, 0.40, [4860, 7420, 9680], [28, 30, 24], [0.24, 0.17, 0.10]);
      iconModalRing(0.34, 0.44, [3980, 6510, 8840], [24, 28, 22], [0.21, 0.15, 0.09]);
      // Material texture: fine metallic brass chain rub
      iconTextureSweep(0.08, 0.62, 'bandpass', 5600, 7800, 5200, 4.5, 0.12, false, 0.18, 0.40);
      // Key sliding & turning in lock cylinder + tumbler settle
      iconTextureSweep(0.78, 0.38, 'bandpass', 2650, 4350, 2900, 3.4, 0.24, false, 0.16, 0.38);
      iconModalRing(1.08, 0.42, [3450, 5820], [20, 24], [0.20, 0.14]);
      iconHollowBody(1.10, 0.26, 240, 118, 0.18);

    } else if (type === 'icon_clock') {
      // 6. JAM (1.95s): tick-tock mekanis berurutan (5 langkah) + mekanisme roda gigi halus + room tone
      iconRoomBed(1.95, 90, 700, 0.036);
      // Continuous quiet mechanical balance-wheel mechanism texture
      iconTextureSweep(0.04, 1.82, 'bandpass', 2900, 3350, 2750, 5.5, 0.085, false, 0.14, 0.68);
      // 5 alternating escapement tick-tock cycles with wooden/brass clock-case resonance
      var tickTimes = [0.00, 0.36, 0.72, 1.08, 1.44];
      for (var tk = 0; tk < tickTimes.length; tk++) {
        var isTick = tk % 2 === 0;
        var tkOff = tickTimes[tk];
        iconTextureSweep(tkOff, 0.065, 'bandpass', isTick ? 3450 : 2550, isTick ? 2650 : 1950, 1450, 4.2, isTick ? 0.24 : 0.21, false, 0.08, 0.15);
        iconModalRing(tkOff + 0.004, 0.14, isTick ? [2980, 5140] : [2240, 4120], [18, 22], [0.15, 0.09]);
        iconHollowBody(tkOff + 0.006, 0.12, isTick ? 420 : 340, 165, 0.13);
        // Small gear-tooth catch between ticks
        iconTextureSweep(tkOff + 0.18, 0.055, 'bandpass', 4400, 3700, 2900, 4.8, 0.09, false, 0.12, 0.20);
      }

    } else if (type === 'icon_coin') {
      // 7. KOIN/UANG (1.80s): koin bertumpuk + logam bergetar melambat + klik dompet kulit/logam
      iconRoomBed(1.80, 100, 780, 0.035);
      // Stacked coins clinking
      iconModalRing(0.00, 0.42, [5350, 8720, 10800], [30, 32, 26], [0.23, 0.17, 0.09]);
      iconModalRing(0.17, 0.44, [5920, 9180, 11100], [32, 34, 28], [0.25, 0.18, 0.10]);
      iconModalRing(0.36, 0.48, [4980, 8140, 10200], [28, 30, 24], [0.22, 0.16, 0.09]);
      // Vibrating/spinning coin metallic settle wobble (decelerating pulses)
      var wobTimes = [0.56, 0.68, 0.82, 0.98];
      for (var wb = 0; wb < wobTimes.length; wb++) {
        var wbGain = 0.18 - wb * 0.032;
        iconModalRing(wobTimes[wb], 0.24, [5600 + wb * 180, 8950 - wb * 240], [26, 28], [wbGain, wbGain * 0.68]);
      }
      iconTextureSweep(0.10, 0.95, 'bandpass', 6400, 8200, 5800, 5.2, 0.09, false, 0.15, 0.50);
      // Soft leather wallet fold + metallic clasp click
      iconTextureSweep(1.22, 0.34, 'bandpass', 540, 1180, 620, 1.4, 0.22, true, 0.22, 0.32);
      iconTextureSweep(1.44, 0.12, 'bandpass', 2700, 3800, 1900, 3.2, 0.23, false, 0.08, 0.18);
      iconHollowBody(1.46, 0.24, 230, 105, 0.18);

    } else if (type === 'icon_paper') {
      // 8. KERTAS/CHECKLIST (1.90s): kertas digesek + pensil menggores 2 tarikan + kertas dilipat rapi
      iconRoomBed(1.90, 90, 720, 0.036);
      // Paper sheet sliding on desk
      iconTextureSweep(0.00, 0.46, 'bandpass', 740, 1680, 1020, 1.3, 0.27, true, 0.20, 0.38);
      // Pencil graphite scratching two checklist strokes
      iconTextureSweep(0.50, 0.28, 'bandpass', 1950, 3250, 2350, 2.8, 0.26, false, 0.14, 0.42);
      iconTextureSweep(0.54, 0.24, 'bandpass', 1100, 1650, 1200, 1.8, 0.18, true, 0.15, 0.40);
      iconTextureSweep(0.84, 0.34, 'bandpass', 1750, 2950, 2100, 2.6, 0.28, false, 0.14, 0.45);
      iconTextureSweep(0.88, 0.30, 'bandpass', 1050, 1520, 1120, 1.8, 0.19, true, 0.16, 0.40);
      // Crisp paper fold & crease press
      iconTextureSweep(1.26, 0.56, 'bandpass', 860, 2180, 1040, 1.4, 0.28, true, 0.22, 0.36);
      iconTextureSweep(1.38, 0.34, 'bandpass', 2400, 1750, 1250, 2.2, 0.15, false, 0.18, 0.30);

    } else if (type === 'icon_cloth') {
      // 9. PAKAIAN (1.70s): swish kain diangkat + lipatan kain berlapis + usapan lembut kain
      iconRoomBed(1.70, 80, 640, 0.038);
      // Fabric lift & soft shake-out
      iconTextureSweep(0.00, 0.58, 'bandpass', 420, 1380, 680, 1.0, 0.30, true, 0.24, 0.34);
      // Folding cloth across itself
      iconTextureSweep(0.62, 0.58, 'bandpass', 560, 1620, 790, 1.1, 0.28, true, 0.22, 0.36);
      // Hand smooth-down brush across folded fabric
      iconTextureSweep(1.20, 0.45, 'bandpass', 380, 960, 480, 1.0, 0.24, true, 0.20, 0.34);
      // Material texture: airy cotton weave micro-rustle throughout
      iconTextureSweep(0.12, 1.42, 'bandpass', 1350, 1950, 1180, 1.6, 0.11, true, 0.20, 0.54);

    } else if (type === 'icon_plate') {
      // 10. PIRING (1.65s): geseran keramik halus + resonansi porselen hangat + piring diletakkan di meja
      iconRoomBed(1.65, 95, 760, 0.035);
      // Glazed ceramic slide & lift from stack
      iconTextureSweep(0.00, 0.46, 'bandpass', 1650, 2850, 1950, 3.2, 0.22, false, 0.20, 0.38);
      iconTextureSweep(0.06, 0.38, 'bandpass', 780, 1280, 860, 1.8, 0.18, true, 0.18, 0.36);
      // Warm dense ceramic porcelain resonance (warmer than glass)
      iconModalRing(0.40, 0.64, [2140, 4680, 7120], [22, 26, 20], [0.24, 0.16, 0.09]);
      // Plate placed gently on dining table
      iconModalRing(1.08, 0.50, [1480, 3190, 5240], [18, 22, 18], [0.22, 0.14, 0.08]);
      iconHollowBody(1.09, 0.36, 195, 86, 0.24);
      iconTextureSweep(1.12, 0.28, 'bandpass', 1800, 1250, 820, 2.2, 0.14, true, 0.14, 0.24);

    } else if (type === 'icon_switch') {
      // 11. SAKLAR (1.25s): sentuhan plastik saklar + toggle mekanis tegas + resonansi boks dinding & pegas
      iconRoomBed(1.25, 95, 720, 0.036);
      // Finger touch & plastic rocker plate tension
      iconTextureSweep(0.00, 0.22, 'bandpass', 1350, 2250, 1650, 2.6, 0.18, false, 0.22, 0.34);
      // Firm two-stage rocker snap + internal spring & hollow wall-box cavity resonance
      iconTextureSweep(0.24, 0.08, 'bandpass', 2950, 1850, 1200, 2.8, 0.27, false, 0.08, 0.16);
      iconTextureSweep(0.30, 0.12, 'bandpass', 2100, 1250, 780, 2.4, 0.30, false, 0.08, 0.20);
      iconHollowBody(0.28, 0.32, 255, 112, 0.25);
      iconModalRing(0.30, 0.42, [1640, 3380], [16, 20], [0.16, 0.10]);
      // Subtle spring & plastic housing release settle
      iconTextureSweep(0.56, 0.58, 'bandpass', 1100, 840, 520, 2.2, 0.13, true, 0.18, 0.36);

    } else if (type === 'icon_box') {
      // 12. KOTAK (1.85s): karton berongga diangkat + lipatan dua flap karton bergelombang + tepukan penutup karton
      iconRoomBed(1.85, 75, 620, 0.038);
      // Hollow corrugated box lift & settle
      iconHollowBody(0.00, 0.36, 168, 72, 0.26);
      iconTextureSweep(0.02, 0.40, 'bandpass', 360, 960, 540, 1.3, 0.25, true, 0.18, 0.34);
      // Corrugated cardboard flap 1 & flap 2 folding
      iconTextureSweep(0.46, 0.56, 'bandpass', 480, 1460, 740, 1.4, 0.28, true, 0.22, 0.38);
      iconTextureSweep(0.96, 0.48, 'bandpass', 620, 1620, 810, 1.5, 0.27, true, 0.20, 0.36);
      // Material texture: coarse paperboard crease crackle
      iconTextureSweep(0.54, 0.88, 'bandpass', 1450, 2150, 1280, 2.0, 0.14, false, 0.18, 0.46);
      // Box top press-seal hollow thump & cardboard air release
      iconHollowBody(1.44, 0.36, 152, 66, 0.26);
      iconTextureSweep(1.46, 0.34, 'lowpass', 620, 360, 170, 1.2, 0.22, true, 0.14, 0.24);
    }

  // --- LEGACY UI ALIASES (preserved for UI button clicks & compatibility) ---
  } else if (type === 'click') {
    burst(t, 0.013, 'highpass', 2600, 1750, 1.4, 0.32, false);
  } else if (type === 'ripple') {
    burst(t, 0.014, 'highpass', 2200, 1350, 1.4, 0.3, false);
    burst(t + 0.01, 0.06, 'bandpass', 540, 260, 1.8, 0.32, true);
  } else if (type === 'keystroke') {
    burst(t, 0.012, 'bandpass', 3400, 2100, 2.0, 0.38, false);
  } else if (type === 'tick') {
    burst(t, 0.011, 'bandpass', 2900, 1600, 2.2, 0.38, false);
  } else if (type === 'whoosh') {
    burst(t, 0.18, 'bandpass', 340, 1680, 1.0, 0.48, true);
  } else if (type === 'swish') {
    burst(t, 0.13, 'bandpass', 960, 2450, 1.2, 0.46, true);
  } else if (type === 'thud') {
    percussiveBody(t, 0.09, 118, 42, 0.52);
    burst(t, 0.082, 'lowpass', 320, 110, 1.1, 0.52, true);
  } else if (type === 'pop') {
    percussiveBody(t, 0.045, 220, 520, 0.3);
    burst(t, 0.034, 'bandpass', 980, 540, 1.7, 0.28, true);
  } else if (type === 'shutter') {
    burst(t, 0.017, 'bandpass', 3200, 1500, 1.6, 0.52, false);
    burst(t + 0.052, 0.019, 'bandpass', 2600, 1200, 1.7, 0.48, false);
  } else {
    var extra = {
      ctx: targetCtx,
      dest: voiceDest,
      whiteBuf: whiteNoiseBuf,
      pinkBuf: pinkNoiseBuf,
      type: type,
      at: t,
      trackList: trackList,
      volMul: volMul,
      durMul: durMul,
      pitchMul: pitchMul,
      bedSec: opts ? opts.bedSec : 0
    };
    if (!schedulePictureFoley(extra)) scheduleExtraFoley(extra);
  }
}

