import {buildAacAudioSpecificConfig, getMpeg4SampleRateIndex} from './lib/audio-config.js';
import {drawRoundedRect, traceSvgPathToCanvas} from './lib/canvas-shapes.js';
import {normalizeCaptionPlatform, getCaptionPlatformTagCount, mapThemeGroupToTagCategory} from './lib/caption.js';
import {renderMixedVideoAudioBuffer as renderMixedExportAudio} from './export/audio-mix.js';
import {exportVideoViaWebCodecs as exportVideoWebCodecs} from './export/webcodecs.js';
import {exportVideoViaMediaRecorder as exportVideoRecorder} from './export/mediarecorder.js';
import {createExportWakeLock} from './export/wakelock.js';
import {MOTION_PRESET_ORDER, getMotionPreset, kineticWordState, smoothCameraState, maskRevealProgress, glitchState, applyGlitchPost} from './motion/presets.js';
import {syncMotionPreview, pulseMotionPreview} from './motion/preview.js';
import {drawStyleBackdropFx, drawStyleIconDecor, drawStyleWordText} from './motion/styles.js';
import {SOUND_KIT_EXTRA_ORDER} from './audio/kits.js';
import {scheduleExtraFoley} from './audio/extra-foley.js';
import {audioBufferToWavBase64} from './audio/wav.js';
import {detectSceneBreaks, proportionalStarts, buildVoBoundaries, buildDuckingEnvelope, scheduleDuckEnvelope} from './audio/vo-sync.js';
import {validateVoFileMeta, isVoDurationAllowed} from './audio/vo-limits.js';
import {maskBuffer} from './audio/vo-mask.js';
import {slideTargetMs, buildPacingBoundaries, MAX_TOTAL_MS} from './audio/vo-pacing.js';
import {getIconProfile, ICON_MAX_BY_DENSITY, ICON_SCENE_PRIORITY} from './audio/icon-profiles.js';
import {SOUND_DENSITY_ORDER, SOUND_DENSITIES, DEFAULT_SOUND_DENSITY, DENSITY_KEEP_IDS, WHOOSH_ALLOWED_IDS, pickCueVoice, isWhooshSfx} from './audio/cue-rules.js';
import './styles.css';
import './pictures/pictures.css';
import {buildPictureCues} from './pictures/cues.js';
import {renderPictureFrame} from './pictures/render.js';
import {ICON_CATEGORIES, ICON_LIBRARY, ICON_BY_ID, LEGACY_ICON_MAP, CATEGORY_ICON_POOLS, THEME_ICON_BLUEPRINTS} from './data/icons.js';
import {DEFAULT_THEME_META, THEME_GROUPS, THEME_BANK, HOOK_PRESETS} from './data/themes.js';
import {activeSeasons, seasonalOrder} from './data/seasons.js';
import {VISUAL_STYLE_ORDER, VISUAL_STYLES, MOTION_MOOD_ORDER, MOTION_MOOD_DISPLAY, VIBE_STYLE_GROUPS, getMoodsForVibeStyle, detectMoodFromText, mapMoodToSoundKit, themeDurationMs} from './data/visual-styles.js';
import {SOUND_MOTION_KITS, SOUND_KIT_RULES, ICON_FOLEY_MAP, ICON_FOLEY_BY_SFX, SOUND_KIT_FEEDBACK_DISPLAY, scoreSoundKitText, detectSoundKitFromTheme, resolveIconFoley} from './audio/sound-kits.js';
import {scheduleFoleyOnContext} from './audio/foley.js';
import {toUint8ArraySafe, isValidStereoAacAsc, stripAdtsHeaderIfPresent, verifyMp4HasValidStereoAudio} from './audio/verify.js';
import {formatSecondsLabel, hashThemeSeed, buildShortThemeTag, resolveWidgetCategory, createSeededRand, slugifyThemeForFile, formatLocalDateStamp, countWords, ensureSentencePunctuation, formatSeconds, formatVoTime, isSafariBrowser, isIosSafariBrowser} from './lib/text-utils.js';
import {SHARIA_FORBIDDEN_TERMS, SHARIA_FORBIDDEN_ICON_TERMS, escapeRegexLite, findShariaForbiddenTerms, sanitizeCompliantCaptionLine} from './qc/sharia.js';
import {computeAdaptiveFontSize, breakWordToFit, buildHeadlineSegments, HEADLINE_MIN_SIZE, TEXT_SAFE_TOP, TEXT_SAFE_BOTTOM, TEXT_SAFE_LEFT, TEXT_SAFE_RIGHT, drawSceneIconCanvas, renderSceneToCanvas as renderSceneToCanvasCore, buildVideoBackdropCanvas, drawPersistentStepBarCanvas, drawVisualAnchorCanvas, easeOutCubic, easeOutBack, getVignetteCanvas, getGrainTileCanvas, getGrainPattern} from './render/canvas.js';
import {resolveIconDef, detectThemeCategory, keywordContextAllowed, keywordMatchInfo, keywordMatchesText, keywordMatchWeight, getMatchedKeywords, scoreIconForScene, computeMappedIconsForCurrentTheme} from './icons/mapping.js';
import {splitScriptToScenes} from './lib/split-script.js';
import {kirimMasukan, periksaIsian} from './lib/masukan.js';

      (function () {
        'use strict';

        // Wrapper state: core renderer murni ada di src/render/canvas.js.
        function isPictureMode() {
          return pictureMode === 'gambar';
        }
        // Judul tema memberi konteks tempat; tidak dipakai lagi kalau pengguna
        // sudah menulis naskahnya sendiri.
        function pictureTitle() {
          return isSceneTextUserModified ? '' : String(currentThemeTitle || '');
        }
        function pictureParams() {
          return { scenes: SCENES, title: pictureTitle(), style: currentVisualStyle, motion: currentMotionPreset, seed: pictureSeed };
        }
        function drawPictureAt(ctx, ms) {
          renderPictureFrame(ctx, ms, pictureParams());
        }

        function renderSceneToCanvas(scene) {
          if (isPictureMode()) {
            var pictureCanvas = document.createElement('canvas');
            pictureCanvas.width = 1080;
            pictureCanvas.height = 1920;
            var pictureCtx = pictureCanvas.getContext('2d');
            if (!pictureCtx) return null;
            // 65% adegan: semua benda sudah masuk.
            drawPictureAt(pictureCtx, scene.startMs + (scene.endMs - scene.startMs) * 0.65);
            return pictureCanvas;
          }
          return renderSceneToCanvasCore(scene, currentVisualStyle, TOTAL_DURATION_MS);
        }

        // Durasi dasar yang dipakai semua penulisan waktu (cue audio, label
        // adegan). Tema boleh lebih panjang; applyTimeline() yang menyesuaikan.
        var BASE_DURATION_MS = 20000;
        var TOTAL_DURATION_MS = BASE_DURATION_MS;

        // =========================================================================
        // BILINGUAL i18n ENGINE (Bahasa Indonesia default 'id' | English 'en')
        // =========================================================================
        var LANG_STORAGE_KEY = 'mg_studio_lang_v1';
        var currentLang = 'id';
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            var savedLangInit = window.localStorage.getItem(LANG_STORAGE_KEY);
            if (savedLangInit === 'en' || savedLangInit === 'id') {
              currentLang = savedLangInit;
            }
          }
        } catch (_) {}

        var currentThemeId = '__default__';
        var currentThemeMetaState = { type: 'default' };
        var isSceneTextUserModified = false;

        function getI18nDict(lang) {
          var store = (typeof window !== 'undefined' && window.__ReelStudioI18n) ? window.__ReelStudioI18n : null;
          if (!store) return null;
          var key = lang === 'en' ? 'en' : 'id';
          return store[key] || store.id || null;
        }

        function getI18nValue(lang, path) {
          var dict = getI18nDict(lang || currentLang);
          if (!dict || !path) return undefined;
          var parts = String(path).split('.');
          var cur = dict;
          for (var i = 0; i < parts.length; i++) {
            if (cur == null || typeof cur !== 'object') return undefined;
            cur = cur[parts[i]];
          }
          return cur;
        }

        function t(path, vars, langOverride) {
          var lang = langOverride === 'en' || langOverride === 'id' ? langOverride : currentLang;
          var val = getI18nValue(lang, path);
          if (typeof val !== 'string') {
            val = getI18nValue('id', path);
          }
          if (typeof val !== 'string') {
            return '';
          }
          if (vars && typeof vars === 'object') {
            var keys = Object.keys(vars);
            for (var i = 0; i < keys.length; i++) {
              var k = keys[i];
              val = val.split('{' + k + '}').join(String(vars[k] != null ? vars[k] : ''));
            }
          }
          return val;
        }

        function getLocalizedThemeById(themeId, langOverride) {
          var base = null;
          for (var i = 0; i < THEME_BANK.length; i++) {
            if (THEME_BANK[i].id === themeId) {
              base = THEME_BANK[i];
              break;
            }
          }
          if (!base) return null;
          var lang = langOverride === 'en' || langOverride === 'id' ? langOverride : currentLang;
          var loc = getI18nValue(lang, 'themes.' + themeId);
          if (!loc || typeof loc !== 'object') {
            return base;
          }
          return {
            id: base.id,
            group: base.group,
            formulaKey: loc.formulaKey || '',
            formula: getLocalizedFormulaLabel(loc.formulaKey || base.formula, lang),
            title: loc.title || base.title,
            duration: loc.duration || base.duration,
            hook: loc.hook || base.hook,
            mainMessage: loc.mainMessage || base.mainMessage,
            steps: Array.isArray(loc.steps) && loc.steps.length === 3 ? loc.steps.slice() : base.steps.slice(),
            cta: loc.cta || base.cta
          };
        }

        function getLocalizedFormulaLabel(formulaKeyOrText, langOverride) {
          var lang = langOverride === 'en' || langOverride === 'id' ? langOverride : currentLang;
          var raw = String(formulaKeyOrText || '');
          var key = raw;
          if (raw === 'Problem \u2192 Solusi' || raw === 'Problem -> Solusi') key = 'problem_solution';
          else if (raw === '3 Langkah Cepat') key = 'three_steps';
          else if (raw === 'Tips 15 Menit') key = 'tips_15';
          else if (raw === 'Kebiasaan Kecil') key = 'small_habit';
          else if (raw === 'Sebelum \u2192 Sesudah') key = 'before_after';
          else if (raw === 'Checklist Harian') key = 'daily_checklist';
          var translated = t('daily.formulas.' + key, null, lang);
          return translated || raw || t('daily.formulas.problem_solution', null, lang) || 'Problem \u2192 Solusi';
        }

        function getLocalizedIconCategoryLabel(catId, langOverride) {
          var tr = t('icons.categories.' + catId, null, langOverride);
          if (tr) return tr;
          for (var i = 0; i < ICON_CATEGORIES.length; i++) {
            if (ICON_CATEGORIES[i].id === catId) return ICON_CATEGORIES[i].label;
          }
          return catId;
        }

        function getLocalizedIconLabel(iconId, langOverride) {
          var tr = t('icons.items.' + iconId, null, langOverride);
          if (tr) return tr;
          var def = ICON_BY_ID[iconId];
          return def ? def.label : iconId;
        }

        function getLocalizedStyleMeta(styleId, langOverride) {
          var fallback = VISUAL_STYLES[styleId] || VISUAL_STYLES.warm;
          var locName = t('visualStyles.' + styleId + '.name', null, langOverride);
          var locDesc = t('visualStyles.' + styleId + '.desc', null, langOverride);
          return {
            name: locName || (fallback ? fallback.name : styleId),
            desc: locDesc || (fallback ? fallback.desc : '')
          };
        }

        function getLocalizedSoundKitMeta(kitId, langOverride) {
          var fallback = SOUND_MOTION_KITS[kitId] || SOUND_MOTION_KITS.clean;
          var locFull = t('soundKits.' + kitId + '.fullName', null, langOverride);
          var locDesc = t('soundKits.' + kitId + '.desc', null, langOverride);
          return {
            fullName: locFull || (fallback ? fallback.fullName : kitId),
            desc: locDesc || (fallback ? fallback.desc : '')
          };
        }

        function getLocalizedIconFoleyLabel(sfxType, langOverride) {
          var tr = t('iconFoley.' + sfxType, null, langOverride);
          if (tr) return tr;
          var info = ICON_FOLEY_BY_SFX[sfxType];
          return info ? info.label : '';
        }

        function getLocalizedHistoryStatus(canonicalStatus, langOverride) {
          var tr = t('history.statuses.' + canonicalStatus, null, langOverride);
          return tr || canonicalStatus;
        }

        function getShariaBlockMsg(langOverride, terms) {
          var list = Array.isArray(terms) ? terms.join(', ') : '';
          if (list) {
            var withTerms = t('sharia.blockMsgTerms', { terms: list }, langOverride);
            if (withTerms) return withTerms;
          }
          return t('sharia.blockMsg', null, langOverride) || SHARIA_BLOCK_MSG;
        }

        var SCENES = [
          {
            id: 1,
            numLabel: '01',
            panelLabel: 'Scene 1 · Hook',
            defaultText: HOOK_PRESETS[0].text,
            text: HOOK_PRESETS[0].text,
            timeRange: '0–3 dtk',
            startMs: 0,
            endMs: 3000,
            stepIndex: null,
            stepTotal: 3,
            haloWarm: true,
            hook: true,
            closing: false,
            accentColor: '#8A6A4F',
            accentClass: 'scene-headline-warm',
            accentMode: 'hook',
            defaultLines: HOOK_PRESETS[0].lines,
            defaultIcon: 'timer',
            icon: 'timer',
            iconLocked: false,
            fileName: 'scene-1.png'
          },
          {
            id: 2,
            numLabel: '02',
            panelLabel: 'Scene 2 · Pesan utama',
            defaultText: 'Jangan berusaha menyelesaikan semua.',
            text: 'Jangan berusaha menyelesaikan semua.',
            timeRange: '3–7 dtk',
            startMs: 3000,
            endMs: 7000,
            stepIndex: null,
            stepTotal: 3,
            haloWarm: false,
            hook: false,
            closing: false,
            accentColor: '#7A8B6F',
            accentClass: 'scene-headline-accent',
            accentMode: 'second-half',
            defaultLines: [
              { text: 'Jangan berusaha', color: '#2E261F', accent: false },
              { text: 'menyelesaikan semua.', color: '#7A8B6F', accent: true }
            ],
            defaultIcon: 'home',
            icon: 'home',
            iconLocked: false,
            fileName: 'scene-2.png'
          },
          {
            id: 3,
            numLabel: '03',
            panelLabel: 'Scene 3 · Langkah 1',
            defaultText: 'Beri 1 tugas kecil',
            text: 'Beri 1 tugas kecil',
            timeRange: '7–10,3 dtk',
            startMs: 7000,
            endMs: 10333,
            stepIndex: 1,
            stepTotal: 3,
            haloWarm: false,
            hook: false,
            closing: false,
            accentColor: '#7A8B6F',
            accentClass: 'scene-headline-accent',
            accentMode: 'after-first',
            defaultLines: [
              { text: 'Beri', color: '#2E261F', accent: false },
              { text: '1 tugas kecil', color: '#7A8B6F', accent: true }
            ],
            defaultIcon: 'list-checks',
            icon: 'list-checks',
            iconLocked: false,
            fileName: 'scene-3.png'
          },
          {
            id: 4,
            numLabel: '04',
            panelLabel: 'Scene 4 · Langkah 2',
            defaultText: 'Rapikan 1 area saja',
            text: 'Rapikan 1 area saja',
            timeRange: '10,3–13,7 dtk',
            startMs: 10333,
            endMs: 13667,
            stepIndex: 2,
            stepTotal: 3,
            haloWarm: true,
            hook: false,
            closing: false,
            accentColor: '#8A6A4F',
            accentClass: 'scene-headline-warm',
            accentMode: 'after-first',
            defaultLines: [
              { text: 'Rapikan', color: '#2E261F', accent: false },
              { text: '1 area saja', color: '#8A6A4F', accent: true }
            ],
            defaultIcon: 'blocks',
            icon: 'blocks',
            iconLocked: false,
            fileName: 'scene-4.png'
          },
          {
            id: 5,
            numLabel: '05',
            panelLabel: 'Scene 5 · Langkah 3',
            defaultText: 'Siapkan 1 makanan sederhana',
            text: 'Siapkan 1 makanan sederhana',
            timeRange: '13,7–17 dtk',
            startMs: 13667,
            endMs: 17000,
            stepIndex: 3,
            stepTotal: 3,
            haloWarm: false,
            hook: false,
            closing: false,
            accentColor: '#7A8B6F',
            accentClass: 'scene-headline-accent',
            accentMode: 'second-half',
            defaultLines: [
              { text: 'Siapkan 1', color: '#2E261F', accent: false },
              { text: 'makanan sederhana', color: '#7A8B6F', accent: true }
            ],
            defaultIcon: 'bowl',
            icon: 'bowl',
            iconLocked: false,
            fileName: 'scene-5.png'
          },
          {
            id: 6,
            numLabel: '06',
            panelLabel: 'Scene 6 · CTA',
            defaultText: 'Simpan untuk besok.',
            text: 'Simpan untuk besok.',
            timeRange: '17–20 dtk',
            startMs: 17000,
            endMs: 20000,
            stepIndex: null,
            stepTotal: 3,
            haloWarm: false,
            hook: false,
            closing: true,
            accentColor: '#7A8B6F',
            accentClass: 'scene-headline-accent',
            accentMode: 'first-word',
            defaultLines: [
              { text: 'Simpan', color: '#7A8B6F', accent: true },
              { text: 'untuk besok.', color: '#2E261F', accent: false }
            ],
            defaultIcon: 'check-circle',
            icon: 'check-circle',
            iconLocked: false,
            fileName: 'scene-6.png'
          }
        ];

        // Proporsi tiap adegan terhadap total. Diambil dari timeline 20 dtk
        // yang lama supaya tema 20 dtk tidak berubah sepeser pun.
        var SCENE_FRACTIONS = [0, 0.15, 0.35, 0.51665, 0.68335, 0.85, 1];


        // Durasi tiap slide tidak lagi dibagi rata menurut proporsi tema:
        // tanpa VO dipakai auto-pacing jumlah kata, dengan VO dipakai batas
        // adegan dari suara. applyTimelineFromBoundaries() yang menerapkannya.

        // Terapkan batas adegan eksplisit (ms[]).
        // Dipakai saat durasi mengikuti VO: elemen terakhir = total durasi.
        // applyTimeline lama tetap utuh untuk jalur tema biasa.
        function applyTimelineFromBoundaries(boundariesMs) {
          var list = boundariesMs || [];
          var total = Math.round(Number(list[list.length - 1]) || BASE_DURATION_MS);
          if (total < 8000) total = 8000;
          if (total > 120000) total = 120000;
          TOTAL_DURATION_MS = total;
          for (var i = 0; i < SCENES.length; i++) {
            var rawStart = Number(list[i]);
            var rawEnd = i + 1 < SCENES.length ? Number(list[i + 1]) : total;
            var startMs = Math.round(isFinite(rawStart) ? rawStart : 0);
            var endMs = Math.round(isFinite(rawEnd) ? rawEnd : total);
            if (startMs < 0) startMs = 0;
            if (startMs > total) startMs = total;
            if (endMs > total) endMs = total;
            if (endMs < startMs) endMs = startMs;
            SCENES[i].startMs = startMs;
            SCENES[i].endMs = endMs;
            SCENES[i].timeRange = formatSecondsLabel(startMs) + '\u2013' + formatSecondsLabel(endMs) + ' dtk';
          }
          var beat = Math.max(1, Math.min(1.5, total / BASE_DURATION_MS));
          if (typeof document !== 'undefined' && document.documentElement && document.documentElement.style) {
            document.documentElement.style.setProperty('--beat-scale', beat.toFixed(3));
          }
          syncDurationHint(total);
          syncDurationLabels(total);
          syncStageProgressTicks();
          return total;
        }

        // Garis batas adegan di progress bar pratinjau mengikuti timeline nyata
        // (auto-pacing / VO / durasi manual), bukan persentase static 20 dtk.
        function syncStageProgressTicks() {
          if (typeof document === 'undefined') return;
          placeSceneTicks(document.querySelectorAll('.stage-progress-tick'));
          placeSceneTicks(document.querySelectorAll('.scrubber-tick'));
        }

        function placeSceneTicks(ticks) {
          var total = TOTAL_DURATION_MS > 0 ? TOTAL_DURATION_MS : BASE_DURATION_MS;
          for (var i = 0; i < ticks.length; i++) {
            var scene = SCENES[i + 1];
            var start = scene && isFinite(scene.startMs) ? scene.startMs : 0;
            var pct = Math.max(0, Math.min(100, (start / total) * 100));
            ticks[i].style.left = pct.toFixed(2) + '%';
          }
        }

        // Pilih jalur timeline yang benar: VO unggahan memegang batas adegan;
        // tanpa VO, tiap slide memakai auto-pacing jumlah kata (atau durasi
        // rekaman voice note slide itu + 0,3 dtk).
        function applyTimelineKeepingVo(fallbackMs) {
          if (voTimelineActive && voBoundariesMs && voBoundariesMs.length) {
            return applyTimelineFromBoundaries(voBoundariesMs);
          }
          return applyPacingTimeline();
        }

        // Target durasi per slide: rekaman slide (jika ada) menang, sisanya
        // dihitung dari jumlah kata.
        function buildSlidePacingTargets() {
          var targets = [];
          var clips = voSlideClips || [];
          for (var i = 0; i < SCENES.length; i++) {
            var clip = clips[i];
            var clipSec = clip && clip.durationSec ? clip.durationSec : 0;
            targets.push(slideTargetMs(SCENES[i].text, clipSec));
          }
          return targets;
        }

        function applyPacingTimeline() {
          var built = buildPacingBoundaries(buildSlidePacingTargets(), {
            overrideMs: durationOverrideMs,
            minTargetsMs: buildSlidePacingMinima()
          });
          return applyTimelineFromBoundaries(built.boundaries);
        }

        // Batas minimum mutlak per slide: slide berklip VO tidak boleh lebih
        // pendek dari durasi klip + 0,3 dtk, bahkan saat durasi manual dipersingkat.
        function buildSlidePacingMinima() {
          var out = [];
          var clips = voSlideClips || [];
          for (var i = 0; i < SCENES.length; i++) {
            var clip = clips[i];
            out.push(clip && clip.durationSec ? slideTargetMs('', clip.durationSec) : 0);
          }
          return out;
        }

        // Hitung ulang timeline + label + cue audio setelah teks slide atau
        // rekaman berubah. Satu pintu supaya pratinjau dan ekspor sama.
        function recomputeSlidePacing() {
          if (voTimelineActive && voBoundariesMs && voBoundariesMs.length) {
            applyTimelineFromBoundaries(voBoundariesMs);
          } else {
            applyPacingTimeline();
          }
          if (typeof buildDynamicSfxTimeline === 'function') {
            TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          }
          syncSlideDurationLabels();
          if (typeof elapsedMs === 'number' && elapsedMs > TOTAL_DURATION_MS) elapsedMs = 0;
          return TOTAL_DURATION_MS;
        }

        // Saat pengguna mengetik teks slide: tunda sebentar agar tidak
        // menghitung ulang timeline tiap ketukan huruf.
        var slidePacingTimer = null;
        function scheduleSlidePacingUpdate() {
          if (slidePacingTimer) clearTimeout(slidePacingTimer);
          slidePacingTimer = setTimeout(function () {
            slidePacingTimer = null;
            recomputeSlidePacing();
            if (typeof renderVoSlideList === 'function') renderVoSlideList();
            if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
          }, 180);
        }

        function beatScale() {
          return Math.max(1, Math.min(1.5, TOTAL_DURATION_MS / BASE_DURATION_MS));
        }

        // Saklar debug ekspor: window.__finishing = {grain:false} mematikan
        // lapisan tertentu saat mengukur kontribusinya. Satu sumber untuk
        // render frame maupun widget adegan (cahaya stempel di scene 5).
        function getFxFlags() {
          return (typeof window !== 'undefined' && window.__finishing) || {};
        }

        function effectiveDurationMs() {
          return durationOverrideMs > 0 ? durationOverrideMs : themeDurationMs(currentVisualStyle, BASE_DURATION_MS);
        }

        function syncDurationHint(totalMs) {
          if (!durationHintEl) return;
          var total = totalMs || TOTAL_DURATION_MS;
          var secs = typeof formatPacingSeconds === 'function' ? formatPacingSeconds(total) : formatSecondsLabel(total);
          if (voTimelineActive) {
            durationHintEl.textContent = (currentLang === 'en' ? 'Follows narration ' : 'Ikut narasi ') + secs + ' dtk';
            return;
          }
          var hasClips = typeof hasSlideClips === 'function' && hasSlideClips();
          if (durationOverrideMs > 0) {
            durationHintEl.textContent = t('voiceOver.paceHintManual', { seconds: secs }) || ('Manual ' + secs + ' dtk');
            return;
          }
          durationHintEl.textContent = hasClips
            ? (t('voiceOver.paceHintLocked', { seconds: secs }) || ('Ikut rekaman ' + secs + ' dtk'))
            : (t('voiceOver.paceHintAuto', { seconds: secs }) || ('Tempo teks ' + secs + ' dtk'));
        }

        function setupDurationControl() {
          durationSelectEl = document.getElementById('durationSelect');
          durationHintEl = document.getElementById('durationHint');
          try {
            var saved = window.localStorage ? window.localStorage.getItem(DURATION_OVERRIDE_KEY) : null;
            if (saved && saved !== 'auto') {
              var savedMs = parseInt(saved, 10);
              if (savedMs > 0) durationOverrideMs = savedMs;
            }
          } catch (_) {}
          if (durationSelectEl) {
            durationSelectEl.value = durationOverrideMs > 0 ? String(durationOverrideMs) : 'auto';
            safeOn(durationSelectEl, 'change', function () {
              var raw = durationSelectEl.value;
              if (voTimelineActive) {
                // Durasi sedang mengikuti VO; kembalikan pilihan ke nilai lama.
                durationSelectEl.value = durationOverrideMs > 0 ? String(durationOverrideMs) : 'auto';
                showThemeFeedback(t('voiceOver.durationLocked') || 'Durasi mengikuti suara narasi. Hapus VO untuk memakai durasi tema.', false, 2800);
                return;
              }
              durationOverrideMs = raw === 'auto' ? 0 : (parseInt(raw, 10) || 0);
              try {
                if (window.localStorage) window.localStorage.setItem(DURATION_OVERRIDE_KEY, raw);
              } catch (_) {}
              applyPacingTimeline();
              if (elapsedMs > TOTAL_DURATION_MS) elapsedMs = 0;
              refreshThemeMotionProfile();
            });
          }
          syncDurationHint(TOTAL_DURATION_MS);
        }

        // Label durasi ada di dua tempat: daftar adegan (.scene-time) dan
        // subjudul atas (.daily-subtitle). Keduanya harus ikut durasi tema.
        function syncDurationLabels(totalMs) {
          if (typeof document === 'undefined' || !document.querySelectorAll) return;
          var total = totalMs || TOTAL_DURATION_MS;
          var timeEls = document.querySelectorAll('.scene-time');
          for (var t = 0; t < timeEls.length && t < SCENES.length; t++) {
            timeEls[t].textContent = SCENES[t].timeRange;
          }
          var clockEl = document.getElementById('clockDisplay');
          if (clockEl) {
            var cur = (clockEl.textContent || '').match(/^\s*[\d.,]+/) || ['00.0'];
            clockEl.textContent = cur[0].trim() + ' / ' + (total / 1000).toFixed(1);
          }
          var subEl = document.querySelector('.daily-subtitle');
          if (subEl) {
            var txt = subEl.textContent || '';
            var replaced = txt.replace(/^\s*\d+([.,]\d+)?\s*dtk/, formatSecondsLabel(total) + ' dtk');
            if (replaced !== txt) subEl.textContent = replaced;
          }
        }



        function buildSvgShapeElement(shape, isStage) {
          var ns = 'http://www.w3.org/2000/svg';
          var el;
          if (shape.t === 'path') {
            el = document.createElementNS(ns, 'path');
            el.setAttribute('d', shape.d);
          } else if (shape.t === 'circle') {
            el = document.createElementNS(ns, 'circle');
            el.setAttribute('cx', String(shape.cx));
            el.setAttribute('cy', String(shape.cy));
            el.setAttribute('r', String(shape.r));
          } else if (shape.t === 'rect') {
            el = document.createElementNS(ns, 'rect');
            el.setAttribute('x', String(shape.x));
            el.setAttribute('y', String(shape.y));
            el.setAttribute('width', String(shape.w));
            el.setAttribute('height', String(shape.h));
            if (shape.rx) el.setAttribute('rx', String(shape.rx));
          } else if (shape.t === 'line') {
            el = document.createElementNS(ns, 'line');
            el.setAttribute('x1', String(shape.x1));
            el.setAttribute('y1', String(shape.y1));
            el.setAttribute('x2', String(shape.x2));
            el.setAttribute('y2', String(shape.y2));
          } else {
            return null;
          }
          var roleClass = shape.role === 'primary' ? 'icon-stroke-primary' : 'icon-stroke-secondary';
          el.setAttribute('class', (isStage ? 'draw-path ' : '') + roleClass);
          el.setAttribute('stroke-width', '2');
          el.setAttribute('stroke-linecap', 'round');
          el.setAttribute('stroke-linejoin', 'round');
          el.setAttribute('fill', 'none');
          return el;
        }

        function renderSceneIconDOM(index) {
          var scene = SCENES[index];
          var layer = sceneLayers[index];
          if (!scene || !layer) return;
          var svgEl = layer.querySelector('.scene-icon-svg');
          if (!svgEl) return;

          var def = resolveIconDef(scene.icon);
          scene.icon = def.id;
          svgEl.setAttribute('viewBox', '0 0 24 24');
          svgEl.setAttribute('fill', 'none');
          if (svgEl.classList) svgEl.classList.add('is-lucide');

          while (svgEl.firstChild) {
            svgEl.removeChild(svgEl.firstChild);
          }
          for (var i = 0; i < def.shapes.length; i++) {
            var node = buildSvgShapeElement(def.shapes[i], true);
            if (node) svgEl.appendChild(node);
          }
          renderMiniIconPreview(index);
        }

        function renderMiniIconPreview(index) {
          var host = sceneIconPreviews[index];
          var scene = SCENES[index];
          if (!host || !scene) return;
          var def = resolveIconDef(scene.icon);
          var ns = 'http://www.w3.org/2000/svg';
          while (host.firstChild) {
            host.removeChild(host.firstChild);
          }
          var miniSvg = document.createElementNS(ns, 'svg');
          miniSvg.setAttribute('class', 'scene-icon-mini-svg');
          miniSvg.setAttribute('viewBox', '0 0 24 24');
          miniSvg.setAttribute('fill', 'none');
          miniSvg.setAttribute('aria-hidden', 'true');
          for (var i = 0; i < def.shapes.length; i++) {
            var node = buildSvgShapeElement(def.shapes[i], false);
            if (node) miniSvg.appendChild(node);
          }
          host.appendChild(miniSvg);
        }

        function populateIconSelects() {
          for (var idx = 0; idx < sceneIconSelects.length; idx++) {
            var sel = sceneIconSelects[idx];
            if (!sel) continue;
            var prevVal = sel.value || (SCENES[idx] ? SCENES[idx].icon : '');
            while (sel.firstChild) {
              sel.removeChild(sel.firstChild);
            }
            for (var c = 0; c < ICON_CATEGORIES.length; c++) {
              var cat = ICON_CATEGORIES[c];
              var grp = document.createElement('optgroup');
              grp.label = getLocalizedIconCategoryLabel(cat.id);
              for (var k = 0; k < ICON_LIBRARY.length; k++) {
                if (ICON_LIBRARY[k].category !== cat.id) continue;
                var opt = document.createElement('option');
                opt.value = ICON_LIBRARY[k].id;
                opt.textContent = getLocalizedIconLabel(ICON_LIBRARY[k].id);
                grp.appendChild(opt);
              }
              sel.appendChild(grp);
            }
            if (prevVal) {
              sel.value = prevVal;
            }
          }
        }

        function syncAllIconControlsFromScenes() {
          for (var i = 0; i < SCENES.length; i++) {
            var def = resolveIconDef(SCENES[i].icon);
            SCENES[i].icon = def.id;
            if (sceneIconSelects[i]) {
              sceneIconSelects[i].value = def.id;
            }
            renderSceneIconDOM(i);
          }
        }

        function autoMapAllSceneIcons(themeTitle, respectManualLocks) {
          var texts = SCENES.map(function (s) { return s.text || ''; });
          var mapped = computeMappedIconsForCurrentTheme(themeTitle, texts);
          for (var i = 0; i < SCENES.length; i++) {
            if (respectManualLocks && SCENES[i].iconLocked) continue;
            if (SCENES[i].iconExplicit) continue;
            SCENES[i].icon = mapped[i];
          }
          syncAllIconControlsFromScenes();
        }

        function shuffleSceneIcon(index) {
          var scene = SCENES[index];
          if (!scene) return;
          var combined = (currentThemeTitle || '') + ' ' + SCENES.map(function (s) { return s.text || ''; }).join(' ');
          var primaryCat = detectThemeCategory(combined);
          var catPool = CATEGORY_ICON_POOLS[primaryCat] || [];
          var allIds = ICON_LIBRARY.map(function (ic) { return ic.id; });

          // Build candidate list: prefer same category first, then all others, excluding current icon and sibling scenes where possible
          var siblingUsed = {};
          for (var s = 0; s < SCENES.length; s++) {
            if (s !== index) siblingUsed[SCENES[s].icon] = true;
          }

          var preferred = [];
          for (var p = 0; p < catPool.length; p++) {
            if (catPool[p] !== scene.icon && !siblingUsed[catPool[p]]) preferred.push(catPool[p]);
          }
          var fallback = [];
          for (var a = 0; a < allIds.length; a++) {
            if (allIds[a] !== scene.icon && !siblingUsed[allIds[a]]) fallback.push(allIds[a]);
          }
          var pool = preferred.length ? preferred : (fallback.length ? fallback : allIds.filter(function (id) { return id !== scene.icon; }));
          if (!pool.length) return;

          var nextId = pool[Math.floor(Math.random() * pool.length)];
          scene.icon = nextId;
          scene.iconLocked = true;
          if (sceneIconSelects[index]) {
            sceneIconSelects[index].value = nextId;
          }
          renderSceneIconDOM(index);
          TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          SoundEngine.unlock();
          var shuffledIconFoley = iconFoleyEnabled ? resolveIconFoley(nextId) : null;
          if (shuffledIconFoley) {
            SoundEngine.play(shuffledIconFoley.sfx, false, { volMul: 0.82, durMul: 1.0, pitchMul: 1.0, pan: 0, isIconFoley: true });
          } else {
            SoundEngine.play('click');
          }

          if (activeIndex !== index) {
            isPlaying = false;
            if (rafId !== null) {
              cancelFrame(rafId);
              rafId = null;
            }
            elapsedMs = SCENES[index].startMs + 20;
            triggerSceneChange(index, true);
            renderProgressUI();
            syncPlayButtonUI();
            if (stageCanvas) stageCanvas.classList.remove('is-paused');
          }

          if (shuffledIconFoley) {
            showIconFoleyLiveBadge(shuffledIconFoley.sfx, shuffledIconFoley.durSec, shuffledIconFoley.label);
          }
        }

        var FAVORITES_STORAGE_KEY = 'mg_favorite_themes_v1';

        // DOM References (cached safely on DOM ready inside initApp)
        var stageViewport = null;
        var stageCanvas = null;
        var stageProgressFill = null;
        var stageLoadingOverlay = null;
        var stageLoadingText = null;
        var sceneLayers = [];
        var templateForm = null;
        var sceneInputs = [];
        var sceneIconSelects = [];
        var sceneIconShuffleBtns = [];
        var sceneIconPreviews = [];
        var customThemeIconTimer = null;
        var cycleHookBtn = null;
        var cycleHookIndexEl = null;
        var resetTemplateBtn = null;
        var surpriseThemeBtn = null;
        var shuffleThemeBtn = null;
        var saveThemeBtn = null;
        var customThemeInput = null;
        var dailyThemeSelect = null;
        var captionPlatform = 'instagram';
        var captionPlatformBtns = [];
        var quickHookSelect = null;
        var quickHookGroup = null;
        var activeThemeTitleEl = null;
        var activeThemeMetaEl = null;
        var themeFeedbackEl = null;
        var favoriteCountEl = null;
        var favoriteEmptyEl = null;
        var favoriteListEl = null;
        var qualityListEl = null;
        var qualityScoreEl = null;
        var customThemeFeedbackEl = null;
        var shariaQcStatusBadge = null;
        var qcThemesCheckedEl = null;
        var qcThemesReplacedEl = null;
        var qcIconsRemovedEl = null;
        var qcTermsBlockedEl = null;
        var qcAudioCaptionNoteEl = null;
        var qcIssuesListEl = null;
        var replayBtn = null;
        var stagePlayLabel = null;
        var stageIconPlay = null;
        var stageIconPause = null;
        var surpriseChipBtns = [];
        var recordModeBtn = null;
        var recordStartBtn = null;
        var recordReplayBtn = null;
        var recordExitReadyBtn = null;
        var recordExitDoneBtn = null;
        var togglePlayBtn = null;
        var togglePlayLabel = null;
        var iconPause = null;
        var iconPlay = null;
        var activeSceneLabel = null;
        var clockDisplay = null;
        var scrubberBar = null;
        var scrubberFill = null;
        var scrubberThumb = null;
        var sceneListEl = null;
        var styleOptionsEl = null;
        var styleOptionBtns = [];
        var surpriseVisualBtn = null;
        var shuffleVisualBtn = null;
        var saveFavoriteVisualBtn = null;
        var returnFavoriteVisualBtn = null;
        var activeVisualNameEl = null;
        var activeVisualDescEl = null;
        var activeVisualFavTagEl = null;
        var visualFeedbackEl = null;
        var stageStepBar = null;
        var stageToggleBtn = null;
        var stageToggleRipple = null;
        var stageToggleText = null;
        var stageBgVariation = null;
        var stageAnchorTrack = null;
        var stageAnchorLine = null;
        var stageAnchorDot = null;
        var stageTransitionOverlay = null;
        var hookPointerCursor = null;
        var hookChatBubble = null;
        var hookChatText = null;
        var hookCommentBox = null;
        var hookCommentText = null;
        var sceneTerminalEls = [];
        var scene2StrikeChip = null;
        var scene2StrikeText = null;
        var scene2BalanceSvg = null;
        var scene3CounterNum = null;
        var scene3CounterUnit = null;
        var scene4BarEls = [];
        var scene4BarCaption = null;
        var scene5Stamp = null;
        var scene6ShutterBadge = null;
        var scene6ShutterText = null;
        var pstepBoxes = [];
        var pstepLinks = [];
        var toggleSoundBtn = null;
        var toggleSoundLabel = null;
        var soundWavePath = null;
        var soundMutePath = null;
        var exportVideoBtn = null;
        var exportVideoLabel = null;
        var exportWebmBtn = null;
        var exportWebmLabel = null;
        var narrationFileInput = null;
        var narrationUploadBtn = null;
        var narrationStatus = null;
        var narrationStatusName = null;
        var narrationClearBtn = null;
        var voBody = null;
        var voReplayBtn = null;
        var voReplayBtnLabel = null;
        var voRecordStatus = null;
        var voCopyScriptBtn = null;
        var voCopyAgentBtn = null;
        var voMaskRow = null;
        var voMaskId = 'asli';
        var voScriptFallback = null;
        var voSyncNote = null;
        var voSceneListEl = null;
        var voStateBadge = null;
        var voVolumeSlider = null;
        var voVolumeVal = null;
        var voSoundKitVolumeSlider = null;
        var voSoundKitVolumeVal = null;
        var videoProgressBox = null;
        var videoProgressText = null;
        var videoProgressPct = null;
        var videoProgressFill = null;
        var cancelVideoExportBtn = null;
        var videoFeedback = null;
        var videoFeedbackText = null;
        var videoManualDownloadLink = null;
        var exportFramesBtn = null;
        var exportFramesLabel = null;
        var exportFeedback = null;
        var exportFeedbackText = null;
        var openPreviewBtn = null;
        var previewModal = null;
        var modalTitle = null;
        var modalFrameTabs = null;
        var modalImage = null;
        var closeModalBtn = null;
        var inspectorBody = null;
        var inspectorTabBtns = [];
        var inspectorTabPanels = [];
        var applyCustomThemeBtn = null;
        var moodBtns = [];
        var moodDescText = null;
        var soundKitBtns = [];
        var soundKitDescText = null;
        var soundKitActiveBadge = null;
        var shuffleSoundBtn = null;
        var toggleIconFoleyBtn = null;
        var toggleIconFoleyLabel = null;
        var inspectorColumn = null;
        var openAdvancedBtn = null;
        var resultOpenAdvancedBtn = null;
        var closeAdvancedBtn = null;
        var openHistoryBtn = null;
        var closeHistoryBtn = null;
        var historyBtnLabel = null;
        var historyBody = null;
        var historyListEl = null;
        var historyEmptyState = null;
        var historyFeedbackEl = null;
        var stageColumn = null;
        var videoFeedbackActions = null;
        var videoResultBody = null;
        var videoResultStatus = null;
        var videoResultTheme = null;
        var videoResultSpecs = null;
        var videoResultSavedFile = null;
        var resultDownloadLabel = null;
        var dismissVideoResultBtn = null;
        var newVideoBtn = null;
        var copyCaptionBtn = null;
        var copyCaptionLabel = null;
        var shareVideoBtn = null;
        var shareVideoLabel = null;
        var resultShareNote = null;
        var exportCheckBanner = null;
        var exportCheckIssues = null;
        var proceedExportBtn = null;
        var fixExportIssuesBtn = null;
        var dismissExportCheckBtn = null;
        var iconFoleyLiveBadge = null;
        var iconFoleyLiveText = null;
        var langToggleBtns = [];
        var pwaStatusBanner = null;
        var pwaStatusText = null;
        var pwaStatusActions = null;
        var pwaInstallBtn = null;
        var pwaDismissBtn = null;
        var previewModalNote = null;
        var stagePlaceholder = null;
        var hasCreatedPreviewVideo = false;
        var isAdvancedOpen = false;
        var isHistoryOpen = false;

        function setPreviewPlaceholderVisible(visible) {
          var show = !!visible;
          if (!stagePlaceholder) return;
          setClassState(stagePlaceholder, 'is-visible', show);
          stagePlaceholder.setAttribute('aria-hidden', show ? 'false' : 'true');
        }

        function markPreviewVideoReady() {
          if (!hasCreatedPreviewVideo) {
            hasCreatedPreviewVideo = true;
          }
          setPreviewPlaceholderVisible(false);
        }

        // First-run: tampilkan contoh siap pakai supaya panggung tidak kosong.
        // Pengguna baru langsung melihat frame hook, bukan placeholder.
        function hydrateFirstRunPreview() {
          try {
            if (hasCreatedPreviewVideo) return;
            if (dailyThemeSelect && dailyThemeSelect.value) return;
            var bank = typeof THEME_BANK !== 'undefined' && THEME_BANK && THEME_BANK.length ? THEME_BANK : null;
            if (!bank) return;
            var seed = bank[0];
            lastRandomBankIndex = 0;
            var seedGrp = getThemeGroupLabel(seed.group);
            currentThemeMetaState = { type: 'bankGroup', group: seed.group };
            applyThemeToScenes(seed, seed.duration + ' \u00B7 ' + seedGrp, true);
            syncDailyThemeSelectValue(seed.id);
            markPreviewVideoReady();
            initializePreviewIdleState();
            setPosterState(true);
            setActiveThemeBanner(currentThemeTitle, currentThemeDuration + ' \u00B7 ' + seedGrp);
          } catch (_) {
            // biarkan placeholder tampil kalau hidrasi gagal
          }
        }

        function cacheDomRefs() {
          stageViewport = document.getElementById('stageViewport');
          stageCanvas = document.getElementById('stageCanvas');
          // Bungkus isi panggung dengan lapisan kamera supaya pratinjau ikut
          // bergerak halus seperti hasil ekspor, lalu tambahkan lapisan cahaya.
          if (stageCanvas && !document.getElementById('stageCamera')) {
            var stageCameraEl = document.createElement('div');
            stageCameraEl.id = 'stageCamera';
            stageCameraEl.className = 'stage-camera';
            // Lapisan shake terpisah supaya hentakan tidak mengulang animasi drift.
            var stageShakeEl = document.createElement('div');
            stageShakeEl.id = 'stageShake';
            stageShakeEl.className = 'stage-shake';
            while (stageCanvas.firstChild) {
              stageShakeEl.appendChild(stageCanvas.firstChild);
            }
            // Lapisan settle membungkus shake: tiap ganti adegan kamera
            // mendorong 1,7% lalu mereda, terpisah dari drift yang berjalan terus.
            var stageSettleEl = document.createElement('div');
            stageSettleEl.id = 'stageSettle';
            stageSettleEl.className = 'stage-settle';
            stageSettleEl.appendChild(stageShakeEl);
            stageCameraEl.appendChild(stageSettleEl);
            stageCanvas.appendChild(stageCameraEl);

            var stageVignetteEl = document.createElement('div');
            stageVignetteEl.className = 'stage-light stage-vignette';
            stageVignetteEl.setAttribute('aria-hidden', 'true');
            stageCanvas.appendChild(stageVignetteEl);

            var stageSweepEl = document.createElement('div');
            stageSweepEl.className = 'stage-light stage-sweep';
            stageSweepEl.setAttribute('aria-hidden', 'true');
            stageCanvas.appendChild(stageSweepEl);

            // Grain dari canvas kecil, dijadikan latar elemen lewat data URI
            // (diizinkan CSP: img-src 'self' data: blob:). Sumbernya tetap
            // canvas, jadi tidak ada aset biner baru di repo.
            var grainTileEl = document.createElement('canvas');
            grainTileEl.width = 96;
            grainTileEl.height = 96;
            var grainCtxEl = grainTileEl.getContext('2d');
            if (grainCtxEl) {
              var grainImg = grainCtxEl.createImageData(96, 96);
              var grainSeed = 20261213;
              for (var gi = 0; gi < grainImg.data.length; gi += 4) {
                grainSeed = (grainSeed * 1103515245 + 12345) & 0x7fffffff;
                var gv = 128 + ((grainSeed / 0x7fffffff) * 2 - 1) * 44;
                grainImg.data[gi] = gv;
                grainImg.data[gi + 1] = gv;
                grainImg.data[gi + 2] = gv;
                grainImg.data[gi + 3] = 255;
              }
              grainCtxEl.putImageData(grainImg, 0, 0);
              var stageGrainEl = document.createElement('div');
              stageGrainEl.className = 'stage-light stage-grain';
              stageGrainEl.setAttribute('aria-hidden', 'true');
              stageGrainEl.style.setProperty('--grain-image', 'url(' + grainTileEl.toDataURL('image/png') + ')');
              stageCanvas.appendChild(stageGrainEl);
            }

            var stageLeakEl = document.createElement('div');
            stageLeakEl.className = 'stage-light stage-leak';
            stageLeakEl.setAttribute('aria-hidden', 'true');
            stageCanvas.appendChild(stageLeakEl);

            // Debu dibuang: titik-titik terang membuat latar terasa rame dan
            // melawan kesan bersih. Kalau nanti dihidupkan lagi, buat lewat
            // lapisan yang tidak menambah titik di bidang kosong.

            // Nafas eksposur paling atas: lapisan gelap tipis yang opacity-nya
            // berayun ~1%, meniru fluktuasi cahaya pada film.
            var stageExposureEl = document.createElement('div');
            stageExposureEl.className = 'stage-light stage-exposure';
            stageExposureEl.setAttribute('aria-hidden', 'true');
            stageCanvas.appendChild(stageExposureEl);
          }
          stagePlaceholder = document.getElementById('stagePlaceholder');
          stageProgressFill = document.getElementById('stageProgressFill');
          stageLoadingOverlay = document.getElementById('stageLoadingOverlay');
          stageLoadingText = document.getElementById('stageLoadingText');
          iconFoleyLiveBadge = document.getElementById('iconFoleyLiveBadge');
          iconFoleyLiveText = document.getElementById('iconFoleyLiveText');
          sceneLayers = Array.prototype.slice.call(document.querySelectorAll('.scene-layer'));
          motionOptionsEl = document.getElementById('motionOptions');
          templateForm = document.getElementById('templateForm');
          sceneInputs = Array.prototype.slice.call(document.querySelectorAll('[data-scene-input]'));
          sceneIconSelects = Array.prototype.slice.call(document.querySelectorAll('[data-scene-icon-select]'));
          sceneIconShuffleBtns = Array.prototype.slice.call(document.querySelectorAll('[data-scene-icon-shuffle]'));
          sceneIconPreviews = [];
          for (var pIdx = 0; pIdx < SCENES.length; pIdx++) {
            sceneIconPreviews.push(document.getElementById('iconPreview' + pIdx));
          }
          cycleHookBtn = document.getElementById('cycleHookBtn');
          cycleHookIndexEl = document.getElementById('cycleHookIndex');
          resetTemplateBtn = document.getElementById('resetTemplateBtn');
          surpriseThemeBtn = document.getElementById('surpriseThemeBtn');
          shuffleThemeBtn = document.getElementById('shuffleThemeBtn');
          saveThemeBtn = document.getElementById('saveThemeBtn');
          customThemeInput = document.getElementById('customThemeInput');
          dailyThemeSelect = document.getElementById('dailyThemeSelect');
          captionPlatformBtns = Array.prototype.slice.call(document.querySelectorAll('[data-caption-platform]'));
          quickHookSelect = document.getElementById('quickHookSelect');
          quickHookGroup = document.getElementById('quickHookGroup');
          applyCustomThemeBtn = document.getElementById('applyCustomThemeBtn');
          inspectorColumn = document.getElementById('inspectorColumn');
          openAdvancedBtn = document.getElementById('openAdvancedBtn');
          resultOpenAdvancedBtn = document.getElementById('resultOpenAdvancedBtn');
          closeAdvancedBtn = document.getElementById('closeAdvancedBtn');
          openHistoryBtn = document.getElementById('openHistoryBtn');
          closeHistoryBtn = document.getElementById('closeHistoryBtn');
          historyBtnLabel = document.getElementById('historyBtnLabel');
          historyBody = document.getElementById('historyBody');
          historyListEl = document.getElementById('historyList');
          historyEmptyState = document.getElementById('historyEmptyState');
          historyFeedbackEl = document.getElementById('historyFeedback');
          stageColumn = document.getElementById('stageColumn');
          videoFeedbackActions = document.getElementById('videoFeedbackActions');
          videoResultBody = document.getElementById('videoResultBody');
          videoResultStatus = document.getElementById('videoResultStatus');
          videoResultTheme = document.getElementById('videoResultTheme');
          videoResultSpecs = document.getElementById('videoResultSpecs');
          videoResultSavedFile = document.getElementById('videoResultSavedFile');
          resultDownloadLabel = document.getElementById('resultDownloadLabel');
          dismissVideoResultBtn = document.getElementById('dismissVideoResultBtn');
          newVideoBtn = document.getElementById('newVideoBtn');
          copyCaptionBtn = document.getElementById('copyCaptionBtn');
          copyCaptionLabel = document.getElementById('copyCaptionLabel');
          shareVideoBtn = document.getElementById('shareVideoBtn');
          shareVideoLabel = document.getElementById('shareVideoLabel');
          resultShareNote = document.getElementById('resultShareNote');
          exportCheckBanner = document.getElementById('exportCheckBanner');
          exportCheckIssues = document.getElementById('exportCheckIssues');
          proceedExportBtn = document.getElementById('proceedExportBtn');
          fixExportIssuesBtn = document.getElementById('fixExportIssuesBtn');
          dismissExportCheckBtn = document.getElementById('dismissExportCheckBtn');
          inspectorBody = document.getElementById('inspectorBody');
          inspectorTabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-inspector-tab]'));
          inspectorTabPanels = Array.prototype.slice.call(document.querySelectorAll('[data-inspector-panel]'));
          moodBtns = Array.prototype.slice.call(document.querySelectorAll('[data-mood-btn]'));
          moodDescText = document.getElementById('moodDescText');
          soundKitBtns = Array.prototype.slice.call(document.querySelectorAll('[data-sound-kit-btn]'));
          soundKitDescText = document.getElementById('soundKitDescText');
          soundKitActiveBadge = document.getElementById('soundKitActiveBadge');
          shuffleSoundBtn = document.getElementById('shuffleSoundBtn');
          toggleIconFoleyBtn = document.getElementById('toggleIconFoleyBtn');
          toggleIconFoleyLabel = document.getElementById('toggleIconFoleyLabel');
          activeThemeTitleEl = document.getElementById('activeThemeTitle');
          activeThemeMetaEl = document.getElementById('activeThemeMeta');
          themeFeedbackEl = document.getElementById('themeFeedback');
          favoriteCountEl = document.getElementById('favoriteCount');
          favoriteEmptyEl = document.getElementById('favoriteEmpty');
          favoriteListEl = document.getElementById('favoriteList');
          qualityListEl = document.getElementById('qualityList');
          qualityScoreEl = document.getElementById('qualityScore');
          customThemeFeedbackEl = document.getElementById('customThemeFeedback');
          shariaQcStatusBadge = document.getElementById('shariaQcStatusBadge');
          qcThemesCheckedEl = document.getElementById('qcThemesChecked');
          qcThemesReplacedEl = document.getElementById('qcThemesReplaced');
          qcIconsRemovedEl = document.getElementById('qcIconsRemoved');
          qcTermsBlockedEl = document.getElementById('qcTermsBlocked');
          qcAudioCaptionNoteEl = document.getElementById('qcAudioCaptionNote');
          qcIssuesListEl = document.getElementById('qcIssuesList');
          replayBtn = document.getElementById('replayBtn');
          stagePlayLabel = document.getElementById('stagePlayLabel');
          stageIconPlay = document.getElementById('stageIconPlay');
          stageIconPause = document.getElementById('stageIconPause');
          surpriseChipBtns = Array.prototype.slice.call(document.querySelectorAll('[data-surprise-chip]'));
          recordModeBtn = document.getElementById('recordModeBtn');
          recordStartBtn = document.getElementById('recordStartBtn');
          recordReplayBtn = document.getElementById('recordReplayBtn');
          recordExitReadyBtn = document.getElementById('recordExitReadyBtn');
          recordExitDoneBtn = document.getElementById('recordExitDoneBtn');
          togglePlayBtn = document.getElementById('togglePlayBtn');
          togglePlayLabel = document.getElementById('togglePlayLabel');
          iconPause = document.getElementById('iconPause');
          iconPlay = document.getElementById('iconPlay');
          activeSceneLabel = document.getElementById('activeSceneLabel');
          clockDisplay = document.getElementById('clockDisplay');
          scrubberBar = document.getElementById('scrubberBar');
          scrubberFill = document.getElementById('scrubberFill');
          scrubberThumb = document.getElementById('scrubberThumb');
          sceneListEl = document.getElementById('sceneList');
          styleOptionsEl = document.getElementById('styleOptions');
          surpriseVisualBtn = document.getElementById('surpriseVisualBtn');
          shuffleVisualBtn = document.getElementById('shuffleVisualBtn');
          saveFavoriteVisualBtn = document.getElementById('saveFavoriteVisualBtn');
          returnFavoriteVisualBtn = document.getElementById('returnFavoriteVisualBtn');
          activeVisualNameEl = document.getElementById('activeVisualName');
          activeVisualDescEl = document.getElementById('activeVisualDesc');
          activeVisualFavTagEl = document.getElementById('activeVisualFavTag');
          visualFeedbackEl = document.getElementById('visualFeedback');
          stageStepBar = document.getElementById('stageStepBar');
          stageToggleBtn = document.getElementById('stageToggleBtn');
          stageToggleRipple = document.getElementById('stageToggleRipple');
          stageToggleText = document.getElementById('stageToggleText');
          stageBgVariation = document.getElementById('stageBgVariation');
          stageAnchorTrack = document.getElementById('stageAnchorTrack');
          stageAnchorLine = document.getElementById('stageAnchorLine');
          stageAnchorDot = document.getElementById('stageAnchorDot');
          stageTransitionOverlay = document.getElementById('stageTransitionOverlay');
          hookPointerCursor = document.getElementById('hookPointerCursor');
          hookChatBubble = document.getElementById('hookChatBubble');
          hookChatText = document.getElementById('hookChatText');
          hookCommentBox = document.getElementById('hookCommentBox');
          hookCommentText = document.getElementById('hookCommentText');
          sceneTerminalEls = [];
          for (var tIdx = 0; tIdx < SCENES.length; tIdx++) {
            sceneTerminalEls.push(document.getElementById('sceneTerminal' + tIdx));
          }
          scene2StrikeChip = document.getElementById('scene2StrikeChip');
          scene2StrikeText = document.getElementById('scene2StrikeText');
          scene2BalanceSvg = document.getElementById('scene2BalanceSvg');
          scene3CounterNum = document.getElementById('scene3CounterNum');
          scene3CounterUnit = document.getElementById('scene3CounterUnit');
          scene4BarEls = Array.prototype.slice.call(document.querySelectorAll('[data-stepbar]'));
          scene4BarCaption = document.getElementById('scene4BarCaption');
          scene5Stamp = document.getElementById('scene5Stamp');
          scene6ShutterBadge = document.getElementById('scene6ShutterBadge');
          scene6ShutterText = document.getElementById('scene6ShutterText');
          pstepBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-pstep]'));
          pstepLinks = Array.prototype.slice.call(document.querySelectorAll('[data-plink]'));
          toggleSoundBtn = document.getElementById('toggleSoundBtn');
          toggleSoundLabel = document.getElementById('toggleSoundLabel');
          soundWavePath = document.getElementById('soundWavePath');
          soundMutePath = document.getElementById('soundMutePath');
          exportVideoBtn = document.getElementById('exportVideoBtn');
          exportVideoLabel = document.getElementById('exportVideoLabel');
          exportWebmBtn = document.getElementById('exportWebmBtn');
          exportWebmLabel = document.getElementById('exportWebmLabel');
          narrationFileInput = document.getElementById('narrationFileInput');
          narrationUploadBtn = document.getElementById('narrationUploadBtn');
          narrationStatus = document.getElementById('narrationStatus');
          narrationStatusName = document.getElementById('narrationStatusName');
          narrationClearBtn = document.getElementById('narrationClearBtn');
          voBody = document.getElementById('voBody');
          voReplayBtn = document.getElementById('voReplayBtn');
          voReplayBtnLabel = document.getElementById('voReplayBtnLabel');
          voSlideListEl = document.getElementById('voSlideList');
          voSourceNote = document.getElementById('voSourceNote');
          voPaceCheckBtn = document.getElementById('voPaceCheckBtn');
          voPaceStatus = document.getElementById('voPaceStatus');
          voRecordStatus = document.getElementById('voRecordStatus');
          voCopyScriptBtn = document.getElementById('voCopyScriptBtn');
          voCopyAgentBtn = document.getElementById('voCopyAgentBtn');
          voMaskRow = document.getElementById('voMaskRow');
          voScriptFallback = document.getElementById('voScriptFallback');
          voSyncNote = document.getElementById('voSyncNote');
          voSceneListEl = document.getElementById('voSceneList');
          voStateBadge = document.getElementById('voStateBadge');
          voVolumeSlider = document.getElementById('voVolumeSlider');
          voVolumeVal = document.getElementById('voVolumeVal');
          voSoundKitVolumeSlider = document.getElementById('voSoundKitVolumeSlider');
          voSoundKitVolumeVal = document.getElementById('voSoundKitVolumeVal');
          videoProgressBox = document.getElementById('videoProgressBox');
          videoProgressText = document.getElementById('videoProgressText');
          videoProgressPct = document.getElementById('videoProgressPct');
          videoProgressFill = document.getElementById('videoProgressFill');
          videoProgressHint = document.getElementById('videoProgressHint');
          videoResultWakeWarning = document.getElementById('videoResultWakeWarning');
          cancelVideoExportBtn = document.getElementById('cancelVideoExportBtn');
          videoFeedback = document.getElementById('videoFeedback');
          videoFeedbackText = document.getElementById('videoFeedbackText');
          videoManualDownloadLink = document.getElementById('videoManualDownloadLink');
          exportFramesBtn = document.getElementById('exportFramesBtn');
          exportFramesLabel = document.getElementById('exportFramesLabel');
          exportFeedback = document.getElementById('exportFeedback');
          exportFeedbackText = document.getElementById('exportFeedbackText');
          openPreviewBtn = document.getElementById('openPreviewBtn');
          previewModal = document.getElementById('previewModal');
          modalTitle = document.getElementById('modalTitle');
          modalFrameTabs = document.getElementById('modalFrameTabs');
          modalImage = document.getElementById('modalImage');
          closeModalBtn = document.getElementById('closeModalBtn');
          previewModalNote = document.getElementById('previewModalNote');
          langToggleBtns = Array.prototype.slice.call(document.querySelectorAll('[data-lang-btn]'));
          pwaStatusBanner = document.getElementById('pwaStatusBanner');
          pwaStatusText = document.getElementById('pwaStatusText');
          pwaStatusActions = document.getElementById('pwaStatusActions');
          pwaInstallBtn = document.getElementById('pwaInstallBtn');
          pwaDismissBtn = document.getElementById('pwaDismissBtn');
        }

        function removeClasses(el, classNames) {
          if (!el || !el.classList) return;
          for (var i = 0; i < classNames.length; i++) {
            el.classList.remove(classNames[i]);
          }
        }

        function setClassState(el, className, active) {
          if (!el || !el.classList) return;
          if (active) {
            el.classList.add(className);
          } else {
            el.classList.remove(className);
          }
        }

        function scheduleFrame(fn) {
          if (typeof window.requestAnimationFrame === 'function') {
            return window.requestAnimationFrame(fn);
          }
          return window.setTimeout(function () {
            fn(Date.now());
          }, 16);
        }

        function cancelFrame(id) {
          if (id === null || id === undefined) return;
          if (typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(id);
          } else {
            window.clearTimeout(id);
          }
        }

        function safeOn(target, eventName, handler) {
          if (!target || typeof target.addEventListener !== 'function') return;
          target.addEventListener(eventName, function (e) {
            try {
              handler(e);
            } catch (_) {
              // Prevent uncaught event-handler exceptions on restricted browsers
            }
          });
        }

        // 10 Visual Style Palettes (Colors, Icon Strokes, Shapes, Subtle Texture & Motion Feel Only)
        var FAVORITE_VISUAL_STORAGE_KEY = 'mg_favorite_visual_style_v1';


        // Player State
        var elapsedMs = 0;
        var isPlaying = true;
        var isRecordMode = false;
        var recordDoneTimer = null;
        var currentHookIndex = 0;
        var currentVisualStyle = 'warm';
        // Durasi pilihan pengguna. 0 berarti ikut tema.
        var DURATION_OVERRIDE_KEY = 'mg_duration_override_v1';
        var durationOverrideMs = 0;
        var voTimelineActive = false;
        var voBaseDurationMs = 0;
        var voBoundariesMs = [];
        var voAutoStartsMs = [];
        var voSyncNoteKey = '';
        var voDuckEnvelope = null;
        var voDuckEnvelopeBuffer = null;
        var voIsReplaying = false;
        var voClipSceneIdx = -1;
        var durationSelectEl = null;
        var durationHintEl = null;
        var favoriteVisualStyle = 'warm';
        var currentMotionPreset = 'classic';
        var MOTION_PRESET_STORAGE_KEY = 'mg_motion_preset_v1';
        // 'gambar' = ilustrasi SVG yang dirakit dari naskah, 'off' = tampilan ikon klasik.
        var PICTURE_MODES = ['gambar', 'off'];
        var pictureMode = 'gambar';
        // Satu angka menentukan latar, komposisi, transisi, dan cuaca video.
        var pictureSeed = 1;
        var PICTURE_STORAGE_KEY = 'mg_script_picture_v1';
        var pictureOptionBtns = [];
        var motionOptionsEl = null;
        var motionOptionBtns = [];
        var visualShuffleBag = [];
        var vibeStyleShuffleBag = [];
        var vibeMotionShuffleBag = [];
        var lastVibeStyle = '';
        var lastVibeMotion = '';
        var visualFeedbackTimer = null;
        var activeIndex = -1;
        var lastFrameTime = null;
        var rafId = null;
        var exitTimer = null;
        var enterTimer = null;
        var sceneRows = [];
        var sceneNameEls = [];
        var lastExportDataUrl = '';
        var lastExportTitle = '';
        var lastBatchExports = [];
        var isExportingFrames = false;

        // Minimalist Motion & Non-Musical Transition Sound State
        var soundEnabled = true;
        var stageToggleManualOverride = false;
        var stageToggleAutoFired = false;
        var firedCueMap = {};
        var activeHeadlineWordEls = [];
        var lastHighlightSceneIdx = -1;
        var lastHighlightWordIdx = -1;

        // Dynamic Theme-Driven Motion Design Profile (All 8 Categories + Synchronized Foley Timeline)
        var MOTION_MOOD_STORAGE_KEY = 'mg_motion_mood_v1';
        var selectedMotionMood = 'auto';
        var activeMotionProfile = null;
        var transitionOverlayTimer = null;
        var lastCounterShown = -1;
        var lastTerminalLengths = [-1, -1, -1, -1, -1, -1];

        function loadSavedMotionMood() {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              var saved = window.localStorage.getItem(MOTION_MOOD_STORAGE_KEY);
              if (saved === 'auto' || saved === 'snappy' || saved === 'calm' || saved === 'focus') {
                selectedMotionMood = saved;
              }
            }
          } catch (_) {}
        }





        function resolveEffectiveMood(cat, styleId, themeText) {
          if (selectedMotionMood === 'snappy' || selectedMotionMood === 'calm' || selectedMotionMood === 'focus') {
            return selectedMotionMood;
          }
          var fromText = detectMoodFromText(String(themeText || '').toLowerCase());
          if (fromText) return fromText;
          var style = styleId || currentVisualStyle || 'warm';
          if (style === 'modern' || style === 'playful-clean' || cat === 'time') return 'snappy';
          if (style === 'editorial' || style === 'warm-paper' || cat === 'finance') return 'focus';
          return 'calm';
        }




        function buildThemeMotionProfile(themeTitle, styleId, themeTexts, langOverride) {
          var defaultTitle = t('daily.defaultThemeTitle', null, langOverride) || DEFAULT_THEME_META.title;
          var titleStr = String(themeTitle || (typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : '') || defaultTitle);
          var sceneTexts = Array.isArray(themeTexts) && themeTexts.length
            ? themeTexts
            : SCENES.map(function (s) { return s.text || ''; });
          var allText = titleStr + ' ' + sceneTexts.join(' ');
          var cat = typeof detectThemeCategory === 'function' ? detectThemeCategory(allText) : 'home';
          var seed = hashThemeSeed(titleStr + '|' + (styleId || currentVisualStyle || 'warm'));
          var effectiveMood = resolveEffectiveMood(cat, styleId, allText);

          // Extract real number from theme or hook/steps for Animated Number Counter
          var numMatch = allText.match(/\b(\d{1,3})\s*(menit|mnt|min|mins|minute|minutes|langkah|step|steps|pos|bucket|buckets|area|hari|day|days|tugas|task|tasks|persen|percent|%)\b/i);
          var counterTarget = 15;
          var counterUnit = t('stage.motionWidgets.counterUnits.minutesFocus') || 'MENIT FOKUS';
          if (numMatch) {
            var parsedNum = parseInt(numMatch[1], 10);
            if (!isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 100) {
              counterTarget = parsedNum === 1 ? 15 : parsedNum;
              var rawUnit = String(numMatch[2] || '').toUpperCase();
              if (rawUnit === 'MNT' || rawUnit === 'MENIT' || rawUnit === 'MIN' || rawUnit === 'MINS' || rawUnit === 'MINUTE' || rawUnit === 'MINUTES') {
                counterUnit = t('stage.motionWidgets.counterUnits.minutesFocus') || 'MENIT FOKUS';
              } else if (rawUnit === 'POS' || rawUnit === 'BUCKET' || rawUnit === 'BUCKETS') {
                counterUnit = t('stage.motionWidgets.counterUnits.mainBuckets') || 'POS UTAMA';
              } else if (rawUnit === 'HARI' || rawUnit === 'DAY' || rawUnit === 'DAYS') {
                counterUnit = t('stage.motionWidgets.counterUnits.routineDays') || 'HARI RUTIN';
              } else if (rawUnit === '%' || rawUnit === 'PERSEN' || rawUnit === 'PERCENT') {
                counterUnit = t('stage.motionWidgets.counterUnits.percentOrganized') || '% TERATUR';
              } else {
                counterUnit = t('stage.motionWidgets.counterUnits.quickMinutes') || 'MENIT CEPAT';
              }
            }
          } else if (cat === 'finance') {
            counterTarget = 30;
            counterUnit = t('stage.motionWidgets.counterUnits.percentSaved') || '% LEBIH HEMAT';
          } else if (cat === 'kitchen') {
            counterTarget = 15;
            counterUnit = t('stage.motionWidgets.counterUnits.minutesReady') || 'MENIT SIAP';
          } else if (cat === 'kids') {
            counterTarget = 10;
            counterUnit = t('stage.motionWidgets.counterUnits.minutesCalm') || 'MENIT TENANG';
          }

          // Background variation: Scrapbook paper texture vs thin curved accent lines
          var style = styleId || currentVisualStyle || 'warm';
          var preferScrapbook = (style === 'warm' || style === 'storybook' || style === 'warm-paper' || style === 'soft-retro')
            ? (seed % 3 !== 0)
            : (seed % 3 === 0);
          if (selectedMotionMood === 'calm') {
            preferScrapbook = true;
          } else if (selectedMotionMood === 'focus') {
            preferScrapbook = false;
          }
          var bgVariation = preferScrapbook ? 'scrapbook' : 'curved';

          // Dynamic Snappy Transitions across the 5 scene switches: Whip-Slide, Color-Flip, Iris Circle Expand
          var transitions;
          if (selectedMotionMood === 'snappy') {
            transitions = ['whip-slide', 'morph', 'color-flip', 'whip-slide', 'morph'];
          } else if (selectedMotionMood === 'calm') {
            transitions = ['morph', 'iris-expand', 'morph', 'color-flip', 'iris-expand'];
          } else if (selectedMotionMood === 'focus') {
            transitions = ['morph', 'whip-slide', 'morph', 'color-flip', 'iris-expand'];
          } else {
            var transitionSets = [
              ['morph', 'color-flip', 'whip-slide', 'morph', 'color-flip'],
              ['color-flip', 'morph', 'iris-expand', 'morph', 'whip-slide'],
              ['iris-expand', 'morph', 'color-flip', 'whip-slide', 'morph']
            ];
            transitions = transitionSets[seed % transitionSets.length];
          }

          // Context-aware localized labels per theme category
          var widgetCat = resolveWidgetCategory(cat);
          var wKey = 'stage.motionWidgets.' + widgetCat + '.';
          var chatBubbleText = t(wKey + 'chatBubble', null, langOverride) || t('stage.motionWidgets.default.chatBubble', null, langOverride) || 'Mulai dari 1 langkah?';
          var commentPlaceholder = t(wKey + 'commentPlaceholder', null, langOverride) || t('stage.motionWidgets.default.commentPlaceholder', null, langOverride) || 'Coba satu langkah dulu...';
          var strikeWord = t(wKey + 'strikeWord', null, langOverride) || t('stage.motionWidgets.default.strikeWord', null, langOverride) || 'Kerjakan semua sekaligus';
          var barCaption = t(wKey + 'barCaption', null, langOverride) || t('stage.motionWidgets.default.barCaption', null, langOverride) || 'Progres bertahap';
          var stampText = t(wKey + 'stampText', null, langOverride) || t('stage.motionWidgets.default.stampText', null, langOverride) || '1 LANGKAH CUKUP';
          var ctaLockText = t(wKey + 'ctaLockText', null, langOverride) || t('stage.motionWidgets.default.ctaLockText', null, langOverride) || 'SIMPAN BESOK';

          var shortThemeTag = buildShortThemeTag(titleStr);
          var fallbackTag = t('stage.motionWidgets.terminalFallbackTag') || '15 menit';
          var rawTermLines = getI18nValue(currentLang, 'stage.motionWidgets.terminalLines');
          var terminalLines;
          if (Array.isArray(rawTermLines) && rawTermLines.length === 6) {
            terminalLines = rawTermLines.map(function (ln) {
              return String(ln).split('{tag}').join(shortThemeTag || fallbackTag);
            });
          } else {
            terminalLines = [
              '> fokus: ' + (shortThemeTag || fallbackTag),
              '> ubah: cara pandang',
              '> langkah 01/03 \u00B7 mulai',
              '> langkah 02/03 \u00B7 proses',
              '> langkah 03/03 \u00B7 kunci',
              '> selesai: simpan cepat'
            ];
          }

          return {
            category: cat,
            widgetCat: widgetCat,
            mood: effectiveMood,
            seed: seed,
            bgVariation: bgVariation,
            transitions: transitions,
            chatBubbleText: chatBubbleText,
            commentPlaceholder: commentPlaceholder,
            strikeWord: strikeWord,
            counterTarget: counterTarget,
            counterUnit: counterUnit,
            barCaption: barCaption,
            stampText: stampText,
            ctaLockText: ctaLockText,
            terminalLines: terminalLines
          };
        }

        function getActiveMotionProfile() {
          if (!activeMotionProfile) {
            activeMotionProfile = buildThemeMotionProfile(
              typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : DEFAULT_THEME_META.title,
              currentVisualStyle
            );
          }
          return activeMotionProfile;
        }

        function getTransitionTypeForScene(sceneIdx) {
          if (sceneIdx <= 0) return 'whip-slide';
          var prof = getActiveMotionProfile();
          var list = prof && prof.transitions ? prof.transitions : ['whip-slide', 'color-flip', 'whip-slide', 'iris-expand', 'color-flip'];
          return list[(sceneIdx - 1) % list.length] || 'whip-slide';
        }

        // =========================================================================
        // SOUND MOTION KIT ENGINE (6 Strictly Non-Musical Tactile Foley Kits)
        // =========================================================================
        var SOUND_KIT_STORAGE_KEY = 'mg_sound_motion_kit_v1';
        var SOUND_DENSITY_STORAGE_KEY = 'mg_sound_density_v1';
        var selectedSoundKit = 'auto';
        var selectedSoundDensity = DEFAULT_SOUND_DENSITY;
        var soundVariationSeed = 1;



        var ICON_FOLEY_STORAGE_KEY = 'mg_studio_icon_foley_v1';
        var iconFoleyEnabled = true;
        var iconFoleyBadgeTimer = null;




        function showIconFoleyLiveBadge(sfxType, durSec, explicitLabel) {
          if (!iconFoleyEnabled || !soundEnabled || !iconFoleyLiveBadge || !iconFoleyLiveText) return;
          var info = ICON_FOLEY_BY_SFX[sfxType] || null;
          var label = getLocalizedIconFoleyLabel(sfxType) || explicitLabel || (info ? info.label : '');
          if (!label) return;
          iconFoleyLiveText.textContent = t('stage.iconFoleyActive', { label: label }) || ('Icon Foley aktif: ' + label);
          iconFoleyLiveBadge.classList.add('is-visible');
          if (iconFoleyBadgeTimer) {
            clearTimeout(iconFoleyBadgeTimer);
          }
          var holdMs = Math.max(1100, Math.min(2600, Math.round(((durSec || (info ? info.durSec : 1.6)) + 0.15) * 1000)));
          iconFoleyBadgeTimer = setTimeout(function () {
            hideIconFoleyLiveBadge();
          }, holdMs);
        }

        function hideIconFoleyLiveBadge() {
          if (iconFoleyBadgeTimer) {
            clearTimeout(iconFoleyBadgeTimer);
            iconFoleyBadgeTimer = null;
          }
          if (iconFoleyLiveBadge) {
            iconFoleyLiveBadge.classList.remove('is-visible');
          }
        }

        function loadSavedIconFoley() {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              var saved = window.localStorage.getItem(ICON_FOLEY_STORAGE_KEY);
              if (saved === '0' || saved === 'false') {
                iconFoleyEnabled = false;
              } else if (saved === '1' || saved === 'true') {
                iconFoleyEnabled = true;
              }
            }
          } catch (_) {}
        }

        function syncIconFoleyUI() {
          if (toggleIconFoleyBtn) {
            setClassState(toggleIconFoleyBtn, 'is-active', !!iconFoleyEnabled);
            toggleIconFoleyBtn.setAttribute('aria-pressed', iconFoleyEnabled ? 'true' : 'false');
          }
          if (toggleIconFoleyLabel) {
            toggleIconFoleyLabel.textContent = iconFoleyEnabled
              ? (t('studio.iconFoleyOn') || 'Icon Foley: Aktif')
              : (t('studio.iconFoleyOff') || 'Icon Foley: Nonaktif');
          }
        }

        function loadSavedSoundKit() {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              var saved = window.localStorage.getItem(SOUND_KIT_STORAGE_KEY);
              if (saved === 'auto' || SOUND_MOTION_KITS[saved]) {
                selectedSoundKit = saved;
              }
            }
          } catch (_) {}
          loadSavedIconFoley();
        }



        function resolveEffectiveSoundKit(themeTitle) {
          if (selectedSoundKit && selectedSoundKit !== 'auto' && SOUND_MOTION_KITS[selectedSoundKit]) {
            return selectedSoundKit;
          }
          var titleStr = String(themeTitle || (typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : '') || DEFAULT_THEME_META.title);
          var sceneText = SCENES.map(function (s) { return s.text || ''; }).join(' ');
          return detectSoundKitFromTheme(titleStr, sceneText);
        }

        // Udara ruangan terus-menerus milik tampilan klasik. Gambar naskah punya
        // suasana sendiri yang datang dan pergi, jadi heningnya benar-benar hening.
        function getRoomAir() {
          var air = getActiveSoundKitConfig().ambience || { hp: 85, lp: 640, gain: 0.036 };
          return isPictureMode() ? { hp: air.hp, lp: air.lp, gain: 0 } : air;
        }

        function getActiveSoundKitConfig() {
          var id = resolveEffectiveSoundKit();
          return SOUND_MOTION_KITS[id] || SOUND_MOTION_KITS.clean;
        }


        // Waktu cue dasar (timeline 20 dtk) dipetakan ke batas adegan aktif.
        // Tanpa VO hasilnya identik dengan penskalaan linear lama.
        function mapSfxBaseMs(baseMs) {
          if (!voTimelineActive || voBoundariesMs.length !== SCENES.length + 1) {
            return baseMs * (TOTAL_DURATION_MS / BASE_DURATION_MS);
          }
          var frac = baseMs / BASE_DURATION_MS;
          for (var i = 0; i < SCENE_FRACTIONS.length - 1; i++) {
            var f0 = SCENE_FRACTIONS[i];
            var f1 = SCENE_FRACTIONS[i + 1];
            if (frac >= f0 && frac < f1) {
              var local = (frac - f0) / (f1 - f0);
              return voBoundariesMs[i] + local * (voBoundariesMs[i + 1] - voBoundariesMs[i]);
            }
          }
          return TOTAL_DURATION_MS;
        }

        function buildDynamicSfxTimeline() {
          if (isPictureMode()) {
            return buildPictureCues(Object.assign(pictureParams(), { density: selectedSoundDensity, kit: getActiveSoundKitConfig(), soundSeed: soundVariationSeed }));
          }
          var prof = getActiveMotionProfile();
          var kit = getActiveSoundKitConfig();
          var tr = prof.transitions || ['whip-slide', 'color-flip', 'whip-slide', 'iris-expand', 'color-flip'];
          var titleStr = typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : DEFAULT_THEME_META.title;
          var prng = createSeededRand(hashThemeSeed(titleStr + '|' + kit.id + '|v' + soundVariationSeed + '|' + selectedSoundDensity));
          var voiceState = { lastVoice: null, voiceCounts: {}, whooshCount: 0 };

          function pickVoice(slotName, allowWhoosh) {
            var list = kit.slots[slotName];
            var fallback = slotName === 'transSoft' ? null : kit.slots.transSoft;
            return pickCueVoice(list, fallback, {
              state: voiceState,
              allowWhoosh: !!allowWhoosh,
              prng: prng
            });
          }

          function transSlot(trName) {
            return trName === 'color-flip' ? 'transFlip' : 'transWhip';
          }

          // Max 2-3 foley accents per scene, strictly synchronized with visual beats
          var plan = [
            // Scene 1 (0 - 3000ms): 3 accents (UI click, chat bubble land, headline/terminal text appear)
            { id: 's1-click', ms: 255, slot: 'hookClick', moment: 'Kartu & toggle hook', jitter: 16, panBias: -0.22, lock: false },
            { id: 's1-bubble', ms: 810, slot: 'bubblePop', moment: 'Bubble mendarat', jitter: 28, panBias: 0.24, lock: false },
            { id: 's1-text', ms: 1320, slot: 'textAppear', moment: 'Teks muncul', jitter: 30, panBias: -0.14, lock: false },

            // Scene 2 (3000 - 7000ms): 3 accents (transition, strikethrough wipe, balance scale land)
            { id: 'tr-0-1', ms: 3000, slot: transSlot(tr[0]), moment: 'Transisi Scene 1->2', jitter: 0, panBias: -0.18, lock: true },
            { id: 's2-strike', ms: 3680, slot: 'strikeWipe', moment: 'Garis coret teks', jitter: 24, panBias: 0.22, lock: false },
            { id: 's2-balance', ms: 4560, slot: 'balanceSettle', moment: 'Kartu timbangan mendarat', jitter: 28, panBias: -0.16, lock: false },

            // Scene 3 (7000 - 10333ms): 3 accents (transition, counter climb, counter lock)
            { id: 'tr-1-2', ms: 7000, slot: transSlot(tr[1]), moment: 'Transisi Scene 2->3', jitter: 0, panBias: 0.18, lock: true },
            { id: 's3-count-1', ms: 7600, slot: 'counterTick', moment: 'Angka berjalan', jitter: 24, panBias: -0.2, lock: false },
            { id: 's3-count-2', ms: 8040, slot: 'counterLock', moment: 'Angka berhenti', jitter: 22, panBias: 0.18, lock: false },

            // Scene 4 (10333 - 13667ms): 3 accents (transition, stepped bar climb, bar card land)
            { id: 'tr-2-3', ms: 10333, slot: transSlot(tr[2]), moment: 'Transisi Scene 3->4', jitter: 0, panBias: -0.16, lock: true },
            { id: 's4-bar-1', ms: 10940, slot: 'barTick', moment: 'Grafik tangga naik', jitter: 24, panBias: 0.18, lock: false },
            { id: 's4-bar-2', ms: 11460, slot: 'barLand', moment: 'Kartu bar mendarat', jitter: 22, panBias: 0.08, lock: false },

            // Scene 5 (13667 - 17000ms): 2-3 accents (transition, optional riser/lead tick, tilted stamp slam)
            { id: 'tr-3-4', ms: 13667, slot: transSlot(tr[3]), moment: 'Transisi Scene 4->5', jitter: 0, panBias: 0.15, lock: true },
            { id: 's5-lead', ms: 13980, slot: 'stampLead', moment: 'Teks pra-stempel', jitter: 18, panBias: -0.1, lock: false },
            { id: 's5-stamp', ms: 14320, slot: 'stampSlam', moment: 'Stempel muncul', jitter: 0, panBias: 0.0, lock: true },
            { id: 's5-settle', ms: 15800, slot: 'transSoft', moment: 'Sisa gerak stempel', jitter: 20, panBias: 0.0, lock: false, onlyBalanced: true },

            // Scene 6 (17000 - 20000ms): 2 accents (transition, final CTA lock)
            { id: 'tr-4-5', ms: 17000, slot: transSlot(tr[4]), moment: 'Transisi Scene 5->6', jitter: 0, panBias: -0.12, lock: true },
            { id: 's6-cta', ms: 17560, slot: 'ctaLock', moment: 'Kartu penutup CTA', jitter: 0, panBias: 0.0, lock: true }
          ];

          var keepIds = DENSITY_KEEP_IDS[selectedSoundDensity];
          if (keepIds) {
            plan = plan.filter(function (planItem) {
              return keepIds.indexOf(planItem.id) !== -1;
            });
          }
          if (selectedSoundDensity !== 'balanced') {
            plan = plan.filter(function (planItem) {
              return !planItem.onlyBalanced;
            });
          }

          var cues = [];
          var lastMs = -999;

          for (var i = 0; i < plan.length; i++) {
            var item = plan[i];
            var isTransItem = item.id.indexOf('tr-') === 0;
            var slotName = item.slot;
            // Hanya Scene 1->2 dan 4->5 yang boleh whoosh; transisi lain
            // memakai ketukan lembut transSoft.
            if (isTransItem && item.id !== 'tr-0-1' && item.id !== 'tr-3-4') {
              slotName = 'transSoft';
            }
            var allowWhoosh = !!WHOOSH_ALLOWED_IDS[item.id] && (!isTransItem || item.id === 'tr-0-1' || item.id === 'tr-3-4');
            var voice = pickVoice(slotName, allowWhoosh);
            if (!voice) continue;
            item = { id: item.id, ms: item.ms, slot: slotName, moment: item.moment, jitter: item.jitter, panBias: item.panBias, lock: item.lock };

            var jitterOffset = item.jitter > 0 ? Math.round((prng() * 2 - 1) * item.jitter) : 0;
            // Rencana cue ditulis untuk 20 dtk; tema lain menskalakan posisinya.
            var ms = mapSfxBaseMs(item.ms) + jitterOffset;

            // Enforce 150-350ms minimum silence gap between foley accents so audio stays crisp & breathable
            var minGapMs = 185 + Math.round(prng() * 55);
            if (lastMs >= 0 && ms - lastMs < minGapMs) {
              if (item.lock) {
                if (cues.length > 0 && ms - cues[cues.length - 1].ms < 165) {
                  cues.pop();
                }
              } else {
                ms = lastMs + minGapMs;
              }
            }

            if (ms > TOTAL_DURATION_MS - 180) continue;

            // Per-cue subtle randomized variation (volume, duration, light filter pitch, stereo pan)
            var volMul = 0.88 + prng() * 0.24;
            var durMul = 0.90 + prng() * 0.22;
            var pitchMul = 0.91 + prng() * 0.19;
            var panJitter = (prng() * 2 - 1) * 0.12;
            var panVal = Math.max(-0.36, Math.min(0.36, item.panBias + panJitter));
            if (item.id === 's5-stamp' || item.id === 's6-cta') {
              panVal = Math.max(-0.08, Math.min(0.08, panVal * 0.4));
            }

            cues.push({
              id: item.id,
              ms: Math.round(ms),
              sfx: voice,
              moment: item.moment,
              kit: kit.id,
              volMul: Math.round(volMul * 1000) / 1000,
              durMul: Math.round(durMul * 1000) / 1000,
              pitchMul: Math.round(pitchMul * 1000) / 1000,
              pan: Math.round(panVal * 1000) / 1000
            });
            lastMs = Math.round(ms);
          }

          // Icon Foley ikut kepadatan: Minimal 0, Seimbang maks 1 (adegan
          // terpenting), Penuh semua. Durasi maks 0,6 dtk, jarak >=300 ms dari
          // cue lain, dan dihitung dalam aturan anti-pengulangan.
          var iconMax = ICON_MAX_BY_DENSITY[selectedSoundDensity];
          if (iconFoleyEnabled && iconMax > 0 && typeof SCENES !== 'undefined' && SCENES.length) {
            var iconProfile = getIconProfile(kit.id);
            var iconCandidates = [];
            for (var sc = 0; sc < SCENES.length; sc++) {
              var sceneObj = SCENES[sc];
              if (!sceneObj) continue;
              var primaryFoley = resolveIconFoley(sceneObj.icon);
              if (!primaryFoley) continue;
              var baseIconMs = sc === 0 ? 95 : Math.round(sceneObj.startMs + 145);
              if (baseIconMs > TOTAL_DURATION_MS - 500) continue;
              iconCandidates.push({ sceneIdx: sc, foley: primaryFoley, ms: baseIconMs });
            }
            iconCandidates.sort(function (a, b) {
              return ICON_SCENE_PRIORITY.indexOf(a.sceneIdx) - ICON_SCENE_PRIORITY.indexOf(b.sceneIdx);
            });
            var placedIconCount = 0;
            for (var ic = 0; ic < iconCandidates.length; ic++) {
              if (placedIconCount >= iconMax) break;
              var cand = iconCandidates[ic];
              var chosenFoley = cand.foley;
              if ((voiceState.voiceCounts[chosenFoley.sfx] || 0) >= 3) continue;

              var iconBaseDur = chosenFoley.durSec || 1.65;
              var iVol = 0.78 + prng() * 0.14;
              var iDur = (0.94 + prng() * 0.12) * iconProfile.durScale;
              var iconDurSec = Math.min(iconProfile.maxDur, Math.round(iconBaseDur * iDur * 100) / 100);
              iDur = Math.max(0.3, Math.min(1.25, iconDurSec / iconBaseDur));
              var iPitch = 0.95 + prng() * 0.11;
              var iPan = (prng() * 2 - 1) * 0.18;

              // Cari slot minimal 300 ms dari semua cue lain; kalau bentrok
              // dengan cue sesudahnya, ikon dilewati.
              var iconMs = null;
              var tryMs = cand.ms;
              for (var gapTry = 0; gapTry < 8; gapTry++) {
                var prevCueMs = null;
                var nextCueMs = null;
                for (var q = 0; q < cues.length; q++) {
                  var qm = cues[q].ms;
                  if (qm <= tryMs) {
                    if (prevCueMs === null || qm > prevCueMs) prevCueMs = qm;
                  } else if (nextCueMs === null || qm < nextCueMs) {
                    nextCueMs = qm;
                  }
                }
                if (prevCueMs !== null && tryMs - prevCueMs < 300) {
                  tryMs = prevCueMs + 300;
                  continue;
                }
                if (nextCueMs !== null && nextCueMs - tryMs < 300) {
                  tryMs = null;
                  break;
                }
                iconMs = tryMs;
                break;
              }
              if (iconMs === null) continue;
              if (iconMs > TOTAL_DURATION_MS - 500) continue;

              // Anti-pengulangan: voice ikon juga dihitung.
              var dupNeighbor = false;
              for (var nq = 0; nq < cues.length; nq++) {
                if (cues[nq].sfx === chosenFoley.sfx && Math.abs(cues[nq].ms - iconMs) < 500) {
                  dupNeighbor = true;
                  break;
                }
              }
              if (dupNeighbor) continue;

              cues.push({
                id: 'icon-s' + (cand.sceneIdx + 1) + '-' + chosenFoley.sfx,
                ms: iconMs,
                sfx: chosenFoley.sfx,
                moment: 'Ikon ' + chosenFoley.label + ' muncul',
                iconLabel: chosenFoley.label,
                iconDurSec: iconDurSec,
                kit: kit.id,
                isIconFoley: true,
                volMul: Math.round(iVol * 1000) / 1000,
                durMul: Math.round(iDur * 1000) / 1000,
                pitchMul: Math.round(iPitch * 1000) / 1000,
                pan: Math.round(iPan * 1000) / 1000
              });
              voiceState.voiceCounts[chosenFoley.sfx] = (voiceState.voiceCounts[chosenFoley.sfx] || 0) + 1;
              voiceState.lastVoice = chosenFoley.sfx;
              placedIconCount += 1;
            }

            cues.sort(function (a, b) {
              return a.ms - b.ms;
            });
          }

          return cues;
        }

        // Complete Synchronized Non-Musical Foley Timeline (updated dynamically per theme & Sound Motion Kit)
        var TIMELINE_SFX_CUES = [];

        function playSoundKit(accentType, cueOpts, momentLabel, timeSec, isTimelineCue) {
          var kit = getActiveSoundKitConfig();
          var opts = cueOpts || { volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 };
          var tSec = typeof timeSec === 'number' && isFinite(timeSec) ? timeSec.toFixed(2) : '0.00';
          var ctxState = typeof SoundEngine !== 'undefined' && typeof SoundEngine.getState === 'function'
            ? SoundEngine.getState()
            : 'uninitialized';

          if (typeof console !== 'undefined' && typeof console.log === 'function') {
            var prefixTag = opts.isIconFoley ? '[IconFoley]' : '[SoundMotionKit]';
            console.log(
              prefixTag + ' Kit: ' + kit.fullName +
              ' | Aksen: ' + accentType +
              (momentLabel ? (' (' + momentLabel + ')') : '') +
              ' | Waktu: ' + tSec + 's' +
              ' | AudioContext: ' + ctxState +
              ' | vol=' + (opts.volMul || 1) +
              ' pitch=' + (opts.pitchMul || 1) +
              ' pan=' + (opts.pan || 0)
            );
          }

          if (opts.isIconFoley && iconFoleyEnabled && soundEnabled) {
            showIconFoleyLiveBadge(accentType, opts.iconDurSec, opts.iconLabel);
          }

          if (typeof SoundEngine !== 'undefined' && typeof SoundEngine.play === 'function') {
            SoundEngine.play(accentType, !!isTimelineCue, opts);
          }
        }

        function logDetectedSoundMood(sourceTag) {
          var kit = getActiveSoundKitConfig();
          var titleStr = typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : DEFAULT_THEME_META.title;
          if (typeof console !== 'undefined' && typeof console.log === 'function') {
            console.log(
              '[SoundMotionKit] Mood aktif: ' + kit.label +
              ' (' + kit.fullName + ')' +
              ' | Mode: ' + (selectedSoundKit === 'auto' ? 'Otomatis' : 'Manual') +
              ' | Variasi #' + soundVariationSeed +
              ' | Tema: "' + titleStr + '"' +
              (sourceTag ? (' [' + sourceTag + ']') : '')
            );
          }
        }

        function syncSoundKitUI() {
          var kit = getActiveSoundKitConfig();
          var kitMeta = getLocalizedSoundKitMeta(kit.id);
          for (var i = 0; i < soundKitBtns.length; i++) {
            var btn = soundKitBtns[i];
            var val = btn.getAttribute('data-sound-kit-btn');
            var active = val === selectedSoundKit;
            setClassState(btn, 'is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          }
          if (soundKitActiveBadge) {
            var moodText = selectedSoundKit === 'auto' ? kit.label : (kit.label + ' (Manual)');
            soundKitActiveBadge.textContent = t('studio.soundKitActiveMood', { mood: moodText }) || ('Mood aktif: ' + moodText);
          }
          if (soundKitDescText) {
            var prefix = selectedSoundKit === 'auto'
              ? (t('studio.soundKitAutoPrefix', { name: kitMeta.fullName }) || ('Otomatis (' + kitMeta.fullName + ')'))
              : kitMeta.fullName;
            var varLabel = t('studio.soundKitVariation', { seed: soundVariationSeed }) || ('Variasi #' + soundVariationSeed);
            soundKitDescText.textContent = prefix + ' \u00B7 ' + kitMeta.desc + ' \u00B7 ' + varLabel;
          }
        }

        function bindSoundKitControls() {
          loadSavedSoundKit();
          var densityBtns = Array.prototype.slice.call(document.querySelectorAll('[data-sound-density-btn]'));
          try {
            if (typeof window.localStorage !== 'undefined') {
              var savedDensity = window.localStorage.getItem(SOUND_DENSITY_STORAGE_KEY);
              if (savedDensity && SOUND_DENSITY_ORDER.indexOf(savedDensity) !== -1) {
                selectedSoundDensity = savedDensity;
              }
            }
          } catch (_) {}
          function syncDensityUI() {
            for (var d = 0; d < densityBtns.length; d++) {
              var dbtn = densityBtns[d];
              var dval = dbtn.getAttribute('data-sound-density-btn');
              var dactive = dval === selectedSoundDensity;
              setClassState(dbtn, 'is-active', dactive);
              dbtn.setAttribute('aria-pressed', dactive ? 'true' : 'false');
            }
          }
          syncDensityUI();
          for (var di = 0; di < densityBtns.length; di++) {
            (function (btn) {
              safeOn(btn, 'click', function () {
                var val = btn.getAttribute('data-sound-density-btn') || DEFAULT_SOUND_DENSITY;
                if (SOUND_DENSITY_ORDER.indexOf(val) === -1) val = DEFAULT_SOUND_DENSITY;
                selectedSoundDensity = val;
                try {
                  if (typeof window.localStorage !== 'undefined') {
                    window.localStorage.setItem(SOUND_DENSITY_STORAGE_KEY, val);
                  }
                } catch (_) {}
                syncDensityUI();
                TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
                replayAnimation();
              });
            })(densityBtns[di]);
          }
          var previewBtn = document.getElementById('previewSoundKitBtn');
          if (previewBtn) {
            safeOn(previewBtn, 'click', function () {
              var previewCfg = getActiveSoundKitConfig();
              SoundEngine.resumeAsync('PreviewKit').then(function () {
                if (soundEnabled) SoundEngine.startAmbience();
                playSoundKit(previewCfg.previewSfx, { volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 }, 'Preview Kit', 0, false);
              });
            });
          }
          for (var i = 0; i < soundKitBtns.length; i++) {
            (function (btn) {
              safeOn(btn, 'click', function () {
                var val = btn.getAttribute('data-sound-kit-btn') || 'auto';
                if (val !== 'auto' && !SOUND_MOTION_KITS[val]) return;
                selectedSoundKit = val;
                try {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    window.localStorage.setItem(SOUND_KIT_STORAGE_KEY, val);
                  }
                } catch (_) {}
                TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
                syncSoundKitUI();
                logDetectedSoundMood('manual-select');
                var kitCfg = getActiveSoundKitConfig();
                SoundEngine.resumeAsync('SoundKit:' + kitCfg.label).then(function () {
                  if (typeof SoundEngine.updateAmbienceForKit === 'function') {
                    SoundEngine.updateAmbienceForKit();
                  }
                  if (soundEnabled) {
                    SoundEngine.startAmbience();
                  }
                  playSoundKit(kitCfg.previewSfx, { volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 }, 'Preview Kit', 0, false);
                });
                replayAnimation();
              });
            })(soundKitBtns[i]);
          }

          if (shuffleSoundBtn) {
            safeOn(shuffleSoundBtn, 'click', function () {
              soundVariationSeed = (soundVariationSeed % 99) + 1;
              TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
              syncSoundKitUI();
              logDetectedSoundMood('acak-suara');
              var kitCfg = getActiveSoundKitConfig();
              var sampleCue = TIMELINE_SFX_CUES.length > 0
                ? TIMELINE_SFX_CUES[soundVariationSeed % TIMELINE_SFX_CUES.length]
                : { sfx: kitCfg.previewSfx, moment: 'Acak Suara', volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 };
              SoundEngine.resumeAsync('AcakSuara').then(function () {
                if (typeof SoundEngine.updateAmbienceForKit === 'function') {
                  SoundEngine.updateAmbienceForKit();
                }
                if (soundEnabled) {
                  SoundEngine.startAmbience();
                }
                playSoundKit(sampleCue.sfx, sampleCue, 'Acak Suara #' + soundVariationSeed, 0, false);
              });
              replayAnimation();
            });
          }

          if (toggleIconFoleyBtn) {
            safeOn(toggleIconFoleyBtn, 'click', function () {
              iconFoleyEnabled = !iconFoleyEnabled;
              try {
                if (typeof window !== 'undefined' && window.localStorage) {
                  window.localStorage.setItem(ICON_FOLEY_STORAGE_KEY, iconFoleyEnabled ? '1' : '0');
                }
              } catch (_) {}
              syncIconFoleyUI();
              TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
              if (iconFoleyEnabled) {
                var activeSceneObj = SCENES[activeIndex] || SCENES[0];
                var previewFoley = resolveIconFoley(activeSceneObj && activeSceneObj.icon) || { sfx: 'icon_switch', label: 'Saklar', durSec: 1.25 };
                SoundEngine.resumeAsync('IconFoley:Aktif').then(function () {
                  playSoundKit(
                    previewFoley.sfx,
                    { volMul: 0.85, durMul: 1.0, pitchMul: 1.0, pan: 0, isIconFoley: true, iconLabel: previewFoley.label, iconDurSec: previewFoley.durSec },
                    'Preview Icon Foley (' + previewFoley.label + ')',
                    0,
                    false
                  );
                });
              } else {
                hideIconFoleyLiveBadge();
                if (typeof SoundEngine.stopLiveFoley === 'function') {
                  SoundEngine.stopLiveFoley();
                }
              }
            });
          }

          syncSoundKitUI();
          syncIconFoleyUI();
        }

        function refreshThemeMotionProfile() {
          activeMotionProfile = buildThemeMotionProfile(
            typeof currentThemeTitle !== 'undefined' ? currentThemeTitle : DEFAULT_THEME_META.title,
            currentVisualStyle
          );
          TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          lastCounterShown = -1;
          lastTerminalLengths = [-1, -1, -1, -1, -1, -1];

          if (stageBgVariation) {
            setClassState(stageBgVariation, 'is-scrapbook', activeMotionProfile.bgVariation === 'scrapbook');
            setClassState(stageBgVariation, 'is-curved', activeMotionProfile.bgVariation !== 'scrapbook');
          }
          if (hookChatText) hookChatText.textContent = activeMotionProfile.chatBubbleText;
          if (hookCommentText) hookCommentText.textContent = activeMotionProfile.commentPlaceholder;
          if (scene2StrikeText) scene2StrikeText.textContent = activeMotionProfile.strikeWord;
          if (scene3CounterUnit) scene3CounterUnit.textContent = activeMotionProfile.counterUnit;
          if (scene4BarCaption) scene4BarCaption.textContent = activeMotionProfile.barCaption;
          if (scene5Stamp) scene5Stamp.textContent = activeMotionProfile.stampText;
          if (scene6ShutterText) scene6ShutterText.textContent = activeMotionProfile.ctaLockText;
          syncMoodPickerUI();
          syncSoundKitUI();
          logDetectedSoundMood('theme-refresh');
          if (typeof SoundEngine !== 'undefined' && typeof SoundEngine.updateAmbienceForKit === 'function') {
            SoundEngine.updateAmbienceForKit();
          }
        }

        function syncMoodPickerUI() {
          var effectiveMood = activeMotionProfile && activeMotionProfile.mood
            ? activeMotionProfile.mood
            : resolveEffectiveMood('home', currentVisualStyle);
          if (document.documentElement) {
            document.documentElement.setAttribute('data-mood', effectiveMood);
          }
          for (var i = 0; i < moodBtns.length; i++) {
            var btn = moodBtns[i];
            var val = btn.getAttribute('data-mood-btn');
            var active = val === selectedMotionMood;
            setClassState(btn, 'is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          }
          if (moodDescText) {
            var labelMap = {
              snappy: 'Snappy',
              calm: 'Calm',
              focus: 'Focus'
            };
            if (selectedMotionMood === 'auto') {
              moodDescText.textContent = t('studio.motionMoodDescAuto', { mood: labelMap[effectiveMood] || 'Calm' }) || ('Otomatis (' + (labelMap[effectiveMood] || 'Calm') + ') \u00B7 Menyesuaikan ritme transisi dengan tema.');
            } else if (selectedMotionMood === 'snappy') {
              moodDescText.textContent = t('studio.motionMoodDescSnappy') || 'Snappy \u00B7 Transisi whip-slide & color-flip tegas dan energik.';
            } else if (selectedMotionMood === 'calm') {
              moodDescText.textContent = t('studio.motionMoodDescCalm') || 'Calm \u00B7 Transisi iris lembut dengan tekstur scrapbook tenang.';
            } else {
              moodDescText.textContent = t('studio.motionMoodDescFocus') || 'Focus \u00B7 Garis lengkung rapi dan gerak terarah minim distraksi.';
            }
          }
        }

        function bindMoodPicker() {
          loadSavedMotionMood();
          for (var i = 0; i < moodBtns.length; i++) {
            (function (btn) {
              safeOn(btn, 'click', function () {
                var mood = btn.getAttribute('data-mood-btn') || 'auto';
                if (mood !== 'auto' && mood !== 'snappy' && mood !== 'calm' && mood !== 'focus') return;
                selectedMotionMood = mood;
                try {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    window.localStorage.setItem(MOTION_MOOD_STORAGE_KEY, mood);
                  }
                } catch (_) {}
                refreshThemeMotionProfile();
                SoundEngine.unlock();
                SoundEngine.play('click', false);
                replayAnimation();
              });
            })(moodBtns[i]);
          }
          syncMoodPickerUI();
        }

        function setActiveInspectorTab(tabId) {
          for (var i = 0; i < inspectorTabBtns.length; i++) {
            var btn = inspectorTabBtns[i];
            var isTarget = btn.getAttribute('data-inspector-tab') === tabId;
            setClassState(btn, 'is-active', isTarget);
            btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
          }
          for (var j = 0; j < inspectorTabPanels.length; j++) {
            var panel = inspectorTabPanels[j];
            var isPanel = panel.getAttribute('data-inspector-panel') === tabId;
            setClassState(panel, 'is-active', isPanel);
          }
          if (inspectorBody) {
            inspectorBody.scrollTop = 0;
          }
        }

        function setAdvancedPanelOpen(nextOpen) {
          isAdvancedOpen = !!nextOpen;
          if (isAdvancedOpen && isHistoryOpen) {
            isHistoryOpen = false;
            if (inspectorColumn) setClassState(inspectorColumn, 'is-history-open', false);
            if (openHistoryBtn) openHistoryBtn.setAttribute('aria-expanded', 'false');
          }
          if (inspectorColumn) {
            setClassState(inspectorColumn, 'is-advanced-open', isAdvancedOpen);
          }
          if (openAdvancedBtn) {
            openAdvancedBtn.setAttribute('aria-expanded', isAdvancedOpen ? 'true' : 'false');
          }
          if (isAdvancedOpen && inspectorBody) {
            inspectorBody.scrollTop = 0;
          }
        }

        function setHistoryPanelOpen(nextOpen) {
          isHistoryOpen = !!nextOpen;
          if (isHistoryOpen && isAdvancedOpen) {
            isAdvancedOpen = false;
            if (inspectorColumn) setClassState(inspectorColumn, 'is-advanced-open', false);
            if (openAdvancedBtn) openAdvancedBtn.setAttribute('aria-expanded', 'false');
          }
          if (inspectorColumn) {
            setClassState(inspectorColumn, 'is-history-open', isHistoryOpen);
          }
          if (openHistoryBtn) {
            openHistoryBtn.setAttribute('aria-expanded', isHistoryOpen ? 'true' : 'false');
          }
          if (isHistoryOpen) {
            if (typeof renderVideoHistory === 'function') renderVideoHistory();
            if (historyBody) historyBody.scrollTop = 0;
          }
        }

        function bindInspectorTabs() {
          for (var i = 0; i < inspectorTabBtns.length; i++) {
            (function (btn) {
              safeOn(btn, 'click', function () {
                var target = btn.getAttribute('data-inspector-tab');
                if (!target) return;
                setActiveInspectorTab(target);
                SoundEngine.unlock();
                SoundEngine.play('click', false);
              });
            })(inspectorTabBtns[i]);
          }
          safeOn(openAdvancedBtn, 'click', function () {
            setAdvancedPanelOpen(true);
          });
          safeOn(resultOpenAdvancedBtn, 'click', function () {
            setAdvancedPanelOpen(true);
            SoundEngine.unlock();
            SoundEngine.play('click', false);
          });
          safeOn(closeAdvancedBtn, 'click', function () {
            setAdvancedPanelOpen(false);
          });
          safeOn(openHistoryBtn, 'click', function () {
            setHistoryPanelOpen(true);
          });
          safeOn(closeHistoryBtn, 'click', function () {
            setHistoryPanelOpen(false);
          });
        }

        // Shared Non-Musical Tactile Foley Synthesizer (6 Sound Motion Kits + Stereo Pan + Per-Cue Variation)
        // Strictly zero music, zero melodies, zero tonal instruments — identical on Live AudioContext (MediaStreamDestination) AND OfflineAudioContext

        // Procedural Non-Musical Foley Sound Engine (Web Audio API, Stereo Master Bus + MediaStreamDestination + MediaElementAudioSourceNode)
        var SoundEngine = (function () {
          var ctx = null;
          var masterBus = null;
          var kitBus = null;
          var duckNode = null;
          var kitBusGainValue = 1;
          var silentUnlockPlayed = false;
          var silentUnlockGestureDone = false;
          var lastUnlockAt = 0;
          var lastUnlockEvent = '';
          var silentUnlockBuffer = null;
          var previewVoToken = 0;
          var previewVoSource = null;
          var previewVoGain = null;
          var previewVoEndTimer = null;
          var speakerGain = null;
          var streamDest = null;
          var whiteBuf = null;
          var pinkBuf = null;
          var stereoKeepAliveBuf = null;
          var ambSrc = null;
          var ambHp = null;
          var ambLp = null;
          var ambGain = null;
          var lastPlayByType = {};
          var activeLiveFoleyNodes = [];
          var activeIconFoleyNodes = [];
          var activeRecordingNodes = [];
          var lastResumePromise = null;
          var narrationMediaEl = null;
          var narrationMediaSource = null;
          var narrationMediaGain = null;
          var narrationMediaUrl = '';
          var isRecordingMixActive = false;
          var pendingNarrationTimer = null;

          function ensureAudioDest() {
            if (!ctx || !masterBus || typeof ctx.createMediaStreamDestination !== 'function') {
              return null;
            }
            var hasLiveTrack = false;
            if (streamDest && streamDest.stream && typeof streamDest.stream.getAudioTracks === 'function') {
              var existingTracks = streamDest.stream.getAudioTracks();
              for (var i = 0; i < existingTracks.length; i++) {
                if (existingTracks[i] && existingTracks[i].readyState !== 'ended') {
                  hasLiveTrack = true;
                  break;
                }
              }
            }
            if (!streamDest || !hasLiveTrack) {
              try {
                streamDest = ctx.createMediaStreamDestination();
                try {
                  streamDest.channelCount = 2;
                  streamDest.channelCountMode = 'explicit';
                  streamDest.channelInterpretation = 'speakers';
                } catch (_) {}
                masterBus.connect(streamDest);
              } catch (_) {
                streamDest = null;
              }
            }
            return streamDest;
          }

          function ensurePlaybackAudioSession() {
            // iOS: tanpa tipe "playback", Web Audio dibisukan oleh mode senyap.
            // Dipanggil di gesture pengguna sebelum AudioContext.resume().
            // Saat sesi mikrofon aktif, jangan menimpa 'play-and-record'.
            if (voMicSessionActive) return;
            try {
              if (typeof navigator !== 'undefined' && navigator.audioSession) {
                navigator.audioSession.type = 'playback';
              }
            } catch (_) {}
          }

          function needsAudioResume(c) {
            return !!c && (c.state === 'suspended' || c.state === 'interrupted');
          }

          function ensureContext() {
            if (ctx) {
              ensureAudioDest();
              return ctx;
            }
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (typeof AudioCtx !== 'function') return null;
            try {
              try {
                ctx = new AudioCtx({ sampleRate: 48000 });
              } catch (_) {
                ctx = new AudioCtx();
              }
              // Explicit 2-channel stereo master bus feeding both speakers and audioDest (MediaStreamDestination)
              masterBus = ctx.createGain();
              try {
                masterBus.channelCount = 2;
                masterBus.channelCountMode = 'explicit';
                masterBus.channelInterpretation = 'speakers';
              } catch (_) {}
              masterBus.gain.value = 1;

              kitBus = ctx.createGain();
              kitBus.gain.value = kitBusGainValue;
              duckNode = ctx.createGain();
              duckNode.gain.value = 1;
              kitBus.connect(duckNode);
              duckNode.connect(masterBus);

              speakerGain = ctx.createGain();
              speakerGain.gain.value = 1;
              masterBus.connect(speakerGain);
              speakerGain.connect(ctx.destination);

              ensureAudioDest();
              buildNoiseBuffers();
              if (typeof console !== 'undefined' && typeof console.log === 'function') {
                console.log(
                  '[AudioAudit] Singleton AudioContext initialized | state=' + ctx.state +
                  ' | sampleRate=' + ctx.sampleRate +
                  ' | masterBus->destination=true' +
                  ' | masterBus->MediaStreamDestination=' + (!!streamDest)
                );
              }
            } catch (_) {
              ctx = null;
              masterBus = null;
              kitBus = null;
              duckNode = null;
              speakerGain = null;
              streamDest = null;
            }
            return ctx;
          }

          function ensureNarrationMediaElement() {
            if (narrationMediaEl) return narrationMediaEl;
            try {
              narrationMediaEl = typeof window.Audio === 'function'
                ? new window.Audio()
                : document.createElement('audio');
              narrationMediaEl.preload = 'auto';
              narrationMediaEl.crossOrigin = 'anonymous';
              narrationMediaEl.playsInline = true;
              if (typeof narrationMediaEl.setAttribute === 'function') {
                narrationMediaEl.setAttribute('playsinline', 'true');
                narrationMediaEl.setAttribute('webkit-playsinline', 'true');
              }
            } catch (_) {
              narrationMediaEl = null;
            }
            return narrationMediaEl;
          }

          function connectNarrationMediaSource() {
            var c = ensureContext();
            var el = ensureNarrationMediaElement();
            if (!c || !masterBus || !el) return false;
            ensureAudioDest();
            if (!narrationMediaSource && typeof c.createMediaElementSource === 'function') {
              try {
                narrationMediaSource = c.createMediaElementSource(el);
                narrationMediaGain = c.createGain();
                narrationMediaGain.gain.value = 0.95;
                narrationMediaSource.connect(narrationMediaGain);
                narrationMediaGain.connect(masterBus);
              } catch (_) {
                narrationMediaSource = null;
                narrationMediaGain = null;
              }
            }
            return !!narrationMediaSource;
          }

          function setNarrationSourceUrl(url) {
            narrationMediaUrl = url || '';
            var el = ensureNarrationMediaElement();
            if (!el) return;
            try {
              if (typeof el.pause === 'function') el.pause();
            } catch (_) {}
            try {
              if (narrationMediaUrl) {
                el.src = narrationMediaUrl;
                el.currentTime = 0;
                if (typeof el.load === 'function') el.load();
              } else {
                if (typeof el.removeAttribute === 'function') el.removeAttribute('src');
                el.src = '';
                if (typeof el.load === 'function') el.load();
              }
            } catch (_) {}
          }

          function primeNarrationElement() {
            if (!narrationMediaUrl) return;
            var el = ensureNarrationMediaElement();
            if (!el) return;
            connectNarrationMediaSource();
            try {
              el.muted = true;
              el.currentTime = 0;
              if (typeof el.play === 'function') {
                var playPromise = el.play();
                if (playPromise && typeof playPromise.then === 'function') {
                  playPromise.then(function () {
                    if (!isRecordingMixActive) {
                      try {
                        if (typeof el.pause === 'function') el.pause();
                        el.currentTime = 0;
                      } catch (_) {}
                    }
                  }, function () {});
                }
              }
            } catch (_) {}
          }

          function buildNoiseBuffers() {
            if (!ctx) return;
            var sr = ctx.sampleRate || 48000;
            var len = Math.floor(sr * 2);
            // True 2-channel stereo foley buffers so audio stream always carries valid 2-channel stereo PCM
            whiteBuf = ctx.createBuffer(2, len, sr);
            pinkBuf = ctx.createBuffer(2, len, sr);
            stereoKeepAliveBuf = ctx.createBuffer(2, Math.floor(sr * 1), sr);
            var wL = whiteBuf.getChannelData(0);
            var wR = whiteBuf.numberOfChannels > 1 ? whiteBuf.getChannelData(1) : wL;
            var pL = pinkBuf.getChannelData(0);
            var pR = pinkBuf.numberOfChannels > 1 ? pinkBuf.getChannelData(1) : pL;
            var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (var i = 0; i < len; i++) {
              var white = Math.random() * 2 - 1;
              wL[i] = white;
              if (wR !== wL) wR[i] = white;
              b0 = 0.99886 * b0 + white * 0.0555179;
              b1 = 0.99332 * b1 + white * 0.0750759;
              b2 = 0.96900 * b2 + white * 0.1538520;
              b3 = 0.86650 * b3 + white * 0.3104856;
              b4 = 0.55000 * b4 + white * 0.5329522;
              b5 = -0.7616 * b5 - white * 0.0168980;
              var pinkSample = Math.max(-0.98, Math.min(0.98, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14));
              pL[i] = pinkSample;
              if (pR !== pL) pR[i] = pinkSample;
              b6 = white * 0.115926;
            }
            // Sub-audible stereo keep-alive carrier (-96 dB) to prevent 0-channel silence dropout in MediaRecorder
            var kL = stereoKeepAliveBuf.getChannelData(0);
            var kR = stereoKeepAliveBuf.numberOfChannels > 1 ? stereoKeepAliveBuf.getChannelData(1) : kL;
            for (var k = 0; k < kL.length; k++) {
              var tiny = (Math.random() * 2 - 1) * 0.000015;
              kL[k] = tiny;
              if (kR !== kL) kR[k] = tiny;
            }
          }

          function resumeAsync(reasonLabel) {
            ensurePlaybackAudioSession();
            var c = ensureContext();
            if (!c) return Promise.resolve(null);
            var tag = reasonLabel || 'user-gesture';
            var beforeState = c.state;
            if (typeof console !== 'undefined' && typeof console.log === 'function') {
              console.log('[AudioAudit] AudioContext.state BEFORE resume (' + tag + '): ' + beforeState);
            }
            if (!isRecordingMixActive && speakerGain) {
              try {
                speakerGain.gain.setValueAtTime(1, c.currentTime);
              } catch (_) {
                speakerGain.gain.value = 1;
              }
            }
            try {
              if (needsAudioResume(c) && typeof c.resume === 'function') {
                var p = c.resume();
                if (p && typeof p.then === 'function') {
                  lastResumePromise = p.then(function () {
                    if (typeof console !== 'undefined' && typeof console.log === 'function') {
                      console.log('[AudioAudit] AudioContext.state AFTER resume (' + tag + '): ' + c.state);
                    }
                    return c;
                  }, function () {
                    if (typeof console !== 'undefined' && typeof console.log === 'function') {
                      console.log('[AudioAudit] AudioContext.state AFTER resume-err (' + tag + '): ' + c.state);
                    }
                    return c;
                  });
                  return lastResumePromise;
                }
              }
            } catch (_) {}
            if (typeof console !== 'undefined' && typeof console.log === 'function') {
              console.log('[AudioAudit] AudioContext.state AFTER resume (' + tag + '): ' + c.state);
            }
            return Promise.resolve(c);
          }

          function playSilentUnlockBuffer(c) {
            if (!c || typeof c.createBuffer !== 'function' || typeof c.createBufferSource !== 'function') return;
            try {
              if (!silentUnlockBuffer || silentUnlockBuffer.sampleRate !== c.sampleRate) {
                silentUnlockBuffer = c.createBuffer(1, 1, c.sampleRate);
              }
              var src = c.createBufferSource();
              src.buffer = silentUnlockBuffer;
              src.connect(c.destination);
              src.start(0);
            } catch (_) {}
          }

          function unlock(reasonLabel) {
            ensurePlaybackAudioSession();
            var c = ensureContext();
            if (!c) return null;
            var rawLabel = reasonLabel;
            var label = rawLabel || 'unlock';
            if (rawLabel) {
              lastUnlockAt = Date.now();
              lastUnlockEvent = rawLabel;
            }
            var isGestureEnd = label === 'touchend' || label === 'click';
            var shouldPlaySilent = !silentUnlockPlayed || (isGestureEnd && !silentUnlockGestureDone);
            if (shouldPlaySilent) {
              playSilentUnlockBuffer(c);
            }
            silentUnlockPlayed = true;
            if (isGestureEnd) silentUnlockGestureDone = true;
            if (needsAudioResume(c)) {
              resumeAsync(label);
            }
            return c;
          }

          function getState() {
            return ctx ? ctx.state : 'uninitialized';
          }

          function decodeAudioData(arrayBuffer, onSuccess, onError) {
            var c = ensureContext();
            if (!c || typeof c.decodeAudioData !== 'function') {
              if (typeof onError === 'function') onError(new Error('AudioContext unavailable'));
              return;
            }
            try {
              var p = c.decodeAudioData(arrayBuffer, onSuccess, onError);
              if (p && typeof p.then === 'function') {
                p.then(onSuccess, onError);
              }
            } catch (err) {
              if (typeof onError === 'function') onError(err);
            }
          }

          function getCaptureStream() {
            var c = ensureContext();
            if (!c) return null;
            var dest = ensureAudioDest();
            return dest && dest.stream ? dest.stream : null;
          }

          function getSampleRate() {
            var c = ensureContext();
            var sr = c && c.sampleRate ? c.sampleRate : 48000;
            return sr === 44100 || sr === 48000 ? sr : 48000;
          }

          function startAmbienceNow(c) {
            if (!soundEnabled || !c || !pinkBuf || !masterBus || c.state !== 'running') return;
            var ambCfg = getRoomAir();
            try {
              if (!ambSrc) {
                var src = c.createBufferSource();
                src.buffer = pinkBuf;
                src.loop = true;

                var hp = c.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.value = ambCfg.hp;

                var lp = c.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = ambCfg.lp;

                var g = c.createGain();
                // Ambience bernapas, sama seperti hasil ekspor: masuk pelan,
                // menguat 16% di tengah, lalu menutup di akhir 20 detik.
                var t0 = c.currentTime;
                var ambBaseLive = ambCfg.gain;
                var totalSec = TOTAL_DURATION_MS / 1000;
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(ambBaseLive * 0.55, t0 + 0.55);
                g.gain.linearRampToValueAtTime(ambBaseLive, t0 + 1.4);
                g.gain.linearRampToValueAtTime(ambBaseLive * 1.16, t0 + totalSec * 0.52);
                g.gain.linearRampToValueAtTime(ambBaseLive, t0 + Math.min(totalSec - 1.1, totalSec * 0.52 + 3.4));
                g.gain.linearRampToValueAtTime(0.0001, t0 + totalSec);
                lp.frequency.setValueAtTime(ambCfg.lp * 0.62, t0);
                lp.frequency.linearRampToValueAtTime(ambCfg.lp, t0 + 3.2);
                lp.frequency.linearRampToValueAtTime(ambCfg.lp * 1.18, t0 + totalSec * 0.55);
                lp.frequency.linearRampToValueAtTime(ambCfg.lp, t0 + totalSec * 0.8);

                src.connect(hp);
                hp.connect(lp);
                lp.connect(g);
                g.connect(kitBus || masterBus);
                src.start(0);
                ambSrc = src;
                ambHp = hp;
                ambLp = lp;
                ambGain = g;
              } else {
                if (ambHp) ambHp.frequency.setTargetAtTime(ambCfg.hp, c.currentTime, 0.14);
                if (ambLp) ambLp.frequency.setTargetAtTime(ambCfg.lp, c.currentTime, 0.14);
                if (ambGain) {
                  ambGain.gain.cancelScheduledValues(c.currentTime);
                  ambGain.gain.setTargetAtTime(ambCfg.gain, c.currentTime, 0.12);
                }
              }
            } catch (_) {}
          }

          function startAmbience() {
            if (!soundEnabled) return;
            var c = ensureContext();
            if (!c || !pinkBuf || !masterBus) return;
            if (needsAudioResume(c)) {
              resumeAsync('startAmbience').then(function (resumedCtx) {
                if (resumedCtx && resumedCtx.state === 'running' && isPlaying && soundEnabled) {
                  startAmbienceNow(resumedCtx);
                }
              });
              return;
            }
            startAmbienceNow(c);
          }

          function updateAmbienceForKit() {
            if (!ctx || !ambSrc || !ambGain || !soundEnabled) return;
            var ambCfg = getRoomAir();
            try {
              if (ambHp) ambHp.frequency.setTargetAtTime(ambCfg.hp, ctx.currentTime, 0.12);
              if (ambLp) ambLp.frequency.setTargetAtTime(ambCfg.lp, ctx.currentTime, 0.12);
              if (isPlaying) {
                ambGain.gain.setTargetAtTime(ambCfg.gain, ctx.currentTime, 0.12);
              }
            } catch (_) {}
          }

          function stopAmbience(immediate) {
            if (!ctx || !ambGain) return;
            try {
              ambGain.gain.cancelScheduledValues(ctx.currentTime);
              ambGain.gain.setTargetAtTime(0.0001, ctx.currentTime, immediate ? 0.015 : 0.09);
            } catch (_) {}
          }

          function stopLiveIconFoley() {
            for (var i = 0; i < activeIconFoleyNodes.length; i++) {
              try {
                if (activeIconFoleyNodes[i] && typeof activeIconFoleyNodes[i].stop === 'function') {
                  activeIconFoleyNodes[i].stop();
                }
              } catch (_) {}
              try {
                if (activeIconFoleyNodes[i] && typeof activeIconFoleyNodes[i].disconnect === 'function') {
                  activeIconFoleyNodes[i].disconnect();
                }
              } catch (_) {}
            }
            activeIconFoleyNodes = [];
          }

          function stopLiveFoley() {
            stopLiveIconFoley();
            for (var i = 0; i < activeLiveFoleyNodes.length; i++) {
              try {
                if (activeLiveFoleyNodes[i] && typeof activeLiveFoleyNodes[i].stop === 'function') {
                  activeLiveFoleyNodes[i].stop();
                }
              } catch (_) {}
              try {
                if (activeLiveFoleyNodes[i] && typeof activeLiveFoleyNodes[i].disconnect === 'function') {
                  activeLiveFoleyNodes[i].disconnect();
                }
              } catch (_) {}
            }
            activeLiveFoleyNodes = [];
          }

          function stopRecordingMix() {
            isRecordingMixActive = false;
            if (pendingNarrationTimer) {
              clearTimeout(pendingNarrationTimer);
              pendingNarrationTimer = null;
            }
            if (narrationMediaEl) {
              try {
                if (typeof narrationMediaEl.pause === 'function') narrationMediaEl.pause();
                narrationMediaEl.currentTime = 0;
              } catch (_) {}
            }
            for (var i = 0; i < activeRecordingNodes.length; i++) {
              try {
                if (activeRecordingNodes[i] && typeof activeRecordingNodes[i].stop === 'function') {
                  activeRecordingNodes[i].stop();
                }
              } catch (_) {}
              try {
                if (activeRecordingNodes[i] && typeof activeRecordingNodes[i].disconnect === 'function') {
                  activeRecordingNodes[i].disconnect();
                }
              } catch (_) {}
            }
            activeRecordingNodes = [];
            if (speakerGain && ctx) {
              try {
                speakerGain.gain.setValueAtTime(1, ctx.currentTime);
              } catch (_) {
                speakerGain.gain.value = 1;
              }
            }
          }

          function scheduleBufferNarrationFallback(c, narrationBuf, t0, durationSec) {
            if (!c || !narrationBuf || !masterBus) return;
            try {
              var nSrc = c.createBufferSource();
              nSrc.buffer = narrationBuf;
              var nGain = c.createGain();
              nGain.gain.setValueAtTime(0.95, t0);
              if (narrationBuf.duration > durationSec - 0.2) {
                nGain.gain.setValueAtTime(0.95, t0 + Math.max(0.1, durationSec - 0.25));
                nGain.gain.linearRampToValueAtTime(0.0001, t0 + durationSec);
              }
              nSrc.connect(nGain);
              nGain.connect(masterBus);
              nSrc.start(t0, 0, durationSec);
              activeRecordingNodes.push(nSrc);
            } catch (_) {}
          }

          // Route ALL synthesized foley (ambience + clicks + keystrokes + ticks + whoosh/swish + thud + pop + shutter) + user narration + optional recorded Voice Over through masterBus -> audioDest (createMediaStreamDestination)
          function startRecordingMix(durationSec, includeFoley, narrationBuf, narrationUrl, warmupDelaySec, mixOpts) {
            stopRecordingMix();
            var c = unlock();
            var audioDest = ensureAudioDest();
            if (!c || !masterBus || !audioDest) return null;

            isRecordingMixActive = true;
            var warmup = typeof warmupDelaySec === 'number' && warmupDelaySec >= 0 ? warmupDelaySec : 0.06;
            var opts = mixOpts || {};
            var recSoundKitGainVal = typeof opts.soundKitGain === 'number' ? Math.max(0, Math.min(1, opts.soundKitGain)) : 1;
            var recVoiceOverBuf = opts.voiceOverBuf || null;
            var recVoiceOverGainVal = typeof opts.voiceOverGain === 'number' ? Math.max(0, Math.min(1, opts.voiceOverGain)) : 1;

            try {
              if (speakerGain) {
                try {
                  speakerGain.gain.setValueAtTime(0.0001, c.currentTime);
                } catch (_) {
                  speakerGain.gain.value = 0.0001;
                }
              }

              var now = c.currentTime;
              var t0 = now + warmup;

              // 1. Immediate continuous 2-channel stereo keep-alive carrier so audioDest emits valid stereo PCM BEFORE MediaRecorder.start()
              if (stereoKeepAliveBuf) {
                var keepSrc = c.createBufferSource();
                keepSrc.buffer = stereoKeepAliveBuf;
                keepSrc.loop = true;
                keepSrc.connect(masterBus);
                keepSrc.start(now);
                keepSrc.stop(t0 + durationSec + 0.35);
                activeRecordingNodes.push(keepSrc);
              }

              // 0. MediaRecorder: pakai campuran offline yang sudah dinormalisasi
              // puncak -1 dBFS (sama persis dengan ekspor WebCodecs), lewat limiter
              // DynamicsCompressor supaya tidak pernah clipping.
              if (opts.mixBuffer) {
                try {
                  var mixSrc = c.createBufferSource();
                  mixSrc.buffer = opts.mixBuffer;
                  // -0,9 dB headroom untuk overshoot encoder Opus/AAC.
                  var mixTrim = c.createGain();
                  mixTrim.gain.setValueAtTime(0.9, now);
                  mixSrc.connect(mixTrim);
                  if (typeof c.createDynamicsCompressor === 'function') {
                    var mixLimiter = c.createDynamicsCompressor();
                    mixLimiter.threshold.setValueAtTime(-1, now);
                    mixLimiter.knee.setValueAtTime(0, now);
                    mixLimiter.ratio.setValueAtTime(20, now);
                    mixLimiter.attack.setValueAtTime(0.001, now);
                    mixLimiter.release.setValueAtTime(0.05, now);
                    mixTrim.connect(mixLimiter);
                    mixLimiter.connect(masterBus);
                    activeRecordingNodes.push(mixLimiter);
                  } else {
                    mixTrim.connect(masterBus);
                  }
                  mixSrc.start(t0);
                  activeRecordingNodes.push(mixSrc, mixTrim);
                  return audioDest.stream;
                } catch (_) {}
              }

              // 2. Complete synthesized Sound Motion Kit foley + kit-tailored ~-28 dB room-air ambience routed through recKitBus -> masterBus -> audioDest
              if (includeFoley && pinkBuf && whiteBuf && recSoundKitGainVal > 0.001) {
                var recKitBus = c.createGain();
                recKitBus.gain.setValueAtTime(recSoundKitGainVal, now);
                if (opts.duckEnvelope) {
                  // Ducking yang sama dengan pratinjau & ekspor WebCodecs.
                  var recDuckNode = c.createGain();
                  recDuckNode.gain.setValueAtTime(1, now);
                  recKitBus.connect(recDuckNode);
                  recDuckNode.connect(masterBus);
                  scheduleDuckEnvelope(recDuckNode.gain, opts.duckEnvelope, t0, 0, null);
                } else {
                  recKitBus.connect(masterBus);
                }
                activeRecordingNodes.push(recKitBus);

                var recAmbCfg = getRoomAir();
                var recAmbSrc = c.createBufferSource();
                recAmbSrc.buffer = pinkBuf;
                recAmbSrc.loop = true;
                var hp = c.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.value = recAmbCfg.hp;
                var lp = c.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = recAmbCfg.lp;
                var recAmbGain = c.createGain();
                recAmbGain.gain.setValueAtTime(0.0001, t0);
                recAmbGain.gain.linearRampToValueAtTime(recAmbCfg.gain, t0 + 0.3);
                recAmbGain.gain.setValueAtTime(recAmbCfg.gain, t0 + Math.max(0.4, durationSec - 0.3));
                recAmbGain.gain.linearRampToValueAtTime(0.0001, t0 + durationSec);
                recAmbSrc.connect(hp);
                hp.connect(lp);
                lp.connect(recAmbGain);
                recAmbGain.connect(recKitBus);
                recAmbSrc.start(t0);
                recAmbSrc.stop(t0 + durationSec + 0.05);
                activeRecordingNodes.push(recAmbSrc);

                var cues = buildDynamicSfxTimeline();
                for (var ci = 0; ci < cues.length; ci++) {
                  var cueSec = cues[ci].ms / 1000;
                  if (cueSec >= durationSec - 0.05) continue;
                  scheduleFoleyOnContext(c, recKitBus, whiteBuf, pinkBuf, cues[ci].sfx, t0 + cueSec, activeRecordingNodes, cues[ci]);
                }
              }

              // 3. Uploaded user voiceover routed via MediaElementAudioSourceNode into the exact same masterBus -> audioDest
              var activeUrl = narrationUrl || narrationMediaUrl;
              if (activeUrl && connectNarrationMediaSource() && narrationMediaEl && narrationMediaGain) {
                if (narrationMediaEl.src !== activeUrl) {
                  narrationMediaEl.src = activeUrl;
                }
                narrationMediaGain.gain.cancelScheduledValues(now);
                narrationMediaGain.gain.setValueAtTime(recVoiceOverGainVal, t0);
                narrationMediaGain.gain.setValueAtTime(recVoiceOverGainVal, t0 + Math.max(0.1, durationSec - 0.25));
                narrationMediaGain.gain.linearRampToValueAtTime(0.0001, t0 + durationSec);

                var startElementNarration = function () {
                  if (!isRecordingMixActive || !narrationMediaEl) return;
                  try {
                    narrationMediaEl.muted = false;
                    narrationMediaEl.volume = 1;
                    narrationMediaEl.currentTime = 0;
                    var elPlay = narrationMediaEl.play();
                    if (elPlay && typeof elPlay.then === 'function') {
                      elPlay.then(function () {}, function () {
                        if (isRecordingMixActive && narrationBuf) {
                          scheduleBufferNarrationFallback(c, narrationBuf, c.currentTime + 0.01, durationSec);
                        }
                      });
                    }
                  } catch (_) {
                    if (isRecordingMixActive && narrationBuf) {
                      scheduleBufferNarrationFallback(c, narrationBuf, c.currentTime + 0.01, durationSec);
                    }
                  }
                };

                if (warmup > 0) {
                  pendingNarrationTimer = setTimeout(function () {
                    pendingNarrationTimer = null;
                    startElementNarration();
                  }, Math.round(warmup * 1000));
                } else {
                  startElementNarration();
                }
              } else if (narrationBuf) {
                scheduleBufferNarrationFallback(c, narrationBuf, t0, durationSec);
              }

              // 4. Optional Mode A microphone Voice Over recording mixed cleanly with independent volume
              if (!activeUrl && recVoiceOverBuf && recVoiceOverGainVal > 0.001) {
                try {
                  var voSrc = c.createBufferSource();
                  voSrc.buffer = recVoiceOverBuf;
                  var voGainNode = c.createGain();
                  voGainNode.gain.setValueAtTime(recVoiceOverGainVal, t0);
                  if (recVoiceOverBuf.duration > durationSec - 0.2) {
                    voGainNode.gain.setValueAtTime(recVoiceOverGainVal, t0 + Math.max(0.1, durationSec - 0.25));
                    voGainNode.gain.linearRampToValueAtTime(0.0001, t0 + durationSec);
                  }
                  voSrc.connect(voGainNode);
                  voGainNode.connect(masterBus);
                  voSrc.start(t0, 0, durationSec);
                  activeRecordingNodes.push(voSrc);
                } catch (_) {}
              }

              return audioDest.stream;
            } catch (_) {
              stopRecordingMix();
              return null;
            }
          }

          function setSoundKitGain(gainValue) {
            var clamped = typeof gainValue === 'number' && isFinite(gainValue)
              ? Math.max(0, Math.min(1, gainValue))
              : 1;
            kitBusGainValue = clamped;
            if (kitBus && ctx) {
              try {
                kitBus.gain.setTargetAtTime(clamped, ctx.currentTime, 0.03);
              } catch (_) {
                kitBus.gain.value = clamped;
              }
            }
          }

          function canPlayCue(type) {
            var now = Date.now();
            var isIcon = String(type || '').indexOf('icon_') === 0;
            if (isIcon) {
              var prevIcon = lastPlayByType._icon || 0;
              if (now - prevIcon < 220) return false;
              lastPlayByType._icon = now;
              lastPlayByType[type] = now;
              return true;
            }
            var minGap = 155;
            var prev = lastPlayByType._any || 0;
            if (now - prev < minGap) return false;
            lastPlayByType._any = now;
            lastPlayByType[type] = now;
            return true;
          }

          function resetWindow() {
            lastPlayByType = {};
          }

          function play(type, isTimelineCue, cueOpts) {
            if (!soundEnabled) return;
            var isIconSound = String(type || '').indexOf('icon_') === 0;
            if (isIconSound && !iconFoleyEnabled) return;
            var c = ensureContext();
            if (!c || !masterBus || !whiteBuf) return;
            if (isTimelineCue && !canPlayCue(type)) return;

            var fireNow = function (activeCtx) {
              if (!soundEnabled || !activeCtx || activeCtx.state !== 'running' || !masterBus || !whiteBuf) return;
              if (isTimelineCue && !isPlaying) return;
              var targetBus = kitBus || masterBus;
              try {
                if (isIconSound) {
                  // Guarantee strictly max 1 Icon Foley texture plays at any moment
                  stopLiveIconFoley();
                  scheduleFoleyOnContext(activeCtx, targetBus, whiteBuf, pinkBuf, type, activeCtx.currentTime + 0.004, activeIconFoleyNodes, cueOpts);
                } else {
                  if (activeLiveFoleyNodes.length > 96) {
                    activeLiveFoleyNodes = activeLiveFoleyNodes.slice(-48);
                  }
                  scheduleFoleyOnContext(activeCtx, targetBus, whiteBuf, pinkBuf, type, activeCtx.currentTime + 0.004, activeLiveFoleyNodes, cueOpts);
                }
              } catch (_) {}
            };

            if (needsAudioResume(c)) {
              resumeAsync('play:' + type).then(fireNow);
              return;
            }
            fireNow(c);
          }

          // Geser batas manual / playback clip butuh AudioParam yang sama.
          function stopPreviewVo() {
            previewVoToken += 1;
            if (previewVoEndTimer) {
              clearTimeout(previewVoEndTimer);
              previewVoEndTimer = null;
            }
            if (previewVoSource) {
              try {
                if (typeof previewVoSource.stop === 'function') previewVoSource.stop();
              } catch (_) {}
              try {
                if (typeof previewVoSource.disconnect === 'function') previewVoSource.disconnect();
              } catch (_) {}
            }
            if (previewVoGain) {
              try {
                if (typeof previewVoGain.disconnect === 'function') previewVoGain.disconnect();
              } catch (_) {}
            }
            previewVoSource = null;
            previewVoGain = null;
            if (duckNode && ctx) {
              try {
                duckNode.gain.cancelScheduledValues(ctx.currentTime);
                duckNode.gain.setValueAtTime(1, ctx.currentTime);
              } catch (_) {}
            }
          }

          // Pratinjau VO lewat AudioContext supaya ducking Sound Kit memakai
          // kurva yang sama dengan ekspor. offset/end dalam detik.
          function startPreviewVo(buffer, offsetSec, volume, envelope, endOffsetSec, onEnd) {
            if (!buffer) return false;
            var c = ensureContext();
            if (!c || !masterBus) return false;
            stopPreviewVo();
            if (needsAudioResume(c)) {
              ensurePlaybackAudioSession();
              try { c.resume(); } catch (_) {}
            }
            var token = previewVoToken;
            var dur = typeof buffer.duration === 'number' && isFinite(buffer.duration) ? buffer.duration : 0;
            if (dur <= 0) return false;
            var startAt = Math.max(0, Math.min(Math.max(0, dur - 0.01), Number(offsetSec) || 0));
            var endAt = typeof endOffsetSec === 'number' && isFinite(endOffsetSec)
              ? Math.min(dur, Math.max(startAt + 0.01, endOffsetSec))
              : dur;
            var playLen = Math.max(0.01, endAt - startAt);
            try {
              var src = c.createBufferSource();
              src.buffer = buffer;
              var gain = c.createGain();
              gain.gain.value = Math.max(0, Math.min(1, typeof volume === 'number' ? volume : 1));
              src.connect(gain);
              gain.connect(masterBus);
              var t0 = c.currentTime + 0.02;
              if (envelope && duckNode) {
                scheduleDuckEnvelope(duckNode.gain, envelope, t0, startAt, endAt);
              }
              src.onended = function () {
                if (token !== previewVoToken) return;
                previewVoSource = null;
                previewVoGain = null;
                if (typeof onEnd === 'function') {
                  try { onEnd(); } catch (_) {}
                }
              };
              src.start(t0, startAt, playLen);
              previewVoSource = src;
              previewVoGain = gain;
              if (previewVoEndTimer) clearTimeout(previewVoEndTimer);
              previewVoEndTimer = setTimeout(function () {
                previewVoEndTimer = null;
                if (token !== previewVoToken) return;
                if (typeof onEnd === 'function') {
                  try { onEnd(); } catch (_) {}
                }
              }, Math.round((playLen + 0.2) * 1000));
              return true;
            } catch (_) {
              return false;
            }
          }

          function setPreviewVoVolume(volume) {
            if (!previewVoGain || !ctx) return;
            try {
              previewVoGain.gain.setTargetAtTime(Math.max(0, Math.min(1, Number(volume) || 0)), ctx.currentTime, 0.02);
            } catch (_) {
              previewVoGain.gain.value = Math.max(0, Math.min(1, Number(volume) || 0));
            }
          }

          function getAudioDebugInfo() {
            return {
              state: ctx ? ctx.state : 'uninitialized',
              sampleRate: ctx && ctx.sampleRate ? ctx.sampleRate : 0,
              lastUnlockAt: lastUnlockAt,
              lastUnlockEvent: lastUnlockEvent,
              voPlaying: !!previewVoSource,
              audioSessionType: (typeof navigator !== 'undefined' && navigator.audioSession) ? navigator.audioSession.type : null
            };
          }

          return {
            unlock: unlock,
            resumeAsync: resumeAsync,
            getState: getState,
            getAudioDebugInfo: getAudioDebugInfo,
            decodeAudioData: decodeAudioData,
            setNarrationSourceUrl: setNarrationSourceUrl,
            primeNarrationElement: primeNarrationElement,
            setSoundKitGain: setSoundKitGain,
            startAmbience: startAmbience,
            updateAmbienceForKit: updateAmbienceForKit,
            stopAmbience: stopAmbience,
            stopLiveFoley: stopLiveFoley,
            play: play,
            resetWindow: resetWindow,
            getCaptureStream: getCaptureStream,
            getSampleRate: getSampleRate,
            startRecordingMix: startRecordingMix,
            stopRecordingMix: stopRecordingMix,
            startPreviewVo: startPreviewVo,
            stopPreviewVo: stopPreviewVo,
            setPreviewVoVolume: setPreviewVoVolume,
            getDuckGainValue: function () { return duckNode ? duckNode.gain.value : null; }
          };
        })();

        function triggerStageToggleRipple() {
          if (!stageToggleRipple) return;
          stageToggleRipple.classList.remove('is-rippling');
          void stageToggleRipple.offsetWidth;
          stageToggleRipple.classList.add('is-rippling');
        }

        function setStageToggleVisual(isOn) {
          if (!stageToggleBtn) return;
          setClassState(stageToggleBtn, 'is-on', isOn);
          stageToggleBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
          if (stageToggleText) {
            stageToggleText.textContent = isOn
              ? (t('stage.focusToggleOn') || 'Aktif')
              : (t('stage.focusToggleOff') || 'Fokus');
          }
        }

        function spawnButtonRipple(targetEl, clientX, clientY) {
          if (!targetEl || typeof targetEl.getBoundingClientRect !== 'function') return;
          try {
            var rect = targetEl.getBoundingClientRect();
            var size = Math.max(rect.width || 48, rect.height || 48);
            var wave = document.createElement('span');
            wave.className = 'ui-ripple-wave';
            wave.style.width = size + 'px';
            wave.style.height = size + 'px';
            var x = typeof clientX === 'number' && rect.width ? clientX - rect.left - size / 2 : (rect.width - size) / 2;
            var y = typeof clientY === 'number' && rect.height ? clientY - rect.top - size / 2 : (rect.height - size) / 2;
            wave.style.left = x + 'px';
            wave.style.top = y + 'px';
            targetEl.appendChild(wave);
            setTimeout(function () {
              try {
                if (wave && wave.parentNode) wave.parentNode.removeChild(wave);
              } catch (_) {}
            }, 440);
          } catch (_) {}
        }

        function syncSoundButtonUI() {
          if (!toggleSoundBtn) return;
          setClassState(toggleSoundBtn, 'is-muted', !soundEnabled);
          toggleSoundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
          if (toggleSoundLabel) {
            toggleSoundLabel.textContent = soundEnabled
              ? (t('studio.soundOn') || 'Suara Aktif')
              : (t('studio.soundOff') || 'Suara Mati');
          }
          if (soundWavePath) soundWavePath.style.display = soundEnabled ? '' : 'none';
          if (soundMutePath) soundMutePath.classList.toggle('is-hidden', !!soundEnabled);
        }

        function clearAllHeadlineHighlights() {
          for (var s = 0; s < sceneLayers.length; s++) {
            var layer = sceneLayers[s];
            if (!layer) continue;
            var words = layer.querySelectorAll('.kw-word');
            for (var w = 0; w < words.length; w++) {
              words[w].classList.remove('is-karaoke-lit');
            }
          }
          lastHighlightWordIdx = -1;
        }

        function cacheHeadlineWords(sceneIndex) {
          clearAllHeadlineHighlights();
          lastHighlightSceneIdx = sceneIndex;
          var layer = sceneLayers[sceneIndex];
          activeHeadlineWordEls = layer ? Array.prototype.slice.call(layer.querySelectorAll('.kw-word')) : [];
        }

        function updateMotionSyncForTime(safeMs) {
          var idx = getSceneIndexForTime(safeMs);
          var scene = SCENES[idx];
          if (!scene) return;
          var prof = getActiveMotionProfile();
          var localSceneMs = Math.max(0, safeMs - scene.startMs);

          // 1. Persistent [1] [2] [3] Step Indicator Bar — appears before second 3 (at 1.05s)
          if (stageStepBar) {
            setClassState(stageStepBar, 'is-visible', safeMs >= 1050 || idx >= 1);
            var activeStep = idx === 2 ? 1 : idx === 3 ? 2 : idx === 4 ? 3 : idx >= 5 ? 4 : 0;
            pstepBoxes.forEach(function (box) {
              var n = parseInt(box.getAttribute('data-pstep'), 10);
              setClassState(box, 'is-active', activeStep === n);
              setClassState(box, 'is-done', activeStep > n);
            });
            pstepLinks.forEach(function (link) {
              var ln = parseInt(link.getAttribute('data-plink'), 10);
              setClassState(link, 'is-lit', activeStep > ln);
            });
          }

          // 2. Persistent Visual Anchor / Match-Cut Thread Across Scenes
          if (stageAnchorLine && stageAnchorDot) {
            var anchorPercents = [16, 33, 52, 68, 84, 100];
            var pct = anchorPercents[idx] || 16;
            stageAnchorLine.style.width = pct + '%';
            stageAnchorDot.style.left = pct + '%';
          }

          // 3. Terminal / Typewriter Kicker Reveal (Character-by-Character Kinetic Typing)
          var termEl = sceneTerminalEls[idx];
          var fullTerm = (prof.terminalLines && prof.terminalLines[idx]) ? prof.terminalLines[idx] : '> fokus';
          if (termEl) {
            var typeStart = idx === 0 ? 80 : 160;
            var typeElapsed = Math.max(0, localSceneMs - typeStart);
            var charCount = Math.min(fullTerm.length, Math.max(2, Math.floor(typeElapsed / 34) + 2));
            if (lastTerminalLengths[idx] !== charCount) {
              lastTerminalLengths[idx] = charCount;
              termEl.textContent = fullTerm.slice(0, charCount);
            }
          }

          // 4. Scene 1 Interactive UI Hook: Animated Cursor + Toggle Flip + Ripple + Mockup Chat Bubble + Comment Box
          if (idx === 0) {
            if (hookPointerCursor) {
              var isApproaching = localSceneMs >= 60 && localSceneMs < 230;
              var isClicking = localSceneMs >= 230 && localSceneMs < 460;
              var isGone = localSceneMs >= 460;
              setClassState(hookPointerCursor, 'is-approaching', isApproaching);
              setClassState(hookPointerCursor, 'is-clicking', isClicking);
              setClassState(hookPointerCursor, 'is-gone', isGone);
            }
            if (!stageToggleManualOverride) {
              if (safeMs >= 620 && !stageToggleAutoFired) {
                stageToggleAutoFired = true;
                setStageToggleVisual(true);
                triggerStageToggleRipple();
              } else if (safeMs < 620 && stageToggleAutoFired) {
                stageToggleAutoFired = false;
                setStageToggleVisual(false);
              }
            }
            // Hook lebih dulu: teks saja di ~1 detik pertama, mock-UI menyusul.
            if (hookChatBubble) {
              setClassState(hookChatBubble, 'is-visible', localSceneMs >= 1100);
            }
            if (hookCommentBox) {
              setClassState(hookCommentBox, 'is-visible', localSceneMs >= 1750);
              if (hookCommentText && localSceneMs >= 1780) {
                var cFull = prof.commentPlaceholder || 'Tulis 1 langkah cepat...';
                var cChars = Math.min(cFull.length, Math.max(3, Math.floor((localSceneMs - 1780) / 42) + 3));
                hookCommentText.textContent = cFull.slice(0, cChars);
              }
            }
          }

          // 5. Scene 2 Data & Comparison Motion: Strikethrough Wipe + Geometric Balance Scale
          if (idx === 1) {
            if (scene2StrikeChip) {
              setClassState(scene2StrikeChip, 'is-struck', localSceneMs >= 640);
            }
            if (scene2BalanceSvg) {
              setClassState(scene2BalanceSvg, 'is-balanced', localSceneMs >= 1150);
            }
          }

          // 6. Scene 3 Data Motion: Animated Number Counter
          if (idx === 2 && scene3CounterNum) {
            var cP = Math.min(1, Math.max(0, (localSceneMs - 340) / 860));
            var cEase = 1 - Math.pow(1 - cP, 3);
            var targetNum = prof.counterTarget || 15;
            var shown = Math.max(0, Math.round(targetNum * cEase));
            if (shown !== lastCounterShown) {
              lastCounterShown = shown;
              scene3CounterNum.textContent = String(shown);
            }
          }

          // 7. Scene 4 Data Motion: Stepped Bar Chart
          if (idx === 3 && scene4BarEls.length > 0) {
            for (var b = 0; b < scene4BarEls.length; b++) {
              setClassState(scene4BarEls[b], 'is-risen', localSceneMs >= 380 + b * 230);
            }
          }

          // 8. Scene 5 Storytelling Anchor: Tilted Stamp Scale-Slam (-7deg)
          if (idx === 4 && scene5Stamp) {
            setClassState(scene5Stamp, 'is-slammed', localSceneMs >= 580 * beatScale());
          }

          // 9. Scene 6 CTA Camera Shutter Lock Badge
          if (idx === 5 && scene6ShutterBadge) {
            setClassState(scene6ShutterBadge, 'is-locked', localSceneMs >= 360);
            setClassState(scene6ShutterBadge, 'is-flashing', localSceneMs >= 450 && localSceneMs <= 590);
          }

          // 10. Kinetic Typography: Word-by-Word Karaoke Highlight ONLY after target scene is mounted & active
          var currentLayer = sceneLayers[idx];
          if (currentLayer && currentLayer.classList && currentLayer.classList.contains('is-active')) {
            if (lastHighlightSceneIdx !== idx) {
              cacheHeadlineWords(idx);
            }
            if (activeHeadlineWordEls.length > 0) {
              var enterOffset = idx > 0 ? 125 : 0;
              var sceneDur = Math.max(600, scene.endMs - scene.startMs - enterOffset);
              var localMs = Math.max(0, safeMs - scene.startMs - enterOffset);
              if (localMs < 180) {
                if (lastHighlightWordIdx !== -1) {
                  lastHighlightWordIdx = -1;
                  for (var cw = 0; cw < activeHeadlineWordEls.length; cw++) {
                    activeHeadlineWordEls[cw].classList.remove('is-karaoke-lit');
                  }
                }
              } else {
                var ratio = Math.min(0.999, Math.max(0, (localMs - 180) / (sceneDur - 320)));
                var wIdx = Math.floor(ratio * activeHeadlineWordEls.length);
                if (wIdx !== lastHighlightWordIdx) {
                  lastHighlightWordIdx = wIdx;
                  for (var hw = 0; hw < activeHeadlineWordEls.length; hw++) {
                    setClassState(activeHeadlineWordEls[hw], 'is-karaoke-lit', hw === wIdx);
                  }
                }
              }
            }
          }

          // 11. Synchronized Non-Musical Sound Motion Kit Playback
          if (isPlaying) {
            if (!TIMELINE_SFX_CUES.length) TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
            for (var c = 0; c < TIMELINE_SFX_CUES.length; c++) {
              var cue = TIMELINE_SFX_CUES[c];
              if (!firedCueMap[cue.id] && safeMs >= cue.ms && safeMs <= cue.ms + 260) {
                firedCueMap[cue.id] = true;
                playSoundKit(cue.sfx, cue, cue.moment || cue.id, safeMs / 1000, true);
              }
            }
          }
        }

        function loadFavoriteVisualStyle() {
          if (!VISUAL_STYLES[favoriteVisualStyle]) {
            favoriteVisualStyle = 'warm';
          }
          try {
            if (typeof window.localStorage === 'undefined') return;
            var saved = window.localStorage.getItem(FAVORITE_VISUAL_STORAGE_KEY);
            if (saved && VISUAL_STYLES[saved]) {
              favoriteVisualStyle = saved;
            }
          } catch (_) {
            // Keep existing in-memory favoriteVisualStyle when localStorage is blocked
          }
        }

        function persistFavoriteVisualStyle(styleId) {
          var key = VISUAL_STYLES[styleId] ? styleId : 'warm';
          favoriteVisualStyle = key;
          try {
            if (typeof window.localStorage === 'undefined') return false;
            window.localStorage.setItem(FAVORITE_VISUAL_STORAGE_KEY, key);
            return true;
          } catch (_) {
            return false;
          }
        }

        function showVisualFeedback(message) {
          if (!visualFeedbackEl) return;
          visualFeedbackEl.textContent = message;
          visualFeedbackEl.classList.add('is-visible');
          if (visualFeedbackTimer) {
            clearTimeout(visualFeedbackTimer);
          }
          visualFeedbackTimer = setTimeout(function () {
            try {
              if (visualFeedbackEl) visualFeedbackEl.classList.remove('is-visible');
              visualFeedbackTimer = null;
            } catch (_) {}
          }, 3000);
        }

        function syncVisualFavoriteIndicators() {
          var activeMeta = getLocalizedStyleMeta(currentVisualStyle);
          if (activeVisualNameEl) {
            activeVisualNameEl.textContent = activeMeta.name;
          }
          if (activeVisualDescEl) {
            activeVisualDescEl.textContent = activeMeta.desc;
          }
          if (activeVisualFavTagEl) {
            activeVisualFavTagEl.style.display = currentVisualStyle === favoriteVisualStyle ? '' : 'none';
          }
          styleOptionBtns.forEach(function (btn) {
            var optId = btn.getAttribute('data-style-option');
            setClassState(btn, 'is-selected', optId === currentVisualStyle);
            setClassState(btn, 'is-favorite', optId === favoriteVisualStyle);
            btn.setAttribute('aria-checked', optId === currentVisualStyle ? 'true' : 'false');
          });
        }

        function applyVisualStyle(styleId) {
          var key = VISUAL_STYLES[styleId] ? styleId : 'warm';
          currentVisualStyle = key;
          if (document.documentElement) {
            if (key === 'warm') {
              document.documentElement.removeAttribute('data-style');
            } else {
              document.documentElement.setAttribute('data-style', key);
            }
          }
          // Durasi video mengikuti tema: tema 20 dtk tetap 20 dtk, tema
          // panjang (mis. Blueprint) membagi ulang semua adegan.
          var styleMs = applyTimelineKeepingVo(effectiveDurationMs());
          if (typeof elapsedMs === 'number' && elapsedMs > styleMs) elapsedMs = 0;
          // Daftar adegan & jam timeline dibangun saat init, jadi labelnya
          // disegarkan setelah DOM selesai (satu tick) agar tidak ditimpa
          // nilai lama dari bootstrap.
          if (typeof setTimeout === 'function') {
            setTimeout(function () {
              syncDurationLabels(TOTAL_DURATION_MS);
            }, 0);
          }
          syncVisualFavoriteIndicators();
          refreshThemeMotionProfile();
        }

        function refillVisualShuffleBag() {
          visualShuffleBag = VISUAL_STYLE_ORDER.slice();
          for (var i = visualShuffleBag.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = visualShuffleBag[i];
            visualShuffleBag[i] = visualShuffleBag[j];
            visualShuffleBag[j] = tmp;
          }
          if (visualShuffleBag.length > 1 && visualShuffleBag[visualShuffleBag.length - 1] === currentVisualStyle) {
            var swap = visualShuffleBag[0];
            visualShuffleBag[0] = visualShuffleBag[visualShuffleBag.length - 1];
            visualShuffleBag[visualShuffleBag.length - 1] = swap;
          }
        }

        function pickRandomVisualStyle() {
          if (!visualShuffleBag.length) {
            refillVisualShuffleBag();
          }
          var nextId = visualShuffleBag.pop();
          if (nextId === currentVisualStyle && VISUAL_STYLE_ORDER.length > 1) {
            if (!visualShuffleBag.length) refillVisualShuffleBag();
            nextId = visualShuffleBag.pop();
          }
          applyVisualStyle(nextId);
          var chosenMeta = getLocalizedStyleMeta(currentVisualStyle);
          showVisualFeedback(t('studio.visualRandomFeedback', { name: chosenMeta.name }) || ('Style acak: ' + chosenMeta.name + '.'));
        }

        function buildVisualStyleOptions() {
          if (!styleOptionsEl) return;
          while (styleOptionsEl.firstChild) {
            styleOptionsEl.removeChild(styleOptionsEl.firstChild);
          }
          styleOptionBtns = VISUAL_STYLE_ORDER.map(function (styleId) {
            var styleObj = VISUAL_STYLES[styleId];
            var styleMeta = getLocalizedStyleMeta(styleId);
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'style-option-btn';
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', 'false');
            btn.setAttribute('data-style-option', styleObj.id);

            var swatches = document.createElement('span');
            swatches.className = 'style-swatches';
            swatches.setAttribute('aria-hidden', 'true');
            styleObj.swatches.forEach(function (hex) {
              var dot = document.createElement('span');
              dot.className = 'style-dot';
              dot.style.backgroundColor = hex;
              swatches.appendChild(dot);
            });

            var textWrap = document.createElement('span');
            textWrap.className = 'style-text';

            var nameRow = document.createElement('span');
            nameRow.className = 'style-name-row';

            var nameSpan = document.createElement('span');
            nameSpan.className = 'style-name';
            nameSpan.textContent = styleMeta.name;

            var favMark = document.createElement('span');
            favMark.className = 'style-fav-mark';
            favMark.textContent = t('studio.favoriteMark') || 'Favorit';

            nameRow.appendChild(nameSpan);
            nameRow.appendChild(favMark);

            var descSpan = document.createElement('span');
            descSpan.className = 'style-desc';
            descSpan.textContent = styleMeta.desc;

            textWrap.appendChild(nameRow);
            textWrap.appendChild(descSpan);
            btn.appendChild(swatches);
            btn.appendChild(textWrap);

            safeOn(btn, 'click', function () {
              applyVisualStyle(styleObj.id);
            });

            styleOptionsEl.appendChild(btn);
            return btn;
          });
        }

        function loadSavedMotionPreset() {
          try {
            if (typeof window.localStorage === 'undefined') return;
            var saved = window.localStorage.getItem(MOTION_PRESET_STORAGE_KEY);
            if (saved && MOTION_PRESET_ORDER.indexOf(saved) !== -1) currentMotionPreset = saved;
          } catch (_) {}
        }

        function syncMotionUI() {
          syncMotionPreview(stageCanvas, currentMotionPreset, false);
          for (var i = 0; i < motionOptionBtns.length; i++) {
            var btn = motionOptionBtns[i];
            var id = btn.getAttribute('data-motion-option');
            var active = id === currentMotionPreset;
            setClassState(btn, 'is-selected', active);
            btn.setAttribute('aria-checked', active ? 'true' : 'false');
          }
        }

        function applyMotionPreset(id) {
          currentMotionPreset = MOTION_PRESET_ORDER.indexOf(id) !== -1 ? id : 'classic';
          try {
            if (typeof window.localStorage !== 'undefined') {
              window.localStorage.setItem(MOTION_PRESET_STORAGE_KEY, currentMotionPreset);
            }
          } catch (_) {}
          syncMotionPreview(stageCanvas, currentMotionPreset, true);
          syncMotionUI();
          refreshPicture();
        }

        function buildMotionOptions() {
          if (!motionOptionsEl) return;
          while (motionOptionsEl.firstChild) motionOptionsEl.removeChild(motionOptionsEl.firstChild);
          motionOptionBtns = MOTION_PRESET_ORDER.map(function (presetId) {
            var meta = getMotionPreset(presetId);
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'motion-option-btn';
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', 'false');
            btn.setAttribute('data-motion-option', meta.id);
            var nameSpan = document.createElement('span');
            nameSpan.className = 'motion-option-name';
            nameSpan.textContent = t('motionPresets.' + meta.id + '.name') || meta.name;
            var descSpan = document.createElement('span');
            descSpan.className = 'motion-option-desc';
            descSpan.textContent = t('motionPresets.' + meta.id + '.desc') || meta.desc;
            btn.appendChild(nameSpan);
            btn.appendChild(descSpan);
            safeOn(btn, 'click', function () {
              applyMotionPreset(meta.id);
              replayAnimation();
            });
            motionOptionsEl.appendChild(btn);
            return btn;
          });
        }

        // ---- Gambar naskah ----
        // Pratinjau memakai kanvas dengan renderer yang sama persis dengan ekspor.
        // Kanvas pratinjau setengah resolusi supaya ringan di ponsel.
        function syncPicturePreview(safeMs) {
          if (!stageCanvas) return;
          var active = isPictureMode();
          setClassState(stageCanvas, 'is-picture', active);
          var canvas = document.getElementById('pictureCanvas');
          if (!active || !canvas) return;
          var ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.setTransform(canvas.width / 1080, 0, 0, canvas.height / 1920, 0, 0);
          // Saat diam di awal, tampilkan judul lengkap sebagai poster.
          drawPictureAt(ctx, !isPlaying && !safeMs && !isRecordMode ? 1200 : safeMs);
        }

        function refreshPicture() {
          TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          syncPicturePreview(elapsedMs);
          pictureOptionBtns.forEach(function (btn) {
            var active = btn.getAttribute('data-picture-option') === pictureMode;
            setClassState(btn, 'is-selected', active);
            btn.setAttribute('aria-checked', active ? 'true' : 'false');
          });
        }

        function setPictureMode(id) {
          pictureMode = PICTURE_MODES.indexOf(id) !== -1 ? id : 'off';
          try {
            window.localStorage.setItem(PICTURE_STORAGE_KEY, pictureMode);
          } catch (_) {}
          refreshPicture();
        }

        function buildPictureOptions() {
          var wrap = document.getElementById('pictureOptions');
          if (!wrap) return;
          while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
          pictureOptionBtns = PICTURE_MODES.map(function (id) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'motion-option-btn';
            btn.setAttribute('role', 'radio');
            btn.setAttribute('data-picture-option', id);
            ['name', 'desc'].forEach(function (part) {
              var span = document.createElement('span');
              span.className = 'motion-option-' + part;
              span.textContent = t('pictureModes.' + id + '.' + part) || id;
              btn.appendChild(span);
            });
            safeOn(btn, 'click', function () {
              setPictureMode(id);
              replayAnimation();
            });
            wrap.appendChild(btn);
            return btn;
          });
          refreshPicture();
        }

        // Layar "Ubah teks": di ponsel satu layar penuh, di desktop tetap lipat.
        function bindTextSheet() {
          var fold = document.getElementById('dailyTextFold');
          var doneBtn = document.getElementById('textDoneBtn');
          if (!fold) return;
          safeOn(fold, 'toggle', function () {
            setClassState(document.body, 'is-text-sheet-open', fold.open);
          });
          var close = function () {
            if (!fold.open) return;
            fold.open = false;
            var summary = fold.querySelector('summary');
            if (summary) summary.focus({ preventScroll: true });
          };
          safeOn(doneBtn, 'click', function () {
            close();
            replayAnimation();
            scrollToVideoPreview();
          });
          safeOn(document, 'keydown', function (e) {
            if (e.key === 'Escape') close();
          });
        }

        // "Tulis naskah sendiri": satu kotak naskah bebas, dipecah jadi 6 adegan.
        var OWN_SCRIPT_DRAFT_KEY = 'mg_script_draft_v1';
        var OWN_SCRIPT_MAX_CHARS = 600;
        var OWN_SCRIPT_LEFT_NOTE_MAX = 120;

        function setOwnScriptFeedback(message, isWarn) {
          var el = document.getElementById('ownScriptFeedback');
          if (!el) return;
          el.textContent = message || '';
          setClassState(el, 'is-warn', !!isWarn);
          if (!isWarn) setOwnScriptGuideOpen(false);
        }

        function setOwnScriptGuideOpen(open) {
          var guide = document.getElementById('ownScriptGuide');
          if (guide) guide.open = !!open;
        }

        function saveOwnScriptDraft(value) {
          try {
            if (typeof window.localStorage === 'undefined') return;
            var text = String(value || '').slice(0, OWN_SCRIPT_MAX_CHARS);
            if (text) window.localStorage.setItem(OWN_SCRIPT_DRAFT_KEY, text);
            else window.localStorage.removeItem(OWN_SCRIPT_DRAFT_KEY);
          } catch (_) {}
        }

        function loadOwnScriptDraft() {
          try {
            if (typeof window.localStorage === 'undefined') return '';
            return String(window.localStorage.getItem(OWN_SCRIPT_DRAFT_KEY) || '');
          } catch (_) {
            return '';
          }
        }

        function joinSceneNumbers(indexes) {
          var nums = (indexes || []).map(function (i) { return String(i + 1); });
          if (!nums.length) return '';
          if (nums.length === 1) return nums[0];
          var conj = currentLang === 'en' ? ' and ' : ' dan ';
          if (nums.length === 2) return nums[0] + conj + nums[1];
          var multiConj = currentLang === 'en' ? ', and ' : ', dan ';
          return nums.slice(0, -1).join(', ') + multiConj + nums[nums.length - 1];
        }

        function openTextFoldAtScene(index) {
          var fold = document.getElementById('dailyTextFold');
          if (fold) fold.open = true;
          var input = document.querySelector('[data-scene-input="' + index + '"]');
          if (!input) return;
          try { input.scrollIntoView({ block: 'center' }); } catch (_) {}
          try { input.focus({ preventScroll: true }); } catch (_) {}
        }

        function applyOwnScript() {
          var input = document.getElementById('ownScriptInput');
          if (!input) return;
          var raw = String(input.value || '').trim();
          if (!raw) {
            setOwnScriptFeedback(t('studio.ownScriptNeedText') || 'Tulis atau tempel naskah dulu.', true);
            try { input.focus(); } catch (_) {}
            return;
          }
          var blocked = findShariaForbiddenTerms(raw);
          if (blocked.length > 0) {
            shariaBlockedAttemptCount += 1;
            var blockedMsg = t('studio.ownScriptBlocked', { terms: blocked.join(', ') })
              || ('Kata \u201C' + blocked.join(', ') + '\u201D tidak bisa dipakai. Lihat panduan di bawah kotak naskah.');
            setOwnScriptFeedback(blockedMsg, true);
            setOwnScriptGuideOpen(true);
            renderShariaQcReport();
            return;
          }
          saveOwnScriptDraft(raw);
          var split = splitScriptToScenes(raw);
          var texts = split.scenes || [];
          var themeObj = {
            id: '',
            title: String(texts[0] || ''),
            duration: currentThemeDuration || t('daily.defaultThemeDuration') || '15 menit',
            hook: String(texts[0] || ''),
            mainMessage: String(texts[1] || ''),
            steps: [String(texts[2] || ''), String(texts[3] || ''), String(texts[4] || '')],
            cta: String(texts[5] || ''),
            exactTexts: true
          };
          currentThemeMetaState = { type: 'ownScript' };
          applyThemeToScenes(themeObj, t('daily.ownScriptMeta') || 'Naskah sendiri');
          if (customThemeInput) customThemeInput.value = '';

          var empty = split.empty || [];
          var long = split.long || [];
          var leftover = split.leftover || [];
          var message = '';
          var isWarn = false;
          if (empty.length) {
            message = t('studio.ownScriptMissing', { list: joinSceneNumbers(empty) }) || '';
            isWarn = true;
            openTextFoldAtScene(empty[0]);
          } else if (long.length) {
            message = t('studio.ownScriptTooLong', { n: long[0] + 1 }) || '';
            isWarn = true;
            openTextFoldAtScene(long[0]);
          } else {
            message = t('studio.ownScriptDone') || 'Naskahmu jadi 6 adegan.';
          }
          if (leftover.length) {
            var note = leftover.join(' ');
            if (note.length > OWN_SCRIPT_LEFT_NOTE_MAX) {
              note = note.slice(0, OWN_SCRIPT_LEFT_NOTE_MAX - 1).trim() + '\u2026';
            }
            var leftMsg = t('studio.ownScriptLeftover', { count: leftover.length, list: note }) || '';
            if (leftMsg) message = message ? (message + ' ' + leftMsg) : leftMsg;
          }
          setOwnScriptFeedback(message, isWarn);
        }

        function bindOwnScriptBox() {
          var toggleBtn = document.getElementById('ownScriptBtn');
          var panel = document.getElementById('ownScriptPanel');
          var input = document.getElementById('ownScriptInput');
          var applyBtn = document.getElementById('ownScriptApplyBtn');
          if (!toggleBtn || !panel || !input) return;
          var draft = loadOwnScriptDraft();
          if (draft) input.value = draft;
          safeOn(toggleBtn, 'click', function () {
            var opening = panel.hidden;
            panel.hidden = !opening;
            toggleBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
            if (opening) {
              try { input.focus({ preventScroll: true }); } catch (_) {}
            }
          });
          safeOn(input, 'input', function () {
            if (input.value.length > OWN_SCRIPT_MAX_CHARS) {
              input.value = input.value.slice(0, OWN_SCRIPT_MAX_CHARS);
            }
            saveOwnScriptDraft(input.value);
          });
          if (applyBtn) safeOn(applyBtn, 'click', applyOwnScript);
        }

        function bindPicturePicker() {
          // cacheDomRefs memindahkan isi panggung ke pembungkus kamera; kanvas ini
          // harus tetap anak langsung supaya tidak ikut disembunyikan/bergoyang.
          var pictureCanvasEl = document.getElementById('pictureCanvas');
          if (stageCanvas && pictureCanvasEl) stageCanvas.appendChild(pictureCanvasEl);
          try {
            var saved = window.localStorage.getItem(PICTURE_STORAGE_KEY);
            if (PICTURE_MODES.indexOf(saved) !== -1) pictureMode = saved;
          } catch (_) {}
          buildPictureOptions();
        }

        function bindMotionPresetPicker() {
          loadSavedMotionPreset();
          buildMotionOptions();
          syncMotionUI();
        }

        function bindVisualStylePicker() {
          loadFavoriteVisualStyle();
          buildVisualStyleOptions();
          applyVisualStyle(favoriteVisualStyle);

          safeOn(surpriseVisualBtn, 'click', pickRandomVisualStyle);
          safeOn(shuffleVisualBtn, 'click', pickRandomVisualStyle);
          safeOn(saveFavoriteVisualBtn, 'click', function () {
            var activeObj = VISUAL_STYLES[currentVisualStyle] || VISUAL_STYLES.warm;
            var activeMeta = getLocalizedStyleMeta(activeObj.id);
            var ok = persistFavoriteVisualStyle(activeObj.id);
            syncVisualFavoriteIndicators();
            showVisualFeedback(
              ok
                ? (t('studio.visualFavSaved', { name: activeMeta.name }) || ('Style favorit disimpan: ' + activeMeta.name + '.'))
                : (t('studio.visualFavSession', { name: activeMeta.name }) || ('Style favorit disetel untuk sesi ini: ' + activeMeta.name + '.'))
            );
          });
          safeOn(returnFavoriteVisualBtn, 'click', function () {
            loadFavoriteVisualStyle();
            applyVisualStyle(favoriteVisualStyle);
            var favMeta = getLocalizedStyleMeta(favoriteVisualStyle);
            showVisualFeedback(t('studio.visualFavReturned', { name: favMeta.name }) || ('Kembali ke style favorit: ' + favMeta.name + '.'));
          });
        }

        // Helper: Word Count & Two-Tone Safe Text Formatting


        // Batas panjang input teks: judul + 6 adegan.
        var TEXT_MAX_LENGTHS = { title: 60, scenes: [80, 80, 70, 70, 70, 60] };

        function updateThemeTitleCounter() {
          var countEl = document.getElementById('countThemeTitle');
          if (!countEl) return;
          var len = customThemeInput ? String(customThemeInput.value || '').length : 0;
          var max = TEXT_MAX_LENGTHS.title;
          countEl.textContent = t('studio.charCount', { count: len, max: max }) || (len + ' / ' + max + ' karakter');
          setClassState(countEl, 'is-over', len > max);
        }

        function updateSceneDOM(index) {
          if (!isPlaying) syncPicturePreview(elapsedMs);
          var scene = SCENES[index];
          var layer = sceneLayers[index];
          if (!scene || !layer) return;
          var headlineEl = layer.querySelector('.scene-headline');
          if (!headlineEl) return;

          var segments = buildHeadlineSegments(scene);
          var normalized = String(scene.text == null ? '' : scene.text).trim().replace(/\s+/g, ' ');
          var baseSize = computeAdaptiveFontSize(scene, normalized);
          headlineEl.style.fontSize = '';
          if (typeof headlineEl.style.setProperty === 'function') {
            headlineEl.style.setProperty('--headline-size', baseSize + 'px');
          } else {
            headlineEl.style.fontSize = baseSize + 'px';
          }

          // Safely rebuild DOM text nodes without innerHTML, wrapping words for kinetic karaoke + scale-punch
          while (headlineEl.firstChild) {
            headlineEl.removeChild(headlineEl.firstChild);
          }

          var wordCounter = 0;
          segments.forEach(function (seg, idx) {
            if (idx > 0) {
              headlineEl.appendChild(document.createElement('br'));
            }
            var segWords = String(seg.text || '').split(' ').filter(Boolean);
            var container = headlineEl;
            if (seg.accent) {
              var accentSpan = document.createElement('span');
              accentSpan.className = scene.accentClass + ' kw-punch';
              headlineEl.appendChild(accentSpan);
              container = accentSpan;
            }
            segWords.forEach(function (word, wIdx) {
              if (wIdx > 0) {
                container.appendChild(document.createTextNode(' '));
              }
              var wSpan = document.createElement('span');
              wSpan.className = 'kw-word';
              wSpan.textContent = word;
              // Jeda masuk 60 ms per kata, sama dengan tempo render ekspor.
              wSpan.style.setProperty('--word-in-delay', Math.round(wordCounter * 60 * beatScale()) + 'ms');
              wordCounter += 1;
              container.appendChild(wSpan);
            });
          });

          if (index === activeIndex) {
            cacheHeadlineWords(index);
          }

          layer.setAttribute('aria-label', scene.panelLabel + ': ' + (normalized || t('studio.sceneAriaEmpty') || 'Kosong'));

          if (sceneNameEls[index]) {
            sceneNameEls[index].textContent = normalized || t('studio.emptyText') || '(Teks kosong)';
          }

          var countEl = document.getElementById('countScene' + index);
          if (countEl) {
            var charLen = String(scene.text == null ? '' : scene.text).length;
            var maxLen = TEXT_MAX_LENGTHS.scenes[index] || 80;
            countEl.textContent = t('studio.charCount', { count: charLen, max: maxLen }) || (charLen + ' / ' + maxLen + ' karakter');
            countEl.title = t('studio.wordCount', { count: countWords(scene.text) }) || '';
            setClassState(countEl, 'is-over', charLen > maxLen);
          }
        }

        function updateAllScenesDOM() {
          for (var i = 0; i < SCENES.length; i++) {
            updateSceneDOM(i);
          }
          updateThemeTitleCounter();
        }

        function syncAllInputsFromScenes() {
          sceneInputs.forEach(function (inputEl, idx) {
            if (!inputEl || !SCENES[idx]) return;
            inputEl.value = SCENES[idx].text;
            updateSceneDOM(idx);
          });
          evaluateQualityChecklist();
        }

        // Quality Check Evaluation (Strictly Read-Only: Never Modifies Scene Text)
        var SCENE_SHORT_LABELS = ['Hook', 'Pesan utama', 'Langkah 1', 'Langkah 2', 'Langkah 3', 'CTA'];

        function getLocalizedSceneShortLabel(idx) {
          var arr = getI18nValue(currentLang, 'studio.sceneShortLabels');
          if (Array.isArray(arr) && arr[idx]) return arr[idx];
          return SCENE_SHORT_LABELS[idx] || ('Scene ' + (idx + 1));
        }

        var VAGUE_HOOK_REGEX = /^(halo(\s+semuanya|\s+teman[\s-]?teman|\s+bun|\s+bunda)?|hai(\s+semuanya)?|selamat\s+datang|tips\s+(hari\s+ini|bermanfaat)|simak\s+(video\s+ini|sampai\s+habis)|mari\s+kita\s+bahas|ini\s+dia\s+tipsnya|hello(\s+everyone|\s+friends)?|hi(\s+everyone|\s+guys)?|welcome(\s+back)?|today'?s\s+tips?|watch\s+till\s+the\s+end|let'?s\s+talk\s+about)[.!?]*$/i;

        var CTA_ACTION_REGEX = /\b(simpan|save|bagikan|share|kirim|send|coba|try|mulai|start|begin|ikuti|follow|komen|komentar|comment|tulis|write|klik|click|tap|buka|open|unduh|download|pakai|use|lakukan|do|praktikkan|praktekan|practice|catat|note|tandai|tag|cek|check|lihat|see|tonton|watch|lanjut|continue|pilih|pick|choose|ambil|take|buat|make|terapkan|apply|bagiin|bookmark|rekam|record|teruskan|forward|ingat|remember|keep|hug|breathe|give|feel|enjoy|protect|treat|peluk|rasakan|istirahat)\b/i;

        var GENERIC_AI_PATTERNS = [
          /\bdi era (modern|digital|sekarang|saat ini)\b/i,
          /\b(tidak|tak) dapat dipungkiri\b/i,
          /\bseperti yang kita ketahui\b/i,
          /\bperlu diketahui\b/i,
          /\bpenting untuk diingat\b/i,
          /\b(rahasia|kunci) sukses\b/i,
          /\b(solusi|cara|tips) (terbaik|ampuh|jitu)\b/i,
          /\bwajib (tahu|dicoba|simak)\b/i,
          /\b(mengubah|ubah) hidup(mu| anda)?\b/i,
          /\b(luar biasa|revolusioner|optimalisasi|komprehensif|holistik|signifikan)\b/i,
          /\b(maksimalkan potensi|tingkatkan produktivitas|efektif dan efisien)\b/i,
          /\b(pada akhirnya|kesimpulannya|oleh karena itu|dengan demikian|di sisi lain)\b/i,
          /\b(mari kita simak|yuk simak|simak sampai habis|jangan lewatkan|semoga bermanfaat)\b/i,
          /\b(tetap semangat|kamu pasti bisa|jangan pernah menyerah)\b/i,
          /\b(game[\s-]?changer|unlock|elevate|delve|tapestry|seamless|leverage|synergy|mind[\s-]?blowing|in today'?s fast[\s-]?paced world|transform your life|secret to success)\b/i
        ];

        var UNSUPPORTED_CLAIM_PATTERNS = [
          /\b\d+([.,]\d+)?\s*(%|persen|percent|kali lipat|times faster)\b/i,
          /\b(terbukti secara ilmiah|secara ilmiah|secara klinis|secara medis|fakta ilmiah|scientifically proven|clinically proven|proven by science)\b/i,
          /\b(menurut (penelitian|riset|studi|ahli|dokter|psikolog|pakar)|according to (studies|research|experts|doctors))\b/i,
          /\b((penelitian|riset|studi) (membuktikan|menunjukkan)|(studies|research) (prove|show))\b/i,
          /\b(hasil (riset|studi|penelitian))\b/i,
          /\b(pasti berhasil|dijamin|selalu berhasil|tanpa gagal|anti gagal|terbukti ampuh|paling efektif|satu[\s-]?satunya cara|nomor satu|no\.?\s*1|guaranteed to work|100% guaranteed|never fails)\b/i
        ];

        function findPatternMatchesAcrossScenes(patterns) {
          var findings = [];
          SCENES.forEach(function (scene, idx) {
            var txt = String(scene.text == null ? '' : scene.text).trim();
            if (!txt) return;
            for (var p = 0; p < patterns.length; p++) {
              var m = txt.match(patterns[p]);
              if (m) {
                findings.push({
                  label: getLocalizedSceneShortLabel(idx),
                  phrase: m[0]
                });
                break;
              }
            }
          });
          return findings;
        }

        function computeQualityChecks() {
          var results = [];

          // 1. Hook clear within 3 seconds
          var hookText = String(SCENES[0] && SCENES[0].text != null ? SCENES[0].text : '').trim().replace(/\s+/g, ' ');
          var hookWords = countWords(hookText);
          var q1Title = t('quality.q1Title') || '1. Hook jelas dalam 3 detik';
          if (!hookText) {
            results.push({
              question: q1Title,
              pass: false,
              note: t('quality.q1Empty') || 'Hook masih kosong.'
            });
          } else if (hookWords > 6 || hookText.length > 46) {
            results.push({
              question: q1Title,
              pass: false,
              note: t('quality.q1Long', { count: hookWords }) || ('Hook terlalu panjang (' + hookWords + ' kata).')
            });
          } else if (hookWords < 2) {
            results.push({
              question: q1Title,
              pass: false,
              note: t('quality.q1Short') || 'Hook terlalu singkat.'
            });
          } else if (VAGUE_HOOK_REGEX.test(hookText)) {
            results.push({
              question: q1Title,
              pass: false,
              note: t('quality.q1Vague') || 'Pembuka terlalu umum.'
            });
          } else {
            results.push({
              question: q1Title,
              pass: true,
              note: t('quality.q1Pass', { count: hookWords }) || ('Ringkas (' + hookWords + ' kata).')
            });
          }

          // 2. Max 6 words per screen
          var overLimitScenes = [];
          var emptyScenes = [];
          SCENES.forEach(function (scene, idx) {
            var wc = countWords(scene.text);
            var sLabel = getLocalizedSceneShortLabel(idx);
            if (wc > 6) {
              overLimitScenes.push(t('quality.q2OverItem', { label: sLabel, count: wc }) || (sLabel + ' (' + wc + ' kata)'));
            } else if (wc === 0) {
              emptyScenes.push(sLabel);
            }
          });
          var q2Title = t('quality.q2Title') || '2. Maksimal 6 kata per layar';
          if (overLimitScenes.length > 0) {
            results.push({
              question: q2Title,
              pass: false,
              note: t('quality.q2Over', { scenes: overLimitScenes.join(', ') }) || ('Lebih dari 6 kata di: ' + overLimitScenes.join(', '))
            });
          } else if (emptyScenes.length > 0) {
            results.push({
              question: q2Title,
              pass: false,
              note: t('quality.q2Empty', { scenes: emptyScenes.join(', ') }) || ('Masih kosong di: ' + emptyScenes.join(', '))
            });
          } else {
            results.push({
              question: q2Title,
              pass: true,
              note: t('quality.q2Pass') || 'Semua 6 layar berisi 6 kata atau kurang.'
            });
          }

          // 3. Clear CTA
          var ctaText = String(SCENES[5] && SCENES[5].text != null ? SCENES[5].text : '').trim().replace(/\s+/g, ' ');
          var ctaWords = countWords(ctaText);
          var q3Title = t('quality.q3Title') || '3. CTA sudah jelas';
          if (!ctaText) {
            results.push({
              question: q3Title,
              pass: false,
              note: t('quality.q3Empty') || 'CTA masih kosong.'
            });
          } else if (!CTA_ACTION_REGEX.test(ctaText)) {
            results.push({
              question: q3Title,
              pass: false,
              note: t('quality.q3NoVerb') || 'Belum ada kata kerja ajakan yang jelas.'
            });
          } else if (ctaWords > 6) {
            results.push({
              question: q3Title,
              pass: false,
              note: t('quality.q3Long', { count: ctaWords }) || ('Ajakan terlalu panjang (' + ctaWords + ' kata).')
            });
          } else {
            results.push({
              question: q3Title,
              pass: true,
              note: t('quality.q3Pass') || 'Ajakan tindakan sudah jelas.'
            });
          }

          // 4. Natural non-generic wording
          var genericHits = findPatternMatchesAcrossScenes(GENERIC_AI_PATTERNS);
          var q4Title = t('quality.q4Title') || '4. Bebas kalimat generik / seperti AI';
          if (genericHits.length > 0) {
            var genericSummary = genericHits
              .map(function (h) {
                return h.label + ' (\u201C' + h.phrase + '\u201D)';
              })
              .join(', ');
            results.push({
              question: q4Title,
              pass: false,
              note: t('quality.q4Fail', { items: genericSummary }) || ('Terdeteksi frasa klise di ' + genericSummary)
            });
          } else {
            results.push({
              question: q4Title,
              pass: true,
              note: t('quality.q4Pass') || 'Bahasa terasa natural, spesifik, dan tidak klise.'
            });
          }

          // 5. No unsupported claims
          var claimHits = findPatternMatchesAcrossScenes(UNSUPPORTED_CLAIM_PATTERNS);
          var q5Title = t('quality.q5Title') || '5. Tidak ada klaim tanpa sumber';
          if (claimHits.length > 0) {
            var claimSummary = claimHits
              .map(function (h) {
                return h.label + ' (\u201C' + h.phrase + '\u201D)';
              })
              .join(', ');
            results.push({
              question: q5Title,
              pass: false,
              note: t('quality.q5Fail', { items: claimSummary }) || ('Terdeteksi klaim di ' + claimSummary)
            });
          } else {
            results.push({
              question: q5Title,
              pass: true,
              note: t('quality.q5Pass') || 'Tidak ditemukan klaim tanpa sumber.'
            });
          }

          // 6. Sharia content compliance
          var shariaSceneHits = [];
          for (var scQ = 0; scQ < SCENES.length; scQ++) {
            var badInScene = typeof findShariaForbiddenTerms === 'function'
              ? findShariaForbiddenTerms(SCENES[scQ].text)
              : [];
            if (badInScene.length) {
              shariaSceneHits.push(SCENES[scQ].panelLabel + ' (\u201C' + badInScene[0] + '\u201D)');
            }
          }
          var q6Title = t('quality.q6Title') || '6. Sesuai panduan konten syariat';
          if (shariaSceneHits.length > 0) {
            results.push({
              question: q6Title,
              pass: false,
              note: t('quality.q6Fail', { items: shariaSceneHits.join(', ') }) || ('Terdapat istilah terlarang di ' + shariaSceneHits.join(', '))
            });
          } else {
            results.push({
              question: q6Title,
              pass: true,
              note: t('quality.q6Pass') || 'Seluruh teks bersih, positif, dan sesuai panduan aplikasi.'
            });
          }

          return results;
        }

        function createSvgIcon(viewBox, size, shapes) {
          var ns = 'http://www.w3.org/2000/svg';
          var svg = document.createElementNS(ns, 'svg');
          svg.setAttribute('viewBox', viewBox);
          if (size) {
            svg.setAttribute('width', String(size));
            svg.setAttribute('height', String(size));
          }
          svg.setAttribute('fill', 'none');
          svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '2.2');
          svg.setAttribute('stroke-linecap', 'round');
          svg.setAttribute('stroke-linejoin', 'round');
          svg.setAttribute('aria-hidden', 'true');

          shapes.forEach(function (def) {
            var node = document.createElementNS(ns, def.tag);
            Object.keys(def.attrs).forEach(function (k) {
              node.setAttribute(k, def.attrs[k]);
            });
            svg.appendChild(node);
          });
          return svg;
        }

        function evaluateQualityChecklist() {
          if (!qualityListEl) return;
          var checks = computeQualityChecks();
          var passedCount = 0;

          while (qualityListEl.firstChild) {
            qualityListEl.removeChild(qualityListEl.firstChild);
          }

          checks.forEach(function (item) {
            if (item.pass) passedCount += 1;

            var li = document.createElement('li');
            li.className = 'quality-item' + (item.pass ? '' : ' is-warn');

            var mark = document.createElement('span');
            mark.className = 'quality-mark';
            mark.setAttribute('aria-hidden', 'true');
            mark.appendChild(
              item.pass
                ? createSvgIcon('0 0 16 16', 14, [
                    { tag: 'path', attrs: { d: 'M3.2 8.4L6.4 11.6L12.8 4.8' } }
                  ])
                : createSvgIcon('0 0 16 16', 14, [
                    { tag: 'path', attrs: { d: 'M8 4.2V8.6' } },
                    { tag: 'circle', attrs: { cx: '8', cy: '11.6', r: '0.8', fill: 'currentColor', stroke: 'none' } }
                  ])
            );

            var body = document.createElement('div');
            body.className = 'quality-body';

            var qEl = document.createElement('p');
            qEl.className = 'quality-question';
            qEl.textContent = item.question;

            var noteEl = document.createElement('p');
            noteEl.className = 'quality-note';
            noteEl.textContent = item.note;

            body.appendChild(qEl);
            body.appendChild(noteEl);
            li.appendChild(mark);
            li.appendChild(body);
            qualityListEl.appendChild(li);
          });

          if (qualityScoreEl) {
            qualityScoreEl.textContent = t('studio.qualityCheckScore', { passed: passedCount, total: checks.length }) || (passedCount + ' / ' + checks.length + ' lulus');
            setClassState(qualityScoreEl, 'has-warning', passedCount < checks.length);
          }
          if (typeof renderShariaQcReport === 'function') {
            renderShariaQcReport();
          }
        }

        function bindTemplateEditor() {
          if (templateForm) {
            safeOn(templateForm, 'submit', function (e) {
              if (e && typeof e.preventDefault === 'function') e.preventDefault();
            });
          }

          sceneInputs.forEach(function (inputEl) {
            var idx = parseInt(inputEl.getAttribute('data-scene-input'), 10);
            if (isNaN(idx) || !SCENES[idx]) return;

            safeOn(inputEl, 'focus', function () {
              // Jump to focused scene and pause so user can edit calmly without auto-advancing
              if (activeIndex !== idx || isPlaying) {
                isPlaying = false;
                if (rafId !== null) {
                  cancelFrame(rafId);
                  rafId = null;
                }
                elapsedMs = SCENES[idx].startMs + 20;
                triggerSceneChange(idx, activeIndex !== idx);
                renderProgressUI();
                syncPlayButtonUI();
                if (stageCanvas) stageCanvas.classList.remove('is-paused');
              }
            });

            safeOn(inputEl, 'input', function () {
              var nextVal = String(inputEl.value == null ? '' : inputEl.value);
              SCENES[idx].text = nextVal;
              isSceneTextUserModified = true;
              updateSceneDOM(idx);
              evaluateQualityChecklist();
              scheduleSlidePacingUpdate();

              // Dynamically refresh unlocked scene icon if typed step/hook text matches a clear icon keyword
              if (!SCENES[idx].iconLocked && nextVal.trim().length >= 3) {
                autoMapAllSceneIcons(currentThemeTitle, true);
                TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
              }

              if (idx === 0) {
                var trimmed = nextVal.trim().replace(/\s+/g, ' ');
                for (var p = 0; p < HOOK_PRESETS.length; p++) {
                  if (trimmed === HOOK_PRESETS[p].text) {
                    currentHookIndex = p;
                    updateCycleHookIndicator();
                    break;
                  }
                }
              }

              // Ensure edited scene is immediately visible without flickering entrance animation
              if (activeIndex !== idx) {
                isPlaying = false;
                if (rafId !== null) {
                  cancelFrame(rafId);
                  rafId = null;
                }
                elapsedMs = SCENES[idx].startMs + 20;
                triggerSceneChange(idx, true);
                renderProgressUI();
                syncPlayButtonUI();
                if (stageCanvas) stageCanvas.classList.remove('is-paused');
              }
            });
          });

          // Manual per-scene icon dropdown & Acak Ikon handlers
          sceneIconSelects.forEach(function (selectEl) {
            var sIdx = parseInt(selectEl.getAttribute('data-scene-icon-select'), 10);
            if (isNaN(sIdx) || !SCENES[sIdx]) return;
            safeOn(selectEl, 'change', function () {
              var picked = resolveIconDef(selectEl.value);
              SCENES[sIdx].icon = picked.id;
              SCENES[sIdx].iconLocked = true;
              renderSceneIconDOM(sIdx);
              TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
              SoundEngine.unlock();
              var manualIconFoley = iconFoleyEnabled ? resolveIconFoley(picked.id) : null;
              if (manualIconFoley) {
                SoundEngine.play(manualIconFoley.sfx, false, { volMul: 0.82, durMul: 1.0, pitchMul: 1.0, pan: 0, isIconFoley: true });
              } else {
                SoundEngine.play('click');
              }
              if (activeIndex !== sIdx) {
                isPlaying = false;
                if (rafId !== null) {
                  cancelFrame(rafId);
                  rafId = null;
                }
                elapsedMs = SCENES[sIdx].startMs + 20;
                triggerSceneChange(sIdx, true);
                renderProgressUI();
                syncPlayButtonUI();
                if (stageCanvas) stageCanvas.classList.remove('is-paused');
              }
              if (manualIconFoley) {
                showIconFoleyLiveBadge(manualIconFoley.sfx, manualIconFoley.durSec, manualIconFoley.label);
              }
            });
          });

          sceneIconShuffleBtns.forEach(function (btnEl) {
            var sIdx = parseInt(btnEl.getAttribute('data-scene-icon-shuffle'), 10);
            if (isNaN(sIdx) || !SCENES[sIdx]) return;
            safeOn(btnEl, 'click', function () {
              shuffleSceneIcon(sIdx);
            });
          });

          if (cycleHookBtn) {
            safeOn(cycleHookBtn, 'click', function () {
              currentHookIndex = (currentHookIndex + 1) % HOOK_PRESETS.length;
              SCENES[0].text = HOOK_PRESETS[currentHookIndex].text;
              if (sceneInputs[0]) {
                sceneInputs[0].value = SCENES[0].text;
              }
              updateSceneDOM(0);
              updateCycleHookIndicator();
              evaluateQualityChecklist();
              replayAnimation();
            });
          }

          if (resetTemplateBtn) {
            safeOn(resetTemplateBtn, 'click', function () {
              currentHookIndex = 0;
              currentThemeId = '__default__';
              currentThemeMetaState = { type: 'default' };
              isSceneTextUserModified = false;
              SCENES.forEach(function (scene) {
                scene.text = scene.defaultText;
                scene.icon = scene.defaultIcon || scene.icon;
                scene.iconLocked = false;
                scene.iconExplicit = true;
              });
              currentThemeTitle = t('daily.defaultThemeTitle') || DEFAULT_THEME_META.title;
              currentThemeDuration = t('daily.defaultThemeDuration') || '15 menit';
              currentThemeFormula = getLocalizedFormulaLabel('problem_solution');
              setActiveThemeBanner(currentThemeTitle, t('daily.defaultThemeMeta') || DEFAULT_THEME_META.meta);
              syncDailyThemeSelectValue('');
              if (customThemeInput) {
                customThemeInput.value = '';
              }
              hideThemeFeedback();
              syncAllInputsFromScenes();
              syncAllIconControlsFromScenes();
              refreshThemeMotionProfile();
              updateCycleHookIndicator();
              replayAnimation();
            });
          }
        }

        // Pemilih hook di panel utama: memakai teks yang sudah ada di tema
        // (hook pertanyaan, judul tema, pesan utama) tanpa mengarang copy baru.
        function buildQuickHookCandidates() {
          var list = [];
          function push(txt) {
            var v = String(txt || '').trim();
            if (v && list.indexOf(v) === -1) list.push(v);
          }
          push(SCENES[0] && SCENES[0].text);
          push(currentThemeTitle);
          push(SCENES[1] && SCENES[1].text);
          return list;
        }

        function setQuickHookVisible(visible) {
          if (!quickHookGroup) return;
          if (visible) quickHookGroup.removeAttribute('hidden');
          else quickHookGroup.setAttribute('hidden', '');
        }

        function syncQuickHookOptions() {
          if (!quickHookSelect) return;
          var list = buildQuickHookCandidates();
          if (list.length < 2) {
            setQuickHookVisible(false);
            return;
          }
          var current = String((SCENES[0] && SCENES[0].text) || '');
          while (quickHookSelect.firstChild) quickHookSelect.removeChild(quickHookSelect.firstChild);
          list.forEach(function (txt) {
            var opt = document.createElement('option');
            opt.value = txt;
            opt.textContent = txt.length > 56 ? txt.slice(0, 53) + '\u2026' : txt;
            quickHookSelect.appendChild(opt);
          });
          quickHookSelect.value = current || list[0];
          setQuickHookVisible(true);
        }

        function applyQuickHook() {
          if (!quickHookSelect) return;
          var val = String(quickHookSelect.value || '');
          if (!val) return;
          SCENES[0].text = val;
          if (sceneInputs[0]) sceneInputs[0].value = val;
          updateSceneDOM(0);
          evaluateQualityChecklist();
          replayAnimation();
        }

        function updateCycleHookIndicator() {
          if (cycleHookIndexEl) {
            cycleHookIndexEl.textContent = (currentHookIndex + 1) + '/' + HOOK_PRESETS.length;
          }
        }

        // Theme Panel: Dropdown Pilih Tema (7 Kategori, 28 Tema), Surprise Me!, Tema Kustom & Favorit
        var currentThemeTitle = DEFAULT_THEME_META.title;
        var currentThemeDuration = '15 menit';
        var currentThemeFormula = DEFAULT_THEME_META.formula || 'Problem \u2192 Solusi';
        var lastRandomBankIndex = -1;
        var shuffleBag = [];
        var favoriteThemes = [];
        var themeFeedbackTimer = null;

        function getThemeGroupLabel(groupId) {
          var tr = t('daily.themeGroups.' + groupId);
          if (tr) return tr;
          for (var i = 0; i < THEME_GROUPS.length; i++) {
            if (THEME_GROUPS[i].id === groupId) return THEME_GROUPS[i].label;
          }
          return t('daily.themeGroupFallback') || 'Tema Harian';
        }

        function inferThemeFormula(themeObj) {
          if (themeObj && themeObj.formulaKey) return getLocalizedFormulaLabel(themeObj.formulaKey);
          if (themeObj && themeObj.formula) return getLocalizedFormulaLabel(themeObj.formula);
          var txt = String((themeObj && themeObj.title) || currentThemeTitle || '').toLowerCase();
          if (txt.indexOf('daftar') !== -1 || txt.indexOf('checklist') !== -1 || txt.indexOf('prioritas') !== -1 || txt.indexOf('list') !== -1 || txt.indexOf('priorities') !== -1) {
            return getLocalizedFormulaLabel('daily_checklist');
          }
          if (txt.indexOf('10 menit') !== -1 || txt.indexOf('15 menit') !== -1 || txt.indexOf('cepat') !== -1 || txt.indexOf('10-min') !== -1 || txt.indexOf('15-min') !== -1 || txt.indexOf('quick') !== -1) {
            return getLocalizedFormulaLabel('tips_15');
          }
          if (txt.indexOf('sebelum') !== -1 || txt.indexOf('sisa') !== -1 || txt.indexOf('ubah') !== -1 || txt.indexOf('before') !== -1 || txt.indexOf('leftover') !== -1) {
            return getLocalizedFormulaLabel('before_after');
          }
          return getLocalizedFormulaLabel('problem_solution');
        }

        function buildVariationIndicatorText() {
          var activeKitCfg = getActiveSoundKitConfig();
          var styleMeta = getLocalizedStyleMeta(currentVisualStyle);
          var motionMeta = getMotionPreset(currentMotionPreset);
          var motionName = t('motionPresets.' + currentMotionPreset + '.name') || motionMeta.name;
          var soundLabel = SOUND_KIT_FEEDBACK_DISPLAY[activeKitCfg ? activeKitCfg.id : 'clean'] || (activeKitCfg ? activeKitCfg.label : 'Clean');
          if (isPictureMode()) {
            return t('daily.variationBannerPicture', { style: styleMeta.name, sound: soundLabel })
              || ('Gaya: ' + styleMeta.name + ' \u2022 Suara: ' + soundLabel);
          }
          return t('daily.variationBannerV4', { style: styleMeta.name, motion: motionName, sound: soundLabel })
            || ('Gaya: ' + styleMeta.name + ' \u2022 Gerak: ' + motionName + ' \u2022 Suara: ' + soundLabel);
        }

        function populateDailyThemeSelect() {
          if (!dailyThemeSelect) return;
          var prevVal = dailyThemeSelect.value || '';
          while (dailyThemeSelect.firstChild) {
            dailyThemeSelect.removeChild(dailyThemeSelect.firstChild);
          }
          var defaultOpt = document.createElement('option');
          defaultOpt.value = '';
          defaultOpt.textContent = t('daily.selectThemePlaceholder') || 'Pilih tema';
          dailyThemeSelect.appendChild(defaultOpt);

          var surpriseOpt = document.createElement('option');
          surpriseOpt.value = '__surprise__';
          surpriseOpt.textContent = t('daily.surpriseThemeOption') || '\u2728 Surprise tema';
          dailyThemeSelect.appendChild(surpriseOpt);

          // Tema yang sedang musim naik ke atas daftar.
          var inSeason = activeSeasons(new Date());
          var orderedGroups = THEME_GROUPS.filter(function (gr) { return inSeason.indexOf(gr.id) !== -1; })
            .sort(function (a, b) { return inSeason.indexOf(a.id) - inSeason.indexOf(b.id); })
            .concat(THEME_GROUPS.filter(function (gr) { return inSeason.indexOf(gr.id) === -1; }));
          for (var g = 0; g < orderedGroups.length; g++) {
            var grp = orderedGroups[g];
            var optgroup = document.createElement('optgroup');
            optgroup.label = getThemeGroupLabel(grp.id);
            for (var tIdx = 0; tIdx < THEME_BANK.length; tIdx++) {
              if (THEME_BANK[tIdx].group !== grp.id) continue;
              var locTheme = getLocalizedThemeById(THEME_BANK[tIdx].id) || THEME_BANK[tIdx];
              var opt = document.createElement('option');
              opt.value = locTheme.id;
              opt.textContent = locTheme.title;
              optgroup.appendChild(opt);
            }
            if (optgroup.children.length > 0) {
              dailyThemeSelect.appendChild(optgroup);
            }
          }
          dailyThemeSelect.value = prevVal === '__surprise__' ? '' : prevVal;
        }

        function syncDailyThemeSelectValue(themeId) {
          if (!dailyThemeSelect) return;
          if (!themeId) {
            dailyThemeSelect.value = '';
            return;
          }
          var found = false;
          for (var i = 0; i < THEME_BANK.length; i++) {
            if (THEME_BANK[i].id === themeId) {
              found = true;
              break;
            }
          }
          dailyThemeSelect.value = found ? themeId : '';
        }

        function setActiveThemeBanner(title, meta) {
          if (activeThemeTitleEl) {
            activeThemeTitleEl.textContent = title || t('daily.defaultThemeTitle') || DEFAULT_THEME_META.title;
          }
          if (activeThemeMetaEl) {
            activeThemeMetaEl.textContent = meta || t('daily.defaultThemeMeta') || DEFAULT_THEME_META.meta;
          }
        }

        var surpriseChipState = {
          sound: true,
          vibe: true,
          tema: true
        };
        var SOUND_KIT_ORDER = ['snappy', 'calm', 'planner', 'playful', 'clean', 'dramatic'].concat(SOUND_KIT_EXTRA_ORDER);

        function syncSurpriseChipsUI() {
          for (var i = 0; i < surpriseChipBtns.length; i++) {
            var chip = surpriseChipBtns[i];
            var key = chip.getAttribute('data-surprise-chip');
            var active = !!surpriseChipState[key];
            setClassState(chip, 'is-active', active);
            chip.setAttribute('aria-pressed', active ? 'true' : 'false');
          }
        }

        function showThemeFeedback(message, isWarn, durationMs) {
          if (!themeFeedbackEl) return;
          themeFeedbackEl.textContent = message;
          setClassState(themeFeedbackEl, 'is-warn', !!isWarn);
          themeFeedbackEl.classList.add('is-visible');
          if (themeFeedbackTimer) {
            clearTimeout(themeFeedbackTimer);
          }
          var hideDelay = typeof durationMs === 'number' && durationMs > 0
            ? durationMs
            : (isWarn ? 3200 : 6500);
          themeFeedbackTimer = setTimeout(function () {
            hideThemeFeedback();
          }, hideDelay);
        }

        function hideThemeFeedback() {
          if (themeFeedbackTimer) {
            clearTimeout(themeFeedbackTimer);
            themeFeedbackTimer = null;
          }
          if (themeFeedbackEl) {
            themeFeedbackEl.classList.remove('is-visible');
            themeFeedbackEl.classList.remove('is-warn');
          }
        }

        function refillShuffleBag() {
          // Diambil dari belakang, jadi urutan musim dibalik dulu.
          shuffleBag = seasonalOrder(THEME_BANK, new Date(), Math.random).reverse();
          // Avoid repeating the immediately previous theme across bag boundaries
          if (shuffleBag.length > 1 && shuffleBag[shuffleBag.length - 1] === lastRandomBankIndex) {
            var swapTmp = shuffleBag[0];
            shuffleBag[0] = shuffleBag[shuffleBag.length - 1];
            shuffleBag[shuffleBag.length - 1] = swapTmp;
          }
        }

        function drawNextRandomBankEntry() {
          if (!THEME_BANK.length) return null;
          if (!shuffleBag.length) {
            refillShuffleBag();
          }
          var idx = shuffleBag.pop();
          var isShownNow = function (i) {
            return i === lastRandomBankIndex || THEME_BANK[i].id === currentThemeId;
          };
          for (var tries = 0; isShownNow(idx) && tries < THEME_BANK.length; tries++) {
            if (!shuffleBag.length) refillShuffleBag();
            idx = shuffleBag.pop();
          }
          lastRandomBankIndex = idx;
          var baseTheme = THEME_BANK[idx];
          return {
            index: idx,
            theme: getLocalizedThemeById(baseTheme.id) || baseTheme
          };
        }

        function pickRandomBankTheme() {
          var draw = drawNextRandomBankEntry();
          if (!draw || !draw.theme) return;
          var chosen = draw.theme;
          currentThemeMetaState = { type: 'bankIndex', index: draw.index + 1, total: THEME_BANK.length };
          applyThemeToScenes(
            chosen,
            t('daily.bankThemeMeta', { duration: chosen.duration, index: draw.index + 1, total: THEME_BANK.length }) || (chosen.duration + ' \u00B7 Bank Tema #' + (draw.index + 1) + '/' + THEME_BANK.length)
          );
          if (customThemeInput) {
            customThemeInput.value = '';
          }
          hideThemeFeedback();
        }

        function persistMotionMoodSetting(moodVal) {
          selectedMotionMood = moodVal;
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(MOTION_MOOD_STORAGE_KEY, moodVal);
            }
          } catch (_) {}
        }

        function persistSoundKitSetting(kitVal) {
          selectedSoundKit = kitVal;
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(SOUND_KIT_STORAGE_KEY, kitVal);
            }
          } catch (_) {}
        }

        function refillVibeStyleBag() {
          vibeStyleShuffleBag = VISUAL_STYLE_ORDER.filter(function (sId) { return !!VISUAL_STYLES[sId]; });
          for (var i = vibeStyleShuffleBag.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = vibeStyleShuffleBag[i];
            vibeStyleShuffleBag[i] = vibeStyleShuffleBag[j];
            vibeStyleShuffleBag[j] = tmp;
          }
          if (vibeStyleShuffleBag.length > 1 && vibeStyleShuffleBag[vibeStyleShuffleBag.length - 1] === lastVibeStyle) {
            var sw = vibeStyleShuffleBag[0];
            vibeStyleShuffleBag[0] = vibeStyleShuffleBag[vibeStyleShuffleBag.length - 1];
            vibeStyleShuffleBag[vibeStyleShuffleBag.length - 1] = sw;
          }
        }

        function drawNextVibeStyle() {
          if (!vibeStyleShuffleBag.length) refillVibeStyleBag();
          var next = vibeStyleShuffleBag.pop();
          if (next === lastVibeStyle && vibeStyleShuffleBag.length) {
            next = vibeStyleShuffleBag.pop();
          }
          lastVibeStyle = next || currentVisualStyle;
          return next || currentVisualStyle;
        }

        function refillVibeMotionBag() {
          vibeMotionShuffleBag = MOTION_PRESET_ORDER.slice();
          for (var i = vibeMotionShuffleBag.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = vibeMotionShuffleBag[i];
            vibeMotionShuffleBag[i] = vibeMotionShuffleBag[j];
            vibeMotionShuffleBag[j] = tmp;
          }
          if (vibeMotionShuffleBag.length > 1 && vibeMotionShuffleBag[vibeMotionShuffleBag.length - 1] === lastVibeMotion) {
            var sw = vibeMotionShuffleBag[0];
            vibeMotionShuffleBag[0] = vibeMotionShuffleBag[vibeMotionShuffleBag.length - 1];
            vibeMotionShuffleBag[vibeMotionShuffleBag.length - 1] = sw;
          }
        }

        function drawNextVibeMotion() {
          if (!vibeMotionShuffleBag.length) refillVibeMotionBag();
          var next = vibeMotionShuffleBag.pop();
          if (next === lastVibeMotion && vibeMotionShuffleBag.length) {
            next = vibeMotionShuffleBag.pop();
          }
          lastVibeMotion = next || 'classic';
          return next || 'classic';
        }

        function pickRandomNewMoodAndVisual() {
          var currentEffectiveMood = activeMotionProfile && activeMotionProfile.mood
            ? activeMotionProfile.mood
            : resolveEffectiveMood('home', currentVisualStyle, currentThemeTitle);

          // Shuffle bag: semua gaya keluar sekali dulu sebelum berulang,
          // termasuk gaya baru yang otomatis masuk lewat VISUAL_STYLE_ORDER.
          var nextStyle = drawNextVibeStyle();
          pictureSeed = 1 + Math.floor(Math.random() * 99998);
          var styleMoods = getMoodsForVibeStyle(nextStyle).filter(function (m) {
            return MOTION_MOOD_ORDER.indexOf(m) !== -1;
          });
          if (!styleMoods.length) {
            styleMoods = MOTION_MOOD_ORDER.slice();
          }
          var preferredMoods = styleMoods.filter(function (m) { return m !== currentEffectiveMood; });
          var moodPool = preferredMoods.length ? preferredMoods : styleMoods;
          var nextMood = moodPool[Math.floor(Math.random() * moodPool.length)] || 'calm';
          persistMotionMoodSetting(nextMood);

          applyVisualStyle(nextStyle);
          currentVisualStyle = VISUAL_STYLES[nextStyle] ? nextStyle : 'warm';
          syncVisualFavoriteIndicators();

          var nextMotion = drawNextVibeMotion();
          applyMotionPreset(nextMotion);
          return nextMood;
        }

        function pickRandomNewSoundKit() {
          var currentEffectiveKit = resolveEffectiveSoundKit();
          var candidates = SOUND_KIT_ORDER.filter(function (id) { return id !== currentEffectiveKit; });
          var nextKit = candidates.length
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : 'clean';
          soundVariationSeed = (soundVariationSeed % 99) + 1;
          persistSoundKitSetting(nextKit);
          return nextKit;
        }

        // Unified Video Generation Feedback (Busy button, stage loading overlay, smooth iPad Safari scrollIntoView, Play highlight & safe error handling)
        var isGeneratingVideo = false;
        var playReadyHighlightTimer = null;

        function setStageLoadingUI(visible, message) {
          if (stageLoadingText && message) {
            stageLoadingText.textContent = message;
          }
          if (stageLoadingOverlay) {
            setClassState(stageLoadingOverlay, 'is-visible', !!visible);
            stageLoadingOverlay.setAttribute('aria-hidden', visible ? 'false' : 'true');
          }
        }

        function setTriggerButtonBusy(btn, isBusy, busyLabel, originalLabel) {
          if (!btn) return '';
          var labelEl = btn.querySelector ? btn.querySelector('span') : null;
          var savedLabel = typeof originalLabel === 'string'
            ? originalLabel
            : (labelEl ? String(labelEl.textContent || '') : String(btn.textContent || ''));

          if (isBusy) {
            btn.disabled = true;
            btn.setAttribute('aria-busy', 'true');
            var busyTxt = busyLabel || t('buttons.makingVideo') || 'Membuat video\u2026';
            if (labelEl) {
              labelEl.textContent = busyTxt;
            } else {
              btn.textContent = busyTxt;
            }
          } else {
            btn.disabled = false;
            btn.removeAttribute('aria-busy');
            if (labelEl) {
              labelEl.textContent = savedLabel;
            } else {
              btn.textContent = savedLabel;
            }
          }
          return savedLabel;
        }

        function scrollToVideoPreview() {
          // Blur active lower-panel control first so Safari iPad does not fight smooth scroll
          try {
            if (document.activeElement && typeof document.activeElement.blur === 'function' && document.activeElement !== document.body) {
              document.activeElement.blur();
            }
          } catch (_) {}

          var targetEl = stageColumn || stageViewport;
          if (!targetEl) return;

          // If landscape 2-column mode has internal scroll inside stageColumn, smoothly return to top
          try {
            if (stageColumn && stageColumn.scrollTop > 0) {
              if (typeof stageColumn.scrollTo === 'function') {
                stageColumn.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                stageColumn.scrollTop = 0;
              }
            }
          } catch (_) {
            try { if (stageColumn) stageColumn.scrollTop = 0; } catch (__) {}
          }

          // Smooth scrollIntoView (block: 'start') with Safari iPad safe fallback
          try {
            if (typeof targetEl.scrollIntoView === 'function') {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          } catch (_) {
            try {
              targetEl.scrollIntoView(true);
            } catch (__) {}
          }
        }

        function highlightPlayControl() {
          if (playReadyHighlightTimer) {
            clearTimeout(playReadyHighlightTimer);
            playReadyHighlightTimer = null;
          }
          if (replayBtn) {
            replayBtn.classList.remove('is-ready-highlight');
            void replayBtn.offsetWidth;
            replayBtn.classList.add('is-ready-highlight');
          }
          if (stageViewport) {
            stageViewport.classList.remove('is-just-created');
            void stageViewport.offsetWidth;
            stageViewport.classList.add('is-just-created');
          }
          playReadyHighlightTimer = setTimeout(function () {
            if (replayBtn) replayBtn.classList.remove('is-ready-highlight');
            if (stageViewport) stageViewport.classList.remove('is-just-created');
            playReadyHighlightTimer = null;
          }, 2200);
        }

        function runVideoGenerationFlow(opts) {
          if (isGeneratingVideo || isExportingVideo) return;
          var triggerBtn = opts && opts.button ? opts.button : null;
          var buildFn = opts && typeof opts.build === 'function' ? opts.build : null;
          var audioTag = (opts && opts.audioTag) || 'BuatVideo';
          if (!buildFn) return;

          isGeneratingVideo = true;

          // Unlock AudioContext synchronously inside the user tap gesture (essential on Safari iPad)
          try {
            SoundEngine.unlock();
            SoundEngine.resumeAsync(audioTag).then(function () {
              if (soundEnabled && isPlaying) SoundEngine.startAmbience();
            });
          } catch (_) {}

          var savedLabel = setTriggerButtonBusy(triggerBtn, true, t('buttons.makingVideo') || 'Membuat video\u2026');
          setStageLoadingUI(true, t('stage.loadingVideo') || 'Menyiapkan video\u2026');

          var finishAfterPaint = function () {
            setTimeout(function () {
              var ok = false;
              try {
                var result = buildFn();
                ok = result !== false;
              } catch (_) {
                ok = false;
              }

              setStageLoadingUI(false);
              setTriggerButtonBusy(triggerBtn, false, '', savedLabel);
              isGeneratingVideo = false;

              if (ok) {
                markPreviewVideoReady();
                updateStageScale();
                try {
                  replayAnimation();
                } catch (_) {}
                highlightPlayControl();
                setTimeout(function () {
                  scrollToVideoPreview();
                }, 40);
              } else {
                showVideoFeedback(t('stage.videoGenerationFailed') || 'Video belum berhasil dibuat. Coba lagi.', true);
                setTimeout(function () {
                  scrollToVideoPreview();
                }, 40);
              }
            }, 220);
          };

          if (typeof scheduleFrame === 'function') {
            scheduleFrame(finishAfterPaint);
          } else {
            finishAfterPaint();
          }
        }

        function handleSmartSurpriseMe() {
          if (isExportingVideo || isGeneratingVideo) return;
          var doSound = !!surpriseChipState.sound;
          var doVibe = !!surpriseChipState.vibe;
          var doTema = !!surpriseChipState.tema;

          // Case 8: None active -> short warning, change nothing
          if (!doSound && !doVibe && !doTema) {
            showThemeFeedback(t('chips.pickAtLeastOne') || 'Pilih minimal satu', true);
            return;
          }

          runVideoGenerationFlow({
            button: surpriseThemeBtn,
            audioTag: 'SurpriseMe',
            build: function () {
              // Apply Tema when active (updates scene texts, title, icons, inputs without restarting yet)
              if (doTema) {
                var draw = drawNextRandomBankEntry();
                if (draw && draw.theme) {
                  var grpName = getThemeGroupLabel(draw.theme.group);
                  currentThemeMetaState = { type: 'bankGroup', group: draw.theme.group };
                  applyThemeToScenes(
                    draw.theme,
                    draw.theme.duration + ' \u00B7 ' + grpName,
                    true
                  );
                  syncDailyThemeSelectValue(draw.theme.id);
                  if (customThemeInput) {
                    customThemeInput.value = '';
                  }
                }
              }

              // Apply Vibe & Sound rules across all 7 active combinations
              var newMood = null;
              if (doVibe) {
                newMood = pickRandomNewMoodAndVisual();
              } else if (doTema) {
                // Tema active + Vibe off -> mood adapts automatically to new theme
                persistMotionMoodSetting('auto');
              }

              if (doSound) {
                pickRandomNewSoundKit();
              } else if (doTema && doVibe) {
                // Tema + Vibe active (Sound off) -> sound kit adapts to the new mood
                var allThemeText = currentThemeTitle + ' ' + SCENES.map(function (s) { return s.text || ''; }).join(' ');
                var catForSound = typeof detectThemeCategory === 'function' ? detectThemeCategory(allThemeText) : 'home';
                persistSoundKitSetting(mapMoodToSoundKit(newMood, catForSound));
              } else if (doTema && !doVibe) {
                // Only Tema active -> mood & sound kit adapt automatically to new theme
                persistSoundKitSetting('auto');
              }
              // Note: Only Vibe active -> sound kit untouched; Only Sound active -> theme & mood untouched.

              refreshThemeMotionProfile();

              // Audible confirmation when Sound changed
              var activeKitCfg = getActiveSoundKitConfig();
              if (doSound) {
                SoundEngine.resumeAsync('SurpriseMe:Sound').then(function () {
                  if (typeof SoundEngine.updateAmbienceForKit === 'function') {
                    SoundEngine.updateAmbienceForKit();
                  }
                  if (soundEnabled) SoundEngine.startAmbience();
                  playSoundKit(activeKitCfg.previewSfx, { volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 }, 'Surprise Sound', 0, false);
                });
              }

              // Show concise variation indicator right below Surprise Me! controls without disturbing video
              showThemeFeedback(buildVariationIndicatorText(), false, 7000);
              return true;
            }
          });
        }

        function applyThemeToScenes(themeObj, metaText, skipRefreshAndReplay) {
          if (!themeObj) return;
          var steps = themeObj.steps && themeObj.steps.length === 3 ? themeObj.steps : ['', '', ''];
          SCENES[0].text = String(themeObj.hook || '');
          SCENES[1].text = themeObj.exactTexts ? String(themeObj.mainMessage || '') : String(themeObj.mainMessage || SCENES[1].defaultText);
          SCENES[2].text = String(steps[0] || '');
          SCENES[3].text = String(steps[1] || '');
          SCENES[4].text = String(steps[2] || '');
          SCENES[5].text = String(themeObj.cta || '');

          currentThemeId = String(themeObj.id || '');
          isSceneTextUserModified = false;
          currentThemeTitle = String(themeObj.title || SCENES[0].text || t('daily.defaultThemeTitle') || DEFAULT_THEME_META.title);
          currentThemeDuration = String(themeObj.duration || t('daily.defaultThemeDuration') || '15 menit');
          currentThemeFormula = inferThemeFormula(themeObj);
          setActiveThemeBanner(currentThemeTitle, metaText || currentThemeDuration);
          syncDailyThemeSelectValue(themeObj.id || '');

          // Tema dengan ikon eksplisit memakai ikonnya apa adanya; aturan pilih
          // ikon hanya berlaku untuk adegan tanpa ikon eksplisit.
          var hasExplicitIcons = !!(themeObj.icons && Array.isArray(themeObj.icons) && themeObj.icons.length === 6);
          for (var i = 0; i < SCENES.length; i++) {
            SCENES[i].iconLocked = false;
            SCENES[i].iconExplicit = hasExplicitIcons;
          }
          if (hasExplicitIcons) {
            for (var ic = 0; ic < 6; ic++) {
              SCENES[ic].icon = resolveIconDef(themeObj.icons[ic]).id;
            }
            syncAllIconControlsFromScenes();
          } else {
            autoMapAllSceneIcons(currentThemeTitle, false);
          }

          syncAllInputsFromScenes();
          syncQuickHookOptions();
          // Teks tiap slide berubah (tema/Surprise Me!) → hitung ulang auto-pacing.
          recomputeSlidePacing();
          if (typeof renderVoSlideList === 'function') renderVoSlideList();
          markPreviewVideoReady();
          if (!skipRefreshAndReplay) {
            refreshThemeMotionProfile();
            replayAnimation();
          }
        }

        function loadFavoriteThemes() {
          favoriteThemes = [];
          try {
            if (typeof window.localStorage === 'undefined') return;
            var raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
            if (!raw) return;
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              favoriteThemes = parsed.filter(function (item) {
                return item && typeof item.title === 'string' && typeof item.hook === 'string';
              });
            }
          } catch (_) {
            favoriteThemes = [];
          }
        }

        function persistFavoriteThemes() {
          try {
            if (typeof window.localStorage === 'undefined') return false;
            window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteThemes));
            return true;
          } catch (_) {
            return false;
          }
        }

        function renderFavoriteThemes() {
          if (favoriteCountEl) {
            favoriteCountEl.textContent = t('studio.favoritesCount', { count: favoriteThemes.length }) || (favoriteThemes.length + ' tersimpan');
          }
          if (favoriteEmptyEl) {
            favoriteEmptyEl.style.display = favoriteThemes.length ? 'none' : '';
          }
          if (!favoriteListEl) return;

          while (favoriteListEl.firstChild) {
            favoriteListEl.removeChild(favoriteListEl.firstChild);
          }

          favoriteThemes.forEach(function (fav) {
            var favId = fav.id;
            var li = document.createElement('li');
            li.className = 'favorite-row';

            var loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'favorite-load-btn';
            loadBtn.setAttribute('aria-label', t('studio.favoritesLoadAria', { title: fav.title }) || ('Muat tema favorit ' + fav.title));

            var titleSpan = document.createElement('span');
            titleSpan.className = 'favorite-title';
            titleSpan.textContent = fav.title;

            var previewSpan = document.createElement('span');
            previewSpan.className = 'favorite-preview';
            previewSpan.textContent = fav.hook;

            loadBtn.appendChild(titleSpan);
            loadBtn.appendChild(previewSpan);
            safeOn(loadBtn, 'click', function () {
              var durLabel = fav.duration || t('daily.defaultThemeDuration') || '15\u201330 menit';
              currentThemeMetaState = { type: 'favorite', duration: durLabel };
              applyThemeToScenes(fav, t('daily.favoriteThemeMeta', { duration: durLabel }) || (durLabel + ' \u00B7 Tema Favorit'));
              if (customThemeInput) {
                customThemeInput.value = fav.title;
              }
              showThemeFeedback(t('daily.favoriteLoaded') || 'Tema favorit dimuat.');
            });

            var removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'favorite-remove-btn';
            removeBtn.textContent = t('buttons.remove') || 'Hapus';
            removeBtn.setAttribute('aria-label', t('studio.favoritesRemoveAria', { title: fav.title }) || ('Hapus tema favorit ' + fav.title));
            safeOn(removeBtn, 'click', function () {
              favoriteThemes = favoriteThemes.filter(function (item) {
                return item.id !== favId;
              });
              persistFavoriteThemes();
              renderFavoriteThemes();
              showThemeFeedback(t('daily.favoriteRemoved') || 'Tema dihapus dari favorit.');
            });

            li.appendChild(loadBtn);
            li.appendChild(removeBtn);
            favoriteListEl.appendChild(li);
          });
        }

        function showCustomThemeComplianceNotice(msg) {
          if (!customThemeFeedbackEl) return;
          if (!msg) {
            customThemeFeedbackEl.textContent = '';
            customThemeFeedbackEl.classList.remove('is-visible');
            return;
          }
          customThemeFeedbackEl.textContent = msg;
          customThemeFeedbackEl.classList.add('is-visible');
        }

        function handleSaveCurrentTheme() {
          var customTitle = customThemeInput ? String(customThemeInput.value || '').trim().replace(/\s+/g, ' ') : '';
          var fallbackHook = String(SCENES[0].text || '').trim().replace(/\s+/g, ' ');
          var finalTitle = customTitle || currentThemeTitle || fallbackHook || t('daily.customThemeFallbackTitle') || 'Tema Kustom';

          var allSaveText = [finalTitle].concat(SCENES.map(function (s) { return s.text || ''; })).join(' ');
          var blockedSave = findShariaForbiddenTerms(allSaveText);
          if (blockedSave.length > 0) {
            shariaBlockedAttemptCount += 1;
            var blockMsg = getShariaBlockMsg(null, blockedSave);
            showCustomThemeComplianceNotice(blockMsg);
            showThemeFeedback(blockMsg, true, 5200);
            renderShariaQcReport();
            return;
          }

          var entry = {
            id: 'fav-' + Date.now(),
            title: finalTitle,
            duration: customTitle ? (t('daily.defaultThemeDuration') || '15\u201330 menit') : currentThemeDuration || (t('daily.defaultThemeDuration') || '15\u201330 menit'),
            hook: String(SCENES[0].text || ''),
            mainMessage: String(SCENES[1].text || ''),
            steps: [
              String(SCENES[2].text || ''),
              String(SCENES[3].text || ''),
              String(SCENES[4].text || '')
            ],
            cta: String(SCENES[5].text || ''),
            icons: SCENES.map(function (s) { return s.icon; })
          };

          var existingIndex = -1;
          var normalizedTitle = finalTitle.toLowerCase();
          for (var i = 0; i < favoriteThemes.length; i++) {
            if (String(favoriteThemes[i].title || '').toLowerCase() === normalizedTitle) {
              existingIndex = i;
              break;
            }
          }
          if (existingIndex >= 0) {
            favoriteThemes.splice(existingIndex, 1);
          }
          favoriteThemes.unshift(entry);
          var savedToStorage = persistFavoriteThemes();
          currentThemeTitle = finalTitle;
          currentThemeMetaState = { type: 'favorite', duration: entry.duration };
          setActiveThemeBanner(finalTitle, t('daily.favoriteThemeMeta', { duration: entry.duration }) || (entry.duration + ' \u00B7 Tema Favorit'));
          renderFavoriteThemes();
          showCustomThemeComplianceNotice('');
          showThemeFeedback(
            savedToStorage
              ? (t('daily.favoriteSavedStorage', { title: finalTitle }) || ('\u201C' + finalTitle + '\u201D disimpan ke favorit.'))
              : (t('daily.favoriteSavedSession', { title: finalTitle }) || ('\u201C' + finalTitle + '\u201D disimpan untuk sesi ini.'))
          );
        }

        function applyCustomThemeInput(saveAfter) {
          var typed = customThemeInput ? String(customThemeInput.value || '').trim().replace(/\s+/g, ' ') : '';
          if (!typed) {
            showCustomThemeComplianceNotice('');
            showThemeFeedback(t('daily.typeCustomThemeFirst') || 'Ketik judul tema kustom terlebih dahulu.', true);
            if (customThemeInput && typeof customThemeInput.focus === 'function') {
              customThemeInput.focus();
            }
            return;
          }
          var blockedTerms = findShariaForbiddenTerms(typed);
          if (blockedTerms.length > 0) {
            shariaBlockedAttemptCount += 1;
            var blockMsg = getShariaBlockMsg(null, blockedTerms);
            showCustomThemeComplianceNotice(blockMsg);
            showThemeFeedback(blockMsg, true, 5200);
            renderShariaQcReport();
            if (customThemeInput && typeof customThemeInput.focus === 'function') {
              customThemeInput.focus();
            }
            return;
          }
          showCustomThemeComplianceNotice('');
          currentThemeId = '';
          currentThemeMetaState = { type: 'custom' };
          currentThemeTitle = typed;
          currentThemeFormula = inferThemeFormula({ title: typed });
          syncDailyThemeSelectValue('');
          setActiveThemeBanner(typed, t('daily.customThemeMeta') || '15\u201330 menit \u00B7 Tema Kustom');
          autoMapAllSceneIcons(typed, false);
          refreshThemeMotionProfile();
          if (saveAfter) {
            handleSaveCurrentTheme();
          } else {
            showThemeFeedback(t('daily.videoTitleApplied') || 'Judul diganti. Teks adegan tidak berubah.');
          }
          renderShariaQcReport();
          replayAnimation();
        }

        function bindThemePanel() {
          populateDailyThemeSelect();
          loadFavoriteThemes();
          renderFavoriteThemes();
          syncSurpriseChipsUI();

          safeOn(dailyThemeSelect, 'change', function () {
            if (isExportingVideo || !dailyThemeSelect) return;
            var pickedVal = String(dailyThemeSelect.value || '');
            if (!pickedVal) return;
            SoundEngine.resumeAsync('PilihTema').then(function () {
              if (soundEnabled && isPlaying) SoundEngine.startAmbience();
            });
            if (pickedVal === '__surprise__') {
              var draw = drawNextRandomBankEntry();
              if (draw && draw.theme) {
                var drawGrp = getThemeGroupLabel(draw.theme.group);
                persistMotionMoodSetting('auto');
                persistSoundKitSetting('auto');
                currentThemeMetaState = { type: 'bankGroup', group: draw.theme.group };
                applyThemeToScenes(draw.theme, draw.theme.duration + ' \u00B7 ' + drawGrp);
                if (customThemeInput) customThemeInput.value = '';
                showThemeFeedback(buildVariationIndicatorText(), false, 7000);
              }
              return;
            }
            var item = getLocalizedThemeById(pickedVal);
            if (item) {
              var itemGrp = getThemeGroupLabel(item.group);
              persistMotionMoodSetting('auto');
              persistSoundKitSetting('auto');
              currentThemeMetaState = { type: 'bankGroup', group: item.group };
              applyThemeToScenes(item, item.duration + ' \u00B7 ' + itemGrp);
              if (customThemeInput) customThemeInput.value = '';
              showThemeFeedback(buildVariationIndicatorText(), false, 6000);
            }
          });

          // ===== Antrean 7 Hari =====
          // Menyusun 7 tema sekali duduk, lalu tiap hari tinggal buka aplikasi dan
          // tekan baris yang ditandai. Progres disimpan di perangkat.
          var WEEKLY_QUEUE_KEY = 'mg_weekly_queue_v1';
          var weeklyListEl = document.getElementById('weeklyList');
          var weeklyBuildBtn = document.getElementById('weeklyBuildBtn');

          function loadWeeklyQueueState() {
            try {
              var raw = window.localStorage.getItem(WEEKLY_QUEUE_KEY);
              if (!raw) return null;
              var parsed = JSON.parse(raw);
              if (!parsed || !Array.isArray(parsed.days) || parsed.days.length !== 7) return null;
              return parsed;
            } catch (_) {
              return null;
            }
          }

          var weeklyQueueState = loadWeeklyQueueState();

          function persistWeeklyQueue() {
            try {
              window.localStorage.setItem(WEEKLY_QUEUE_KEY, JSON.stringify(weeklyQueueState));
            } catch (_) {}
          }

          function weeklyDateKey(d) {
            var m = d.getMonth() + 1, day = d.getDate();
            return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
          }

          function buildWeeklyQueueState() {
            if (!THEME_BANK.length) return null;
            var today = new Date();
            var rnd = createSeededRand(today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate());
            var pool = seasonalOrder(THEME_BANK, today, rnd).map(function (i) { return THEME_BANK[i]; });
            var days = [];
            for (var d = 0; d < 7; d++) {
              var dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
              days.push({ date: weeklyDateKey(dt), themeId: pool[d % pool.length].id, done: false });
            }
            return { weekStart: weeklyDateKey(today), days: days };
          }

          function weeklyDayLabel(idx, dateStr) {
            if (idx === 0) return t('daily.weeklyToday') || 'Hari ini';
            if (idx === 1) return t('daily.weeklyTomorrow') || 'Besok';
            var parts = String(dateStr || '').split('-');
            if (parts.length === 3) {
              var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
              var names = String(t('daily.weeklyDays') || 'Min,Sen,Sel,Rab,Kam,Jum,Sab').split(',');
              return names[dt.getDay()] || '';
            }
            return '';
          }

          function renderWeeklyQueue() {
            if (!weeklyListEl) return;
            while (weeklyListEl.firstChild) weeklyListEl.removeChild(weeklyListEl.firstChild);
            if (!weeklyQueueState) {
              var empty = document.createElement('p');
              empty.className = 'weekly-hint';
              empty.textContent = t('daily.weeklyEmpty') || 'Belum ada antrean. Tekan Susun untuk mengisi 7 hari.';
              weeklyListEl.appendChild(empty);
              return;
            }
            var todayKeyForRender = weeklyDateKey(new Date());
            weeklyQueueState.days.forEach(function (day, idx) {
              var theme = getLocalizedThemeById(day.themeId);
              var isToday = day.date === todayKeyForRender;
              var isPast = !isToday && String(day.date) < todayKeyForRender;
              var row = document.createElement('div');
              row.className = 'weekly-row' + (isToday ? ' is-today' : '')
                + (isPast && !day.done ? ' is-past' : '')
                + (day.done ? ' is-done' : '');
              row.setAttribute('role', 'listitem');

              var dayEl = document.createElement('span');
              dayEl.className = 'weekly-day';
              dayEl.textContent = weeklyDayLabel(idx, day.date);
              row.appendChild(dayEl);

              var titleEl = document.createElement('span');
              titleEl.className = 'weekly-title';
              titleEl.textContent = theme && theme.title ? theme.title : day.themeId;
              row.appendChild(titleEl);

              var statusEl = document.createElement('span');
              statusEl.className = 'weekly-status';
              statusEl.textContent = day.done
                ? (t('daily.weeklyDone') || 'Selesai')
                : (isToday ? (t('daily.weeklyDue') || 'Hari ini')
                  : (isPast ? (t('daily.weeklyMissed') || 'Terlewat') : ''));
              row.appendChild(statusEl);

              row.addEventListener('click', function () {
                loadWeeklyDay(idx);
              });

              var capBtn = document.createElement('button');
              capBtn.type = 'button';
              capBtn.className = 'weekly-caption-btn';
              capBtn.textContent = t('daily.weeklyCopyOne') || 'Caption';
              capBtn.setAttribute('aria-label', t('daily.weeklyCopyAria') || 'Salin caption hari ini');
              capBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                copyWeeklyDayCaption(idx);
              });
              row.appendChild(capBtn);

              var doneBtn = document.createElement('button');
              doneBtn.type = 'button';
              doneBtn.className = 'weekly-done-btn';
              doneBtn.textContent = day.done ? '\u2713' : '\u25CB';
              doneBtn.setAttribute('aria-label', day.done
                ? (t('daily.weeklyUndoneAria') || 'Batalkan tanda selesai')
                : (t('daily.weeklyDoneAria') || 'Tandai selesai'));
              doneBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                toggleWeeklyDone(idx);
              });
              row.appendChild(doneBtn);
              weeklyListEl.appendChild(row);
            });
          }

          // Snapshot ringkas dari tema mana pun, tanpa perlu memuatnya ke panggung.
          function weeklyThemeSnapshot(themeId) {
            var th = getLocalizedThemeById(themeId);
            if (!th) return null;
            var steps = Array.isArray(th.steps) && th.steps.length === 3 ? th.steps : ['', '', ''];
            return {
              themeId: String(th.id || themeId),
              isCustomText: false,
              lang: currentLang,
              title: String(th.title || ''),
              hook: String(th.hook || ''),
              mainMessage: String(th.mainMessage || ''),
              steps: [String(steps[0] || ''), String(steps[1] || ''), String(steps[2] || '')],
              cta: String(th.cta || ''),
              vibe: 'calm',
              moodSetting: 'auto',
              soundKit: 'clean',
              soundKitSetting: 'auto',
              soundVariationSeed: 1,
              palette: currentVisualStyle || 'warm',
              icons: Array.isArray(th.icons) ? th.icons.slice() : []
            };
          }

          function weeklyCaptionText(themeId) {
            var snap = weeklyThemeSnapshot(themeId);
            if (!snap || typeof buildPostingCaption !== 'function') return '';
            return buildPostingCaption(snap, null, captionPlatform || 'instagram') || '';
          }

          function weeklyDayCaptionLabel(idx, dateStr) {
            var parts = String(dateStr || '').split('-');
            if (parts.length !== 3) return '';
            var months = (t('history.months') || 'Jan,Feb,Mar,Apr,Mei,Jun,Jul,Agu,Sep,Okt,Nov,Des');
            var monNames = String(months).split(',');
            return Number(parts[2]) + ' ' + (monNames[Number(parts[1]) - 1] || parts[1]);
          }

          function copyWeeklyDayCaption(idx) {
            if (!weeklyQueueState || !weeklyQueueState.days[idx]) return;
            var day = weeklyQueueState.days[idx];
            var caption = weeklyCaptionText(day.themeId);
            if (!caption) return;
            copyTextToClipboard(caption);
            showThemeFeedback(t('daily.weeklyCopied') || 'Caption hari itu disalin', false, 3200);
          }

          function copyAllWeeklyCaptions() {
            if (!weeklyQueueState) return;
            var platformNames = { instagram: 'Instagram', tiktok: 'TikTok', shorts: 'Shorts' };
            var platformLabel = platformNames[captionPlatform] || 'Instagram';
            var chunks = [];
            chunks.push((t('daily.weeklyAllHeader') || 'Caption 7 hari') + ' \u00B7 ' + platformLabel);
            for (var i = 0; i < weeklyQueueState.days.length; i++) {
              var day = weeklyQueueState.days[i];
              var theme = getLocalizedThemeById(day.themeId);
              var head = weeklyDayLabel(i, day.date) + ' \u00B7 ' + weeklyDayCaptionLabel(i, day.date) +
                (theme && theme.title ? ' \u2014 ' + theme.title : '');
              chunks.push('\n' + head + '\n' + weeklyCaptionText(day.themeId));
            }
            copyTextToClipboard(chunks.join('\n'));
            showThemeFeedback(t('daily.weeklyCopiedAll') || 'Caption 7 hari disalin', false, 3200);
          }

          function loadWeeklyDay(idx) {
            if (!weeklyQueueState || !weeklyQueueState.days[idx] || !dailyThemeSelect) return;
            dailyThemeSelect.value = weeklyQueueState.days[idx].themeId;
            var ev;
            try {
              ev = new Event('change', { bubbles: true });
            } catch (_) {
              ev = document.createEvent('Event');
              ev.initEvent('change', true, true);
            }
            dailyThemeSelect.dispatchEvent(ev);
          }

          function toggleWeeklyDone(idx) {
            if (!weeklyQueueState || !weeklyQueueState.days[idx]) return;
            weeklyQueueState.days[idx].done = !weeklyQueueState.days[idx].done;
            persistWeeklyQueue();
            renderWeeklyQueue();
          }

          function markTodayWeeklyDoneIfMatching() {
            if (!weeklyQueueState || !dailyThemeSelect) return;
            var todayKey = weeklyDateKey(new Date());
            var activeId = String(dailyThemeSelect.value || '');
            for (var i = 0; i < weeklyQueueState.days.length; i++) {
              var day = weeklyQueueState.days[i];
              if (day.date === todayKey && day.themeId === activeId && !day.done) {
                day.done = true;
                persistWeeklyQueue();
                renderWeeklyQueue();
                return;
              }
            }
          }

          if (weeklyBuildBtn) {
            safeOn(weeklyBuildBtn, 'click', function () {
              weeklyQueueState = buildWeeklyQueueState();
              persistWeeklyQueue();
              renderWeeklyQueue();
              refreshWeeklyHint();
            });
          }

          var weeklyCopyAllBtn = document.getElementById('weeklyCopyAllBtn');
          if (weeklyCopyAllBtn) {
            safeOn(weeklyCopyAllBtn, 'click', function () {
              copyAllWeeklyCaptions();
            });
          }

          function refreshWeeklyHint() {
            var hintEl = document.getElementById('weeklyHint');
            if (!hintEl || !weeklyQueueState) return;
            var todayKey = weeklyDateKey(new Date());
            var lastDay = weeklyQueueState.days[weeklyQueueState.days.length - 1];
            var expired = lastDay && String(lastDay.date) < todayKey;
            // Atribut data-i18n ikut diganti; kalau tidak, penerjemah bahasa
            // akan menimpa teks ini kembali ke hint biasa saat bahasa berganti.
            var hintKey = expired ? 'daily.weeklyExpired' : 'daily.weeklyHint';
            hintEl.setAttribute('data-i18n', hintKey);
            hintEl.textContent = t(hintKey) || (expired
              ? 'Antrean minggu lalu sudah lewat. Tekan Susun untuk 7 hari ke depan.'
              : 'Tujuh tema untuk seminggu, jadi tidak memilih dari nol tiap hari.');
          }

          renderWeeklyQueue();
          refreshWeeklyHint();
          window.__weeklyQueueState = function () { return weeklyQueueState; };
          window.__markWeeklyDone = markTodayWeeklyDoneIfMatching;

          for (var cIdx = 0; cIdx < surpriseChipBtns.length; cIdx++) {
            (function (chipBtn) {
              safeOn(chipBtn, 'click', function () {
                var key = chipBtn.getAttribute('data-surprise-chip');
                if (!key || typeof surpriseChipState[key] === 'undefined') return;
                surpriseChipState[key] = !surpriseChipState[key];
                syncSurpriseChipsUI();
                if (surpriseChipState.sound || surpriseChipState.vibe || surpriseChipState.tema) {
                  if (themeFeedbackEl && themeFeedbackEl.classList.contains('is-warn')) {
                    hideThemeFeedback();
                  }
                }
              });
            })(surpriseChipBtns[cIdx]);
          }

          safeOn(quickHookSelect, 'change', applyQuickHook);
          safeOn(surpriseThemeBtn, 'click', handleSmartSurpriseMe);
          safeOn(shuffleThemeBtn, 'click', function () {
            SoundEngine.resumeAsync('AcakTema').then(function () {
              if (soundEnabled) SoundEngine.startAmbience();
            });
            pickRandomBankTheme();
          });
          safeOn(saveThemeBtn, 'click', handleSaveCurrentTheme);
          safeOn(applyCustomThemeBtn, 'click', function () {
            SoundEngine.resumeAsync('TerapkanTema').then(function () {
              if (soundEnabled) SoundEngine.startAmbience();
            });
            applyCustomThemeInput(false);
          });
          safeOn(customThemeInput, 'input', function () {
            updateThemeTitleCounter();
            var typed = String(customThemeInput.value || '').trim().replace(/\s+/g, ' ');
            if (!typed) {
              showCustomThemeComplianceNotice('');
              return;
            }
            if (findShariaForbiddenTerms(typed).length > 0) {
              showCustomThemeComplianceNotice(getShariaBlockMsg());
              return;
            }
            showCustomThemeComplianceNotice('');
            currentThemeId = '';
            currentThemeMetaState = { type: 'custom' };
            currentThemeTitle = typed;
            setActiveThemeBanner(typed, t('daily.customThemeMeta') || '15\u201330 menit \u00B7 Tema Kustom');
            if (customThemeIconTimer) clearTimeout(customThemeIconTimer);
            customThemeIconTimer = setTimeout(function () {
              customThemeIconTimer = null;
              autoMapAllSceneIcons(typed, true);
              refreshThemeMotionProfile();
              renderShariaQcReport();
            }, 220);
          });
          safeOn(customThemeInput, 'keydown', function (e) {
            if (e && e.key === 'Enter') {
              if (typeof e.preventDefault === 'function') e.preventDefault();
              SoundEngine.resumeAsync('TerapkanTema:Enter').then(function () {
                if (soundEnabled) SoundEngine.startAmbience();
              });
              applyCustomThemeInput(false);
            }
          });
        }

        // 1. Scale 1080x1920 Logical Canvas Responsively Inside Viewport (Safari iPad & Iframe Safe)
        var lastAppliedScale = -1;
        var scaleTimerId = null;

        function updateStageScale() {
          scaleTimerId = null;
          if (!stageViewport || !stageCanvas) return;
          try {
            var rect = stageViewport.getBoundingClientRect();
            var viewportW = rect && rect.width ? rect.width : stageViewport.clientWidth;
            if (!viewportW || viewportW <= 0) return;
            var scale = viewportW / 1080;
            // Pratinjau sebelumnya memakai transform scale() di atas layout
            // 1080x1920. Di WebKit iOS, layer 1080x1920 pada DPR 3 memakan
            // backing store 3240x5760 (~75 MB per layer) dan membuat proses
            // halaman dibunuh. Batasi kepadatan pratinjau ke DPR maksimal 2:
            // layout diperkecil dengan zoom, lalu dikembalikan visualnya
            // dengan transform. Ekspor tetap memakai kanvas 1080x1920 penuh.
            var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
            var canZoom = !!stageCanvas.style && ('zoom' in stageCanvas.style);
            if (dpr > 2 && canZoom) {
              var ratio = 2 / dpr;
              lastAppliedScale = scale;
              stageCanvas.style.zoom = String(scale * ratio);
              stageCanvas.style.transform = 'scale(' + (1 / ratio) + ')';
            } else {
              lastAppliedScale = scale;
              stageCanvas.style.zoom = '';
              stageCanvas.style.transform = 'scale(' + scale + ')';
            }
            if (!stageCanvas.classList.contains('is-scale-ready')) {
              stageCanvas.classList.add('is-scale-ready');
            }
          } catch (_) {
            // Ignore transient layout measurement edge cases
          }
        }

        function scheduleStageScale() {
          if (scaleTimerId !== null) {
            clearTimeout(scaleTimerId);
          }
          scaleTimerId = setTimeout(updateStageScale, 16);
        }

        function bindViewportScaling() {
          safeOn(window, 'resize', scheduleStageScale);
          safeOn(window, 'load', scheduleStageScale);
          safeOn(window, 'orientationchange', function () {
            setTimeout(updateStageScale, 140);
          });
          if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
            try {
              safeOn(window.visualViewport, 'resize', scheduleStageScale);
            } catch (_) {}
          }
          if (typeof window.ResizeObserver === 'function' && stageViewport) {
            try {
              var ro = new window.ResizeObserver(function () {
                scheduleStageScale();
              });
              ro.observe(stageViewport);
            } catch (_) {}
          }
        }

        // 2. Build Scene Navigator & Individual PNG Download Rows
        function buildSceneList() {
          if (!sceneListEl) return;
          while (sceneListEl.firstChild) {
            sceneListEl.removeChild(sceneListEl.firstChild);
          }
          sceneNameEls = [];
          sceneRows = SCENES.map(function (scene, idx) {
            var li = document.createElement('li');
            li.className = 'scene-row';

            var jumpBtn = document.createElement('button');
            jumpBtn.type = 'button';
            jumpBtn.className = 'scene-jump-btn';
            jumpBtn.setAttribute('aria-label', t('studio.jumpToSceneAria', { scene: scene.panelLabel }) || ('Lompat ke ' + scene.panelLabel));

            var numSpan = document.createElement('span');
            numSpan.className = 'scene-num';
            numSpan.textContent = scene.numLabel;

            var infoDiv = document.createElement('span');
            infoDiv.className = 'scene-info';

            var nameSpan = document.createElement('span');
            nameSpan.className = 'scene-name';
            nameSpan.textContent = scene.text || t('studio.emptyText') || '(Teks kosong)';
            sceneNameEls.push(nameSpan);

            var timeSpan = document.createElement('span');
            timeSpan.className = 'scene-time';
            timeSpan.textContent = scene.timeRange;

            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(timeSpan);
            jumpBtn.appendChild(numSpan);
            jumpBtn.appendChild(infoDiv);

            safeOn(jumpBtn, 'click', function () {
              jumpToScene(idx);
            });

            var exportBtn = document.createElement('button');
            exportBtn.type = 'button';
            exportBtn.className = 'btn-export';
            exportBtn.setAttribute('aria-label', t('studio.downloadPngAria', { scene: scene.panelLabel }) || ('Unduh PNG 1080 kali 1920 untuk ' + scene.panelLabel));
            exportBtn.appendChild(
              createSvgIcon('0 0 24 24', 14, [
                { tag: 'path', attrs: { d: 'M12 3v12' } },
                { tag: 'path', attrs: { d: 'm7 10 5 5 5-5' } },
                { tag: 'path', attrs: { d: 'M5 20h14' } }
              ])
            );
            var exportLabel = document.createElement('span');
            exportLabel.textContent = t('buttons.downloadPng') || 'Unduh PNG';
            exportBtn.appendChild(exportLabel);

            safeOn(exportBtn, 'click', function () {
              exportScenePng(scene);
            });

            li.appendChild(jumpBtn);
            li.appendChild(exportBtn);
            sceneListEl.appendChild(li);
            return li;
          });
        }

        // 3. Timeline Scene Resolution
        function getSceneIndexForTime(ms) {
          for (var i = 0; i < SCENES.length; i++) {
            if (ms < SCENES[i].endMs) return i;
          }
          return SCENES.length - 1;
        }

        function cancelSceneTransitionTimers() {
          if (exitTimer) {
            clearTimeout(exitTimer);
            exitTimer = null;
          }
          if (enterTimer) {
            clearTimeout(enterTimer);
            enterTimer = null;
          }
        }

        function unmountSceneLayer(layer) {
          if (!layer) return;
          removeClasses(layer, ['is-active', 'is-exiting', 'tr-color-flip', 'tr-iris-expand', 'tr-morph']);
          layer.setAttribute('aria-hidden', 'true');
          var words = layer.querySelectorAll('.kw-word');
          for (var w = 0; w < words.length; w++) {
            words[w].classList.remove('is-karaoke-lit');
          }
        }

        function triggerTransitionOverlay(trType) {
          if (!stageTransitionOverlay) return;
          if (transitionOverlayTimer) {
            clearTimeout(transitionOverlayTimer);
            transitionOverlayTimer = null;
          }
          removeClasses(stageTransitionOverlay, ['is-color-flip', 'is-iris-expand']);
          if (trType === 'color-flip' || trType === 'iris-expand') {
            void stageTransitionOverlay.offsetWidth;
            stageTransitionOverlay.classList.add(trType === 'color-flip' ? 'is-color-flip' : 'is-iris-expand');
            transitionOverlayTimer = setTimeout(function () {
              transitionOverlayTimer = null;
              if (stageTransitionOverlay) {
                removeClasses(stageTransitionOverlay, ['is-color-flip', 'is-iris-expand']);
              }
            }, 290);
          }
        }

        function mountSceneLayer(index, trType, keepLayer) {
          var targetLayer = sceneLayers[index];
          sceneLayers.forEach(function (layer, idx) {
            // keepLayer dipakai transisi morph: adegan lama harus tetap tampil
            // selama adegan baru masuk, bukan dimatikan lebih dulu.
            if (idx !== index && layer !== keepLayer) {
              unmountSceneLayer(layer);
            }
          });
          if (targetLayer) {
            removeClasses(targetLayer, ['is-active', 'is-exiting', 'tr-color-flip', 'tr-iris-expand', 'tr-morph']);
            targetLayer.setAttribute('aria-hidden', 'false');
            void targetLayer.offsetWidth;
            if (trType === 'color-flip') targetLayer.classList.add('tr-color-flip');
            else if (trType === 'iris-expand') targetLayer.classList.add('tr-iris-expand');
            else if (trType === 'morph') targetLayer.classList.add('tr-morph');
            targetLayer.classList.add('is-active');
          }
          cacheHeadlineWords(index);
        }

        // Aksen sinematik saat adegan berganti: light leak 420 ms, dan hentakan
        // kamera kecil hanya ketika stempel CTA (adegan indeks 4) mendarat.
        function pulseCinematicFX(index) {
          if (!isPlaying) return;
          // Reduced motion: aksen dekoratif (leak + hentakan) dimatikan total.
          if (typeof window !== 'undefined' && window.matchMedia
              && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          var leakEl = document.querySelector('.stage-leak');
          if (leakEl) {
            leakEl.classList.remove('is-on');
            void leakEl.offsetWidth;
            leakEl.classList.add('is-on');
            setTimeout(function () {
              leakEl.classList.remove('is-on');
            }, Math.round(420 * beatScale()));
          }
          // Kamera menyetel ulang tiap adegan baru: dorongan kecil yang mereda.
          pulseMotionPreview(stageCanvas, currentMotionPreset, index);
          var settleEl = document.getElementById('stageSettle');
          if (settleEl) {
            settleEl.classList.remove('is-settle');
            void settleEl.offsetWidth;
            settleEl.classList.add('is-settle');
            setTimeout(function () {
              settleEl.classList.remove('is-settle');
            }, Math.round(560 * beatScale()));
          }
          if (index === 4) {
            var shakeEl = document.getElementById('stageShake');
            if (shakeEl) {
              shakeEl.classList.remove('is-on');
              void shakeEl.offsetWidth;
              shakeEl.classList.add('is-on');
              setTimeout(function () {
                shakeEl.classList.remove('is-on');
              }, 320);
            }
          }
        }

        function triggerSceneChange(newIndex, forceRestart) {
          if (newIndex === activeIndex && !forceRestart) return;
          // Klip voice note slide baru mulai tepat saat adegannya tampil.
          if (isPlaying && newIndex !== activeIndex && typeof hasSlideClips === 'function' && hasSlideClips()) {
            playSlideClipForScene(newIndex, 0);
          }

          var prevIndex = activeIndex;
          activeIndex = newIndex;
          cancelSceneTransitionTimers();
          clearAllHeadlineHighlights();
          if (!forceRestart) pulseCinematicFX(newIndex);
          lastCounterShown = -1;

          sceneRows.forEach(function (row, idx) {
            setClassState(row, 'is-active', idx === newIndex);
          });

          if (activeSceneLabel && SCENES[newIndex]) {
            activeSceneLabel.textContent = SCENES[newIndex].panelLabel;
          }

          var prevLayer = prevIndex >= 0 && prevIndex !== newIndex ? sceneLayers[prevIndex] : null;
          var shouldAnimateExit = !!(prevLayer && !forceRestart && isPlaying);
          var trType = shouldAnimateExit ? getTransitionTypeForScene(newIndex) : 'whip-slide';

          // Immediately hide/unmount all scenes other than the exiting scene
          sceneLayers.forEach(function (layer, idx) {
            if (!shouldAnimateExit || idx !== prevIndex) {
              unmountSceneLayer(layer);
            }
          });

          if (shouldAnimateExit && trType === 'morph' && prevLayer) {
            // Morph: adegan lama dan baru tampil bersamaan. Lama membesar 4%
            // sambil naik & memudar, baru masuk dari 96,5% ke 100%. Tanpa jeda kosong.
            removeClasses(prevLayer, ['is-active', 'tr-color-flip', 'tr-iris-expand', 'tr-morph']);
            prevLayer.setAttribute('aria-hidden', 'true');
            void prevLayer.offsetWidth;
            prevLayer.classList.add('tr-morph');
            prevLayer.classList.add('is-exiting');
            mountSceneLayer(newIndex, 'morph', prevLayer);
            exitTimer = setTimeout(function () {
              exitTimer = null;
              unmountSceneLayer(prevLayer);
            }, 330);
            return;
          }

          if (shouldAnimateExit) {
            // Fire Color-Flip or Iris Circle Expand overlay if selected for this boundary
            if (trType === 'color-flip' || trType === 'iris-expand') {
              triggerTransitionOverlay(trType);
            }

            // Phase 1 (0–115ms): Exit previous scene completely to opacity 0 BEFORE next scene mounts (Zero Ghosting)
            removeClasses(prevLayer, ['is-active', 'tr-color-flip', 'tr-iris-expand']);
            prevLayer.setAttribute('aria-hidden', 'true');
            void prevLayer.offsetWidth;
            if (trType === 'color-flip') prevLayer.classList.add('tr-color-flip');
            else if (trType === 'iris-expand') prevLayer.classList.add('tr-iris-expand');
            prevLayer.classList.add('is-exiting');

            exitTimer = setTimeout(function () {
              exitTimer = null;
              unmountSceneLayer(prevLayer);
            }, 115);

            // Phase 2 (125ms): Strictly after previous scene is unmounted (display: none; opacity: 0), mount next scene
            enterTimer = setTimeout(function () {
              enterTimer = null;
              if (activeIndex !== newIndex) return;
              unmountSceneLayer(prevLayer);
              mountSceneLayer(newIndex, trType);
            }, 125);
          } else {
            mountSceneLayer(newIndex, 'whip-slide');
          }
        }


        function syncPlayButtonUI() {
          if (stageCanvas) {
            setClassState(stageCanvas, 'is-paused', !isPlaying);
          }
          // If paused mid-transition gap, settle immediately onto active scene with zero ghosting
          if (!isPlaying && (exitTimer || enterTimer) && activeIndex >= 0) {
            cancelSceneTransitionTimers();
            mountSceneLayer(activeIndex);
          }
          if (isPlaying && soundEnabled) {
            SoundEngine.startAmbience();
          } else {
            SoundEngine.stopAmbience(!isPlaying);
            hideIconFoleyLiveBadge();
          }
          // Primary Play/Pause button directly below 9:16 preview
          var playTxt = t('buttons.play') || 'Putar';
          var pauseTxt = t('buttons.pause') || 'Jeda';
          if (stagePlayLabel) {
            stagePlayLabel.textContent = isPlaying ? pauseTxt : playTxt;
          }
          if (stageIconPause) {
            stageIconPause.classList.toggle('is-hidden', !isPlaying);
          }
          if (stageIconPlay) {
            stageIconPlay.style.display = isPlaying ? 'none' : '';
          }
          if (replayBtn) {
            setClassState(replayBtn, 'is-playing', isPlaying);
            replayBtn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
            replayBtn.setAttribute('aria-label', isPlaying ? (t('buttons.pauseAria') || 'Jeda animasi') : (t('buttons.playAria') || 'Putar animasi'));
          }
          // Secondary Play/Pause button inside Mode Studio
          if (togglePlayLabel) {
            togglePlayLabel.textContent = isPlaying ? pauseTxt : playTxt;
          }
          if (iconPause) {
            iconPause.style.display = isPlaying ? '' : 'none';
          }
          if (iconPlay) {
            iconPlay.classList.toggle('is-hidden', !!isPlaying);
          }
        }

        function renderProgressUI() {
          var safeMs = typeof elapsedMs === 'number' && isFinite(elapsedMs) ? elapsedMs : 0;
          var ratio = Math.min(1, Math.max(0, safeMs / TOTAL_DURATION_MS));
          if (stageProgressFill) {
            stageProgressFill.style.transform = 'scaleX(' + ratio + ')';
          }
          if (scrubberFill) {
            scrubberFill.style.transform = 'scaleX(' + ratio + ')';
          }
          if (scrubberThumb) scrubberThumb.style.left = (ratio * 100).toFixed(2) + '%';
          if (clockDisplay) {
            var clockTotal = (TOTAL_DURATION_MS / 1000).toFixed(1);
            clockDisplay.textContent = t('studio.clockFormat', { current: formatSeconds(safeMs, TOTAL_DURATION_MS), total: clockTotal }) || (formatSeconds(safeMs, TOTAL_DURATION_MS) + ' / ' + clockTotal);
          }
          if (scrubberBar) {
            scrubberBar.setAttribute('aria-valuemax', (TOTAL_DURATION_MS / 1000).toFixed(1));
            scrubberBar.setAttribute('aria-valuenow', (safeMs / 1000).toFixed(1));
          }
          updateMotionSyncForTime(safeMs);
          syncPicturePreview(safeMs);
        }

        function setRecordVisualPhase(phase) {
          removeClasses(document.body, ['record-ready', 'record-playing', 'record-done']);
          if (phase && document.body && document.body.classList) {
            document.body.classList.add(phase);
          }
        }

        function clearActiveScenesForReady() {
          cancelSceneTransitionTimers();
          clearAllHeadlineHighlights();
          activeIndex = -1;
          sceneLayers.forEach(function (layer) {
            unmountSceneLayer(layer);
          });
        }

        function enterRecordMode() {
          markPreviewVideoReady();
          isRecordMode = true;
          isPlaying = false;
          if (rafId !== null) {
            cancelFrame(rafId);
            rafId = null;
          }
          if (recordDoneTimer) {
            clearTimeout(recordDoneTimer);
            recordDoneTimer = null;
          }
          closePreviewModal();
          elapsedMs = 0;
          clearActiveScenesForReady();
          renderProgressUI();
          syncPlayButtonUI();
          if (stageCanvas) stageCanvas.classList.remove('is-paused');

          if (document.documentElement && document.documentElement.classList) {
            document.documentElement.classList.add('is-record-mode');
          }
          if (document.body && document.body.classList) {
            document.body.classList.add('is-record-mode');
          }
          setRecordVisualPhase('record-ready');

          lastAppliedScale = -1;
          updateStageScale();
          setTimeout(updateStageScale, 80);
        }

        function startRecordPlayback() {
          if (!isRecordMode) return;
          if (recordDoneTimer) {
            clearTimeout(recordDoneTimer);
            recordDoneTimer = null;
          }
          setRecordVisualPhase('record-playing');
          replayAnimation();
        }

        function exitRecordMode() {
          isRecordMode = false;
          if (recordDoneTimer) {
            clearTimeout(recordDoneTimer);
            recordDoneTimer = null;
          }
          removeClasses(document.documentElement, ['is-record-mode']);
          removeClasses(document.body, ['is-record-mode', 'record-ready', 'record-playing', 'record-done']);

          lastAppliedScale = -1;
          updateStageScale();
          setTimeout(updateStageScale, 80);

          if (activeIndex < 0) {
            replayAnimation();
          }
        }

        function tick(now) {
          try {
            var ts = typeof now === 'number' && isFinite(now) ? now : Date.now();
            if (lastFrameTime === null) {
              lastFrameTime = ts;
            }
            var delta = Math.max(0, Math.min(250, ts - lastFrameTime));
            lastFrameTime = ts;

            if (isPlaying) {
              elapsedMs += delta;
              if (elapsedMs >= TOTAL_DURATION_MS) {
                elapsedMs = TOTAL_DURATION_MS;
                isPlaying = false;
                stopVoiceOverPlayback();
                syncPlayButtonUI();
                if (isRecordMode) {
                  if (recordDoneTimer) clearTimeout(recordDoneTimer);
                  recordDoneTimer = setTimeout(function () {
                    try {
                      if (isRecordMode && !isPlaying) {
                        setRecordVisualPhase('record-done');
                      }
                    } catch (_) {}
                  }, 300);
                }
              }
              var idx = getSceneIndexForTime(elapsedMs);
              triggerSceneChange(idx, false);
              renderProgressUI();
            }

            if (isPlaying) {
              rafId = scheduleFrame(tick);
            } else {
              rafId = null;
            }
          } catch (_) {
            isPlaying = false;
            rafId = null;
          }
        }

        function startLoop() {
          if (rafId !== null) cancelFrame(rafId);
          lastFrameTime = null;
          rafId = scheduleFrame(tick);
        }

        function initializePreviewIdleState() {
          elapsedMs = 0;
          isPlaying = false;
          if (rafId !== null) {
            cancelFrame(rafId);
            rafId = null;
          }
          lastFrameTime = null;
          firedCueMap = {};
          stageToggleManualOverride = false;
          stageToggleAutoFired = false;
          setStageToggleVisual(false);
          stopVoiceOverPlayback();
          triggerSceneChange(0, true);
          renderProgressUI();
          syncPlayButtonUI();
          setPreviewPlaceholderVisible(!hasCreatedPreviewVideo);
          updateStageScale();
        }

        function setPosterState(on) {
          try {
            var canvasEl = document.getElementById('stageCanvas');
            if (!canvasEl) return;
            if (on) canvasEl.classList.add('is-poster');
            else canvasEl.classList.remove('is-poster');
          } catch (_) {}
        }

        function replayAnimation() {
          setPosterState(false);
          markPreviewVideoReady();
          elapsedMs = 0;
          isPlaying = true;
          firedCueMap = {};
          stageToggleManualOverride = false;
          stageToggleAutoFired = false;
          setStageToggleVisual(false);
          SoundEngine.resetWindow();
          syncPlayButtonUI();
          triggerSceneChange(0, true);
          syncMotionPreview(stageCanvas, currentMotionPreset, true);
          renderProgressUI();
          updateStageScale();
          startLoop();
          syncRecordedVoiceOverWithPreview(0);
        }

        function togglePlay() {
          if (isExportingVideo) return;
          if (isPlaying) {
            isPlaying = false;
            if (rafId !== null) {
              cancelFrame(rafId);
              rafId = null;
            }
            lastFrameTime = null;
            SoundEngine.stopLiveFoley();
            SoundEngine.stopAmbience(true);
            stopVoiceOverPlayback();
            syncPlayButtonUI();
          } else {
            markPreviewVideoReady();
            SoundEngine.resumeAsync('Putar').then(function () {
              if (isPlaying && soundEnabled) {
                SoundEngine.startAmbience();
              }
            });
            if (elapsedMs >= TOTAL_DURATION_MS || activeIndex < 0) {
              replayAnimation();
              return;
            }
            setPosterState(false);
            isPlaying = true;
            syncPlayButtonUI();
            startLoop();
            syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
          }
        }

        function jumpToScene(index) {
          var target = SCENES[index];
          if (!target) return;
          markPreviewVideoReady();
          SoundEngine.unlock();
          elapsedMs = target.startMs + 20;
          firedCueMap = {};
          for (var c = 0; c < TIMELINE_SFX_CUES.length; c++) {
            if (TIMELINE_SFX_CUES[c].ms < elapsedMs) {
              firedCueMap[TIMELINE_SFX_CUES[c].id] = true;
            }
          }
          triggerSceneChange(index, true);
          renderProgressUI();
          if (voIsReplaying || voClipSceneIdx >= 0) stopVoiceOverPlayback();
          else if (typeof SoundEngine !== 'undefined' && SoundEngine.stopPreviewVo) SoundEngine.stopPreviewVo();
          if (isPlaying) {
            syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
            startLoop();
          } else {
            syncPlayButtonUI();
            if (stageCanvas) stageCanvas.classList.remove('is-paused');
          }
        }

        function seekToRatio(ratio) {
          if (typeof ratio !== 'number' || !isFinite(ratio) || isExportingVideo) return;
          setPosterState(false);
          markPreviewVideoReady();
          var clamped = Math.min(1, Math.max(0, ratio));
          elapsedMs = clamped * TOTAL_DURATION_MS;
          firedCueMap = {};
          for (var c = 0; c < TIMELINE_SFX_CUES.length; c++) {
            if (TIMELINE_SFX_CUES[c].ms < elapsedMs) {
              firedCueMap[TIMELINE_SFX_CUES[c].id] = true;
            }
          }
          var idx = getSceneIndexForTime(elapsedMs);
          var changed = idx !== activeIndex;
          triggerSceneChange(idx, changed);
          renderProgressUI();
          if (elapsedMs >= TOTAL_DURATION_MS) {
            isPlaying = false;
          }
          if (voIsReplaying || voClipSceneIdx >= 0) stopVoiceOverPlayback();
          else if (typeof SoundEngine !== 'undefined' && SoundEngine.stopPreviewVo) SoundEngine.stopPreviewVo();
          if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
          syncPlayButtonUI();
          if (changed && !isPlaying && stageCanvas) {
            stageCanvas.classList.remove('is-paused');
          }
        }

        // Scrubber Pointer & Keyboard Interactions
        var isScrubbing = false;
        var resumeAfterScrub = false;

        // Selama digeser video dijeda (gambar tetap ikut jari, suara diam),
        // lalu lanjut sendiri kalau tadinya sedang diputar.
        function beginScrub() {
          if (isExportingVideo) return false;
          isScrubbing = true;
          resumeAfterScrub = isPlaying;
          if (isPlaying) togglePlay();
          setClassState(scrubberBar, 'is-scrubbing', true);
          return true;
        }

        function endScrub() {
          if (!isScrubbing) return;
          isScrubbing = false;
          setClassState(scrubberBar, 'is-scrubbing', false);
          if (resumeAfterScrub && !isPlaying && elapsedMs < TOTAL_DURATION_MS) togglePlay();
          resumeAfterScrub = false;
        }

        function handleScrubPointer(clientX) {
          if (!scrubberBar || typeof clientX !== 'number' || !isFinite(clientX)) return;
          var rect = scrubberBar.getBoundingClientRect();
          if (!rect || !rect.width) return;
          seekToRatio((clientX - rect.left) / rect.width);
        }

        function bindGlobalAudioUnlock() {
          if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
          var events = ['pointerdown', 'touchend', 'click'];
          for (var i = 0; i < events.length; i++) {
            (function (evt) {
              var handler = function () { SoundEngine.unlock(evt); };
              try {
                document.addEventListener(evt, handler, { capture: true, passive: true });
              } catch (_) {
                try { document.addEventListener(evt, handler, true); } catch (_) {}
              }
            })(events[i]);
          }
        }

        function bindControls() {
          // Safari iPad AudioContext unlock + flat minimalist button ripple tap
          safeOn(document, 'pointerdown', function (e) {
            SoundEngine.unlock('pointerdown');
            if (isPlaying && soundEnabled && !isExportingVideo) {
              SoundEngine.startAmbience();
            }
            if (!e || !e.target || typeof e.target.closest !== 'function') return;
            var btn = e.target.closest('.btn, .style-option, .scene-jump-btn, .btn-export, .surprise-chip');
            if (btn && !btn.disabled) {
              spawnButtonRipple(btn, e.clientX, e.clientY);
              var isPausingPlayback = isPlaying && (btn.id === 'replayBtn' || btn.id === 'togglePlayBtn');
              if (!isExportingVideo && !isPausingPlayback && btn.id !== 'shuffleSoundBtn' && !btn.hasAttribute('data-sound-kit-btn')) {
                SoundEngine.play('click', false);
              }
            }
          });

          // Interactive Flat Minimalist Toggle Switch Inside Stage (Scene 1)
          safeOn(stageToggleBtn, 'click', function () {
            SoundEngine.unlock();
            stageToggleManualOverride = true;
            var nextOn = !(stageToggleBtn && stageToggleBtn.classList.contains('is-on'));
            setStageToggleVisual(nextOn);
            triggerStageToggleRipple();
            if (iconFoleyEnabled) {
              SoundEngine.play('icon_switch', false, { volMul: 0.85, durMul: 1.0, pitchMul: nextOn ? 1.04 : 0.94, pan: 0, isIconFoley: true });
            } else {
              SoundEngine.play('ripple', false);
            }
          });

          // Sound Foley On/Off Control (Non-Musical)
          syncSoundButtonUI();
          safeOn(toggleSoundBtn, 'click', function () {
            soundEnabled = !soundEnabled;
            syncSoundButtonUI();
            if (soundEnabled) {
              SoundEngine.unlock();
              SoundEngine.play('click', false);
              if (isPlaying) SoundEngine.startAmbience();
            } else {
              SoundEngine.stopAmbience();
            }
          });

          if (scrubberBar) {
            safeOn(scrubberBar, 'pointerdown', function (e) {
              if (!beginScrub()) return;
              if (typeof scrubberBar.setPointerCapture === 'function' && e && typeof e.pointerId === 'number') {
                try {
                  scrubberBar.setPointerCapture(e.pointerId);
                } catch (_) {
                  // Ignore synthetic or unsupported pointer capture in Safari iPad
                }
              }
              if (e) handleScrubPointer(e.clientX);
            });

            safeOn(scrubberBar, 'pointermove', function (e) {
              if (!isScrubbing || !e) return;
              handleScrubPointer(e.clientX);
            });

            safeOn(scrubberBar, 'pointerup', endScrub);

            safeOn(scrubberBar, 'pointercancel', endScrub);

            safeOn(scrubberBar, 'keydown', function (e) {
              if (!e) return;
              if (e.key === 'ArrowRight') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                seekToRatio((elapsedMs + 1000) / TOTAL_DURATION_MS);
              } else if (e.key === 'ArrowLeft') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                seekToRatio((elapsedMs - 1000) / TOTAL_DURATION_MS);
              } else if (e.key === 'Home' || e.key === 'End') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                seekToRatio(e.key === 'End' ? 1 : 0);
              }
            });
          }

          safeOn(replayBtn, 'click', togglePlay);
          safeOn(togglePlayBtn, 'click', togglePlay);
          safeOn(recordModeBtn, 'click', enterRecordMode);
          safeOn(recordStartBtn, 'click', function () {
            SoundEngine.unlock();
            startRecordPlayback();
          });
          safeOn(recordReplayBtn, 'click', function () {
            SoundEngine.unlock();
            startRecordPlayback();
          });
          safeOn(recordExitReadyBtn, 'click', exitRecordMode);
          safeOn(recordExitDoneBtn, 'click', exitRecordMode);

          safeOn(exportVideoBtn, 'click', function () {
            requestExportWithCheck('auto');
          });
          safeOn(exportWebmBtn, 'click', function () {
            requestExportWithCheck('webm');
          });
          safeOn(cancelVideoExportBtn, 'click', cancelVideoExport);
          safeOn(narrationUploadBtn, 'click', function () {
            if (narrationFileInput && typeof narrationFileInput.click === 'function') {
              narrationFileInput.click();
            }
          });
          safeOn(narrationFileInput, 'change', handleNarrationFileChange);
          safeOn(narrationClearBtn, 'click', clearActiveVoiceOver);

          safeOn(exportFramesBtn, 'click', exportAllFramesPng);
          safeOn(openPreviewBtn, 'click', openPreviewModal);
          safeOn(closeModalBtn, 'click', closePreviewModal);
          safeOn(previewModal, 'click', function (e) {
            if (e && e.target === previewModal) closePreviewModal();
          });
          safeOn(document, 'keydown', function (e) {
            if (e && e.key === 'Escape') {
              if (previewModal && previewModal.classList.contains('is-open')) {
                closePreviewModal();
              } else if (isRecordMode) {
                exitRecordMode();
              } else if (isHistoryOpen) {
                setHistoryPanelOpen(false);
              } else if (isAdvancedOpen) {
                setAdvancedPanelOpen(false);
              }
            }
          });
        }

        // 4. Native 1080x1920 Canvas 2D Renderer (Zero External Libraries, Safari iPad Safe)

        function showExportFeedback(message) {
          if (exportFeedbackText) exportFeedbackText.textContent = message;
          if (exportFeedback) exportFeedback.classList.add('is-visible');
        }

        function downloadCanvasPng(canvas, dataUrl, fileName) {
          if (typeof canvas.toBlob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            canvas.toBlob(function (blob) {
              try {
                if (!blob) {
                  triggerLinkDownload(dataUrl, fileName);
                  return;
                }
                var blobUrl = URL.createObjectURL(blob);
                triggerLinkDownload(blobUrl, fileName);
                setTimeout(function () {
                  try {
                    URL.revokeObjectURL(blobUrl);
                  } catch (_) {}
                }, 6000);
              } catch (_) {
                triggerLinkDownload(dataUrl, fileName);
              }
            }, 'image/png');
          } else {
            triggerLinkDownload(dataUrl, fileName);
          }
        }

        function exportScenePng(scene) {
          try {
            var canvas = renderSceneToCanvas(scene);
            if (!canvas) {
              showExportFeedback(t('export.pngUnsupported') || 'Browser tidak mendukung ekspor gambar.');
              return;
            }

            var fileName = scene.fileName || ('scene-' + scene.id + '.png');
            var dataUrl = canvas.toDataURL('image/png');
            lastBatchExports = [];
            lastExportDataUrl = dataUrl;
            lastExportTitle = fileName + ' \u00B7 ' + scene.panelLabel + ' (1080 \u00D7 1920)';

            downloadCanvasPng(canvas, dataUrl, fileName);
            showExportFeedback(t('export.pngReadySingle', { fileName: fileName }) || (fileName + ' siap (1080\u00D71920 PNG).'));
          } catch (_) {
            showExportFeedback(t('export.pngTapView') || 'Ketuk Lihat gambar untuk menyimpan PNG.');
          }
        }

        function exportAllFramesPng() {
          if (isExportingFrames) return;
          isExportingFrames = true;

          if (exportFramesBtn) exportFramesBtn.disabled = true;
          if (exportFramesLabel) exportFramesLabel.textContent = t('buttons.exportingFrames', { current: 1, total: SCENES.length }) || ('Mengekspor 1/' + SCENES.length + '...');

          try {
            var frames = [];
            for (var i = 0; i < SCENES.length; i++) {
              var scene = SCENES[i];
              var canvas = renderSceneToCanvas(scene);
              if (!canvas) {
                throw new Error('Canvas unavailable');
              }
              var fileName = 'scene-' + (i + 1) + '.png';
              var dataUrl = canvas.toDataURL('image/png');
              frames.push({
                index: i,
                fileName: fileName,
                title: fileName + ' \u00B7 ' + scene.panelLabel + ' (1080 \u00D7 1920)',
                dataUrl: dataUrl,
                canvas: canvas
              });
            }

            lastBatchExports = frames;
            if (frames.length > 0) {
              lastExportDataUrl = frames[0].dataUrl;
              lastExportTitle = frames[0].title;
            }

            var currentIdx = 0;
            function triggerNextFrame() {
              if (currentIdx >= frames.length) {
                isExportingFrames = false;
                if (exportFramesBtn) exportFramesBtn.disabled = false;
                if (exportFramesLabel) exportFramesLabel.textContent = t('buttons.exportFrames') || 'Ekspor Frame';
                showExportFeedback(
                  t('export.pngBatchReady', { count: frames.length }) || (frames.length + ' frame siap: scene-1.png \u2013 scene-' + frames.length + '.png (1080\u00D71920 PNG).')
                );
                return;
              }

              var item = frames[currentIdx];
              if (exportFramesLabel) {
                exportFramesLabel.textContent = t('buttons.exportingFrames', { current: currentIdx + 1, total: frames.length }) || ('Mengekspor ' + (currentIdx + 1) + '/' + frames.length + '...');
              }
              downloadCanvasPng(item.canvas, item.dataUrl, item.fileName);
              currentIdx += 1;

              if (currentIdx < frames.length) {
                setTimeout(triggerNextFrame, 320);
              } else {
                setTimeout(triggerNextFrame, 240);
              }
            }

            triggerNextFrame();
          } catch (_) {
            isExportingFrames = false;
            if (exportFramesBtn) exportFramesBtn.disabled = false;
            if (exportFramesLabel) exportFramesLabel.textContent = t('buttons.exportFrames') || 'Ekspor Frame';
            showExportFeedback(t('export.pngBatchFailed') || 'Gagal mengekspor frame. Coba unduh per scene di daftar.');
          }
        }

        function triggerLinkDownload(href, filename) {
          try {
            var a = document.createElement('a');
            a.href = href;
            a.download = filename;
            a.rel = 'noopener';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          } catch (_) {
            // Fallback handled via Preview Modal
          }
        }

        function renderModalFrameTabs(activeTabIdx) {
          if (!modalFrameTabs) return;
          while (modalFrameTabs.firstChild) {
            modalFrameTabs.removeChild(modalFrameTabs.firstChild);
          }
          if (!lastBatchExports || lastBatchExports.length <= 1) {
            modalFrameTabs.hidden = true;
            return;
          }
          modalFrameTabs.hidden = false;
          for (var i = 0; i < lastBatchExports.length; i++) {
            (function (idx) {
              var frame = lastBatchExports[idx];
              var tab = document.createElement('button');
              tab.type = 'button';
              tab.className = 'modal-frame-tab' + (idx === activeTabIdx ? ' is-active' : '');
              tab.textContent = t('stage.sceneLabelPrefix', { num: idx + 1 }) || ('Scene ' + (idx + 1));
              tab.setAttribute('aria-label', t('stage.viewFileAria', { file: frame.fileName }) || ('Lihat ' + frame.fileName));
              safeOn(tab, 'click', function () {
                lastExportDataUrl = frame.dataUrl;
                lastExportTitle = frame.title;
                if (modalTitle) modalTitle.textContent = frame.title;
                if (modalImage) modalImage.src = frame.dataUrl;
                renderModalFrameTabs(idx);
              });
              modalFrameTabs.appendChild(tab);
            })(i);
          }
        }

        // Preview Modal Handlers
        function openPreviewModal() {
          if (!lastExportDataUrl || !previewModal) return;
          if (modalTitle) modalTitle.textContent = lastExportTitle;
          if (modalImage) modalImage.src = lastExportDataUrl;
          renderModalFrameTabs(0);
          previewModal.classList.add('is-open');
        }

        function closePreviewModal() {
          if (!previewModal) return;
          previewModal.classList.remove('is-open');
        }

        // 5. Client-Side 1080x1920 Video Export Engine (WebCodecs MP4 H.264 -> MediaRecorder MP4/WebM)
        var VIDEO_UNSUPPORTED_MSG = 'Browser ini belum mendukung ekspor video. Gunakan Mode Rekam di Safari.';
        var isExportingVideo = false;
        var cancelVideoRequested = false;
        var activeMediaRecorder = null;
        var exportUsedMediaRecorder = false;
        var exportHintPaused = false;
        var exportWakeLock = createExportWakeLock({ navigator: typeof navigator !== 'undefined' ? navigator : null, document: typeof document !== 'undefined' ? document : null });
        var videoProgressHint = null;
        var videoResultWakeWarning = null;
        var lastVideoBlobUrl = '';
        var activeResultBlob = null;
        var uploadedNarrationBuffer = null;
        var uploadedNarrationUrl = '';
        var uploadedNarrationName = '';




        function buildVideoFileName(ext) {
          var themeTitle = activeThemeTitleEl && activeThemeTitleEl.textContent
            ? activeThemeTitleEl.textContent
            : (typeof DEFAULT_THEME_META !== 'undefined' && DEFAULT_THEME_META.title ? DEFAULT_THEME_META.title : 'rutinitas');
          var slug = slugifyThemeForFile(themeTitle);
          var safeExt = ext === 'webm' ? 'webm' : 'mp4';
          return 'motion-graphic-' + slug + '-' + formatLocalDateStamp() + '.' + safeExt;
        }

        var downloadedVideoSignatures = {};
        var activeResultMeta = null;

        function computeVideoContentSignature(snap) {
          var s = snap || captureCurrentContentSnapshot();
          return [
            s.title || '',
            s.hook || '',
            (s.steps || []).join('|'),
            s.cta || '',
            s.palette || '',
            s.soundKit || '',
            currentMotionPreset,
            s.picture || '',
            pictureSeed
          ].join('::');
        }

        function updateResultDownloadState(hasDownloaded, showFileName) {
          if (!activeResultMeta) return;
          activeResultMeta.showFileName = !!showFileName;
          if (resultDownloadLabel) {
            resultDownloadLabel.textContent = t('buttons.redownloadShort') || 'Unduh ulang';
          }
          if (videoResultSavedFile) {
            if (showFileName && activeResultMeta.fileName) {
              videoResultSavedFile.textContent = t('resultCard.savedFilePrefix', { fileName: activeResultMeta.fileName }) || ('Tersimpan: ' + activeResultMeta.fileName);
              videoResultSavedFile.classList.add('is-visible');
            } else {
              videoResultSavedFile.textContent = '';
              videoResultSavedFile.classList.remove('is-visible');
            }
          }
        }

        function buildShareFileForResult() {
          if (!activeResultBlob || !activeResultMeta || activeResultMeta.ext !== 'mp4') return null;
          var name = activeResultMeta.fileName || buildVideoFileName('mp4');
          try {
            if (typeof File === 'function') return new File([activeResultBlob], name, { type: 'video/mp4' });
          } catch (_) {}
          return null;
        }

        function canShareResultFile() {
          if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
          var file = buildShareFileForResult();
          if (!file) return false;
          try { return !!navigator.canShare({ files: [file] }); } catch (_) { return false; }
        }

        function setResultShareNote(message, isError) {
          if (!resultShareNote) return;
          resultShareNote.textContent = message || '';
          if (message) resultShareNote.removeAttribute('hidden');
          else resultShareNote.setAttribute('hidden', '');
          setClassState(resultShareNote, 'is-error', !!isError);
        }

        // Tombol "Bagikan video" hanya tampil bila berbagi berkas didukung browser.
        function syncShareResultButton() {
          var supported = canShareResultFile();
          if (shareVideoBtn) {
            if (supported) shareVideoBtn.removeAttribute('hidden');
            else shareVideoBtn.setAttribute('hidden', '');
          }
          if (shareVideoLabel) {
            shareVideoLabel.textContent = t('buttons.shareVideo') || 'Bagikan video';
          }
          if (copyCaptionBtn) {
            if (supported) {
              copyCaptionBtn.classList.remove('btn-primary');
              copyCaptionBtn.classList.add('btn-secondary');
            } else {
              copyCaptionBtn.classList.remove('btn-secondary');
              copyCaptionBtn.classList.add('btn-primary');
            }
          }
          if (!supported) setResultShareNote('');
        }

        // Lepas Blob MP4 dari memori saat kartu hasil ditutup / video baru dibuat.
        function releaseResultShareBlob() {
          activeResultBlob = null;
          setResultShareNote('');
          if (shareVideoBtn) shareVideoBtn.setAttribute('hidden', '');
          if (lastVideoBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(lastVideoBlobUrl); } catch (_) {}
          }
          lastVideoBlobUrl = '';
          if (videoManualDownloadLink) {
            videoManualDownloadLink.removeAttribute('href');
            videoManualDownloadLink.style.display = 'none';
          }
        }

        function handleShareFailure() {
          setResultShareNote(t('resultCard.shareFailed') || 'Belum bisa dibagikan. Pakai Unduh ulang.', true);
        }

        function handleShareVideoClick() {
          if (!activeResultBlob || !activeResultMeta) return;
          var file = buildShareFileForResult();
          if (!file || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
          var captionText = buildPostingCaption(lastExportedCaptionSnapshot || captureCurrentContentSnapshot(), null, captionPlatform);
          copyTextToClipboard(captionText).then(function (ok) {
            if (ok) setResultShareNote(t('resultCard.shareCaptionCopied') || 'Caption disalin. Tempel setelah memilih aplikasi.', false);
            else setResultShareNote('');
            var sharePromise;
            try {
              // Hanya files: sebagian aplikasi menolak bila title/text/url ikut dikirim.
              sharePromise = navigator.share({ files: [file] });
            } catch (err) {
              handleShareFailure();
              return;
            }
            Promise.resolve(sharePromise).then(function () {}, function (err) {
              if (err && err.name === 'AbortError') return;
              handleShareFailure();
            });
          });
        }

        function showVideoReadyCard(opts) {
          var options = opts || {};
          var extUpper = options.ext === 'webm' ? 'WebM' : 'MP4';
          var durSec = Math.round(TOTAL_DURATION_MS / 1000);
          var alreadyDownloaded = !!options.alreadyDownloaded;

          activeResultMeta = {
            signature: options.signature || '',
            fileName: options.fileName || '',
            ext: options.ext === 'webm' ? 'webm' : 'mp4',
            blobUrl: options.blobUrl || '',
            showFileName: !!options.showFileName
          };

          // Blob MP4 disimpan di memori untuk menu berbagi HP (bukan WebM).
          activeResultBlob = null;
          if (activeResultMeta.ext === 'mp4' && options.blob && typeof Blob !== 'undefined'
            && options.blob instanceof Blob && options.blob.size > 0) {
            activeResultBlob = options.blob;
          }

          if (videoFeedback) {
            videoFeedback.classList.remove('is-warning');
            videoFeedback.classList.add('is-visible');
          }
          if (videoResultStatus) {
            videoResultStatus.textContent = t('resultCard.statusSaved', { ext: extUpper }) || (extUpper + ' tersimpan \u2705');
          }
          if (videoResultTheme) {
            videoResultTheme.textContent = t('resultCard.subtitleCaptionReminder') || 'Jangan lupa caption untuk posting.';
          }
          if (videoResultSpecs) {
            videoResultSpecs.textContent = t('resultCard.specsLine', { ext: extUpper, seconds: durSec }) || (extUpper + ' \u2022 1080 \u00D7 1920 \u2022 ' + durSec + ' detik \u2022 Stereo');
          }
          if (videoManualDownloadLink) {
            if (options.blobUrl && options.fileName) {
              videoManualDownloadLink.href = options.blobUrl;
              videoManualDownloadLink.setAttribute('download', options.fileName);
              videoManualDownloadLink.style.display = '';
            } else {
              videoManualDownloadLink.style.display = 'none';
            }
          }
          if (copyCaptionBtn) {
            copyCaptionBtn.style.display = '';
          }
          if (copyCaptionLabel) {
            copyCaptionLabel.textContent = t('buttons.copyCaptionFull') || 'Salin Caption Lengkap';
          }
          setResultShareNote('');
          if (videoResultWakeWarning) {
            if (options.warnInterrupted) {
              videoResultWakeWarning.textContent = t('resultCard.mediaRecorderInterrupted') || 'Videonya mungkin terputus. Coba buat ulang.';
              videoResultWakeWarning.removeAttribute('hidden');
            } else {
              videoResultWakeWarning.textContent = '';
              videoResultWakeWarning.setAttribute('hidden', '');
            }
          }
          syncShareResultButton();
          updateResultDownloadState(alreadyDownloaded, !!options.showFileName);

          if (stageColumn) {
            stageColumn.classList.add('has-video-feedback');
            scheduleStageScale();
            setTimeout(updateStageScale, 210);
          }
        }

        function showVideoFeedback(message, isWarning) {
          activeResultMeta = null;
          if (videoFeedbackText) videoFeedbackText.textContent = message;
          if (videoFeedback) {
            videoFeedback.classList.add('is-visible');
            setClassState(videoFeedback, 'is-warning', !!isWarning || true);
          }
          if (stageColumn) {
            stageColumn.classList.add('has-video-feedback');
            scheduleStageScale();
            setTimeout(updateStageScale, 210);
          }
        }

        function hideVideoFeedback() {
          activeResultMeta = null;
          releaseResultShareBlob();
          if (videoFeedback) {
            videoFeedback.classList.remove('is-visible');
            videoFeedback.classList.remove('is-warning');
          }
          if (videoResultSavedFile) {
            videoResultSavedFile.classList.remove('is-visible');
          }
          if (videoResultWakeWarning) {
            videoResultWakeWarning.textContent = '';
            videoResultWakeWarning.setAttribute('hidden', '');
          }
          if (stageColumn) {
            stageColumn.classList.remove('has-video-feedback');
            scheduleStageScale();
            setTimeout(updateStageScale, 210);
          }
        }

        function syncExportProgressHint() {
          if (!videoProgressHint) return;
          if (exportHintPaused) {
            videoProgressHint.textContent = t('export.keepScreenOpenPaused') || 'Sempat berhenti karena pindah aplikasi. Dilanjutkan lagi.';
          } else {
            videoProgressHint.textContent = t('export.keepScreenOpen') || 'Biarkan halaman ini terbuka sampai selesai.';
          }
          setClassState(videoProgressHint, 'is-paused', !!exportHintPaused);
        }

        function handleExportVisibilityChange() {
          if (!isExportingVideo && !exportWakeLock.isActive()) return;
          if (document.visibilityState === 'hidden') {
            exportHintPaused = true;
            syncExportProgressHint();
          }
        }
        if (typeof document !== 'undefined' && document.addEventListener) {
          document.addEventListener('visibilitychange', handleExportVisibilityChange);
        }

        function setVideoProgressUI(visible, label, pct) {
          if (videoProgressBox) {
            setClassState(videoProgressBox, 'is-visible', !!visible);
          }
          var clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
          if (videoProgressText && label) videoProgressText.textContent = label;
          if (videoProgressPct) videoProgressPct.textContent = clamped + '%';
          if (videoProgressFill) videoProgressFill.style.width = clamped + '%';
          if (visible) syncExportProgressHint();
        }

        function clearUploadedNarrationState() {
          uploadedNarrationBuffer = null;
          if (uploadedNarrationUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(uploadedNarrationUrl); } catch (_) {}
          }
          uploadedNarrationUrl = '';
          uploadedNarrationName = '';
          SoundEngine.setNarrationSourceUrl('');
          if (narrationFileInput) narrationFileInput.value = '';
          if (narrationStatusName) narrationStatusName.textContent = '';
        }

        function clearUploadedNarration() {
          clearUploadedNarrationState();
          refreshVoiceOverAfterChange('deleted', '');
        }

        function rejectNarrationUpload(messageKey, fallbackText) {
          var msg = t(messageKey) || fallbackText;
          if (narrationFileInput) {
            try { narrationFileInput.value = ''; } catch (_) {}
          }
          setVoRecordStatus('error', msg);
          showVideoFeedback(msg, true);
          return msg;
        }

        function handleNarrationFileChange(e) {
          var files = e && e.target && e.target.files ? e.target.files : null;
          if (!files || !files.length) return;
          var file = files[0];

          // Batas awal: tolak sebelum FileReader/decode; state VO lama tidak disentuh.
          var metaProblem = validateVoFileMeta(file);
          if (metaProblem === 'type') {
            rejectNarrationUpload('voiceOver.uploadTypeError', 'Format tidak didukung. Gunakan file audio MP3, WAV, M4A, AAC, OGG, atau WEBM.');
            return;
          }
          if (metaProblem === 'size') {
            rejectNarrationUpload('voiceOver.uploadTooLarge', 'Ukuran file lebih dari 25 MB. Kompres atau potong audionya lalu unggah lagi.');
            return;
          }

          var AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (typeof AudioCtx !== 'function' || typeof FileReader !== 'function') {
            showVideoFeedback(t('export.narrationUnsupported') || 'Browser tidak dapat membaca file audio narasi.', true);
            return;
          }

          setVoRecordStatus('notice', t('export.narrationLoading') || 'Memuat narasi...');

          var nextObjectUrl = '';
          if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            try {
              nextObjectUrl = URL.createObjectURL(file);
            } catch (_) {
              nextObjectUrl = '';
            }
          }

          var revokeNext = function () {
            if (nextObjectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              try { URL.revokeObjectURL(nextObjectUrl); } catch (_) {}
            }
          };
          var rejectUnreadable = function () {
            revokeNext();
            rejectNarrationUpload('voiceOver.uploadUnreadable', 'File audio tidak bisa dibaca. Pastikan isinya audio yang valid, bukan file teks atau file rusak.');
          };

          var reader = new FileReader();
          reader.onload = function () {
            try {
              var arrBuf = reader.result;
              var settled = false;
              var onDecoded = function (audioBuf) {
                if (settled) return;
                settled = true;
                if (!audioBuf || !(audioBuf.duration > 0)) {
                  rejectUnreadable();
                  return;
                }
                if (!isVoDurationAllowed(audioBuf.duration)) {
                  revokeNext();
                  rejectNarrationUpload('voiceOver.uploadTooLong', 'Durasi audio lebih dari 120 detik. Potong audionya lalu unggah lagi.');
                  return;
                }
                if (uploadedNarrationUrl && uploadedNarrationUrl !== nextObjectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
                  try { URL.revokeObjectURL(uploadedNarrationUrl); } catch (_) {}
                }
                uploadedNarrationBuffer = audioBuf;
                uploadedNarrationUrl = nextObjectUrl;
                uploadedNarrationName = file.name || 'narasi-audio';
                SoundEngine.setNarrationSourceUrl(uploadedNarrationUrl);
                // Satu sumber aktif: unggahan menggantikan rekaman mikrofon/slide.
                clearRecordedVoiceOverState();
                clearAllSlideClips();
                refreshVoiceOverAfterChange('ready', '');
                hideVideoFeedback();
              };
              var onError = function () {
                if (settled) return;
                settled = true;
                rejectUnreadable();
              };
              // Reuse the single master AudioContext inside SoundEngine (no second AudioContext!)
              SoundEngine.decodeAudioData(arrBuf, onDecoded, onError);
            } catch (_) {
              rejectUnreadable();
            }
          };
          reader.onerror = function () {
            rejectUnreadable();
          };
          reader.readAsArrayBuffer(file);
        }

        // Pre-render static active style backdrop once for high-speed 1080x1920 frame rendering


        function drawAnimatedSceneContentCanvas(ctx, scene, sceneIdx, localMs, theme, isExiting) {
          var motionMaskP = maskRevealProgress(currentMotionPreset, localMs, beatScale());
          var motionMaskActive = false;
          if (motionMaskP !== null) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, 1080 * motionMaskP, 1920);
            ctx.clip();
            motionMaskActive = true;
          }
          // Jeda ritme: adegan CTA memakai panel ctaPanel gaya bila ada;
          // gaya tanpa ctaPanel memakai panel gelap legacy seperti sebelumnya.
          var LEGACY_CTA_PANEL = {
            panel: null,
            ink: '#F8F3EA',
            secondary: '#E7C9A3',
            accent: '#E7C9A3',
            cardFill: 'rgba(255, 255, 255, 0.10)',
            cardStroke: 'rgba(255, 255, 255, 0.22)',
            stepIdle: 'rgba(255, 255, 255, 0.16)',
            kwPrimaryColor: 'rgba(231, 201, 163, 0.30)',
            kwSecondaryColor: 'rgba(231, 201, 163, 0.30)',
            iconPrimary: '#F3E7D5',
            iconSecondary: '#DCC6A6',
            haloWarmBg: 'rgba(255, 255, 255, 0.08)'
          };
          var ctaAccentHex = LEGACY_CTA_PANEL.accent;
          if (sceneIdx === 4) {
            var cp = theme.ctaPanel || null;
            if (cp) {
              ctx.save();
              if (cp.panelShadow) {
                var pShadowOff = cp.panelShadowOffset || 12;
                ctx.fillStyle = cp.panelShadow;
                drawRoundedRect(ctx, 34 + pShadowOff, 34 + pShadowOff, 1012, 1852, 46);
                ctx.fill();
              }
              if (cp.panelGlow) {
                ctx.shadowColor = cp.panelGlow;
                ctx.shadowBlur = cp.panelGlowBlur || 20;
              }
              ctx.fillStyle = cp.panel;
              drawRoundedRect(ctx, 34, 34, 1012, 1852, 46);
              ctx.fill();
              ctx.restore();
              if (cp.panelOutline || cp.panelStroke) {
                ctx.save();
                if (cp.panelGlow) {
                  ctx.shadowColor = cp.panelGlow;
                  ctx.shadowBlur = Math.min(10, cp.panelGlowBlur || 20);
                }
                ctx.strokeStyle = cp.panelOutline || cp.panelStroke;
                ctx.lineWidth = cp.panelOutlineWidth || cp.panelStrokeWidth || 3;
                drawRoundedRect(ctx, 34, 34, 1012, 1852, 46);
                ctx.stroke();
                ctx.restore();
              }
            } else {
              ctx.save();
              ctx.fillStyle = theme.ink;
              drawRoundedRect(ctx, 34, 34, 1012, 1852, 46);
              ctx.fill();
              ctx.restore();
            }
            var ctaCfg = cp || LEGACY_CTA_PANEL;
            theme = Object.assign({}, theme, {
              ink: ctaCfg.ink,
              secondary: ctaCfg.secondary,
              cardFill: ctaCfg.cardFill,
              cardStroke: ctaCfg.cardStroke,
              stepIdle: cp ? (ctaCfg.stepIdle || ctaCfg.cardStroke) : LEGACY_CTA_PANEL.stepIdle,
              kwPrimaryColor: cp ? (ctaCfg.kwPrimaryColor || ctaCfg.cardFill) : LEGACY_CTA_PANEL.kwPrimaryColor,
              kwSecondaryColor: cp ? (ctaCfg.kwSecondaryColor || ctaCfg.cardFill) : LEGACY_CTA_PANEL.kwSecondaryColor,
              iconPrimary: ctaCfg.iconPrimary,
              iconSecondary: ctaCfg.iconSecondary,
              haloPrimaryBg: cp ? ctaCfg.cardFill : theme.haloPrimaryBg,
              haloPrimaryBorder: cp ? (ctaCfg.haloPrimaryBorder || ctaCfg.cardStroke) : theme.haloPrimaryBorder,
              haloWarmBg: cp ? (ctaCfg.haloWarmBg || ctaCfg.cardFill) : LEGACY_CTA_PANEL.haloWarmBg,
              haloWarmBorder: cp ? (ctaCfg.haloWarmBorder || ctaCfg.cardStroke) : theme.haloWarmBorder
            });
            if (!cp) {
              // Gaya legacy dengan kartu ikon terang: pakai kartu gelap legacy
              // supaya ikon terang tetap terbaca di panel gelap.
              var legacyHalo = String(theme.haloPrimaryBg || '');
              if (/^#[0-9a-fA-F]{6}$/.test(legacyHalo)) {
                var lr = parseInt(legacyHalo.slice(1, 3), 16) / 255;
                var lg = parseInt(legacyHalo.slice(3, 5), 16) / 255;
                var lb = parseInt(legacyHalo.slice(5, 7), 16) / 255;
                var lin = function (v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
                var haloLum = 0.2126 * lin(lr) + 0.7152 * lin(lg) + 0.0722 * lin(lb);
                if (haloLum > 0.45) {
                  theme.haloPrimaryBg = LEGACY_CTA_PANEL.cardFill;
                  theme.haloPrimaryBorder = LEGACY_CTA_PANEL.cardStroke;
                }
              }
            }
            ctaAccentHex = ctaCfg.accent;
          }
          var isLeftAligned = theme.layoutAlign === 'left';
          var leftX = 140;
          var centerX = 540;
          var safeWidth = theme.id === 'editorial' ? 840 : 800;
          var safeCenterY = 945;
          var sansStack = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
          var serifStack = '"New York", "Iowan Old Style", Georgia, "Palatino Linotype", "Times New Roman", serif';
          var headlineFontStack = theme.headlineFont === 'serif' ? serifStack : sansStack;
          var normalizedText = String(scene.text == null ? '' : scene.text).trim().replace(/\s+/g, ' ');
          var baseHeadlineSize = computeAdaptiveFontSize(scene, normalizedText);
          var headlineScale = theme.headlineScale || 1;
          var maxAllowedHeadline = scene.hook ? 132 : scene.closing ? 118 : 114;
          var headlineSize = Math.min(maxAllowedHeadline, Math.round(baseHeadlineSize * headlineScale));
          var headlineWeight = scene.hook ? (theme.headlineFont === 'serif' ? '700' : '800') : (theme.id === 'playful-clean' || theme.id === 'modern' ? '800' : '700');
          var lineHeightFactor = scene.hook ? 1.14 : theme.id === 'editorial' ? 1.18 : scene.closing ? 1.2 : 1.28;
          var accentHex = scene.accentClass === 'scene-headline-warm' ? theme.secondary : theme.primary;
          if (sceneIdx === 4) accentHex = ctaAccentHex;
          var kwHighlightColor = scene.accentClass === 'scene-headline-warm' ? theme.kwSecondaryColor : theme.kwPrimaryColor;

          var iconWrapSize = Math.round((theme.iconWrapSize || 248) * 0.86);
          var iconSvgSize = theme.iconSvgSize || 156;
          var iconWrapGap = Math.round((theme.iconWrapGap || 86) * 0.72);
          var ruleGap = theme.id === 'modern' ? 54 : theme.id === 'editorial' ? 62 : 66;
          var haloSize = Math.round(iconWrapSize * 0.92);
          var haloHalf = haloSize / 2;
          var ringRadius = Math.round(iconWrapSize * 0.53);
          var terminalH = 66;
          var widgetExtraH = sceneIdx === 0 ? 248 : sceneIdx === 1 ? 210 : sceneIdx === 3 ? 176 : 136;

          function wrapHeadlineAtSize(size) {
            ctx.font = headlineWeight + ' ' + size + 'px ' + headlineFontStack;
            var lines = [];
            buildHeadlineSegments(scene).forEach(function (seg) {
              var segColor = seg.accent ? accentHex : theme.ink;
              var words = seg.text.split(/\s+/);
              var current = '';
              words.forEach(function (word) {
                var pieces = ctx.measureText(word).width > safeWidth ? breakWordToFit(ctx, word, safeWidth) : [word];
                pieces.forEach(function (piece) {
                  var candidate = current ? current + ' ' + piece : piece;
                  if (ctx.measureText(candidate).width <= safeWidth || !current) {
                    current = candidate;
                  } else {
                    lines.push({ text: current, color: segColor, accent: !!seg.accent });
                    current = piece;
                  }
                });
              });
              if (current) lines.push({ text: current, color: segColor, accent: !!seg.accent });
            });
            if (!lines.length) lines.push({ text: '', color: theme.ink, accent: false });
            return lines;
          }

          function lineHeightAtSize(size) {
            return Math.round(size * lineHeightFactor);
          }

          var lineHeight = lineHeightAtSize(headlineSize);
          var wrappedLines = wrapHeadlineAtSize(headlineSize);
          var textBlockH = wrappedLines.length * lineHeight;
          var fixedLayoutH = terminalH + iconWrapSize + iconWrapGap + 4 + ruleGap + widgetExtraH;
          // Tinggi blok teks maksimum agar seluruh komposisi tetap di area aman.
          var maxTextBlockH = Math.max(lineHeightAtSize(HEADLINE_MIN_SIZE), (TEXT_SAFE_BOTTOM - 352) - fixedLayoutH);
          if (textBlockH > maxTextBlockH) {
            var fittedSize = null;
            var fittedLines = null;
            var fittedLH = null;
            for (var fs = headlineSize - 2; fs >= HEADLINE_MIN_SIZE; fs -= 2) {
              var candLines = wrapHeadlineAtSize(fs);
              var candLH = lineHeightAtSize(fs);
              if (candLines.length * candLH <= maxTextBlockH) {
                fittedSize = fs;
                fittedLines = candLines;
                fittedLH = candLH;
                break;
              }
            }
            if (fittedSize !== null) {
              headlineSize = fittedSize;
              lineHeight = fittedLH;
              wrappedLines = fittedLines;
            } else {
              headlineSize = HEADLINE_MIN_SIZE;
              lineHeight = lineHeightAtSize(headlineSize);
              var maxLines = Math.max(1, Math.floor(maxTextBlockH / lineHeight));
              var layoutForText = function (txt) {
                var trimmed = String(txt || '').replace(/\s+$/, '');
                var finalTxt = trimmed ? trimmed + '…' : '…';
                var tempScene = Object.assign({}, scene, { text: finalTxt });
                ctx.font = headlineWeight + ' ' + headlineSize + 'px ' + headlineFontStack;
                var ls = [];
                buildHeadlineSegments(tempScene).forEach(function (seg) {
                  var segColor = seg.accent ? accentHex : theme.ink;
                  var words = seg.text.split(/\s+/);
                  var current = '';
                  words.forEach(function (word) {
                    var pieces = ctx.measureText(word).width > safeWidth ? breakWordToFit(ctx, word, safeWidth) : [word];
                    pieces.forEach(function (piece) {
                      var candidate = current ? current + ' ' + piece : piece;
                      if (ctx.measureText(candidate).width <= safeWidth || !current) {
                        current = candidate;
                      } else {
                        ls.push({ text: current, color: segColor, accent: !!seg.accent });
                        current = piece;
                      }
                    });
                  });
                  if (current) ls.push({ text: current, color: segColor, accent: !!seg.accent });
                });
                if (!ls.length) ls.push({ text: '', color: theme.ink, accent: false });
                return { lines: ls, text: finalTxt };
              };
              wrappedLines = layoutForText(normalizedText).lines;
              if (wrappedLines.length > maxLines) {
                var lo = 0;
                var hi = normalizedText.length;
                var best = layoutForText('');
                while (lo <= hi) {
                  var mid = (lo + hi) >> 1;
                  var cand = layoutForText(normalizedText.slice(0, mid));
                  if (cand.lines.length <= maxLines) {
                    best = cand;
                    lo = mid + 1;
                  } else {
                    hi = mid - 1;
                  }
                }
                wrappedLines = best.lines;
                normalizedText = best.text;
              }
            }
            textBlockH = wrappedLines.length * lineHeight;
          }
          var totalH = fixedLayoutH + textBlockH;

          var cursorY = Math.max(352, safeCenterY - totalH / 2 + 24);
          var prof = getActiveMotionProfile();
          var isNightCanvas = theme.id === 'night-calm' || theme.id === 'neon';
          var cardFill = theme.ctaPanel ? theme.ctaPanel.cardFill : (isNightCanvas ? '#1D2D46' : '#FFFFFF');
          var cardStroke = theme.ctaPanel ? theme.ctaPanel.cardStroke : (isNightCanvas ? 'rgba(124,224,195,0.34)' : theme.stepIdle);
          var monoStack = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

          // 0. Kinetic Typewriter Terminal Kicker
          var termFull = (prof.terminalLines && prof.terminalLines[sceneIdx]) ? prof.terminalLines[sceneIdx] : '> fokus';
          var termStart = sceneIdx === 0 ? 300 : 120;
          var termCharMs = sceneIdx === 0 ? 10 : 34;
          var termChars = Math.min(termFull.length, Math.max(2, Math.floor(Math.max(0, localMs - termStart) / termCharMs) + 2));
          var termShown = termFull.slice(0, termChars);
          var termP = Math.min(1, Math.max(0, localMs / 280));
          if (sceneIdx === 0 && localMs < termStart + 48) termP = 0;
          // Scene hook: jangan tampilkan label yang masih setengah kata
          // (mis. '> fokus: foo' saat masih mengetik 'food prep akhir').
          if (sceneIdx === 0 && termChars < termFull.length) termP = 0;
          ctx.save();
          ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(termP);
          ctx.font = '600 23px ' + monoStack;
          var termTextW = ctx.measureText(termShown).width;
          var termBoxW = Math.min(safeWidth, Math.max(210, termTextW + 58));
          var termBoxH = 44;
          var termBoxX = isLeftAligned ? leftX : centerX - termBoxW / 2;
          var termBoxY = cursorY + (1 - easeOutBack(termP)) * 12;
          ctx.fillStyle = cardFill;
          ctx.strokeStyle = cardStroke;
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, termBoxX, termBoxY, termBoxW, termBoxH, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = theme.secondary;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(termShown, termBoxX + 20, termBoxY + termBoxH / 2 + 1);
          if (Math.floor(localMs / 340) % 2 === 0) {
            ctx.fillStyle = theme.primary;
            ctx.fillRect(termBoxX + 24 + termTextW, termBoxY + 11, 10, 22);
          }
          ctx.restore();

          cursorY += terminalH;
          var iconCenterX = isLeftAligned ? leftX + iconWrapSize / 2 : centerX;
          var iconCenterY = cursorY + iconWrapSize / 2;

          // 1. Icon Spring Entrance
          var iconP = Math.min(1, Math.max(0, localMs / 380));
          var iconScale = 0.88 + 0.12 * easeOutBack(iconP);
          ctx.save();
          ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(iconP);
          ctx.translate(iconCenterX, iconCenterY);
          ctx.scale(iconScale, iconScale);
          ctx.translate(-iconCenterX, -iconCenterY);

          drawStyleIconDecor(ctx, theme, iconCenterX, iconCenterY, haloHalf, localMs);

          if (theme.highlightRingColor) {
            ctx.strokeStyle = theme.highlightRingColor;
            ctx.lineWidth = 1.5;
            if (theme.highlightRingDashed && typeof ctx.setLineDash === 'function') ctx.setLineDash([8, 8]);
            if (theme.haloShape === 'squircle' || theme.haloShape === 'squircle-soft' || theme.haloShape === 'editorial-box' || theme.haloShape === 'retro-box' || theme.haloShape === 'modern-box') {
              var hr = theme.haloShape === 'modern-box' ? 0 : theme.haloShape === 'retro-box' ? 36 : theme.haloShape === 'squircle-soft' ? 70 : 52;
              drawRoundedRect(ctx, iconCenterX - ringRadius, iconCenterY - ringRadius, ringRadius * 2, ringRadius * 2, hr);
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.arc(iconCenterX, iconCenterY, ringRadius, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
          }

          var haloPulseScale = 1 + 0.022 * Math.sin(localMs / 1200);
          ctx.save();
          ctx.translate(iconCenterX, iconCenterY);
          ctx.scale(haloPulseScale, haloPulseScale);
          ctx.translate(-iconCenterX, -iconCenterY);
          if (theme.haloShape !== 'none') {
            ctx.fillStyle = scene.haloWarm ? theme.haloWarmBg : theme.haloPrimaryBg;
            ctx.strokeStyle = scene.haloWarm ? theme.haloWarmBorder : theme.haloPrimaryBorder;
            ctx.lineWidth = theme.haloShape === 'dashed-circle' || theme.id === 'playful-clean' ? 3.5 : theme.haloShape === 'modern-box' ? 2.5 : theme.id === 'warm' ? 1.5 : 2;
            if (theme.haloShape === 'squircle' || theme.haloShape === 'squircle-soft' || theme.haloShape === 'editorial-box' || theme.haloShape === 'retro-box' || theme.haloShape === 'modern-box') {
              var boxR = theme.haloShape === 'modern-box' ? 0 : theme.haloShape === 'retro-box' ? 32 : theme.haloShape === 'squircle-soft' ? 66 : 48;
              drawRoundedRect(ctx, iconCenterX - haloHalf, iconCenterY - haloHalf, haloSize, haloSize, boxR);
              if (ctx.fillStyle && ctx.fillStyle !== 'transparent') ctx.fill();
              if (ctx.strokeStyle && ctx.strokeStyle !== 'transparent') ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.arc(iconCenterX, iconCenterY, haloHalf, 0, Math.PI * 2);
              if (ctx.fillStyle && ctx.fillStyle !== 'transparent') ctx.fill();
              if (ctx.strokeStyle && ctx.strokeStyle !== 'transparent') ctx.stroke();
            }
          }

          ctx.restore();
          var iconBobY = Math.sin(localMs / 900) * 5;
          ctx.save();
          ctx.translate(0, iconBobY);
          ctx.translate(iconCenterX, iconCenterY);
          ctx.scale(iconSvgSize / 190, iconSvgSize / 190);
          ctx.translate(-iconCenterX, -iconCenterY);
          drawSceneIconCanvas(ctx, scene.icon, iconCenterX, iconCenterY, theme);
          ctx.restore();
          ctx.restore();

          // 2. Divider Rule Wipe
          cursorY += iconWrapSize + iconWrapGap;
          var ruleP = easeOutCubic(Math.min(1, Math.max(0, (localMs - 70) / 280)));
          var rW = (theme.ruleWidth || 88) * ruleP;
          var rH = theme.ruleHeight || 4;
          var rRad = theme.id === 'modern' || theme.id === 'editorial' ? 0 : rH / 2;
          var ruleX = isLeftAligned ? leftX : centerX - rW / 2;
          if (rW > 1) {
            ctx.fillStyle = theme.ruleColor;
            drawRoundedRect(ctx, ruleX, cursorY, rW, rH, rRad);
            ctx.fill();
          }

          // 3. Kinetic Typography Headline (Light Gravity Drop + Scale-Punch + Word-by-Word Highlight)
          cursorY += 4 + ruleGap + lineHeight / 2;
          var textP = Math.min(1, Math.max(0, (localMs - 110) / 420));
          // Frame pertama video = thumbnail autoplay. Untuk scene hook, teks harus
          // sudah terbaca sejak frame 0, bukan hasil fade-in dari kosong.
          if (sceneIdx === 0) textP = 1;
          var textDropY = (1 - easeOutBack(textP)) * -20;
          var textAlpha = easeOutCubic(textP);
          var sceneDur = Math.max(600, scene.endMs - scene.startMs);
          var allWords = normalizedText ? normalizedText.split(' ') : [];
          var litWordIdx = allWords.length > 0
            ? Math.floor(Math.min(0.999, Math.max(0, (localMs - 180) / (sceneDur - 320))) * allWords.length)
            : -1;
          var punchP = Math.min(1, Math.max(0, (localMs - 240) / 420));
          var punchScale = punchP <= 0 ? 1 : (punchP < 0.6 ? 0.9 + 0.16 * (punchP / 0.6) : 1.06 - 0.06 * ((punchP - 0.6) / 0.4));

          if (typeof window !== 'undefined' && window.__textFitAuditActive) {
            ctx.font = headlineWeight + ' ' + headlineSize + 'px ' + headlineFontStack;
            var auditMaxW = 0;
            for (var al = 0; al < wrappedLines.length; al++) {
              var aw = ctx.measureText(wrappedLines[al].text).width;
              if (aw > auditMaxW) auditMaxW = aw;
            }
            var auditTop = cursorY - lineHeight / 2;
            var auditBottom = auditTop + textBlockH;
            window.__lastTextLayout = {
              themeId: theme.id,
              sceneIdx: sceneIdx,
              text: normalizedText,
              headlineSize: headlineSize,
              lineHeight: lineHeight,
              lines: wrappedLines.map(function (l) { return l.text; }),
              textLeft: isLeftAligned ? leftX : centerX - auditMaxW / 2,
              textRight: isLeftAligned ? leftX + auditMaxW : centerX + auditMaxW / 2,
              textTop: auditTop,
              textBottom: auditBottom,
              safeWidth: safeWidth,
              iconBottom: iconCenterY + iconWrapSize / 2,
              panelTop: auditTop + textBlockH + 46
            };
          }

          ctx.save();
          ctx.globalAlpha = ctx.globalAlpha * textAlpha;
          ctx.translate(0, textDropY);
          ctx.font = headlineWeight + ' ' + headlineSize + 'px ' + headlineFontStack;
          ctx.textBaseline = 'middle';

          var runningWordIndex = 0;
          wrappedLines.forEach(function (lineObj, i) {
            var ly = cursorY + i * lineHeight;
            var lineWords = lineObj.text ? lineObj.text.split(' ') : [];
            var fullLineW = Math.min(safeWidth, ctx.measureText(lineObj.text).width);
            var lineStartX = isLeftAligned ? leftX : centerX - fullLineW / 2;

            ctx.save();
            if (lineObj.accent && punchScale !== 1) {
              var pivotX = isLeftAligned ? leftX + fullLineW / 2 : centerX;
              ctx.translate(pivotX, ly);
              ctx.scale(punchScale, punchScale);
              ctx.translate(-pivotX, -ly);
            }

            // Accent underline / marker
            if (lineObj.accent && lineObj.text && kwHighlightColor) {
              ctx.save();
              ctx.fillStyle = kwHighlightColor;
              if (theme.kwStyle === 'marker') {
                var mh = Math.round(headlineSize * 0.34);
                drawRoundedRect(ctx, lineStartX - 4, ly + headlineSize * 0.14, fullLineW + 8, mh, 6);
                ctx.fill();
              } else {
                var uh = Math.max(3, Math.round(headlineSize * 0.08));
                var uRad = theme.id === 'modern' || theme.id === 'editorial' ? 0 : uh / 2;
                drawRoundedRect(ctx, lineStartX, ly + headlineSize * 0.42, fullLineW, uh, uRad);
                ctx.fill();
              }
              ctx.restore();
            }

            // Word-by-word subtle highlight pill + crisp text
            var wx = lineStartX;
            var spaceW = ctx.measureText(' ').width;
            ctx.textAlign = 'left';
            for (var wi = 0; wi < lineWords.length; wi++) {
              var wText = lineWords[wi];
              var wW = ctx.measureText(wText).width;
              var isLit = !isExiting && runningWordIndex === litWordIdx && localMs >= 180;
              // Kinetic typography: tiap kata naik sendiri dengan jeda 60 ms.
              // Adegan hook tetap instan supaya frame 0 sudah terbaca.
              var kinetic = isExiting ? null : kineticWordState(currentMotionPreset, runningWordIndex, localMs, beatScale(), sceneIdx);
              var wordP = sceneIdx === 0 ? 1 : Math.min(1, Math.max(0, (localMs - 180 - runningWordIndex * 60) / 260));
              var wordA = kinetic ? kinetic.alpha : easeOutCubic(wordP);
              if (wordA <= 0.01) {
                wx += wW + spaceW;
                runningWordIndex += 1;
                continue;
              }
              var wordDy = kinetic ? 0 : (1 - easeOutCubic(wordP)) * 16;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * wordA;
              if (kinetic && kinetic.scale !== 1) {
                var kwPivotX = wx + wW / 2;
                ctx.translate(kwPivotX, ly);
                ctx.scale(kinetic.scale, kinetic.scale);
                ctx.translate(-kwPivotX, -ly);
              }
              if (kinetic && kinetic.blur > 0.05) ctx.filter = 'blur(' + kinetic.blur.toFixed(2) + 'px)';
              if (isLit) {
                ctx.fillStyle = theme.kwPrimaryColor || 'rgba(103, 122, 93, 0.22)';
                drawRoundedRect(ctx, wx - 10, ly + wordDy - headlineSize * 0.56, wW + 20, headlineSize * 1.12, 14);
                ctx.fill();
              }
              ctx.fillStyle = lineObj.color;
              drawStyleWordText(ctx, theme, wText, wx, ly + wordDy + (isLit ? -3 : 0));
              ctx.restore();
              wx += wW + spaceW;
              runningWordIndex += 1;
            }
            ctx.restore();
          });
          ctx.restore();

          // 4. Context-Aware Motion Design Widgets for All 6 Scenes
          var widgetTopY = cursorY - lineHeight / 2 + textBlockH + 46;
          var widgetP = Math.min(1, Math.max(0, (localMs - (sceneIdx === 0 ? 520 : 140)) / 380));

          if (sceneIdx === 0) {
            // Scene 1: Interactive UI Hook — Toggle Switch + Animated Cursor + Ripple Tap + Mockup Chat Bubble + Comment Box
            var toggleOnP = Math.min(1, Math.max(0, (localMs - 250) / 280));
            var rippleP = localMs >= 250 && localMs <= 710 ? (localMs - 250) / 460 : -1;
            var btnW = 264;
            var btnH = 80;
            var btnX = isLeftAligned ? leftX : centerX - btnW / 2;
            var btnY = widgetTopY + (1 - easeOutBack(widgetP)) * 18;

            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(widgetP);
            ctx.fillStyle = cardFill;
            ctx.strokeStyle = toggleOnP > 0.4 ? theme.primary : cardStroke;
            ctx.lineWidth = 2.5;
            drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 20);
            ctx.fill();
            ctx.stroke();

            if (rippleP >= 0 && rippleP <= 1) {
              ctx.save();
              ctx.globalAlpha = (1 - rippleP) * 0.65;
              ctx.strokeStyle = theme.primary;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(btnX + 74, btnY + btnH / 2, 16 + rippleP * 44, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            var trackX = btnX + 28;
            var trackY = btnY + 15;
            ctx.fillStyle = toggleOnP > 0.4 ? theme.primary : theme.stepIdle;
            drawRoundedRect(ctx, trackX, trackY, 92, 50, 25);
            ctx.fill();

            var thumbOffset = easeOutBack(toggleOnP) * 42;
            ctx.fillStyle = toggleOnP > 0.4 ? (isNightCanvas ? '#101D30' : '#FFFFFF') : theme.ink;
            ctx.beginPath();
            ctx.arc(trackX + 25 + thumbOffset, trackY + 25, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = theme.ink;
            ctx.font = '700 28px ' + sansStack;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              toggleOnP > 0.4 ? (t('stage.focusToggleOn') || 'Aktif') : (t('stage.focusToggleOff') || 'Fokus'),
              trackX + 114,
              btnY + btnH / 2 + 1
            );

            // Animated Geometric Pointer Cursor clicking the toggle at 0.25s
            if (localMs >= 50 && localMs <= 560) {
              var curAlpha = localMs < 110 ? (localMs - 50) / 60 : localMs > 420 ? Math.max(0, 1 - (localMs - 420) / 140) : 1;
              var curSlide = Math.min(1, Math.max(0, (localMs - 50) / 180));
              var curPress = localMs >= 230 && localMs <= 340 ? 0.84 : 1;
              var curX = btnX + 92 + (1 - easeOutCubic(curSlide)) * 58;
              var curY = btnY + 46 + (1 - easeOutCubic(curSlide)) * 36;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * curAlpha;
              ctx.translate(curX, curY);
              ctx.scale(curPress, curPress);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(24, 15);
              ctx.lineTo(12, 18);
              ctx.lineTo(7, 30);
              ctx.closePath();
              ctx.fillStyle = theme.ink;
              ctx.strokeStyle = theme.canvasBg;
              ctx.lineWidth = 2.2;
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }

            // Mockup Chat Bubble (muncul setelah hook terbaca)
            if (localMs >= 1100) {
              var chatP = Math.min(1, (localMs - 1100) / 340);
              var chatTxt = prof.chatBubbleText || t('stage.motionWidgets.default.chatBubble') || 'Mulai dari 1 area?';
              ctx.font = '600 25px ' + sansStack;
              var chatW = Math.min(safeWidth, Math.max(300, ctx.measureText(chatTxt).width + 78));
              var chatH = 58;
              var chatX = isLeftAligned ? leftX : centerX - chatW / 2;
              var chatY = btnY + btnH + 18 + (1 - easeOutBack(chatP)) * 14;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(chatP);
              ctx.fillStyle = cardFill;
              ctx.strokeStyle = cardStroke;
              ctx.lineWidth = 2;
              drawRoundedRect(ctx, chatX, chatY, chatW, chatH, 20);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = theme.primary;
              ctx.beginPath();
              ctx.arc(chatX + 28, chatY + chatH / 2, 6, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = theme.ink;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(chatTxt, chatX + 48, chatY + chatH / 2 + 1);
              ctx.restore();
            }

            // Simple Comment Box (muncul terakhir)
            if (localMs >= 1750) {
              var cmtP = Math.min(1, (localMs - 1750) / 320);
              var cmtFull = prof.commentPlaceholder || t('stage.motionWidgets.default.commentPlaceholder') || 'Pilih 1 sudut dulu...';
              var cmtShown = cmtFull.slice(0, Math.min(cmtFull.length, Math.max(3, Math.floor((localMs - 1750) / 42) + 3)));
              var cmtW = 510;
              var cmtH = 56;
              var cmtX = isLeftAligned ? leftX : centerX - cmtW / 2;
              var cmtY = btnY + btnH + 88 + (1 - easeOutBack(cmtP)) * 12;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(cmtP);
              ctx.fillStyle = theme.canvasBg;
              ctx.strokeStyle = cardStroke;
              ctx.lineWidth = 2;
              drawRoundedRect(ctx, cmtX, cmtY, cmtW, cmtH, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = theme.secondary;
              ctx.font = '500 22px ' + sansStack;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(cmtShown, cmtX + 22, cmtY + cmtH / 2 + 1);
              ctx.fillStyle = theme.primary;
              drawRoundedRect(ctx, cmtX + cmtW - 106, cmtY + 10, 92, 36, 10);
              ctx.fill();
              ctx.fillStyle = isNightCanvas ? '#101D30' : '#FFFFFF';
              ctx.font = '700 19px ' + sansStack;
              ctx.textAlign = 'center';
              ctx.fillText(t('stage.commentSend') || 'Mulai', cmtX + cmtW - 60, cmtY + cmtH / 2 + 1);
              ctx.restore();
            }
            ctx.restore();
          } else if (sceneIdx === 1) {
            // Scene 2: Strikethrough Wipe + Geometric Balance Scale
            var strikeTxt = prof.strikeWord || t('stage.motionWidgets.default.strikeWord') || 'Bereskan semua sekaligus';
            var strikeP = Math.min(1, Math.max(0, (localMs - 600) / 320));
            var balP = Math.min(1, Math.max(0, (localMs - 1100) / 680));
            var beamAngle = (-14 * (1 - easeOutBack(balP))) * Math.PI / 180;

            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(widgetP);
            ctx.font = '700 27px ' + sansStack;
            var chipW = Math.min(safeWidth, Math.max(300, ctx.measureText(strikeTxt).width + 58));
            var chipH = 58;
            var chipX = isLeftAligned ? leftX : centerX - chipW / 2;
            var chipY = widgetTopY + (1 - easeOutBack(widgetP)) * 16;

            ctx.fillStyle = theme.haloWarmBg || 'rgba(180,111,85,0.12)';
            ctx.strokeStyle = theme.haloWarmBorder || theme.secondary;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, chipX, chipY, chipW, chipH, 14);
            ctx.fill();
            ctx.stroke();

            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * (1 - strikeP * 0.42);
            ctx.fillStyle = theme.secondary;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(strikeTxt, chipX + chipW / 2, chipY + chipH / 2 + 1);
            ctx.restore();

            if (strikeP > 0) {
              ctx.fillStyle = theme.secondary;
              drawRoundedRect(ctx, chipX + 18, chipY + chipH / 2 - 2.5, (chipW - 36) * easeOutCubic(strikeP), 5, 3);
              ctx.fill();
            }

            // Geometric Balance Scale
            var scaleCx = isLeftAligned ? leftX + 120 : centerX;
            var scaleTopY = chipY + chipH + 22;
            ctx.save();
            ctx.translate(scaleCx, scaleTopY);
            ctx.strokeStyle = theme.secondary;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 34);
            ctx.lineTo(-18, 86);
            ctx.lineTo(18, 86);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-36, 86);
            ctx.lineTo(36, 86);
            ctx.stroke();

            ctx.save();
            ctx.translate(0, 34);
            ctx.rotate(beamAngle);
            ctx.strokeStyle = theme.primary;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-84, 0);
            ctx.lineTo(84, 0);
            ctx.stroke();
            ctx.fillStyle = theme.primary;
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();

            // Left pan
            ctx.strokeStyle = theme.secondary;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-72, 0);
            ctx.lineTo(-72, 26);
            ctx.stroke();
            ctx.fillStyle = theme.haloWarmBg || 'rgba(180,111,85,0.16)';
            ctx.beginPath();
            ctx.moveTo(-94, 26);
            ctx.lineTo(-50, 26);
            ctx.quadraticCurveTo(-72, 42, -94, 26);
            ctx.fill();
            ctx.stroke();

            // Right pan
            ctx.strokeStyle = theme.primary;
            ctx.beginPath();
            ctx.moveTo(72, 0);
            ctx.lineTo(72, 26);
            ctx.stroke();
            ctx.fillStyle = theme.haloPrimaryBg || 'rgba(103,122,93,0.16)';
            ctx.beginPath();
            ctx.moveTo(50, 26);
            ctx.lineTo(94, 26);
            ctx.quadraticCurveTo(72, 42, 50, 26);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.restore();
            ctx.restore();
          } else if (sceneIdx === 2) {
            // Scene 3: Animated Number Counter Card
            var cntP = Math.min(1, Math.max(0, (localMs - 260) / 860));
            var cntVal = Math.round((prof.counterTarget || 15) * easeOutCubic(cntP));
            var cntUnit = prof.counterUnit || t('stage.motionWidgets.counterUnits.minutesFocus') || 'MENIT FOKUS';
            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(widgetP);
            ctx.font = '800 58px ' + sansStack;
            var numW = ctx.measureText(String(cntVal)).width;
            ctx.font = '700 25px ' + sansStack;
            var unitW = ctx.measureText(cntUnit).width;
            var cW = Math.min(safeWidth, Math.max(260, numW + unitW + 96));
            var cH = 92;
            var cX = isLeftAligned ? leftX : centerX - cW / 2;
            var cY = widgetTopY + (1 - easeOutBack(widgetP)) * 16;

            ctx.fillStyle = cardFill;
            ctx.strokeStyle = theme.primary;
            ctx.lineWidth = 2.5;
            drawRoundedRect(ctx, cX, cY, cW, cH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = theme.primary;
            ctx.font = '800 58px ' + sansStack;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(cntVal), cX + 36, cY + cH / 2 + 2);

            ctx.fillStyle = theme.secondary;
            ctx.font = '700 25px ' + sansStack;
            ctx.fillText(cntUnit, cX + 54 + numW, cY + cH / 2 + 5);
            ctx.restore();
          } else if (sceneIdx === 3) {
            // Scene 4: Stepped Bar Chart
            var bCardW = 330;
            var bCardH = 148;
            var bCardX = isLeftAligned ? leftX : centerX - bCardW / 2;
            var bCardY = widgetTopY + (1 - easeOutBack(widgetP)) * 16;
            var barHeights = [28, 48, 68, 88];
            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(widgetP);
            ctx.fillStyle = cardFill;
            ctx.strokeStyle = cardStroke;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, bCardX, bCardY, bCardW, bCardH, 20);
            ctx.fill();
            ctx.stroke();

            var baseLineY = bCardY + 104;
            ctx.fillStyle = cardStroke;
            ctx.fillRect(bCardX + 42, baseLineY, bCardW - 84, 2.5);

            for (var bi = 0; bi < barHeights.length; bi++) {
              var bp = Math.min(1, Math.max(0, (localMs - (320 + bi * 220)) / 320));
              var bh = Math.max(4, barHeights[bi] * easeOutBack(bp));
              var bx = bCardX + 52 + bi * 62;
              ctx.fillStyle = bi === 3 ? theme.primary : (bi === 2 ? theme.secondary : theme.stepIdle);
              drawRoundedRect(ctx, bx, baseLineY - bh, 44, bh, 8);
              ctx.fill();
            }

            ctx.fillStyle = theme.secondary;
            ctx.font = '600 21px ' + sansStack;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(prof.barCaption || t('stage.motionWidgets.default.barCaption') || 'Progres bertahap', bCardX + bCardW / 2, bCardY + 128);
            ctx.restore();
          } else if (sceneIdx === 4) {
            // Scene 5: Tilted Stamp Scale-Slam (-7deg)
            var slamP = Math.min(1, Math.max(0, (localMs - 520 * beatScale()) / (280 * beatScale())));
            if (slamP > 0) {
              var stampLabel = prof.stampText || t('stage.motionWidgets.default.stampText') || '1 LANGKAH SAJA';
              var stScale = 1.65 - 0.65 * easeOutBack(slamP);
              var stAngle = (-14 + 7 * easeOutBack(slamP)) * Math.PI / 180;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * Math.min(1, slamP * 2.2);
              ctx.font = '800 30px ' + sansStack;
              var stW = Math.min(safeWidth, Math.max(280, ctx.measureText(stampLabel).width + 68));
              var stH = 68;
              var stCx = isLeftAligned ? leftX + stW / 2 : centerX;
              var stCy = widgetTopY + 46;
              // Cahaya hangat yang menempel pada stempel saat mendarat: elips
              // lembut 0,7 dtk, bukan partikel di latar. Pasangan dari
              // @keyframes stampBloom di pratinjau.
              var bloomMs = localMs - 520 * beatScale();
              var bloomWindow = 700 * beatScale();
              if (getFxFlags().stampBloom !== false && bloomMs >= 0 && bloomMs < bloomWindow) {
                if (typeof window !== 'undefined') window.__stampBloomHits = (window.__stampBloomHits || 0) + 1;
                var bloomP = bloomMs / bloomWindow;
                var bloomAlpha = Math.sin(Math.PI * Math.min(1, bloomP * 1.12)) * 0.30;
                var bloomR = stW * (0.62 + bloomP * 0.48);
                var bloomGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, bloomR);
                bloomGrad.addColorStop(0, 'rgba(255, 198, 138, ' + bloomAlpha.toFixed(3) + ')');
                bloomGrad.addColorStop(0.52, 'rgba(255, 206, 152, ' + (bloomAlpha * 0.34).toFixed(3) + ')');
                bloomGrad.addColorStop(1, 'rgba(255, 214, 168, 0)');
                ctx.save();
                ctx.translate(stCx, stCy);
                ctx.scale(1, 0.62);
                ctx.fillStyle = bloomGrad;
                ctx.beginPath();
                ctx.arc(0, 0, bloomR, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
              ctx.translate(stCx, stCy);
              ctx.rotate(stAngle);
              ctx.scale(stScale, stScale);
              // Di adegan gelap, stempel jadi tombol solid supaya benar-benar
              // terbaca sebagai ajakan, bukan cuma garis tipis.
              ctx.fillStyle = '#F8F3EA';
              ctx.strokeStyle = '#F8F3EA';
              ctx.lineWidth = 4;
              drawRoundedRect(ctx, -stW / 2, -stH / 2, stW, stH, 14);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#241C15';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(stampLabel, 0, 2);
              ctx.restore();
            }
          } else if (sceneIdx === 5) {
            // Scene 6: CTA Camera Shutter Lock Badge
            var lockP = Math.min(1, Math.max(0, (localMs - 300) / 300));
            var isFlash = localMs >= 430 && localMs <= 560;
            var lockLabel = prof.ctaLockText || t('stage.motionWidgets.default.ctaLockText') || 'SIAP DICOBA';
            ctx.save();
            ctx.globalAlpha = ctx.globalAlpha * easeOutCubic(lockP);
            ctx.font = '800 26px ' + sansStack;
            var lW = Math.min(safeWidth, Math.max(240, ctx.measureText(lockLabel).width + 86));
            var lH = 62;
            var lX = isLeftAligned ? leftX : centerX - lW / 2;
            var lY = widgetTopY + 12 + (1 - easeOutBack(lockP)) * 12;
            ctx.fillStyle = isFlash ? theme.primary : cardFill;
            ctx.strokeStyle = theme.primary;
            ctx.lineWidth = 2.5;
            drawRoundedRect(ctx, lX, lY, lW, lH, 16);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isFlash ? (isNightCanvas ? '#101D30' : '#FFFFFF') : theme.primary;
            ctx.beginPath();
            ctx.arc(lX + 32, lY + lH / 2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(lockLabel, lX + 52, lY + lH / 2 + 1);
            ctx.restore();
          }

          // Kursor mikro-interaksi di semua adegan lanjutan: masuk, mengambang
          // pelan, lalu menekan widget. Adegan 1 sudah punya kursor sendiri.
          if (sceneIdx >= 1 && sceneIdx <= 5) {
            var sceneDurMs = Math.max(600, scene.endMs - scene.startMs);
            var gcIn = Math.min(1, Math.max(0, (localMs - 520) / 280));
            var gcOut = localMs > sceneDurMs - 360 ? Math.max(0, 1 - (localMs - (sceneDurMs - 360)) / 300) : 1;
            var gcAlpha = easeOutCubic(gcIn) * gcOut;
            if (gcAlpha > 0.01) {
              var gcCycle = localMs % 1400;
              var gcPress = gcCycle > 980 && gcCycle < 1110 ? 0.86 : 1;
              var gcX = (isLeftAligned ? leftX + 214 : centerX + 146) + (1 - easeOutCubic(gcIn)) * 44;
              var gcY = widgetTopY + 56 + Math.sin(localMs / 700) * 4;
              ctx.save();
              ctx.globalAlpha = ctx.globalAlpha * gcAlpha;
              ctx.translate(gcX, gcY);
              ctx.scale(gcPress, gcPress);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(22, 14);
              ctx.lineTo(11, 17);
              ctx.lineTo(6, 28);
              ctx.closePath();
              ctx.fillStyle = theme.ink;
              ctx.strokeStyle = theme.canvasBg;
              ctx.lineWidth = 2;
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
          if (motionMaskActive) ctx.restore();
        }



        function renderVideoFrameAtTime(ctx, timeMs, backdropCanvas, theme) {
          var safeMs = Math.max(0, Math.min(TOTAL_DURATION_MS, timeMs));
          // Saklar debug: window.__finishing = {grain:false} untuk mengukur
          // kontribusi tiap lapisan finishing secara terpisah.
          if (isPictureMode()) {
            drawPictureAt(ctx, safeMs);
            return;
          }
          var fxFlags = getFxFlags();
          ctx.clearRect(0, 0, 1080, 1920);

          // Kamera: dorongan pelan (1,018 + 1%) dan drift beberapa piksel.
          // Ditipiskan supaya teks tetap tajam; ini yang membuat frame terasa
          // direkam, bukan disusun.
          var camZoom = 1.018 + 0.010 * Math.sin(safeMs / 5200);
          var camDx = 7 * Math.sin(safeMs / 6100);
          var camDy = 6 * Math.cos(safeMs / 7000);
          var motionSmoothCam = currentMotionPreset === 'smooth-zoom' ? smoothCameraState(safeMs, TOTAL_DURATION_MS) : null;
          if (motionSmoothCam) {
            camZoom = motionSmoothCam.zoom;
            camDx = motionSmoothCam.dx;
            camDy = motionSmoothCam.dy;
          }

          // Settle: tiap adegan baru kamera mendorong 1,7% lalu mereda 520 ms.
          // Potongan jadi terasa seperti kamera yang menyetel ulang, bukan
          // lompatan digital — sama seperti .stage-settle di pratinjau.
          var camSceneIdx = getSceneIndexForTime(safeMs);
          var camSceneStart = SCENES[camSceneIdx] && typeof SCENES[camSceneIdx].startMs === 'number'
            ? SCENES[camSceneIdx].startMs : -1;
          if (fxFlags.settle !== false && camSceneStart > 0) {
            var settleMs = safeMs - camSceneStart;
            if (settleMs >= 0 && settleMs < 520) {
              var settleP = settleMs / 520;
              var settleEase = 1 - Math.pow(1 - settleP, 3);
              camZoom *= 1 + 0.017 * (1 - settleEase);
            }
          }

          // Hentakan kecil saat stempel CTA mendarat (adegan 5, sekitar 520 ms
          // setelah adegan mulai). Redup dalam 300 ms supaya tidak terasa goyang.
          var ctaSceneStart = SCENES[4] ? SCENES[4].startMs : -1;
          var sinceStampMs = safeMs - (ctaSceneStart + 520 * beatScale());
          if (fxFlags.shake !== false && ctaSceneStart >= 0 && sinceStampMs >= 0 && sinceStampMs < 300 * beatScale()) {
            var stampDecay = 1 - sinceStampMs / 300;
            var stampShake = Math.sin(sinceStampMs / 16) * 4 * stampDecay * stampDecay;
            camDx += stampShake;
            camDy -= stampShake * 0.55;
          }
          // Jejak nilai kamera sesudah semua dorongan, untuk uji ukur.
          if (typeof window !== 'undefined') window.__lastCam = { dx: camDx, dy: camDy, zoom: camZoom };
          ctx.save();
          ctx.translate(540, 960);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-540, -960);
          ctx.translate(camDx, camDy);

          if (backdropCanvas) {
            // Parallax halus: latar bergerak beberapa piksel, cukup untuk
            // membuat frame terasa hidup tanpa mengganggu keterbacaan teks.
            var bgZoom = 1.014 + 0.006 * Math.sin(safeMs / 2400);
            var bgDx = Math.sin(safeMs / 3100) * 6;
            var bgDy = Math.cos(safeMs / 3600) * 5;
            if (motionSmoothCam) {
              bgZoom = motionSmoothCam.bgZoom;
              bgDx = motionSmoothCam.bgDx;
              bgDy = motionSmoothCam.bgDy;
            }
            var bgW = 1080 * bgZoom;
            var bgH = 1920 * bgZoom;
            ctx.drawImage(backdropCanvas, (1080 - bgW) / 2 + bgDx, (1920 - bgH) / 2 + bgDy, bgW, bgH);
          } else {
            ctx.fillStyle = theme.canvasBg;
            ctx.fillRect(0, 0, 1080, 1920);
          }
          drawStyleBackdropFx(ctx, theme, safeMs);

          // Gently drifting ambient particles (strictly outside headline safe zone)
          if (theme.particleA || theme.particleB) {
            var particleList = [
              { x: 129, y: 243, r: 7, fill: true, color: theme.particleA, phase: 0 },
              { x: 941, y: 279, r: 10, fill: false, color: theme.particleB, phase: 1.4 },
              { x: 113, y: 765, r: 5, fill: true, color: theme.particleB, mid: true, phase: 2.5 },
              { x: 966, y: 1086, r: 6, fill: true, color: theme.particleA, mid: true, phase: 3.7 },
              { x: 142, y: 1662, r: 9, fill: false, color: theme.particleA, phase: 4.8 },
              { x: 937, y: 1689, r: 7, fill: true, color: theme.particleB, phase: 5.5 }
            ];
            var sec = safeMs / 1000;
            ctx.save();
            particleList.forEach(function (pt) {
              if (!pt.color) return;
              if (theme.particleCount === 4 && pt.mid) return;
              var dy = Math.sin(sec * 0.9 + pt.phase) * 8;
              ctx.save();
              ctx.translate(pt.x, pt.y + dy);
              ctx.beginPath();
              ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
              if (pt.fill) {
                ctx.fillStyle = pt.color;
                ctx.fill();
              } else {
                ctx.strokeStyle = pt.color;
                ctx.lineWidth = 2.5;
                ctx.stroke();
              }
              ctx.restore();
            });
            ctx.restore();
          }

          // Continuous top progress line
          var trackX = 140;
          var trackY = 176;
          var trackW = 1080 - 280;
          var trackH = theme.progressHeight || 5;
          var trackR = typeof theme.progressRadius === 'number' ? theme.progressRadius : trackH / 2;
          ctx.fillStyle = theme.progressTrack;
          drawRoundedRect(ctx, trackX, trackY, trackW, trackH, trackR);
          ctx.fill();

          ctx.fillStyle = theme.progressFill;
          drawRoundedRect(ctx, trackX, trackY, trackW * (safeMs / TOTAL_DURATION_MS), trackH, trackR);
          ctx.fill();

          var tickFractions = [0.15, 0.35, 0.515, 0.685, 0.85];
          ctx.fillStyle = theme.progressTick || theme.canvasBg;
          tickFractions.forEach(function (frac) {
            ctx.fillRect(trackX + trackW * frac, trackY, 3, trackH);
          });

          // Persistent 3-Step Indicator Bar [1] [2] [3] + Persistent Visual Anchor Match-Cut Thread
          var sceneIdx = getSceneIndexForTime(safeMs);
          var scene = SCENES[sceneIdx];
          drawPersistentStepBarCanvas(ctx, safeMs, sceneIdx, theme);
          drawVisualAnchorCanvas(ctx, sceneIdx, theme);

          // Strictly sequential non-overlapping snappy transitions (Whip-Slide, Color-Flip, Iris Circle Expand — Zero Ghosting)
          var localMs = safeMs - scene.startMs;
          var trType = getTransitionTypeForScene(sceneIdx);
          var exitDur = 110;
          var enterStart = 125;
          var enterDur = 140;
          if (sceneIdx > 0 && trType === 'morph' && localMs < 340) {
            // Morph: adegan lama membesar 4% sambil naik & memudar, adegan baru
            // masuk dari 96,5% ke 100% dengan arah berlawanan. Keduanya tampil
            // bersamaan sehingga tidak ada jeda kosong.
            var morphP = Math.min(1, Math.max(0, localMs / 340));
            var morphEase = easeOutCubic(morphP);
            var prevMorphScene = SCENES[sceneIdx - 1];
            if (prevMorphScene) {
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - morphEase * 1.12);
              ctx.translate(540, 960);
              ctx.scale(1 + 0.04 * morphEase, 1 + 0.04 * morphEase);
              ctx.translate(-540, -960);
              ctx.translate(0, -30 * morphEase);
              drawAnimatedSceneContentCanvas(ctx, prevMorphScene, sceneIdx - 1, prevMorphScene.endMs - prevMorphScene.startMs, theme, true);
              ctx.restore();
            }
            ctx.save();
            ctx.globalAlpha = Math.min(1, morphEase * 1.25);
            ctx.translate(540, 960);
            ctx.scale(0.965 + 0.035 * morphEase, 0.965 + 0.035 * morphEase);
            ctx.translate(-540, -960);
            ctx.translate(0, 30 * (1 - morphEase));
            drawAnimatedSceneContentCanvas(ctx, scene, sceneIdx, Math.max(0, localMs - 40), theme, false);
            ctx.restore();
          } else if (sceneIdx > 0 && localMs < exitDur) {
            var exitP = easeOutCubic(localMs / exitDur);
            var prevScene = SCENES[sceneIdx - 1];
            if (prevScene) {
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - exitP);
              if (trType === 'whip-slide') ctx.translate(-160 * exitP, 0);
              drawAnimatedSceneContentCanvas(ctx, prevScene, sceneIdx - 1, prevScene.endMs - prevScene.startMs, theme, true);
              ctx.restore();
            }
          } else if (sceneIdx > 0 && localMs < enterStart) {
            // Strictly empty non-ghosting swap gap
          } else if (sceneIdx > 0 && localMs < enterStart + enterDur) {
            var enterLocalMs = localMs - enterStart;
            var enterP = easeOutCubic(enterLocalMs / enterDur);
            ctx.save();
            ctx.globalAlpha = enterP;
            if (trType === 'whip-slide') {
              ctx.translate(180 * (1 - enterP), 0);
            } else {
              var sc = 0.94 + 0.06 * enterP;
              ctx.translate(540, 960);
              ctx.scale(sc, sc);
              ctx.translate(-540, -960);
            }
            drawAnimatedSceneContentCanvas(ctx, scene, sceneIdx, enterLocalMs, theme, false);
            ctx.restore();
          } else {
            var activeLocalMs = sceneIdx > 0 ? Math.max(0, localMs - enterStart) : localMs;
            drawAnimatedSceneContentCanvas(ctx, scene, sceneIdx, activeLocalMs, theme, false);
          }

          // Dynamic Snappy Overlay Curtain for Color-Flip (260ms) & Iris Circle Expand (275ms)
          if (sceneIdx > 0 && trType === 'color-flip' && localMs < 265) {
            var cfP = localMs / 265;
            var cfX = cfP < 0.48 ? 1080 * (1 - easeOutCubic(cfP / 0.48)) : -1080 * easeOutCubic((cfP - 0.48) / 0.52);
            ctx.save();
            ctx.fillStyle = theme.primary;
            ctx.fillRect(cfX, 0, 1080, 1920);
            ctx.restore();
          } else if (sceneIdx > 0 && trType === 'iris-expand' && localMs < 275) {
            var irP = localMs / 275;
            var maxRad = 1220;
            var curRad = irP < 0.5 ? maxRad * easeOutCubic(irP / 0.5) : maxRad * (1 + (irP - 0.5) * 0.4);
            var irAlpha = irP < 0.52 ? 0.94 : Math.max(0, 0.94 * (1 - (irP - 0.52) / 0.48));
            ctx.save();
            ctx.globalAlpha = irAlpha;
            ctx.fillStyle = theme.secondary;
            ctx.beginPath();
            ctx.arc(540, 960, curRad, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.restore(); // tutup transformasi kamera

          // Pencahayaan: vignette lembut menghangatkan tepi, lalu sapuan cahaya
          // diagonal yang bergerak pelan melintasi frame.
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(getVignetteCanvas(), 0, 0, 1080, 1920);
          ctx.restore();

          var sweepX = ((safeMs / 9000) % 1) * 1900 - 520;
          var sweepGrad = ctx.createLinearGradient(sweepX, 0, sweepX + 540, 1920);
          sweepGrad.addColorStop(0, 'rgba(255, 247, 232, 0)');
          sweepGrad.addColorStop(0.5, 'rgba(255, 247, 232, 0.5)');
          sweepGrad.addColorStop(1, 'rgba(255, 247, 232, 0)');
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.075;
          ctx.fillStyle = sweepGrad;
          ctx.fillRect(0, 0, 1080, 1920);
          ctx.restore();

          // Light leak hangat di 0,42 dtk pertama tiap adegan: aksen lembut saat
          // gambar berganti, bukan kilatan.
          var sceneStartMs = scene && typeof scene.startMs === 'number' ? scene.startMs : 0;
          var leakLocalMs = safeMs - sceneStartMs;
          if (fxFlags.leak !== false && leakLocalMs >= 0 && leakLocalMs < 420 * beatScale()) {
            if (typeof window !== 'undefined') window.__leakHits = (window.__leakHits || 0) + 1;
            var leakP = leakLocalMs / (420 * beatScale());
            var leakAlpha = Math.sin(Math.PI * leakP) * 0.20;
            var leakShift = leakP * 240;
            var leakGrad = ctx.createLinearGradient(0, 0, 760 + leakShift, 560 + leakShift * 0.5);
            leakGrad.addColorStop(0, 'rgba(255, 196, 128, ' + leakAlpha.toFixed(3) + ')');
            leakGrad.addColorStop(0.55, 'rgba(255, 214, 168, ' + (leakAlpha * 0.38).toFixed(3) + ')');
            leakGrad.addColorStop(1, 'rgba(255, 226, 190, 0)');
            ctx.save();
            // source-over (bukan screen): leak harus MENGUNINGKAN tepi, bukan
            // mencerahkannya. Screen sebelumnya membuat efeknya nyaris tak terlihat.
            ctx.fillStyle = leakGrad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(780 + leakShift, 0);
            ctx.quadraticCurveTo(320 + leakShift, 320, 0, 640 + leakShift * 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Grain film tipis (5%) supaya bidang warna tidak terasa "datar digital".
          var grainPattern = getGrainPattern(ctx);
          if (fxFlags.grain !== false && grainPattern) {
            if (typeof window !== 'undefined') window.__grainHits = (window.__grainHits || 0) + 1;
            var grainOffX = (safeMs * 0.73) % 256;
            var grainOffY = (safeMs * 0.41) % 256;
            ctx.save();
            ctx.globalAlpha = 0.07;
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = grainPattern;
            ctx.translate(-grainOffX, -grainOffY);
            ctx.fillRect(0, 0, 1080, 1920);
            ctx.restore();
          }

          // Nafas eksposur: lapisan gelap tipis di paling akhir, opacity-nya
          // berayun ~1% dengan irama 7,3 dtk — sama dengan .stage-exposure.
          if (fxFlags.exposure !== false) {
            var exposureAlpha = 0.0075 + 0.0055 * Math.sin(safeMs / 1160);
            if (typeof window !== 'undefined') window.__exposureAlpha = exposureAlpha;
            ctx.save();
            ctx.globalAlpha = Math.max(0, exposureAlpha);
            ctx.fillStyle = '#050403';
            ctx.fillRect(0, 0, 1080, 1920);
            ctx.restore();
          }
          var motionGlitch = glitchState(currentMotionPreset, sceneIdx, localMs);
          if (motionGlitch) applyGlitchPost(ctx, motionGlitch);
        }


        // Offline Non-Musical Stereo Audio Renderer (48000/44100 Hz, 2 Channels: Ambience + Ripple + 1-per-Transition Whoosh + Narration)
        function renderMixedVideoAudioBuffer(sampleRate) {
          return renderMixedExportAudio({
            sampleRate: sampleRate,
            totalDurationMs: TOTAL_DURATION_MS,
            soundEnabled: soundEnabled,
            getEffectiveSoundKitGain: getEffectiveSoundKitGain,
            getRoomAir: getRoomAir,
            buildDynamicSfxTimeline: buildDynamicSfxTimeline,
            masterProfile: isPictureMode() ? 'dynamic' : null,
            scheduleFoleyOnContext: scheduleFoleyOnContext,
            uploadedNarrationBuffer: uploadedNarrationBuffer,
            hasActiveRecordedVoiceOver: hasActiveRecordedVoiceOver,
            recordedVoiceOverBuffer: recordedVoiceOverBuffer,
            voSlideClips: getSlideClipsForExport(),
            voiceOverVolume: voiceOverVolume
          });
        }

        // Step 1 Capability Check: WebCodecs MP4 (H.264 + Standard Stereo AAC-LC 48000 Hz or 44100 Hz)
        function detectWebCodecsMp4Support() {
          return new Promise(function (resolve) {
            if (
              typeof window.VideoEncoder !== 'function' ||
              typeof window.VideoFrame !== 'function' ||
              typeof window.VideoEncoder.isConfigSupported !== 'function' ||
              !window.__Mp4Muxer ||
              !window.__Mp4Muxer.Muxer ||
              !window.__Mp4Muxer.ArrayBufferTarget
            ) {
              resolve(null);
              return;
            }

            var codecs = ['avc1.640028', 'avc1.4D002A', 'avc1.42002A', 'avc1.42E028'];
            var idx = 0;

            function tryNextVideoCodec() {
              if (idx >= codecs.length) {
                resolve(null);
                return;
              }
              var cfg = {
                codec: codecs[idx],
                width: 1080,
                height: 1920,
                bitrate: 5500000,
                framerate: 30
              };
              idx += 1;
              try {
                window.VideoEncoder.isConfigSupported(cfg).then(function (res) {
                  if (res && res.supported) {
                    checkAudioCodec(cfg);
                  } else {
                    tryNextVideoCodec();
                  }
                }, function () {
                  tryNextVideoCodec();
                });
              } catch (_) {
                tryNextVideoCodec();
              }
            }

            function checkAudioCodec(videoConfig) {
              if (
                typeof window.AudioEncoder !== 'function' ||
                typeof window.AudioData !== 'function' ||
                typeof window.AudioEncoder.isConfigSupported !== 'function'
              ) {
                resolve({ videoConfig: videoConfig, audioConfig: null });
                return;
              }

              // Probe standard AAC-LC stereo (2 channels) at 48000 Hz, then 44100 Hz (prefer explicit raw AAC format)
              var audioCandidates = [
                { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000, aac: { format: 'aac' } },
                { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 },
                { codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 128000, aac: { format: 'aac' } },
                { codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 128000 }
              ];
              var aIdx = 0;

              function tryNextAudio() {
                if (aIdx >= audioCandidates.length) {
                  resolve({ videoConfig: videoConfig, audioConfig: null });
                  return;
                }
                var aCfg = audioCandidates[aIdx];
                aIdx += 1;
                try {
                  window.AudioEncoder.isConfigSupported(aCfg).then(function (aRes) {
                    if (aRes && aRes.supported) {
                      resolve({ videoConfig: videoConfig, audioConfig: aCfg });
                    } else {
                      tryNextAudio();
                    }
                  }, function () {
                    tryNextAudio();
                  });
                } catch (_) {
                  tryNextAudio();
                }
              }

              tryNextAudio();
            }

            tryNextVideoCodec();
          });
        }

        // Step 2 Capability Check: MediaRecorder MP4 (H.264 + AAC) and/or WebM (VP9/VP8 + Opus)
        function detectMediaRecorderFormat(preferredExt) {
          if (typeof window.MediaRecorder !== 'function') return null;
          var testCanvas = document.createElement('canvas');
          if (!testCanvas || typeof testCanvas.captureStream !== 'function') return null;

          var mp4Candidates = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4;codecs=h264,aac',
            'video/mp4'
          ];
          var webmCandidates = [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm'
          ];

          if (typeof window.MediaRecorder.isTypeSupported !== 'function') {
            return null;
          }

          if (preferredExt !== 'webm') {
            for (var i = 0; i < mp4Candidates.length; i++) {
              try {
                if (window.MediaRecorder.isTypeSupported(mp4Candidates[i])) {
                  return { mimeType: mp4Candidates[i], ext: 'mp4' };
                }
              } catch (_) {}
            }
          }
          if (preferredExt !== 'mp4') {
            for (var j = 0; j < webmCandidates.length; j++) {
              try {
                if (window.MediaRecorder.isTypeSupported(webmCandidates[j])) {
                  return { mimeType: webmCandidates[j], ext: 'webm' };
                }
              } catch (_) {}
            }
          }
          return null;
        }

        function exportVideoViaWebCodecs(support) {
          return exportVideoWebCodecs({
            support: support,
            visualStyles: VISUAL_STYLES,
            currentVisualStyle: currentVisualStyle,
            totalDurationMs: TOTAL_DURATION_MS,
            soundEnabled: soundEnabled,
            uploadedNarrationBuffer: uploadedNarrationBuffer,
            hasActiveRecordedVoiceOver: hasActiveRecordedVoiceOver,
            recordedVoiceOverBuffer: recordedVoiceOverBuffer,
            setVideoProgressUI: setVideoProgressUI,
            t: t,
            buildVideoBackdropCanvas: function (theme) { return buildVideoBackdropCanvas(theme, getActiveMotionProfile()); },
            renderVideoFrameAtTime: renderVideoFrameAtTime,
            stripAdtsHeaderIfPresent: stripAdtsHeaderIfPresent,
            isValidStereoAacAsc: isValidStereoAacAsc,
            toUint8ArraySafe: toUint8ArraySafe,
            verifyMp4HasValidStereoAudio: verifyMp4HasValidStereoAudio,
            isCancelled: function () { return cancelVideoRequested; },
            audioMix: {
              getEffectiveSoundKitGain: getEffectiveSoundKitGain,
              getRoomAir: getRoomAir,
              buildDynamicSfxTimeline: buildDynamicSfxTimeline,
              masterProfile: isPictureMode() ? 'dynamic' : null,
              scheduleFoleyOnContext: scheduleFoleyOnContext,
              voSlideClips: getSlideClipsForExport(),
              voiceOverVolume: voiceOverVolume
            }
          });
        }


        // MediaRecorder Export: Awaits audioContext.resume(), routes ALL foley + user narration (via MediaElementAudioSourceNode) to audioDest = createMediaStreamDestination(), combines with canvas.captureStream(30), and records with audioBitsPerSecond: 128000
        function exportVideoViaMediaRecorder(format, resumePromise) {
          exportUsedMediaRecorder = true;
          return exportVideoRecorder({
            format: format,
            resumePromise: resumePromise,
            visualStyles: VISUAL_STYLES,
            currentVisualStyle: currentVisualStyle,
            buildVideoBackdropCanvas: function (theme) { return buildVideoBackdropCanvas(theme, getActiveMotionProfile()); },
            totalDurationMs: TOTAL_DURATION_MS,
            setVideoProgressUI: setVideoProgressUI,
            t: t,
            SoundEngine: SoundEngine,
            soundEnabled: soundEnabled,
            uploadedNarrationBuffer: uploadedNarrationBuffer,
            uploadedNarrationUrl: uploadedNarrationUrl,
            getEffectiveSoundKitGain: getEffectiveSoundKitGain,
            hasActiveRecordedVoiceOver: hasActiveRecordedVoiceOver,
            recordedVoiceOverBuffer: recordedVoiceOverBuffer,
            voiceOverVolume: voiceOverVolume,
            duckEnvelope: getActiveVoDuckEnvelope(),
            renderExportAudioBuffer: function () { return renderMixedVideoAudioBuffer(48000); },
            isCancelled: function () { return cancelVideoRequested; },
            setActiveMediaRecorder: function (recorder) { activeMediaRecorder = recorder; },
            renderVideoFrameAtTime: renderVideoFrameAtTime,
            scheduleFrame: scheduleFrame
          });
        }

        function cancelVideoExport() {
          if (!isExportingVideo) return;
          cancelVideoRequested = true;
          SoundEngine.stopRecordingMix();
          if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
            try {
              activeMediaRecorder.stop();
            } catch (_) {}
          }
        }

        function finishVideoExportUI(wasPlayingBefore) {
          isExportingVideo = false;
          cancelVideoRequested = false;
          activeMediaRecorder = null;
          SoundEngine.stopRecordingMix();
          removeClasses(document.documentElement, ['is-exporting-video']);
          removeClasses(document.body, ['is-exporting-video']);
          if (replayBtn) replayBtn.disabled = false;
          if (togglePlayBtn) togglePlayBtn.disabled = false;
          if (exportVideoBtn) exportVideoBtn.disabled = false;
          if (exportWebmBtn) exportWebmBtn.disabled = false;
          if (exportVideoLabel) exportVideoLabel.textContent = t('buttons.downloadMp4') || 'Unduh MP4';
          if (exportWebmLabel) exportWebmLabel.textContent = t('buttons.exportWebm') || 'Alternatif .WebM';
          exportWakeLock.stop();
          setVideoProgressUI(false, '', 0);
          lastAppliedScale = -1;
          updateStageScale();
          setTimeout(updateStageScale, 60);
          if (wasPlayingBefore && !isRecordMode) {
            isPlaying = true;
            syncPlayButtonUI();
            if (soundEnabled) SoundEngine.startAmbience();
            startLoop();
          } else {
            syncPlayButtonUI();
          }
        }

        function exportVideo(mode) {
          if (isExportingVideo) return;
          markPreviewVideoReady();
          var wantWebm = mode === 'webm';
          isExportingVideo = true;
          cancelVideoRequested = false;
          exportUsedMediaRecorder = false;
          exportHintPaused = false;
          exportWakeLock.start();
          hideVideoFeedback();

          // Hide all control panels cleanly while recording/rendering video
          if (document.documentElement && document.documentElement.classList) {
            document.documentElement.classList.add('is-exporting-video');
          }
          if (document.body && document.body.classList) {
            document.body.classList.add('is-exporting-video');
          }
          lastAppliedScale = -1;
          updateStageScale();
          setTimeout(updateStageScale, 40);

          // Resume AudioContext & prime narration HTMLMediaElement SYNCHRONOUSLY inside user click gesture (critical for Safari/iOS!)
          var resumePromise = SoundEngine.resumeAsync();
          if (uploadedNarrationUrl) {
            SoundEngine.primeNarrationElement();
          }

          var wasPlayingBefore = isPlaying;
          if (isPlaying) {
            isPlaying = false;
            if (rafId !== null) {
              cancelFrame(rafId);
              rafId = null;
            }
            lastFrameTime = null;
            SoundEngine.stopLiveFoley();
            syncPlayButtonUI();
          }
          SoundEngine.stopAmbience(true);
          if (voIsRecording) stopSlideRecording();
          stopVoiceOverPlayback();
          if (voIsSpeaking) stopPaceCheckSpeech();

          if (replayBtn) replayBtn.disabled = true;
          if (togglePlayBtn) togglePlayBtn.disabled = true;
          if (exportVideoBtn) exportVideoBtn.disabled = true;
          if (exportWebmBtn) exportWebmBtn.disabled = true;
          if (wantWebm) {
            if (exportWebmLabel) exportWebmLabel.textContent = t('buttons.renderingWebm') || 'Merender WebM...';
          } else {
            if (exportVideoLabel) exportVideoLabel.textContent = t('buttons.rendering') || 'Merender...';
          }
          setVideoProgressUI(
            true,
            wantWebm
              ? (t('export.checkingWebm') || 'Memeriksa dukungan WebM...')
              : (t('export.preparingVideoAudio') || 'Menyiapkan ekspor video & audio...'),
            2
          );

          function handleExportSuccess(result) {
            if (!result || !result.blob || result.blob.size === 0) {
              finishVideoExportUI(wasPlayingBefore);
              showVideoFeedback(t('export.videoUnsupported') || VIDEO_UNSUPPORTED_MSG, true);
              return;
            }
            setVideoProgressUI(true, t('export.downloadingVideo') || 'Mengunduh video...', 100);
            var wakeInterrupted = exportWakeLock.wasHidden();
            var usedMediaRecorder = exportUsedMediaRecorder;
            var fileName = buildVideoFileName(result.ext);
            if (lastVideoBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              try { URL.revokeObjectURL(lastVideoBlobUrl); } catch (_) {}
            }
            var blobUrl = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
              ? URL.createObjectURL(result.blob)
              : '';
            lastVideoBlobUrl = blobUrl;

            var currentSnap = captureCurrentContentSnapshot();
            var contentSig = computeVideoContentSignature(currentSnap);
            var alreadyDownloadedBefore = !!downloadedVideoSignatures[contentSig];

            if (blobUrl) {
              triggerLinkDownload(blobUrl, fileName);
            }
            var savedHistoryItem = saveVideoToHistory(result.blob, fileName, result.ext);
            lastExportedCaptionSnapshot = savedHistoryItem || currentSnap;
            downloadedVideoSignatures[contentSig] = true;
            finishVideoExportUI(wasPlayingBefore);
            showVideoReadyCard({
              title: currentSnap.title,
              blob: result.blob,
              blobUrl: blobUrl,
              fileName: fileName,
              ext: result.ext,
              signature: contentSig,
              alreadyDownloaded: alreadyDownloadedBefore,
              warnInterrupted: usedMediaRecorder && wakeInterrupted
            });
            // Kalau video ini bagian dari antrean hari ini, tandai otomatis selesai.
            if (typeof window.__markWeeklyDone === 'function') window.__markWeeklyDone();
          }

          function handleExportError(err) {
            finishVideoExportUI(wasPlayingBefore);
            if (err && err.message === 'CANCELLED') {
              showVideoFeedback(t('export.cancelled') || 'Render video dibatalkan.', true);
            } else if (wantWebm) {
              showVideoFeedback(t('export.webmUnsupported') || 'Format WebM belum didukung browser ini. Gunakan tombol Unduh MP4 atau Mode Rekam di Safari.', true);
            } else {
              showVideoFeedback(t('export.videoUnsupported') || VIDEO_UNSUPPORTED_MSG, true);
            }
          }

          if (wantWebm) {
            var webmFmt = detectMediaRecorderFormat('webm');
            if (!webmFmt) {
              handleExportError(new Error('WEBM_UNSUPPORTED'));
              return;
            }
            exportVideoViaMediaRecorder(webmFmt, resumePromise).then(handleExportSuccess, handleExportError);
            return;
          }

          // On Safari/iOS/iPadOS, prefer native MediaRecorder MP4 directly with live AudioContext.resume() + createMediaStreamDestination() + MediaElementAudioSourceNode
          if (isSafariBrowser()) {
            var safariMrFormat = detectMediaRecorderFormat('mp4') || detectMediaRecorderFormat('auto');
            if (safariMrFormat) {
              exportVideoViaMediaRecorder(safariMrFormat, resumePromise).then(handleExportSuccess, handleExportError);
              return;
            }
          }

          // Check WebCodecs MP4 (H.264 + verified stereo AAC 48000/44100 Hz) first on desktop browsers, falling back to live MediaRecorder + audioDest
          detectWebCodecsMp4Support().then(function (wcSupport) {
            var mrFormat = detectMediaRecorderFormat('auto');
            var needsAudio = !!(soundEnabled || uploadedNarrationBuffer || uploadedNarrationUrl || (hasActiveRecordedVoiceOver() && recordedVoiceOverBuffer));

            var renderPromise;
            if (wcSupport && (wcSupport.audioConfig || !needsAudio || !mrFormat)) {
              renderPromise = exportVideoViaWebCodecs(wcSupport).catch(function (err) {
                if (err && err.message === 'CANCELLED') throw err;
                if (mrFormat) return exportVideoViaMediaRecorder(mrFormat, resumePromise);
                throw err;
              });
            } else if (mrFormat) {
              renderPromise = exportVideoViaMediaRecorder(mrFormat, resumePromise);
            } else {
              finishVideoExportUI(wasPlayingBefore);
              showVideoFeedback(VIDEO_UNSUPPORTED_MSG, true);
              return;
            }

            renderPromise.then(handleExportSuccess, handleExportError);
          }, function () {
            finishVideoExportUI(wasPlayingBefore);
            showVideoFeedback(VIDEO_UNSUPPORTED_MSG, true);
          });
        }

        // =========================================================================
        // DAILY PRODUCTION FEATURES:
        // 1. Riwayat Video (10 terakhir lokal + IndexedDB blob cache)
        // 2. Paket Posting (Salin Caption siap posting)
        // 3. Status Konten (Draft / Siap Posting / Sudah Diposting)
        // 4. Lightweight Pre-Export Quality Checklist (non-blocking warning)
        // =========================================================================
        var VIDEO_HISTORY_STORAGE_KEY = 'mg_video_history_v1';
        var VIDEO_HISTORY_MAX = 10;
        var CONTENT_STATUS_OPTIONS = ['Draft', 'Siap Posting', 'Sudah Diposting'];
        var videoHistoryList = [];
        var historyBlobMemory = {};
        var historyBlobAvailableIds = {};
        var historyFeedbackTimer = null;
        var copyCaptionResetTimer = null;
        var lastExportedCaptionSnapshot = null;
        var pendingExportModeAfterCheck = 'auto';
        var lastExportCheckFixTab = 'teks';

        // Lightweight IndexedDB store for exported video blobs so "Unduh Ulang" works across reloads
        var VideoBlobStore = (function () {
          var DB_NAME = 'mg_video_history_blobs_v1';
          var STORE_NAME = 'blobs';
          var dbPromise = null;

          function openDb() {
            if (dbPromise) return dbPromise;
            if (typeof window === 'undefined' || !window.indexedDB) {
              return Promise.resolve(null);
            }
            dbPromise = new Promise(function (resolve) {
              try {
                var req = window.indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = function (ev) {
                  try {
                    var db = ev && ev.target ? ev.target.result : req.result;
                    if (db && !db.objectStoreNames.contains(STORE_NAME)) {
                      db.createObjectStore(STORE_NAME);
                    }
                  } catch (_) {}
                };
                req.onsuccess = function () {
                  resolve(req.result || null);
                };
                req.onerror = function () {
                  resolve(null);
                };
              } catch (_) {
                resolve(null);
              }
            });
            return dbPromise;
          }

          function put(id, blob) {
            if (!id || !blob) return Promise.resolve(false);
            return openDb().then(function (db) {
              if (!db) return false;
              return new Promise(function (resolve) {
                try {
                  var tx = db.transaction(STORE_NAME, 'readwrite');
                  tx.objectStore(STORE_NAME).put(blob, id);
                  tx.oncomplete = function () { resolve(true); };
                  tx.onerror = function () { resolve(false); };
                } catch (_) {
                  resolve(false);
                }
              });
            });
          }

          function get(id) {
            if (!id) return Promise.resolve(null);
            return openDb().then(function (db) {
              if (!db) return null;
              return new Promise(function (resolve) {
                try {
                  var tx = db.transaction(STORE_NAME, 'readonly');
                  var req = tx.objectStore(STORE_NAME).get(id);
                  req.onsuccess = function () { resolve(req.result || null); };
                  req.onerror = function () { resolve(null); };
                } catch (_) {
                  resolve(null);
                }
              });
            });
          }

          function listKeys() {
            return openDb().then(function (db) {
              if (!db) return [];
              return new Promise(function (resolve) {
                try {
                  var tx = db.transaction(STORE_NAME, 'readonly');
                  var store = tx.objectStore(STORE_NAME);
                  if (typeof store.getAllKeys === 'function') {
                    var req = store.getAllKeys();
                    req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : []); };
                    req.onerror = function () { resolve([]); };
                  } else {
                    resolve([]);
                  }
                } catch (_) {
                  resolve([]);
                }
              });
            });
          }

          function prune(keepIds) {
            var keepMap = {};
            for (var i = 0; i < keepIds.length; i++) {
              keepMap[keepIds[i]] = true;
            }
            return listKeys().then(function (keys) {
              if (!keys.length) return;
              return openDb().then(function (db) {
                if (!db) return;
                try {
                  var tx = db.transaction(STORE_NAME, 'readwrite');
                  var store = tx.objectStore(STORE_NAME);
                  for (var k = 0; k < keys.length; k++) {
                    if (!keepMap[keys[k]]) {
                      store.delete(keys[k]);
                    }
                  }
                } catch (_) {}
              });
            });
          }

          return {
            put: put,
            get: get,
            listKeys: listKeys,
            prune: prune
          };
        })();

        function captureCurrentContentSnapshot() {
          var prof = getActiveMotionProfile();
          var kitCfg = getActiveSoundKitConfig();
          return {
            themeId: String(currentThemeId || ''),
            isCustomText: !!isSceneTextUserModified,
            lang: currentLang,
            title: String(currentThemeTitle || t('daily.defaultThemeTitle') || DEFAULT_THEME_META.title),
            hook: String((SCENES[0] && SCENES[0].text) || ''),
            mainMessage: String((SCENES[1] && SCENES[1].text) || ''),
            steps: [
              String((SCENES[2] && SCENES[2].text) || ''),
              String((SCENES[3] && SCENES[3].text) || ''),
              String((SCENES[4] && SCENES[4].text) || '')
            ],
            cta: String((SCENES[5] && SCENES[5].text) || ''),
            vibe: prof && prof.mood ? prof.mood : 'calm',
            moodSetting: selectedMotionMood || 'auto',
            soundKit: kitCfg && kitCfg.id ? kitCfg.id : 'clean',
            soundKitSetting: selectedSoundKit || 'auto',
            soundVariationSeed: soundVariationSeed || 1,
            palette: currentVisualStyle || 'warm',
            picture: pictureMode,
            pictureSeed: pictureSeed,
            motionPreset: currentMotionPreset,
            icons: SCENES.map(function (s) { return s.icon || 'clock'; })
          };
        }

        function formatHistoryDate(ts) {
          try {
            var d = new Date(ts || Date.now());
            var months = getI18nValue(currentLang, 'history.months');
            if (!Array.isArray(months) || months.length < 12) {
              months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
            }
            var day = d.getDate();
            var mon = months[d.getMonth()] || '';
            var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
            var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
            return day + ' ' + mon + ' · ' + hh + ':' + mm;
          } catch (_) {
            return t('history.today') || 'Hari ini';
          }
        }

        function updateHistoryButtonBadge() {
          if (!historyBtnLabel) return;
          historyBtnLabel.textContent = videoHistoryList.length > 0
            ? (t('buttons.historyWithCount', { count: videoHistoryList.length }) || ('Riwayat (' + videoHistoryList.length + ')'))
            : (t('buttons.history') || 'Riwayat');
        }

        function showHistoryFeedback(msg) {
          if (!historyFeedbackEl) return;
          historyFeedbackEl.textContent = msg;
          historyFeedbackEl.classList.add('is-visible');
          if (historyFeedbackTimer) clearTimeout(historyFeedbackTimer);
          historyFeedbackTimer = setTimeout(function () {
            if (historyFeedbackEl) historyFeedbackEl.classList.remove('is-visible');
            historyFeedbackTimer = null;
          }, 3000);
        }

        function loadVideoHistory() {
          videoHistoryList = [];
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              var raw = window.localStorage.getItem(VIDEO_HISTORY_STORAGE_KEY);
              if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                  videoHistoryList = parsed.filter(function (item) {
                    return item && typeof item.id === 'string' && typeof item.title === 'string';
                  }).slice(0, VIDEO_HISTORY_MAX);
                }
              }
            }
          } catch (_) {
            videoHistoryList = [];
          }
          updateHistoryButtonBadge();
          VideoBlobStore.listKeys().then(function (keys) {
            for (var i = 0; i < keys.length; i++) {
              historyBlobAvailableIds[keys[i]] = true;
            }
            if (isHistoryOpen) {
              renderVideoHistory();
            }
          });
        }

        function persistVideoHistory() {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(VIDEO_HISTORY_STORAGE_KEY, JSON.stringify(videoHistoryList));
            }
          } catch (_) {}
          updateHistoryButtonBadge();
        }

        function saveVideoToHistory(blob, fileName, ext) {
          var snap = captureCurrentContentSnapshot();

          var entryId = 'vid-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
          var entry = {
            id: entryId,
            themeId: snap.themeId,
            isCustomText: snap.isCustomText,
            lang: snap.lang,
            title: snap.title,
            hook: snap.hook,
            mainMessage: snap.mainMessage,
            steps: snap.steps,
            cta: snap.cta,
            vibe: snap.vibe,
            moodSetting: snap.moodSetting,
            soundKit: snap.soundKit,
            soundKitSetting: snap.soundKitSetting,
            soundVariationSeed: snap.soundVariationSeed,
            palette: snap.palette,
            picture: snap.picture,
            pictureSeed: snap.pictureSeed,
            motionPreset: snap.motionPreset,
            icons: snap.icons,
            createdAt: Date.now(),
            status: 'Draft',
            fileName: String(fileName || 'motion-graphic.mp4'),
            ext: ext === 'webm' ? 'webm' : 'mp4'
          };

          videoHistoryList.unshift(entry);
          if (videoHistoryList.length > VIDEO_HISTORY_MAX) {
            var dropped = videoHistoryList.slice(VIDEO_HISTORY_MAX);
            videoHistoryList = videoHistoryList.slice(0, VIDEO_HISTORY_MAX);
            for (var d = 0; d < dropped.length; d++) {
              delete historyBlobMemory[dropped[d].id];
              delete historyBlobAvailableIds[dropped[d].id];
            }
          }

          if (blob) {
            historyBlobMemory[entryId] = blob;
            historyBlobAvailableIds[entryId] = true;
            VideoBlobStore.put(entryId, blob).then(function () {
              var keepIds = videoHistoryList.map(function (it) { return it.id; });
              VideoBlobStore.prune(keepIds);
            });
          }

          persistVideoHistory();
          if (isHistoryOpen) {
            renderVideoHistory();
          }
          return entry;
        }

        function updateHistoryStatus(entryId, nextStatus) {
          if (CONTENT_STATUS_OPTIONS.indexOf(nextStatus) === -1) return;
          for (var i = 0; i < videoHistoryList.length; i++) {
            if (videoHistoryList[i].id === entryId) {
              videoHistoryList[i].status = nextStatus;
              break;
            }
          }
          persistVideoHistory();
          if (isHistoryOpen) {
            renderVideoHistory();
          }
        }

        function openHistoryEntry(entry) {
          if (!entry) return;
          SoundEngine.resumeAsync('Riwayat:Buka').then(function () {
            if (soundEnabled) SoundEngine.startAmbience();
          });

          // Restore mood, sound kit, palette, texts, and icons
          persistMotionMoodSetting(entry.moodSetting || entry.vibe || 'auto');
          persistSoundKitSetting(entry.soundKitSetting || entry.soundKit || 'auto');
          soundVariationSeed = entry.soundVariationSeed || 1;
          pictureSeed = entry.pictureSeed || 1;
          if (entry.motionPreset) applyMotionPreset(entry.motionPreset);

          // Riwayat lama belum menyimpan mode gambar: tampilkan klasik seperti aslinya.
          setPictureMode(entry.picture || 'off');
          var styleKey = VISUAL_STYLES[entry.palette] ? entry.palette : 'warm';
          currentVisualStyle = styleKey;
          if (document.documentElement) {
            if (styleKey === 'warm') {
              document.documentElement.removeAttribute('data-style');
            } else {
              document.documentElement.setAttribute('data-style', styleKey);
            }
          }
          syncVisualFavoriteIndicators();

          var histDate = formatHistoryDate(entry.createdAt);
          currentThemeMetaState = { type: 'history', createdAt: entry.createdAt };
          applyThemeToScenes(
            {
              id: entry.themeId || '',
              title: entry.title,
              duration: '20 ' + (t('export.secLong') || 'detik'),
              hook: entry.hook,
              mainMessage: entry.mainMessage || SCENES[1].defaultText,
              steps: entry.steps && entry.steps.length === 3 ? entry.steps : ['', '', ''],
              cta: entry.cta,
              icons: entry.icons
            },
            t('daily.historyThemeMeta', { date: histDate }) || ('Riwayat · ' + histDate),
            true
          );
          if (entry.isCustomText) {
            isSceneTextUserModified = true;
          }

          if (customThemeInput) {
            customThemeInput.value = entry.title || '';
          }

          refreshThemeMotionProfile();
          setHistoryPanelOpen(false);
          replayAnimation();
          showThemeFeedback(t('daily.historyOpened', { title: entry.title }) || ('Riwayat dibuka: ' + entry.title), false);
        }

        function createVariationFromHistory(entry, triggerBtn) {
          if (!entry || isExportingVideo || isGeneratingVideo) return;

          runVideoGenerationFlow({
            button: triggerBtn || null,
            audioTag: 'Riwayat:Variasi',
            build: function () {
              // Load same theme & texts, then create a fresh visual vibe & sound kit variation
              currentThemeMetaState = { type: 'variation', title: entry.title || '' };
              applyThemeToScenes(
                {
                  id: entry.themeId || '',
                  title: entry.title,
                  duration: '20 ' + (t('export.secLong') || 'detik'),
                  hook: entry.hook,
                  mainMessage: entry.mainMessage || SCENES[1].defaultText,
                  steps: entry.steps && entry.steps.length === 3 ? entry.steps : ['', '', ''],
                  cta: entry.cta
                },
                t('daily.variationThemeMeta', { title: entry.title || '' }) || ('Variasi baru \u00B7 ' + (entry.title || '')),
                true
              );
              if (entry.isCustomText) {
                isSceneTextUserModified = true;
              }

              if (customThemeInput) {
                customThemeInput.value = entry.title || '';
              }

              pickRandomNewMoodAndVisual();
              pickRandomNewSoundKit();
              refreshThemeMotionProfile();

              var activeKitCfg = getActiveSoundKitConfig();
              var styleMetaHist = getLocalizedStyleMeta(currentVisualStyle);
              var motionMetaHist = getMotionPreset(currentMotionPreset);
              var motionNameHist = t('motionPresets.' + currentMotionPreset + '.name') || motionMetaHist.name;
              var soundLabelHist = SOUND_KIT_FEEDBACK_DISPLAY[activeKitCfg ? activeKitCfg.id : 'clean'] || 'Clean';

              SoundEngine.resumeAsync('Riwayat:VariasiSound').then(function () {
                if (typeof SoundEngine.updateAmbienceForKit === 'function') {
                  SoundEngine.updateAmbienceForKit();
                }
                if (soundEnabled) SoundEngine.startAmbience();
                playSoundKit(activeKitCfg.previewSfx, { volMul: 1.0, durMul: 1.0, pitchMul: 1.0, pan: 0 }, 'Variasi Riwayat', 0, false);
              });

              setHistoryPanelOpen(false);
              showThemeFeedback(t('daily.variationCreatedV4', { style: styleMetaHist.name, motion: motionNameHist, sound: soundLabelHist }) || ('Variasi baru dibuat \u2022 Gaya: ' + styleMetaHist.name + ' \u2022 Gerak: ' + motionNameHist + ' \u2022 Suara: ' + soundLabelHist), false);
              return true;
            }
          });
        }

        function redownloadHistoryEntry(entry) {
          if (!entry) return;
          var fileName = entry.fileName || buildVideoFileName(entry.ext || 'mp4');
          var memBlob = historyBlobMemory[entry.id];
          if (memBlob) {
            var memUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
              ? URL.createObjectURL(memBlob)
              : '';
            if (memUrl) {
              triggerLinkDownload(memUrl, fileName);
              setTimeout(function () {
                try { URL.revokeObjectURL(memUrl); } catch (_) {}
              }, 8000);
              showHistoryFeedback(t('history.redownloading', { fileName: fileName }) || ('Mengunduh ulang: ' + fileName));
              return;
            }
          }
          VideoBlobStore.get(entry.id).then(function (storedBlob) {
            if (storedBlob) {
              historyBlobMemory[entry.id] = storedBlob;
              var url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
                ? URL.createObjectURL(storedBlob)
                : '';
              if (url) {
                triggerLinkDownload(url, fileName);
                setTimeout(function () {
                  try { URL.revokeObjectURL(url); } catch (_) {}
                }, 8000);
                showHistoryFeedback(t('history.redownloading', { fileName: fileName }) || ('Mengunduh ulang: ' + fileName));
                return;
              }
            }
            delete historyBlobAvailableIds[entry.id];
            renderVideoHistory();
            showHistoryFeedback(t('history.fileUnavailable') || 'File sudah tidak tersedia. Klik "Buka" lalu "Unduh MP4" untuk membuat ulang.');
          });
        }

        function renderVideoHistory() {
          if (!historyListEl) return;
          while (historyListEl.firstChild) {
            historyListEl.removeChild(historyListEl.firstChild);
          }
          if (historyEmptyState) {
            historyEmptyState.style.display = videoHistoryList.length ? 'none' : '';
          }
          updateHistoryButtonBadge();

          for (var i = 0; i < videoHistoryList.length; i++) {
            (function (entry) {
              var li = document.createElement('li');
              li.className = 'history-card';

              var topRow = document.createElement('div');
              topRow.className = 'history-card-top';

              var titleEl = document.createElement('h3');
              titleEl.className = 'history-card-title';
              titleEl.textContent = entry.title || t('history.untitled') || 'Tanpa judul';

              var dateEl = document.createElement('span');
              dateEl.className = 'history-card-date';
              dateEl.textContent = formatHistoryDate(entry.createdAt);

              topRow.appendChild(titleEl);
              topRow.appendChild(dateEl);
              li.appendChild(topRow);

              if (entry.hook) {
                var hookEl = document.createElement('p');
                hookEl.className = 'history-card-hook';
                hookEl.textContent = '“' + entry.hook + '”';
                li.appendChild(hookEl);
              }

              var vibeName = MOTION_MOOD_DISPLAY[entry.vibe] || 'Calm';
              var soundName = SOUND_KIT_FEEDBACK_DISPLAY[entry.soundKit] || 'Clean';
              var styleMeta = getLocalizedStyleMeta(entry.palette || 'warm');
              var metaEl = document.createElement('p');
              metaEl.className = 'history-card-meta';
              metaEl.textContent = t('history.metaLine', { vibe: vibeName, sound: soundName, style: styleMeta.name }) || ('Vibe: ' + vibeName + ' · Sound: ' + soundName + ' · ' + styleMeta.name);
              li.appendChild(metaEl);

              if (entry.fileName) {
                var fileEl = document.createElement('p');
                fileEl.className = 'history-card-file';
                fileEl.textContent = entry.fileName;
                li.appendChild(fileEl);
              }

              // Content Status Selector: Draft / Siap Posting / Sudah Diposting (canonical stored, localized displayed)
              var statusRow = document.createElement('div');
              statusRow.className = 'history-status-row';
              statusRow.setAttribute('role', 'group');
              statusRow.setAttribute('aria-label', t('history.statusAria', { title: entry.title || 'video' }) || ('Status konten untuk ' + (entry.title || 'video')));

              for (var s = 0; s < CONTENT_STATUS_OPTIONS.length; s++) {
                (function (statusLabel) {
                  var stBtn = document.createElement('button');
                  stBtn.type = 'button';
                  stBtn.className = 'history-status-btn' + ((entry.status || 'Draft') === statusLabel ? ' is-active' : '');
                  stBtn.setAttribute('data-status-val', statusLabel);
                  stBtn.setAttribute('aria-pressed', (entry.status || 'Draft') === statusLabel ? 'true' : 'false');
                  stBtn.textContent = getLocalizedHistoryStatus(statusLabel);
                  safeOn(stBtn, 'click', function () {
                    updateHistoryStatus(entry.id, statusLabel);
                  });
                  statusRow.appendChild(stBtn);
                })(CONTENT_STATUS_OPTIONS[s]);
              }
              li.appendChild(statusRow);

              // Action Buttons: Buka | Buat Ulang Variasi | Unduh Ulang (if file available)
              var actRow = document.createElement('div');
              actRow.className = 'history-card-actions';

              var openBtn = document.createElement('button');
              openBtn.type = 'button';
              openBtn.className = 'btn btn-primary btn-history-act';
              openBtn.textContent = t('buttons.open') || 'Buka';
              safeOn(openBtn, 'click', function () {
                openHistoryEntry(entry);
              });
              actRow.appendChild(openBtn);

              var varBtn = document.createElement('button');
              varBtn.type = 'button';
              varBtn.className = 'btn btn-secondary btn-history-act';
              varBtn.textContent = t('buttons.createVariation') || 'Buat Ulang Variasi';
              safeOn(varBtn, 'click', function () {
                createVariationFromHistory(entry, varBtn);
              });
              actRow.appendChild(varBtn);

              if (historyBlobMemory[entry.id] || historyBlobAvailableIds[entry.id]) {
                var dlBtn = document.createElement('button');
                dlBtn.type = 'button';
                dlBtn.className = 'btn btn-secondary btn-history-act';
                dlBtn.textContent = t('buttons.redownload') || 'Unduh Ulang';
                safeOn(dlBtn, 'click', function () {
                  redownloadHistoryEntry(entry);
                });
                actRow.appendChild(dlBtn);
              }

              li.appendChild(actRow);
              historyListEl.appendChild(li);
            })(videoHistoryList[i]);
          }
        }

        // Paket Posting: Build Natural Ready-to-Post Caption (ID & EN) + 3-5 Halal Hashtags

        // Final Content & Compliance QC (Bilingual Panduan Syariat / Sharia Compliance): ID + EN
        var SHARIA_BLOCK_MSG = 'Tema ini tidak tersedia. Pilih tema yang sesuai panduan aplikasi.';
        var SHARIA_REMOVED_ICONS = [];
        var shariaBlockedAttemptCount = 0;


        function runShariaComplianceAudit() {
          var issues = [];
          var themesChecked = THEME_BANK.length;
          var langsToAudit = ['id', 'en'];

          // 1. Audit seluruh daftar tema (ID & EN)
          for (var l = 0; l < langsToAudit.length; l++) {
            var auditLang = langsToAudit[l];
            for (var ti = 0; ti < THEME_BANK.length; ti++) {
              var th = getLocalizedThemeById(THEME_BANK[ti].id, auditLang) || THEME_BANK[ti];
              var combined = [th.title, th.hook, th.mainMessage, th.cta].concat(th.steps || []).join(' ');
              var tHits = findShariaForbiddenTerms(combined);
              if (tHits.length) {
                issues.push(t('sharia.issueTheme', {
                  title: th.title,
                  lang: auditLang.toUpperCase(),
                  terms: tHits.join(', ')
                }) || ('Tema “' + th.title + '” (' + auditLang.toUpperCase() + ') mengandung istilah terlarang: ' + tHits.join(', ')));
              }
            }
          }

          // 2. Audit seluruh bank ikon (hanya objek benda mati & halal, ID & EN)
          for (var il = 0; il < langsToAudit.length; il++) {
            var iconLang = langsToAudit[il];
            for (var ic = 0; ic < ICON_LIBRARY.length; ic++) {
              var iconDef = ICON_LIBRARY[ic];
              var locIconLabel = getLocalizedIconLabel(iconDef.id, iconLang);
              var iconMeta = (iconDef.id + ' ' + locIconLabel + ' ' + (iconDef.keywords || []).join(' ')).toLowerCase();
              for (var fi = 0; fi < SHARIA_FORBIDDEN_ICON_TERMS.length; fi++) {
                var iTerm = SHARIA_FORBIDDEN_ICON_TERMS[fi];
                var iRe = new RegExp('(^|[^a-z0-9])' + escapeRegexLite(iTerm) + '($|[^a-z0-9])', 'i');
                if (iRe.test(iconMeta)) {
                  issues.push(t('sharia.issueIcon', {
                    label: locIconLabel,
                    lang: iconLang.toUpperCase(),
                    term: iTerm
                  }) || ('Ikon “' + locIconLabel + '” (' + iconLang.toUpperCase() + ') perlu ditinjau (' + iTerm + ')'));
                  break;
                }
              }
            }
          }

          // 3. Audit tema & teks aktif (Hook, Pesan Utama, Langkah 1-3, CTA)
          var titleHits = findShariaForbiddenTerms(currentThemeTitle);
          if (titleHits.length) {
            issues.push(t('sharia.issueActiveTitle', { terms: titleHits.join(', ') }) || ('Judul tema aktif mengandung kata terlarang: ' + titleHits.join(', ')));
          }
          for (var sc = 0; sc < SCENES.length; sc++) {
            var sHits = findShariaForbiddenTerms(SCENES[sc].text);
            if (sHits.length) {
              var scLbl = getLocalizedSceneShortLabel(sc);
              issues.push(t('sharia.issueScene', { scene: scLbl, terms: sHits.join(', ') }) || (scLbl + ' mengandung kata terlarang: ' + sHits.join(', ')));
            }
          }
          // 4. Audit deskripsi Sound Motion Kit (non-musik & tanpa ambience hiburan haram, ID & EN)
          var kitKeys = Object.keys(SOUND_MOTION_KITS);
          for (var kl = 0; kl < langsToAudit.length; kl++) {
            var kitLang = langsToAudit[kl];
            for (var k = 0; k < kitKeys.length; k++) {
              var kitObj = SOUND_MOTION_KITS[kitKeys[k]];
              var kitMeta = getLocalizedSoundKitMeta(kitKeys[k], kitLang);
              var kitHits = findShariaForbiddenTerms((kitMeta.fullName || '') + ' ' + (kitMeta.desc || ''));
              if (kitHits.length) {
                issues.push(t('sharia.issueSoundKit', { kit: kitObj.label + ' (' + kitLang.toUpperCase() + ')', terms: kitHits.join(', ') }) || ('Sound Kit ' + kitObj.label + ' mengandung kata terlarang: ' + kitHits.join(', ')));
              }
            }
          }

          var replacedDetail = t('sharia.replacedThemeDetail') || 'Ide Acara Ulang Tahun Sederhana \u2192 Menyiapkan Hadiah Sederhana untuk Keluarga';
          return {
            safe: issues.length === 0,
            themesChecked: themesChecked,
            replacedThemes: [replacedDetail],
            removedIcons: SHARIA_REMOVED_ICONS,
            iconsChecked: ICON_LIBRARY.length,
            blockedTermsCount: SHARIA_FORBIDDEN_TERMS.length,
            blockedAttempts: shariaBlockedAttemptCount,
            issues: issues
          };
        }

        function renderShariaQcReport() {
          var report = runShariaComplianceAudit();

          if (shariaQcStatusBadge) {
            shariaQcStatusBadge.textContent = report.safe
              ? (t('sharia.badgeSafe') || 'QC Syariat: Aman')
              : (t('sharia.badgeAlert', { count: report.issues.length }) || ('Perlu Perbaikan (' + report.issues.length + ')'));
            setClassState(shariaQcStatusBadge, 'is-alert', !report.safe);
          }

          if (qcThemesCheckedEl) {
            qcThemesCheckedEl.textContent = t('sharia.valThemesChecked', { count: report.themesChecked }) || (report.themesChecked + ' tema siap pakai diperiksa (ID & EN · 0 tema terlarang tersisa)');
          }

          if (qcThemesReplacedEl) {
            qcThemesReplacedEl.textContent = report.replacedThemes.length
              ? (t('sharia.valThemesReplaced', { count: report.replacedThemes.length, details: report.replacedThemes.join('; ') }) || (report.replacedThemes.length + ' tema diganti: ' + report.replacedThemes.join('; ')))
              : (t('sharia.valThemesReplacedNone') || 'Tidak ada tema yang perlu diganti');
          }

          if (qcIconsRemovedEl) {
            qcIconsRemovedEl.textContent = report.removedIcons.length
              ? (t('sharia.valIconsRemoved', { count: report.removedIcons.length, details: report.removedIcons.join(', ') }) || (report.removedIcons.length + ' ikon dihapus: ' + report.removedIcons.join(', ')))
              : (t('sharia.valIconsRemovedNone', { count: report.iconsChecked }) || ('0 ikon dihapus (' + report.iconsChecked + ' ikon objek benda mati lulus audit ID & EN)'));
          }

          if (qcTermsBlockedEl) {
            var blockedTxt = t('sharia.valTermsBlocked', { count: report.blockedTermsCount }) || (report.blockedTermsCount + ' istilah terlarang ID & EN aktif diblokir');
            if (report.blockedAttempts > 0) {
              blockedTxt += t('sharia.valTermsBlockedAttempts', { count: report.blockedAttempts }) || (' \u00B7 ' + report.blockedAttempts + ' input ditolak sesi ini');
            }
            qcTermsBlockedEl.textContent = blockedTxt;
          }

          if (qcAudioCaptionNoteEl) {
            qcAudioCaptionNoteEl.textContent = t('sharia.valAudioCaption') || 'Audio 100% foley non-musik & non-vokal \u00B7 Caption positif (ID & EN) \u00B7 3\u20135 hashtag halal';
          }

          if (qcIssuesListEl) {
            while (qcIssuesListEl.firstChild) {
              qcIssuesListEl.removeChild(qcIssuesListEl.firstChild);
            }
            if (report.issues.length > 0) {
              for (var i = 0; i < report.issues.length; i++) {
                var li = document.createElement('li');
                li.textContent = report.issues[i];
                qcIssuesListEl.appendChild(li);
              }
              qcIssuesListEl.classList.add('is-visible');
            } else {
              qcIssuesListEl.classList.remove('is-visible');
            }
          }
        }

        function buildLocalizedHashtags(title, allText, langOverride, maxCount, groupHint) {
          var tagLimit = typeof maxCount === 'number' && maxCount > 0 ? Math.min(10, Math.round(maxCount)) : 5;
          var lang = langOverride === 'en' || langOverride === 'id' ? langOverride : currentLang;
          var norm = String((title || '') + ' ' + (allText || '')).toLowerCase();
          var cat = mapThemeGroupToTagCategory(groupHint);
          if (!cat) cat = typeof detectThemeCategory === 'function' ? detectThemeCategory(norm) : 'home';
          var tags = [];

          function addTag(tagStr) {
            if (!tagStr) return;
            if (findShariaForbiddenTerms(tagStr.replace(/^#/, '')).length > 0) return;
            for (var i = 0; i < tags.length; i++) {
              if (tags[i].toLowerCase() === tagStr.toLowerCase()) return;
            }
            tags.push(tagStr);
          }

          function addTagGroup(arr) {
            if (!Array.isArray(arr)) return;
            for (var i = 0; i < arr.length; i++) {
              addTag(arr[i]);
            }
          }

          var tagCfg = getI18nValue(lang, 'caption.hashtags');
          var fallbackCfg = lang === 'en'
            ? {
                kitchen: ['#CleanKitchen', '#KitchenTips', '#HomeCooking'],
                kids: ['#CalmParenting', '#KidsRoutine', '#PeacefulHome'],
                finance: ['#HomeBudget', '#SmartShopping', '#SimpleLiving'],
                home: ['#TidyHome', '#HomeReset', '#HomemakingTips'],
                time: ['#TimeManagement', '#DailyRoutine', '#SimpleHabits'],
                usaha: ['#SmallBusiness', '#HomeBusiness', '#BusinessTips'],
                kantor: ['#OfficeWork', '#WorkTips', '#EfficientMeeting'],
                belajar: ['#StudyTips', '#EffectiveStudy', '#StudyNotes'],
                defaults: {
                  kitchen: ['#CleanKitchen', '#KitchenTips', '#HomeCooking', '#DailyRoutine', '#TidyHome'],
                  kids: ['#CalmParenting', '#KidsRoutine', '#PeacefulHome', '#DailyRoutine', '#TidyHome'],
                  finance: ['#HomeBudget', '#SmartShopping', '#SimpleLiving', '#DailyRoutine', '#HomemakingTips'],
                  time: ['#TimeManagement', '#DailyRoutine', '#SimpleHabits', '#TidyHome', '#CalmParenting'],
                  home: ['#TidyHome', '#HomeReset', '#DailyRoutine', '#HomemakingTips', '#CleanKitchen'],
                  usaha: ['#SmallBusiness', '#HomeBusiness', '#BusinessTips', '#StockNotes', '#ProductPhotos', '#ClearPricing', '#BusinessMoney'],
                  kantor: ['#OfficeWork', '#WorkTips', '#EfficientMeeting', '#WorkEmail', '#WorkProductive', '#TidyFolder', '#HandoverNotes'],
                  belajar: ['#StudyTips', '#EffectiveStudy', '#StudyNotes', '#FocusStudy', '#ReviewNotes', '#AskTeacher', '#StudyDesk']
                },
                coreTags: { usaha: '#SmallBusiness', kantor: '#OfficeWork', belajar: '#StudyTips' },
                coreTag: '#DailyRoutine'
              }
            : {
                kitchen: ['#DapurBersih', '#TipsDapur', '#MenuRumahan'],
                kids: ['#ParentingHarian', '#RutinitasAnak', '#KeluargaTenang'],
                finance: ['#KeuanganRumah', '#BelanjaBijak', '#HematHarian'],
                home: ['#RumahRapi', '#BeresRumah', '#TipsRumahTangga'],
                time: ['#ManajemenWaktu', '#RutinitasHalal', '#KebiasaanBaik'],
                usaha: ['#UsahaKecil', '#UsahaRumahan', '#TipsUsaha'],
                kantor: ['#KerjaKantor', '#TipsKerja', '#RapatEfisien'],
                belajar: ['#BelajarEfektif', '#TipsBelajar', '#CatatanBelajar'],
                defaults: {
                  kitchen: ['#DapurBersih', '#TipsDapur', '#MenuRumahan', '#RutinitasHalal', '#RumahRapi'],
                  kids: ['#ParentingHarian', '#RutinitasAnak', '#KeluargaTenang', '#RutinitasHalal', '#RumahRapi'],
                  finance: ['#KeuanganRumah', '#BelanjaBijak', '#HematHarian', '#RutinitasHalal', '#TipsRumahTangga'],
                  time: ['#ManajemenWaktu', '#RutinitasHalal', '#KebiasaanBaik', '#RumahRapi', '#ParentingHarian'],
                  home: ['#RumahRapi', '#BeresRumah', '#RutinitasHalal', '#TipsRumahTangga', '#DapurBersih'],
                  usaha: ['#UsahaKecil', '#UsahaRumahan', '#TipsUsaha', '#CatatStok', '#FotoProduk', '#HargaJelas', '#UangUsaha'],
                  kantor: ['#KerjaKantor', '#TipsKerja', '#RapatEfisien', '#EmailKerja', '#ProduktifKerja', '#RapikanFolder', '#SerahTerima'],
                  belajar: ['#BelajarEfektif', '#TipsBelajar', '#CatatanBelajar', '#Belajar25Menit', '#UlangMateri', '#TanyaGuru', '#MejaBelajar']
                },
                coreTags: { usaha: '#UsahaKecil', kantor: '#KerjaKantor', belajar: '#BelajarFokus' },
                coreTag: '#RutinitasHalal'
              };
          var cfg = (tagCfg && typeof tagCfg === 'object') ? tagCfg : fallbackCfg;

          // Kalau grup tema diketahui (bank tema), pakai itu saja: lebih tepat
          // daripada menebak dari kata kunci yang bisa salah kategori.
          var forcedCat = mapThemeGroupToTagCategory(groupHint);
          if (forcedCat) {
            addTagGroup(cfg[forcedCat] || fallbackCfg[forcedCat]);
          } else
          // Match both ID and EN topic cues for natural halal hashtags
          if (!forcedCat && /(bekal|makan|sarapan|masak|dapur|menu|kulkas|sayur|lauk|kitchen|cook|meal|lunch|breakfast|fridge|pantry|food|dish)/.test(norm)) {
            addTagGroup(cfg.kitchen || fallbackCfg.kitchen);
          }
          if (!forcedCat && /(tidur|anak|balita|rewel|mainan|sekolah|pr|belajar|guru|kid|child|children|toddler|bedtime|toy|school|homework|parent|family|bed)/.test(norm)) {
            addTagGroup(cfg.kids || fallbackCfg.kids);
          }
          if (!forcedCat && /(keuangan|belanja|hemat|anggaran|budget|uang|hadiah|grocer|shop|spend|saving|money|gift|expense)/.test(norm)) {
            addTagGroup(cfg.finance || fallbackCfg.finance);
          }
          if (!forcedCat && /(beres|rapi|rumah|cucian|kamar|meja|setrika|tamu|tidy|clean|laundry|iron|clutter|guest|home|room|corner)/.test(norm)) {
            addTagGroup(cfg.home || fallbackCfg.home);
          }
          if (!forcedCat && /(waktu|pagi|malam|jadwal|15 menit|fokus|produktif|tenang|jeda|prioritas|time|morning|night|schedule|minute|focus|calm|pause|habit|routine)/.test(norm)) {
            addTagGroup(cfg.time || fallbackCfg.time);
          }

          var defaultsMap = (cfg.defaults && typeof cfg.defaults === 'object') ? cfg.defaults : fallbackCfg.defaults;
          var pool = defaultsMap[cat] || defaultsMap.home || fallbackCfg.defaults.home;
          for (var p = 0; p < pool.length && tags.length < tagLimit - 1; p++) {
            addTag(pool[p]);
          }
          var coreTagForCat = (cfg.coreTags && typeof cfg.coreTags[cat] === 'string')
            ? cfg.coreTags[cat]
            : (cfg.coreTag || fallbackCfg.coreTag);
          if (coreTagForCat) addTag(coreTagForCat);
          return tags.slice(0, tagLimit);
        }

        function buildPostingCaption(sourceSnap, langOverride, platform) {
          var captionPlatform = normalizeCaptionPlatform(platform);
          var lang = langOverride === 'en' || langOverride === 'id' ? langOverride : currentLang;
          var snap = sourceSnap || captureCurrentContentSnapshot();

          // If snapshot belongs to a built-in theme (and user didn't overwrite it with custom text),
          // resolve natural copy in the active language so ID <-> EN captions are natively written, never literal translations.
          var resolvedTitle = snap.title;
          var resolvedHook = snap.hook;
          var resolvedMain = snap.mainMessage;
          var resolvedSteps = Array.isArray(snap.steps) ? snap.steps : [];
          var resolvedCta = snap.cta;

          if (!snap.isCustomText && snap.themeId) {
            if (snap.themeId === '__default__') {
              var defScenes = getI18nValue(lang, 'defaultScenes');
              if (Array.isArray(defScenes) && defScenes.length === 6) {
                resolvedTitle = t('daily.defaultThemeTitle', null, lang) || resolvedTitle;
                resolvedHook = defScenes[0];
                resolvedMain = defScenes[1];
                resolvedSteps = [defScenes[2], defScenes[3], defScenes[4]];
                resolvedCta = defScenes[5];
              }
            } else {
              var locTh = getLocalizedThemeById(snap.themeId, lang);
              if (locTh) {
                resolvedTitle = locTh.title;
                resolvedHook = locTh.hook;
                resolvedMain = locTh.mainMessage;
                resolvedSteps = locTh.steps;
                resolvedCta = locTh.cta;
              }
            }
          }

          var fallbackHook = t('caption.fallbackHook', null, lang) || (lang === 'en' ? 'Simple steps to make your daily home routine calmer' : 'Langkah sederhana bikin rutinitas rumah lebih tenang');
          var fallbackCta = t('caption.fallbackCta', null, lang) || (lang === 'en' ? 'Save this to try at home' : 'Simpan untuk dicoba di rumah');

          var safeHook = sanitizeCompliantCaptionLine(resolvedHook || resolvedTitle, fallbackHook);
          var hookLine = ensureSentencePunctuation(safeHook, '.');

          var points = [];
          for (var i = 0; i < resolvedSteps.length; i++) {
            var cleanedStep = sanitizeCompliantCaptionLine(resolvedSteps[i], '');
            if (cleanedStep) {
              points.push((points.length + 1) + '. ' + cleanedStep);
            }
          }
          var safeMain = sanitizeCompliantCaptionLine(resolvedMain, '');
          if (points.length < 2 && safeMain) {
            points.unshift('\u2022 ' + safeMain);
          }

          var safeCta = sanitizeCompliantCaptionLine(resolvedCta, fallbackCta);
          var ctaLine = ensureSentencePunctuation(safeCta, '.');
          var combinedText = [safeHook, safeMain].concat(points).concat([safeCta]).join(' ');
          var themeGroupHint = '';
          if (!snap.isCustomText && snap.themeId) {
            var groupTheme = getLocalizedThemeById(snap.themeId, lang);
            if (groupTheme && groupTheme.group) themeGroupHint = groupTheme.group;
          }
          if (!themeGroupHint && currentThemeMetaState && currentThemeMetaState.group) {
            themeGroupHint = currentThemeMetaState.group;
          }
          var hashtags = buildLocalizedHashtags(
            sanitizeCompliantCaptionLine(resolvedTitle, ''),
            combinedText,
            lang,
            getCaptionPlatformTagCount(captionPlatform),
            themeGroupHint
          );
          var stepLines = points.join('\n');

          if (captionPlatform === 'tiktok') {
            // TikTok: kalimat pertama harus langsung jadi hook, langkah ringkas, tag sedikit.
            var ttBlocks = [hookLine];
            if (stepLines) ttBlocks.push(stepLines);
            ttBlocks.push(ctaLine);
            if (hashtags.length) ttBlocks.push(hashtags.join(' '));
            return ttBlocks.join('\n\n');
          }

          if (captionPlatform === 'shorts') {
            // YouTube Shorts: deskripsi pendek, tanpa daftar angka, tag minimal.
            var shBlocks = [hookLine];
            if (safeMain) shBlocks.push(ensureSentencePunctuation(safeMain, '.'));
            shBlocks.push(ctaLine);
            if (hashtags.length) shBlocks.push(hashtags.join(' '));
            return shBlocks.join('\n\n');
          }

          // Instagram: hook, konteks, langkah bernomor, CTA, tag lebih banyak.
          var blocks = [hookLine];
          if (safeMain) blocks.push(ensureSentencePunctuation(safeMain, '.'));
          if (stepLines) blocks.push(stepLines);
          blocks.push(ctaLine);
          if (hashtags.length) blocks.push(hashtags.join(' '));
          return blocks.join('\n\n');
        }

        function copyTextToClipboard(text) {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(text).then(function () {
              return true;
            }, function () {
              return fallbackCopyText(text);
            });
          }
          return Promise.resolve(fallbackCopyText(text));
        }

        function fallbackCopyText(text) {
          try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-9999px';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            ta.setSelectionRange(0, text.length);
            var ok = document.execCommand && document.execCommand('copy');
            document.body.removeChild(ta);
            return !!ok;
          } catch (_) {
            return false;
          }
        }

        function syncCaptionPlatformUI() {
          for (var i = 0; i < captionPlatformBtns.length; i++) {
            var btn = captionPlatformBtns[i];
            var isActive = String(btn.getAttribute('data-caption-platform')) === captionPlatform;
            setClassState(btn, 'is-active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
          }
        }

        function handleCopyCaptionClick() {
          var captionText = buildPostingCaption(lastExportedCaptionSnapshot || captureCurrentContentSnapshot(), null, captionPlatform);
          copyTextToClipboard(captionText).then(function (ok) {
            if (copyCaptionLabel) {
              copyCaptionLabel.textContent = ok
                ? (t('buttons.captionCopied') || 'Caption disalin')
                : (t('buttons.copyFailed') || 'Gagal menyalin');
            }
            if (ok) {
              showThemeFeedback(t('buttons.captionCopied') || 'Caption disalin', false);
            }
            if (copyCaptionResetTimer) clearTimeout(copyCaptionResetTimer);
            copyCaptionResetTimer = setTimeout(function () {
              if (copyCaptionLabel) copyCaptionLabel.textContent = t('buttons.copyCaptionFull') || 'Salin Caption Lengkap';
              copyCaptionResetTimer = null;
            }, 2600);
          });
        }

        // Cek apakah teks adegan akan terpotong elipsis oleh auto-fit kanvas.
        // Memakai fungsi render yang sama supaya hasilnya identik dengan video.
        var preExportFitCanvas = null;
        function isSceneTextTruncatedForExport(index) {
          var scene = SCENES[index];
          // Gambar naskah mengecilkan teks sampai muat, tidak pernah memotong.
          if (!scene || isPictureMode()) return false;
          var theme = VISUAL_STYLES[currentVisualStyle] || VISUAL_STYLES.warm;
          if (!preExportFitCanvas) {
            preExportFitCanvas = document.createElement('canvas');
            preExportFitCanvas.width = 1080;
            preExportFitCanvas.height = 1920;
          }
          var ctx = preExportFitCanvas.getContext('2d');
          if (!ctx) return false;
          var prevAudit = window.__textFitAuditActive;
          window.__textFitAuditActive = true;
          try {
            window.__lastTextLayout = null;
            drawAnimatedSceneContentCanvas(ctx, scene, index, 3000, theme, false);
            return !!(window.__lastTextLayout && /…$/.test(String(window.__lastTextLayout.text || '').trim()));
          } finally {
            window.__textFitAuditActive = !!prevAudit;
          }
        }

        // Lightweight Pre-Export Quality Checklist (Non-Blocking Warning Before Unduh MP4)
        function runPreExportQualityCheck() {
          var issues = [];
          var fixTab = 'teks';

          // (a) Durasi wajar 10-45 detik (auto-pacing singkat atau VO santai tidak diperingatkan)
          var durSec = TOTAL_DURATION_MS / 1000;
          if (!isFinite(durSec) || durSec < 10 || durSec > 45) {
            issues.push(t('exportCheck.durationOutOfRange', { seconds: durSec.toFixed(1) }) || ('Durasi video di luar rentang wajar 10–45 detik (' + durSec.toFixed(1) + ' dtk).'));
          }

          // (b) Ada Hook, 3 langkah, dan CTA + (c) Teks tidak kosong & tidak terlalu panjang
          var requiredIndices = [0, 2, 3, 4, 5];
          var missingNames = [];
          var tooLongNames = [];
          for (var i = 0; i < requiredIndices.length; i++) {
            var rIdx = requiredIndices[i];
            var reqName = getLocalizedSceneShortLabel(rIdx);
            var txt = String((SCENES[rIdx] && SCENES[rIdx].text) || '').trim().replace(/\s+/g, ' ');
            if (!txt) {
              missingNames.push(reqName);
            } else if (isSceneTextTruncatedForExport(rIdx)) {
              tooLongNames.push(reqName);
            }
          }
          if (missingNames.length) {
            issues.push(t('exportCheck.missingRequired', { fields: missingNames.join(', ') }) || ('Teks wajib masih kosong: ' + missingNames.join(', ') + '.'));
          }
          if (tooLongNames.length) {
            issues.push(t('exportCheck.tooLong', { fields: tooLongNames.join(', ') }) || ('Teks terlalu panjang untuk layar vertikal: ' + tooLongNames.join(', ') + '.'));
          }

          // (c2) Panduan syariat: pastikan tidak ada kata terlarang di tema atau teks scene
          var shariaExportText = [currentThemeTitle].concat(SCENES.map(function (s) { return s.text || ''; })).join(' ');
          var shariaExportHits = findShariaForbiddenTerms(shariaExportText);
          if (shariaExportHits.length) {
            issues.push(t('exportCheck.shariaViolation', { term: shariaExportHits[0] }) || ('Konten mengandung kata yang tidak sesuai panduan aplikasi (' + shariaExportHits[0] + ').'));
          }
          // (d) Audio dan video stream tersedia
          var hasCanvasCapture = typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
          var hasWebCodecs = typeof window !== 'undefined' && typeof window.VideoEncoder === 'function';
          var hasAudioCtx = typeof window !== 'undefined' && (typeof window.AudioContext === 'function' || typeof window.webkitAudioContext === 'function');
          if (!hasCanvasCapture && !hasWebCodecs) {
            issues.push(t('exportCheck.noVideoStream') || 'Stream video tidak tersedia di browser ini.');
            fixTab = 'suara';
          }
          if (!hasAudioCtx) {
            issues.push(t('exportCheck.noAudioStream') || 'Stream audio browser tidak tersedia.');
            fixTab = 'suara';
          } else if (!soundEnabled && !uploadedNarrationBuffer && !uploadedNarrationUrl && !(hasActiveRecordedVoiceOver() && recordedVoiceOverBuffer)) {
            issues.push(t('exportCheck.soundMutedWarn') || 'Suara foley sedang mati (video akan diekspor tanpa audio).');
            if (!missingNames.length && !tooLongNames.length) {
              fixTab = 'suara';
            }
          }

          return {
            ok: issues.length === 0,
            issues: issues,
            fixTab: fixTab
          };
        }

        function showExportCheckBanner(issues, mode, fixTab) {
          pendingExportModeAfterCheck = mode || 'auto';
          lastExportCheckFixTab = fixTab || 'teks';
          if (exportCheckIssues) {
            while (exportCheckIssues.firstChild) {
              exportCheckIssues.removeChild(exportCheckIssues.firstChild);
            }
            for (var i = 0; i < issues.length; i++) {
              var li = document.createElement('li');
              li.textContent = issues[i];
              exportCheckIssues.appendChild(li);
            }
          }
          if (exportCheckBanner) {
            exportCheckBanner.classList.add('is-visible');
          }
        }

        function hideExportCheckBanner() {
          if (exportCheckBanner) {
            exportCheckBanner.classList.remove('is-visible');
          }
        }

        function requestExportWithCheck(mode) {
          if (isExportingVideo) return;
          var check = runPreExportQualityCheck();
          if (check.ok) {
            hideExportCheckBanner();
            exportVideo(mode);
            return;
          }
          showExportCheckBanner(check.issues, mode, check.fixTab);
        }

        function findThemeBankItemById(themeId) {
          if (!themeId) return null;
          for (var i = 0; i < THEME_BANK.length; i++) {
            if (THEME_BANK[i].id === themeId) return THEME_BANK[i];
          }
          return null;
        }

        function handleCreateNewVideo() {
          // Kembali ke layar utama lalu langsung acak ide baru; video, caption,
          // dan riwayat yang sudah ada tidak dihapus.
          setAdvancedPanelOpen(false);
          setHistoryPanelOpen(false);
          hideVideoFeedback();
          hideExportCheckBanner();
          if (customThemeInput) customThemeInput.value = '';
          handleSmartSurpriseMe();
          updateStageScale();
          setTimeout(updateStageScale, 210);
        }

        // =========================================================================
        // SUARA NARASI (VO): satu sumber aktif (unggah atau rekam), durasi ikut VO
        // =========================================================================
        var voiceOverVolume = 1.0;
        var voiceOverSoundKitVolume = 0.75;
        var recordedVoiceOverBuffer = null;
        var recordedVoiceOverUrl = '';
        var recordedVoiceOverDuration = 0;
        var voMediaRecorder = null;
        var voMediaStream = null;
        var voMicSessionActive = false;
        var voRecordedChunks = [];
        var voIsRecording = false;
        var voRecordTimer = null;
        var voRecordStartedAt = 0;
        var voRecordStatusKey = 'empty'; // 'empty' | 'recording' | 'processing' | 'ready' | 'notice' | 'error'
        var voRecordStatusCustomText = '';

        // --- Voice Note per slide: satu klip AudioBuffer per kartu slide ---
        var voSlideClips = [null, null, null, null, null, null];
        var voSlideListEl = null;
        var voSourceNote = null;
        var voPaceCheckBtn = null;
        var voPaceStatus = null;
        var voPaceSpeakSeq = 0;
        var voIsSpeaking = false;
        var voRecordingSceneIdx = -1;
        var voRecordingPending = false;
        var voRecordPendingStop = false;
        var voSlideRecordLimitSec = 30;

        function hasSlideClips() {
          if (!voSlideClips) return false;
          for (var i = 0; i < voSlideClips.length; i++) {
            if (voSlideClips[i]) return true;
          }
          return false;
        }

        function countSlideClips() {
          var n = 0;
          if (!voSlideClips) return 0;
          for (var i = 0; i < voSlideClips.length; i++) {
            if (voSlideClips[i]) n += 1;
          }
          return n;
        }

        function clearSlideClipAt(idx) {
          if (!voSlideClips[idx]) return false;
          voSlideClips[idx] = null;
          return true;
        }

        function clearAllSlideClips() {
          if (!voSlideClips) return;
          for (var i = 0; i < voSlideClips.length; i++) voSlideClips[i] = null;
        }

        // Klip untuk campuran ekspor: dijadwalkan tepat di awal slide masing-masing.
        function getSlideClipsForExport() {
          var out = [];
          for (var i = 0; i < SCENES.length; i++) {
            var clip = voSlideClips[i];
            if (!clip || !clip.buffer) continue;
            out.push({
              buffer: clip.buffer,
              startMs: Math.max(0, SCENES[i].startMs || 0),
              durationSec: clip.durationSec || clip.buffer.duration || 0
            });
          }
          return out;
        }

        function getActiveVoBuffer() {
          if (uploadedNarrationBuffer) return uploadedNarrationBuffer;
          if (recordedVoiceOverBuffer) return recordedVoiceOverBuffer;
          return null;
        }

        function hasActiveVo() {
          return !!getActiveVoBuffer() || hasSlideClips();
        }

        function hasActiveRecordedVoiceOver() {
          return !!(recordedVoiceOverBuffer || recordedVoiceOverUrl || hasSlideClips());
        }

        function getEffectiveSoundKitGain() {
          return (hasActiveVo() || uploadedNarrationUrl) ? voiceOverSoundKitVolume : 1.0;
        }

        function getActiveVoDuckEnvelope() {
          var buf = getActiveVoBuffer();
          if (!buf) return null;
          if (voDuckEnvelope && voDuckEnvelopeBuffer === buf) return voDuckEnvelope;
          voDuckEnvelope = buildDuckingEnvelope(buf, {frameMs: 20, duckDb: -8, attackMs: 60, releaseMs: 250});
          voDuckEnvelopeBuffer = buf;
          return voDuckEnvelope;
        }


        function setVoiceOverAudioSessionType(type) {
          try {
            if (typeof navigator !== 'undefined' && navigator.audioSession) {
              navigator.audioSession.type = type;
            }
          } catch (_) {}
        }

        function stopVoMicStream() {
          if (voMediaStream && typeof voMediaStream.getTracks === 'function') {
            var tracks = voMediaStream.getTracks();
            for (var i = 0; i < tracks.length; i++) {
              try { tracks[i].stop(); } catch (_) {}
            }
          }
          voMediaStream = null;
          voMicSessionActive = false;
          setVoiceOverAudioSessionType('playback');
        }

        function stopVoiceOverPlayback() {
          voIsReplaying = false;
          voClipSceneIdx = -1;
          if (typeof SoundEngine !== 'undefined' && SoundEngine.stopPreviewVo) {
            SoundEngine.stopPreviewVo();
          }
          syncVoiceOverUI();
          renderVoSceneList();
        }

        // Mainkan VO aktif lewat AudioContext (ducking ikut). Hanya buffer
        // (uploadedNarrationBuffer / recordedVoiceOverBuffer), tanpa elemen audio.
        function playActiveVoFrom(offsetSec, endOffsetSec, standalone) {
          var buf = getActiveVoBuffer();
          var offset = typeof offsetSec === 'number' && isFinite(offsetSec) ? Math.max(0, offsetSec) : 0;
          if (buf && typeof SoundEngine !== 'undefined' && SoundEngine.startPreviewVo) {
            var ok = SoundEngine.startPreviewVo(buf, offset, voiceOverVolume, getActiveVoDuckEnvelope(), endOffsetSec, function () {
              if (standalone) voIsReplaying = false;
              voClipSceneIdx = -1;
              syncVoiceOverUI();
              renderVoSceneList();
            });
            if (ok) return true;
          }
          return false;
        }

        function syncRecordedVoiceOverWithPreview(startOffsetSec) {
          var buf = getActiveVoBuffer();
          if (buf) {
            var off = typeof startOffsetSec === 'number' && isFinite(startOffsetSec) ? Math.max(0, startOffsetSec) : 0;
            if (off >= buf.duration) return;
            playActiveVoFrom(off, null, false);
            return;
          }
          // Tanpa VO unggahan: klip voice note slide aktif diputar dari
          // posisi kursor di dalam slide itu.
          if (!hasSlideClips()) return;
          var idx = typeof activeIndex === 'number' && activeIndex >= 0 ? activeIndex : 0;
          var scene = SCENES[idx];
          if (!scene) return;
          var within = Math.max(0, (elapsedMs - scene.startMs) / 1000);
          playSlideClipForScene(idx, within);
        }

        // Putar klip voice note satu slide (pratinjau / tombol Putar).
        function playSlideClipForScene(sceneIdx, offsetSec) {
          var clip = voSlideClips[sceneIdx];
          if (!clip || !clip.buffer) return false;
          if (voIsRecording) return false;
          var dur = clip.durationSec || clip.buffer.duration || 0;
          var off = typeof offsetSec === 'number' && isFinite(offsetSec) ? Math.max(0, offsetSec) : 0;
          if (off >= dur) return false;
          if (typeof SoundEngine === 'undefined' || !SoundEngine.startPreviewVo) return false;
          SoundEngine.unlock();
          var ok = SoundEngine.startPreviewVo(clip.buffer, off, voiceOverVolume, null, null, function () {
            if (voClipSceneIdx === sceneIdx) {
              voIsReplaying = false;
              voClipSceneIdx = -1;
              syncVoiceOverUI();
            }
          });
          if (ok) {
            voIsReplaying = true;
            voClipSceneIdx = sceneIdx;
            syncVoiceOverUI();
            syncSlideDurationLabels();
          }
          return ok;
        }

        // Tombol Putar di kartu slide: putar / hentikan klip slide itu.
        function toggleSlideClipPlayback(sceneIdx) {
          if (voIsReplaying && voClipSceneIdx === sceneIdx) {
            stopVoiceOverPlayback();
            return;
          }
          if (isPlaying) stopPreviewForVoiceCheck();
          if (!playSlideClipForScene(sceneIdx, 0)) {
            setVoRecordStatus('notice', t('voiceOver.voNoSource') || 'Belum ada suara narasi. Rekam atau unggah dulu.');
          }
        }

        function playVoSceneClip(sceneIdx) {
          var buf = getActiveVoBuffer();
          if (!buf || !voBoundariesMs.length) {
            setVoRecordStatus('notice', t('voiceOver.voNoSource') || 'Belum ada suara narasi. Rekam atau unggah dulu.');
            return;
          }
          if (isPlaying) stopPreviewForVoiceCheck();
          SoundEngine.unlock();
          var startMs = Math.max(0, voBoundariesMs[sceneIdx] || 0);
          var endMs = Math.min(Math.round(buf.duration * 1000), (voBoundariesMs[sceneIdx + 1] || voBoundariesMs[voBoundariesMs.length - 1] || 0));
          if (endMs - startMs < 60) return;
          voClipSceneIdx = sceneIdx;
          voIsReplaying = true;
          syncVoiceOverUI();
          renderVoSceneList();
          if (!playActiveVoFrom(startMs / 1000, endMs / 1000, true)) {
            voClipSceneIdx = -1;
            voIsReplaying = false;
            syncVoiceOverUI();
            renderVoSceneList();
          }
        }

        // Hentikan pratinjau video saja (dipakai sebelum memutar klip adegan).
        function stopPreviewForVoiceCheck() {
          if (!isPlaying) return;
          isPlaying = false;
          if (rafId !== null) {
            cancelFrame(rafId);
            rafId = null;
          }
          lastFrameTime = null;
          SoundEngine.stopLiveFoley();
          SoundEngine.stopAmbience(true);
          stopVoiceOverPlayback();
          syncPlayButtonUI();
        }

        function setVoRecordStatus(key, customText) {
          voRecordStatusKey = key || 'empty';
          voRecordStatusCustomText = customText || '';
          syncVoiceOverUI();
        }

        // Perbarui teks di kartu slide tanpa membangun ulang DOM (agar tombol
        // "Tahan untuk Rekam" tidak kehilangan pointer capture saat ditekan).
        function updateSlideRecordingUI() {
          if (!voSlideListEl) return;
          var rows = voSlideListEl.querySelectorAll('[data-vo-slide]');
          for (var r = 0; r < rows.length; r++) {
            var row = rows[r];
            var idx = parseInt(row.getAttribute('data-vo-slide'), 10);
            if (isNaN(idx) || !SCENES[idx]) continue;
            var clip = voSlideClips[idx];
            var isThis = voRecordingSceneIdx === idx;
            var holding = isThis && (voIsRecording || voRecordingPending);
            setClassState(row, 'is-recording', isThis && voIsRecording);
            var holdBtn = row.querySelector('.vo-hold-btn');
            if (holdBtn) {
              // Jangan pernah menonaktifkan tombol yang sedang ditahan: tombol
              // disabled berhenti menerima pointer event sehingga pointerup
              // (stop) bisa hilang. Hanya tombol slide lain yang dimatikan.
              holdBtn.disabled = !isThis && (voIsRecording || voRecordingPending);
              setClassState(holdBtn, 'is-holding', holding);
              if (isThis && (voIsRecording || voRecordingPending)) holdBtn.setAttribute('aria-busy', 'true');
              else holdBtn.removeAttribute('aria-busy');
              var holdText = t('voiceOver.holdToRecord') || 'Tahan untuk Rekam';
              if (holding) {
                var elapsed = voRecordStartedAt ? (Date.now() - voRecordStartedAt) / 1000 : 0;
                holdText = voIsRecording
                  ? (t('voiceOver.holdRecording', { time: formatVoTime(elapsed) }) || ('Merekam… lepas untuk berhenti (' + formatVoTime(elapsed) + ')'))
                  : (t('voiceOver.holdPending') || 'Menyiapkan mikrofon…');
              }
              holdBtn.textContent = holdText;
            }
            var clipRow = row.querySelector('.vo-clip-row');
            if (clipRow) {
              clipRow.hidden = !clip;
              var durEl = row.querySelector('.vo-clip-dur');
              if (durEl && clip) {
                durEl.textContent = (clip.durationSec || 0).toFixed(1) + ' ' + (t('export.secShort') || 'dtk');
              }
              var playBtn = row.querySelector('.vo-clip-btn[data-vo-play]');
              if (playBtn) {
                setClassState(playBtn, 'is-active', voIsReplaying && voClipSceneIdx === idx);
                playBtn.textContent = (voIsReplaying && voClipSceneIdx === idx)
                  ? (t('voiceOver.btnStopReplay') || 'Henti Putar')
                  : (t('voiceOver.clipPlay') || 'Putar');
              }
              var delBtn = row.querySelector('.vo-clip-btn[data-vo-del]');
              if (delBtn) delBtn.textContent = t('voiceOver.clipDelete') || 'Hapus';
            }
            var durLabel = row.querySelector('.vo-slide-dur');
            if (durLabel) durLabel.textContent = buildSlideDurationLabel(idx);
          }
        }

        function syncVoiceOverUI() {
          SoundEngine.setSoundKitGain(getEffectiveSoundKitGain());

          var buf = getActiveVoBuffer();
          var hasVo = !!buf;
          var hasUpload = !!uploadedNarrationBuffer;
          var hasClips = hasSlideClips();

          if (voReplayBtn) {
            voReplayBtn.hidden = !hasVo || voIsRecording;
            voReplayBtn.disabled = !hasVo || voIsRecording;
          }
          if (voReplayBtnLabel) {
            voReplayBtnLabel.textContent = voIsReplaying
              ? (t('voiceOver.btnStopReplay') || 'Henti Putar')
              : (t('voiceOver.btnReplay') || 'Dengar');
          }
          if (narrationClearBtn) {
            narrationClearBtn.hidden = !(hasVo || hasClips) || voIsRecording;
            narrationClearBtn.disabled = voIsRecording;
          }
          if (narrationStatus) {
            setClassState(narrationStatus, 'is-visible', hasVo || hasClips);
          }
          if (narrationStatusName) {
            var durSec = buf && buf.duration ? buf.duration : 0;
            var nameLabel = hasUpload ? uploadedNarrationName : (t('voiceOver.recordedName') || 'Rekaman mikrofon');
            var statusLabel = '';
            if (hasVo) {
              statusLabel = nameLabel + (durSec ? ' · ' + durSec.toFixed(1) + ' ' + (t('export.secShort') || 'dtk') : '');
            } else if (hasClips) {
              statusLabel = t('voiceOver.clipCount', { count: countSlideClips() }) || (countSlideClips() + ' slide terekam');
            }
            narrationStatusName.textContent = statusLabel;
          }
          if (voSourceNote) {
            var sourceText = '';
            if (hasUpload) {
              sourceText = t('voiceOver.sourceUpload', { name: uploadedNarrationName || (t('voiceOver.recordedName') || 'audio') })
                || ('Sumber suara aktif: file unggahan “' + (uploadedNarrationName || 'audio') + '”. Rekaman per slide tidak dipakai.');
            } else if (hasClips) {
              sourceText = t('voiceOver.sourceSlides', { count: countSlideClips(), total: SCENES.length })
                || ('Sumber suara aktif: rekaman per slide (' + countSlideClips() + '/' + SCENES.length + ' slide). File unggahan tidak dipakai.');
            }
            voSourceNote.hidden = !sourceText;
            voSourceNote.textContent = sourceText;
          }
          if (voStateBadge) {
            if (voIsRecording) voStateBadge.textContent = t('voiceOver.stateRecording') || 'Merekam…';
            else if (hasClips) voStateBadge.textContent = t('voiceOver.stateClips', { count: countSlideClips(), total: SCENES.length }) || (countSlideClips() + '/' + SCENES.length + ' slide');
            else if (hasVo && buf && buf.duration) voStateBadge.textContent = buf.duration.toFixed(1) + ' ' + (t('export.secShort') || 'dtk');
            else voStateBadge.textContent = t('voiceOver.stateEmpty') || 'Belum ada';
          }

          if (voRecordStatus) {
            var statusMsg = '';
            setClassState(voRecordStatus, 'is-recording', voRecordStatusKey === 'recording');
            setClassState(voRecordStatus, 'is-ready', voRecordStatusKey === 'ready' || voRecordStatusKey === 'notice');
            setClassState(voRecordStatus, 'is-error', voRecordStatusKey === 'error');
            if (voRecordStatusKey === 'recording') {
              var elapsedSec = voRecordStartedAt ? (Date.now() - voRecordStartedAt) / 1000 : 0;
              statusMsg = t('voiceOver.recordingInProgress', { time: formatVoTime(elapsedSec) }) || ('Sedang merekam… ' + formatVoTime(elapsedSec));
            } else if (voRecordStatusKey === 'processing') {
              statusMsg = t('voiceOver.recordingProcessing') || 'Memproses rekaman suara…';
            } else if (voRecordStatusKey === 'ready') {
              var readyDur = buf && buf.duration ? buf.duration.toFixed(1) : (recordedVoiceOverDuration ? recordedVoiceOverDuration.toFixed(1) : '0.0');
              statusMsg = t('voiceOver.voiceReady', { duration: readyDur }) || ('Suara narasi siap (' + readyDur + ' dtk) · Durasi adegan & ekspor MP4 mengikuti suara ini.');
            } else if (voRecordStatusKey === 'notice') {
              statusMsg = voRecordStatusCustomText;
            } else if (voRecordStatusKey === 'deleted') {
              statusMsg = t('voiceOver.voRemoved') || 'Suara narasi dihapus. Durasi kembali mengikuti jumlah kata.';
            } else if (voRecordStatusKey === 'error') {
              statusMsg = voRecordStatusCustomText || (t('voiceOver.recordingFailed') || 'Rekaman suara tidak dapat dimulai pada perangkat ini.');
            } else {
              statusMsg = t('voiceOver.recordingEmpty') || 'Belum ada suara narasi. Rekam per slide atau unggah file suara.';
            }
            voRecordStatus.textContent = statusMsg;
          }

          updateSlideRecordingUI();

          if (voVolumeVal) voVolumeVal.textContent = Math.round(voiceOverVolume * 100) + '%';
          if (voSoundKitVolumeVal) voSoundKitVolumeVal.textContent = Math.round(voiceOverSoundKitVolume * 100) + '%';
        }

        function pickVoiceOverMimeType() {
          if (typeof window === 'undefined' || typeof window.MediaRecorder !== 'function') return '';
          if (typeof window.MediaRecorder.isTypeSupported !== 'function') return '';
          var candidates = [
            'audio/mp4',
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/ogg;codecs=opus'
          ];
          for (var i = 0; i < candidates.length; i++) {
            try {
              if (window.MediaRecorder.isTypeSupported(candidates[i])) {
                return candidates[i];
              }
            } catch (_) {}
          }
          return '';
        }

        function clearRecordedVoiceOverState() {
          recordedVoiceOverBuffer = null;
          recordedVoiceOverDuration = 0;
          if (recordedVoiceOverUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(recordedVoiceOverUrl); } catch (_) {}
          }
          recordedVoiceOverUrl = '';
        }

        function clearRecordedVoiceOver(showDeletedNotice) {
          clearRecordedVoiceOverState();
          refreshVoiceOverAfterChange(showDeletedNotice ? 'deleted' : 'empty', '');
        }

        // Kembalikan timeline tema/manual persis seperti sebelum VO dipasang.
        function restoreBaseTimelineAfterVo() {
          voTimelineActive = false;
          voBaseDurationMs = 0;
          voBoundariesMs = [];
          voAutoStartsMs = [];
          voSyncNoteKey = '';
          voDuckEnvelope = null;
          voDuckEnvelopeBuffer = null;
          voClipSceneIdx = -1;
          recomputeSlidePacing();
        }

        // Terapkan durasi & batas adegan dari VO aktif (atau kembali ke semula).
        function applyVoFromActiveBuffer() {
          var buf = getActiveVoBuffer();
          if (!buf || !(buf.duration > 0)) {
            restoreBaseTimelineAfterVo();
            return;
          }
          var voEndMs = Math.round(buf.duration * 1000);
          if (voEndMs + 600 > 120000) {
            setVoRecordStatus('error', t('voiceOver.voTooLong') || 'Suara narasi lebih dari 119,4 dtk (batas video 120 dtk). Pilih file yang lebih pendek.');
            return;
          }
          var analysis = detectSceneBreaks(buf, SCENES.length);
          var starts = null;
          var noteKey = '';
          if (analysis.usedSilence && analysis.startsMs && analysis.startsMs.length === SCENES.length) {
            starts = analysis.startsMs.slice();
            noteKey = 'voiceOver.syncDetected';
          } else {
            var weights = SCENES.map(function (sc) {
              return Math.max(1, String(sc.text || '').trim().length);
            });
            starts = proportionalStarts(weights, voEndMs);
            noteKey = 'voiceOver.syncUnclear';
          }
          var boundaries = buildVoBoundaries(starts, voEndMs);
          if (!boundaries) {
            setVoRecordStatus('error', t('voiceOver.voTooLong') || 'Suara narasi lebih dari 119,4 dtk (batas video 120 dtk). Pilih file yang lebih pendek.');
            return;
          }
          if (!voTimelineActive) voBaseDurationMs = TOTAL_DURATION_MS;
          voTimelineActive = true;
          voAutoStartsMs = starts.slice();
          voBoundariesMs = boundaries;
          voSyncNoteKey = noteKey;
          applyTimelineFromBoundaries(boundaries);
          TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          voDuckEnvelope = null;
          voDuckEnvelopeBuffer = null;
          getActiveVoDuckEnvelope();
          if (typeof elapsedMs === 'number' && elapsedMs > TOTAL_DURATION_MS) elapsedMs = 0;
        }

        // Setelah sumber VO berubah: hitung ulang timeline, status, dan daftar.
        function refreshVoiceOverAfterChange(statusKey, customText) {
          stopVoiceOverPlayback();
          if (getActiveVoBuffer()) applyVoFromActiveBuffer();
          else restoreBaseTimelineAfterVo();
          updateVoSceneUI();
          if (statusKey) setVoRecordStatus(statusKey, customText || '');
          if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
        }

        function updateVoSceneUI() {
          if (voSyncNote) {
            if (voTimelineActive && voSyncNoteKey) {
              voSyncNote.hidden = false;
              voSyncNote.textContent = t(voSyncNoteKey) || '';
            } else {
              voSyncNote.hidden = true;
              voSyncNote.textContent = '';
            }
          }
          renderVoSlideList();
          renderVoSceneList();
          syncVoiceOverUI();
        }

        // Label durasi transparan di kartu slide: terkunci ke rekaman atau
        // hasil auto-pacing jumlah kata.
        function formatPacingSeconds(ms) {
          var txt = formatSecondsLabel(Math.max(0, ms));
          return currentLang === 'en' ? txt.replace(',', '.') : txt;
        }

        function buildSlideDurationLabel(idx) {
          var sc = SCENES[idx];
          if (!sc) return '';
          var sec = formatPacingSeconds((sc.endMs || 0) - (sc.startMs || 0));
          var clip = voSlideClips[idx];
          if (clip) {
            return t('voiceOver.slideDurationLocked', { seconds: sec }) || (sec + ' dtk (mengikuti rekaman)');
          }
          if (voTimelineActive) {
            return t('voiceOver.slideDurationFollowsVo', { seconds: sec }) || (sec + ' dtk (ikut narasi)');
          }
          return t('voiceOver.slideDurationAuto', { seconds: sec, words: countWords(sc.text) }) || ('≈ ' + sec + ' dtk (otomatis)');
        }

        // Perbarui label durasi di semua kartu slide setelah timeline berubah.
        function syncSlideDurationLabels() {
          if (!voSlideListEl) return;
          var rows = voSlideListEl.querySelectorAll('[data-vo-slide]');
          for (var r = 0; r < rows.length; r++) {
            var idx = parseInt(rows[r].getAttribute('data-vo-slide'), 10);
            if (isNaN(idx)) continue;
            var durLabel = rows[r].querySelector('.vo-slide-dur');
            if (durLabel) durLabel.textContent = buildSlideDurationLabel(idx);
          }
        }

        // Daftar voice note per slide: teleprompter ringan + tombol tahan rekam.
        function renderVoSlideList() {
          if (!voSlideListEl) return;
          while (voSlideListEl.firstChild) voSlideListEl.removeChild(voSlideListEl.firstChild);

          for (var idx = 0; idx < SCENES.length; idx++) {
            (function (sceneIdx) {
              var scene = SCENES[sceneIdx];
              var item = document.createElement('div');
              item.className = 'vo-slide-item';
              item.setAttribute('data-vo-slide', String(sceneIdx));

              var head = document.createElement('div');
              head.className = 'vo-slide-head';
              var nameEl = document.createElement('span');
              nameEl.className = 'vo-slide-name';
              nameEl.textContent = (sceneIdx + 1) + '. ' + (scene.panelLabel || ('Scene ' + (sceneIdx + 1)));
              var durEl = document.createElement('span');
              durEl.className = 'vo-slide-dur';
              durEl.textContent = buildSlideDurationLabel(sceneIdx);
              head.appendChild(nameEl);
              head.appendChild(durEl);

              var textEl = document.createElement('p');
              textEl.className = 'vo-slide-text';
              var slideText = String(scene.text || '').trim();
              if (slideText) {
                textEl.textContent = slideText;
              } else {
                textEl.textContent = t('voiceOver.slideTextEmpty') || 'Teks slide masih kosong.';
                textEl.className += ' is-empty';
              }

              var holdBtn = document.createElement('button');
              holdBtn.type = 'button';
              holdBtn.className = 'vo-hold-btn';
              holdBtn.setAttribute('data-vo-hold', String(sceneIdx));
              holdBtn.setAttribute('aria-label', t('voiceOver.holdToRecordAria', { scene: sceneIdx + 1 }) || ('Tekan dan tahan untuk merekam suara slide ' + (sceneIdx + 1)));
              holdBtn.textContent = t('voiceOver.holdToRecord') || 'Tahan untuk Rekam';
              bindHoldToRecord(holdBtn, sceneIdx);

              var clipRow = document.createElement('div');
              clipRow.className = 'vo-clip-row';
              var clip = voSlideClips[sceneIdx];
              clipRow.hidden = !clip;

              var clipDur = document.createElement('span');
              clipDur.className = 'vo-clip-dur';
              clipDur.textContent = clip ? ((clip.durationSec || 0).toFixed(1) + ' ' + (t('export.secShort') || 'dtk')) : '';

              var playBtn = document.createElement('button');
              playBtn.type = 'button';
              playBtn.className = 'vo-clip-btn';
              playBtn.setAttribute('data-vo-play', String(sceneIdx));
              playBtn.setAttribute('aria-label', t('voiceOver.clipPlayAria', { scene: sceneIdx + 1 }) || ('Putar rekaman slide ' + (sceneIdx + 1)));
              playBtn.textContent = t('voiceOver.clipPlay') || 'Putar';
              safeOn(playBtn, 'click', function () { toggleSlideClipPlayback(sceneIdx); });

              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'vo-clip-btn';
              delBtn.setAttribute('data-vo-del', String(sceneIdx));
              delBtn.setAttribute('aria-label', t('voiceOver.clipDeleteAria', { scene: sceneIdx + 1 }) || ('Hapus rekaman slide ' + (sceneIdx + 1)));
              delBtn.textContent = t('voiceOver.clipDelete') || 'Hapus';
              safeOn(delBtn, 'click', function () { deleteSlideClip(sceneIdx); });

              clipRow.appendChild(clipDur);
              clipRow.appendChild(playBtn);
              clipRow.appendChild(delBtn);

              item.appendChild(head);
              item.appendChild(textEl);
              item.appendChild(holdBtn);
              item.appendChild(clipRow);
              voSlideListEl.appendChild(item);
            })(idx);
          }
          updateSlideRecordingUI();
        }

        // Hapus rekaman satu slide → durasi slide kembali ke auto-pacing.
        function deleteSlideClip(sceneIdx) {
          if (!clearSlideClipAt(sceneIdx)) return;
          if (voClipSceneIdx === sceneIdx) stopVoiceOverPlayback();
          SoundEngine.unlock();
          updateSlideRecordingUI();
          recomputeSlidePacing();
          syncSlideDurationLabels();
          syncVoiceOverUI();
          if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
          setVoRecordStatus('notice', t('voiceOver.clipDeleted', { scene: sceneIdx + 1 }) || ('Rekaman slide ' + (sceneIdx + 1) + ' dihapus. Durasi slide kembali mengikuti jumlah kata.'));
        }

        function renderVoSceneList() {
          if (!voSceneListEl) return;
          while (voSceneListEl.firstChild) voSceneListEl.removeChild(voSceneListEl.firstChild);
          var hasVo = !!getActiveVoBuffer() && voBoundariesMs.length === SCENES.length + 1;
          voSceneListEl.hidden = !hasVo;
          if (!hasVo) return;

          var title = document.createElement('p');
          title.className = 'vo-scene-title';
          title.textContent = t('voiceOver.sceneListTitle') || 'Batas adegan (mulai suara)';
          voSceneListEl.appendChild(title);

          for (var idx = 0; idx < SCENES.length; idx++) {
            (function (sceneIdx) {
              var row = document.createElement('div');
              row.className = 'vo-scene-row';

              var meta = document.createElement('span');
              meta.className = 'vo-scene-meta';
              var nameEl = document.createElement('span');
              nameEl.className = 'vo-scene-name';
              nameEl.textContent = (sceneIdx + 1) + '. ' + (SCENES[sceneIdx].panelLabel || 'Scene ' + (sceneIdx + 1));
              var startEl = document.createElement('span');
              startEl.className = 'vo-scene-start';
              startEl.textContent = (t('voiceOver.startAt') || 'Mulai ') + (formatSecondsLabel(voBoundariesMs[sceneIdx]) + ' ' + (t('export.secShort') || 'dtk'));
              meta.appendChild(nameEl);
              meta.appendChild(startEl);

              var actions = document.createElement('span');
              actions.className = 'vo-scene-actions';

              if (sceneIdx > 0) {
                var backBtn = document.createElement('button');
                backBtn.type = 'button';
                backBtn.className = 'vo-scene-btn is-nudge';
                backBtn.textContent = t('voiceOver.nudgeBack') || '−0,2 dtk';
                backBtn.setAttribute('aria-label', t('voiceOver.nudgeBackAria', { scene: sceneIdx + 1 }) || 'Majukan batas adegan 0,2 detik');
                safeOn(backBtn, 'click', function () { nudgeVoBoundary(sceneIdx, -200); });
                var fwdBtn = document.createElement('button');
                fwdBtn.type = 'button';
                fwdBtn.className = 'vo-scene-btn is-nudge';
                fwdBtn.textContent = t('voiceOver.nudgeForward') || '+0,2 dtk';
                fwdBtn.setAttribute('aria-label', t('voiceOver.nudgeForwardAria', { scene: sceneIdx + 1 }) || 'Mundurkan batas adegan 0,2 detik');
                safeOn(fwdBtn, 'click', function () { nudgeVoBoundary(sceneIdx, 200); });
                actions.appendChild(backBtn);
                actions.appendChild(fwdBtn);
              }

              var listenBtn = document.createElement('button');
              listenBtn.type = 'button';
              listenBtn.className = 'vo-scene-btn' + (voIsReplaying && voClipSceneIdx === sceneIdx ? ' is-active' : '');
              listenBtn.textContent = t('voiceOver.listenScene') || 'Dengar adegan ini';
              listenBtn.setAttribute('aria-label', t('voiceOver.listenSceneAria', { scene: sceneIdx + 1 }) || 'Dengar suara adegan ini');
              safeOn(listenBtn, 'click', function () { playVoSceneClip(sceneIdx); });
              actions.appendChild(listenBtn);

              row.appendChild(meta);
              row.appendChild(actions);
              voSceneListEl.appendChild(row);
            })(idx);
          }
        }

        // Geser satu batas manual; jaga jarak minimal 0,8 dtk ke tetangga.
        function nudgeVoBoundary(sceneIdx, deltaMs) {
          if (!voTimelineActive || !voBoundariesMs.length) return;
          if (sceneIdx <= 0 || sceneIdx >= voBoundariesMs.length - 1) return;
          var b = voBoundariesMs.slice();
          var minDur = 800;
          var prev = b[sceneIdx - 1];
          var next = b[sceneIdx + 1];
          var target = b[sceneIdx] + deltaMs;
          var lo = prev + minDur;
          var hi = next - minDur;
          if (hi < lo) return;
          target = Math.max(lo, Math.min(hi, target));
          if (target === b[sceneIdx]) return;
          b[sceneIdx] = Math.round(target);
          voBoundariesMs = b;
          voSyncNoteKey = 'voiceOver.syncManual';
          applyTimelineFromBoundaries(b);
          TIMELINE_SFX_CUES = buildDynamicSfxTimeline();
          if (typeof elapsedMs === 'number' && elapsedMs > TOTAL_DURATION_MS) elapsedMs = 0;
          hideExportCheckBanner();
          updateVoSceneUI();
          if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
        }

        // --- Rekam voice note per slide: tahan untuk merekam ---
        // Tap lebih pendek dari ini dianggap salah sentuh dan tidak disimpan.
        var VO_SHORT_TAP_SEC = 0.4;

        // recordingIntentActive = jari masih menekan tombol; activeRecordingToken
        // = nomor sesi. getUserMedia yang baru selesai setelah jari dilepas
        // (mis. dialog izin OS) dibuang memakai token ini, bukan mulai merekam.
        var recordingIntentActive = false;
        var activeRecordingToken = 0;
        var voRecordingLimitForSession = 30;
        var voPointerWatchCleanup = null;

        function stopStreamTracks(stream) {
          if (!stream || typeof stream.getTracks !== 'function') return;
          var tracks = stream.getTracks();
          for (var i = 0; i < tracks.length; i++) {
            try { tracks[i].stop(); } catch (_) {}
          }
        }

        // Jatah rekaman satu slide: maksimal 30 dtk, tetapi total video tetap
        // dijaga di bawah 120 dtk karena slide lain punya durasi sendiri.
        function getSlideRecordLimitSec(sceneIdx) {
          var targets = buildSlidePacingTargets();
          var others = 0;
          for (var i = 0; i < targets.length; i++) {
            if (i !== sceneIdx) others += targets[i];
          }
          var budgetMs = MAX_TOTAL_MS - others - 500;
          return Math.max(1, Math.min(voSlideRecordLimitSec, Math.floor(budgetMs / 1000)));
        }

        // Hentikan perekaman slide yang sedang berjalan (lepas jari, blur,
        // ketukan kedua, atau batas otomatis).
        function stopSlideRecording() {
          if (voRecordTimer) {
            clearInterval(voRecordTimer);
            voRecordTimer = null;
          }
          if (!voIsRecording) return;
          if (voMediaRecorder) {
            if (voMediaRecorder.state && voMediaRecorder.state !== 'inactive') {
              try {
                voMediaRecorder.stop();
                return;
              } catch (_) {}
            }
            // stop() sudah diminta (state langsung 'inactive'): tunggu onstop,
            // jangan reset nomor slide di sini. Dipanggil dua kali (pointerup
            // tombol + penangkap window) tidak boleh menghilangkan clipIdx.
            return;
          }
          voIsRecording = false;
          stopVoMicStream();
          voRecordingSceneIdx = -1;
          syncVoiceOverUI();
        }

        function clearPointerReleaseWatch() {
          if (typeof voPointerWatchCleanup === 'function') {
            try { voPointerWatchCleanup(); } catch (_) {}
          }
          voPointerWatchCleanup = null;
        }

        // Pasang penangkap lepas-jari sekali pakai di window: pointerup di luar
        // tombol, pointercancel (gestur HP), atau blur (pindah aplikasi) tetap
        // menghentikan rekaman.
        function armPointerReleaseWatch(token, pointerId) {
          clearPointerReleaseWatch();
          var cleaned = false;
          var onRelease;
          var onBlur;
          var cleanup = function () {
            if (cleaned) return;
            cleaned = true;
            try { window.removeEventListener('pointerup', onRelease, true); } catch (_) {}
            try { window.removeEventListener('pointercancel', onRelease, true); } catch (_) {}
            try { window.removeEventListener('blur', onBlur, false); } catch (_) {}
          };
          onRelease = function (ev) {
            if (ev && typeof ev.pointerId === 'number' && typeof pointerId === 'number' && ev.pointerId !== pointerId) return;
            cleanup();
            releaseRecordingIntent(token);
          };
          onBlur = function () {
            cleanup();
            releaseRecordingIntent(token);
          };
          try {
            window.addEventListener('pointerup', onRelease, true);
            window.addEventListener('pointercancel', onRelease, true);
            window.addEventListener('blur', onBlur, false);
          } catch (_) {}
          voPointerWatchCleanup = cleanup;
          return cleanup;
        }

        // Lepas jari: matikan intent, lalu hentikan recorder kalau sudah jalan
        // atau biarkan .then membuang stream yang baru selesai izin.
        function releaseRecordingIntent(token) {
          if (typeof token === 'number' && token !== activeRecordingToken) return;
          recordingIntentActive = false;
          voRecordPendingStop = true;
          if (voIsRecording) {
            stopSlideRecording();
            return;
          }
          if (voRecordingPending) return;
        }

        // Satu tombol "Tahan untuk Rekam" per kartu slide. pointerdown mulai
        // merekam, lepas di mana saja menghentikan; touch-action: none di CSS
        // menjaga gestur ini tidak bentrok dengan scroll di HP.
        function bindHoldToRecord(btn, sceneIdx) {
          var started = false;
          var btnToken = 0;

          // Tahan sentuh lama di HP tidak boleh memunculkan menu konteks.
          safeOn(btn, 'contextmenu', function (ev) {
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
          });

          safeOn(btn, 'pointerdown', function (ev) {
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            // Pengaman ganda: kalau status masih merekam, ketukan ini = stop,
            // bukan memulai sesi kedua.
            if (voIsRecording || voRecordingPending) {
              releaseRecordingIntent(activeRecordingToken);
              return;
            }
            if (started) return;
            started = true;
            var pid = ev && typeof ev.pointerId === 'number' ? ev.pointerId : null;
            if (pid !== null && typeof btn.setPointerCapture === 'function') {
              try { btn.setPointerCapture(pid); } catch (_) {}
            }
            beginSlideRecording(sceneIdx, pid);
            btnToken = activeRecordingToken;
          });

          var finish = function () {
            if (!started) return;
            started = false;
            releaseRecordingIntent(btnToken);
          };
          safeOn(btn, 'pointerup', finish);
          safeOn(btn, 'pointercancel', finish);
          safeOn(btn, 'keydown', function (ev) {
            if (ev && (ev.key === ' ' || ev.key === 'Enter') && !ev.repeat && !started) {
              started = true;
              beginSlideRecording(sceneIdx, null);
              btnToken = activeRecordingToken;
            }
          });
          safeOn(btn, 'keyup', function (ev) {
            if (ev && (ev.key === ' ' || ev.key === 'Enter')) finish();
          });
        }

        function readBlobArrayBuffer(blob, onOk, onFail) {
          if (typeof blob.arrayBuffer === 'function') {
            blob.arrayBuffer().then(onOk, onFail);
            return;
          }
          if (typeof FileReader === 'function') {
            var fr = new FileReader();
            fr.onload = function () { onOk(fr.result); };
            fr.onerror = function () { onFail(); };
            fr.readAsArrayBuffer(blob);
            return;
          }
          onFail();
        }

        function beginSlideRecording(sceneIdx, pointerId) {
          if (!SCENES[sceneIdx]) return;

          // Pengaman ganda: status merekam yang tersisa (event stop hilang)
          // dihentikan oleh ketukan berikutnya.
          if (voIsRecording || voRecordingPending) {
            releaseRecordingIntent(activeRecordingToken);
            if (voIsRecording) stopSlideRecording();
            return;
          }

          // Cek dukungan dulu — pesan jelas, tanpa error tak tertangani.
          var hasMediaDevices = typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function';
          var hasRecorder = typeof window !== 'undefined' && typeof window.MediaRecorder === 'function';
          if (!hasMediaDevices || !hasRecorder) {
            setVoRecordStatus('error', t('voiceOver.recordingUnsupported') || 'Perangkat atau browser ini belum mendukung rekaman mikrofon.');
            return;
          }

          var limitSec = getSlideRecordLimitSec(sceneIdx);
          if (limitSec < 1) {
            setVoRecordStatus('error', t('voiceOver.voTooLong') || 'Suara narasi lebih dari 119,4 dtk (batas video 120 dtk). Pilih file yang lebih pendek.');
            return;
          }

          stopVoiceOverPlayback();
          if (voIsSpeaking) stopPaceCheckSpeech();

          activeRecordingToken += 1;
          var token = activeRecordingToken;
          recordingIntentActive = true;
          voRecordPendingStop = false;
          voRecordingPending = true;
          voRecordingSceneIdx = sceneIdx;
          voRecordingLimitForSession = limitSec;
          armPointerReleaseWatch(token, pointerId);

          // Izin mikrofon diminta hanya saat tombol ditekan. Safari iOS:
          // getUserMedia dipanggil sinkron di handler pointer dan audioSession
          // harus 'play-and-record' (mode 'playback' bisa gagal).
          try {
            voMicSessionActive = true;
            setVoiceOverAudioSessionType('play-and-record');
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
              // Jari sudah dilepas (atau sesi dibatalkan) sebelum izin dijawab:
              // matikan track segera, jangan mulai recorder, jangan simpan klip.
              if (token !== activeRecordingToken || !recordingIntentActive || voRecordPendingStop) {
                stopStreamTracks(stream);
                if (token === activeRecordingToken) {
                  voRecordingPending = false;
                  voRecordingSceneIdx = -1;
                  voMediaStream = null;
                  voMicSessionActive = false;
                  setVoiceOverAudioSessionType('playback');
                  clearPointerReleaseWatch();
                  setVoRecordStatus('notice', t('voiceOver.clipPermissionReady') || 'Izin mikrofon aktif. Tahan tombol lagi untuk mulai merekam.');
                }
                return;
              }
              voMediaStream = stream;
              voRecordedChunks = [];
              var mime = pickVoiceOverMimeType();
              var recorder = null;
              try {
                recorder = mime ? new window.MediaRecorder(stream, { mimeType: mime }) : new window.MediaRecorder(stream);
              } catch (_) {
                try {
                  recorder = new window.MediaRecorder(stream);
                } catch (recErr) {
                  voRecordingPending = false;
                  stopVoMicStream();
                  voRecordingSceneIdx = -1;
                  clearPointerReleaseWatch();
                  setVoRecordStatus('error', t('voiceOver.recordingUnsupported') || 'Perangkat atau browser ini belum mendukung rekaman mikrofon.');
                  return;
                }
              }

              voMediaRecorder = recorder;
              voRecordingPending = false;
              voIsRecording = true;
              voRecordStartedAt = Date.now();
              setVoRecordStatus('recording', '');

              recorder.ondataavailable = function (ev) {
                if (ev && ev.data && ev.data.size > 0) {
                  voRecordedChunks.push(ev.data);
                }
              };

              recorder.onerror = function () {
                voIsRecording = false;
                recordingIntentActive = false;
                if (voRecordTimer) {
                  clearInterval(voRecordTimer);
                  voRecordTimer = null;
                }
                stopVoMicStream();
                clearPointerReleaseWatch();
                voRecordingSceneIdx = -1;
                setVoRecordStatus('error', t('voiceOver.recordingFailed') || 'Rekaman suara tidak dapat dimulai pada perangkat ini.');
              };

              recorder.onstop = function () {
                voIsRecording = false;
                recordingIntentActive = false;
                if (voRecordTimer) {
                  clearInterval(voRecordTimer);
                  voRecordTimer = null;
                }
                clearPointerReleaseWatch();
                var sessionLimit = voRecordingLimitForSession;
                var rawElapsedSec = Math.max(0, (Date.now() - voRecordStartedAt) / 1000);
                var elapsedSec = Math.min(sessionLimit, rawElapsedSec);
                // Matikan track segera: indikator mikrofon HP ikut padam.
                stopVoMicStream();
                var clipIdx = voRecordingSceneIdx;
                voRecordingSceneIdx = -1;
                voMediaRecorder = null;
                var chunks = voRecordedChunks;
                voRecordedChunks = [];
                // Salah sentuh / tap singkat: buang, jangan simpan klip.
                if (rawElapsedSec < VO_SHORT_TAP_SEC) {
                  setVoRecordStatus('notice', t('voiceOver.clipShortTap') || 'Tahan tombol lebih lama untuk merekam.');
                  syncVoiceOverUI();
                  return;
                }
                if (!chunks.length) {
                  setVoRecordStatus('notice', t('voiceOver.clipEmpty') || 'Rekaman terlalu pendek. Tekan dan tahan tombol lebih lama.');
                  syncVoiceOverUI();
                  return;
                }
                setVoRecordStatus('processing', '');
                var blobType = (recorder && recorder.mimeType) || 'audio/webm';
                var recBlob = new Blob(chunks, { type: blobType });
                var decodeFail = function () {
                  setVoRecordStatus('error', t('voiceOver.recordingDecodeWarn') || 'Rekaman tersimpan untuk pratinjau, namun browser gagal mendekode audio untuk ekspor MP4. Coba rekam ulang.');
                };
                readBlobArrayBuffer(recBlob, function (arrBuf) {
                  // Durasi klip diambil dari decodeAudioData, bukan timer.
                  SoundEngine.decodeAudioData(arrBuf, function (decodedBuf) {
                    if (!decodedBuf || !(decodedBuf.duration > 0)) {
                      decodeFail();
                      return;
                    }
                    if (decodedBuf.duration < VO_SHORT_TAP_SEC) {
                      setVoRecordStatus('notice', t('voiceOver.clipShortTap') || 'Tahan tombol lebih lama untuk merekam.');
                      syncVoiceOverUI();
                      return;
                    }
                    if (clipIdx < 0 || clipIdx >= voSlideClips.length) {
                      setVoRecordStatus('error', t('voiceOver.recordingFailed') || 'Rekaman suara tidak dapat dimulai pada perangkat ini.');
                      return;
                    }
                    var dur = isFinite(decodedBuf.duration) ? Math.min(decodedBuf.duration, sessionLimit) : elapsedSec;
                    voSlideClips[clipIdx] = { source: decodedBuf, buffer: maskBuffer(decodedBuf, voMaskId), durationSec: dur, mime: blobType };
                    // Satu sumber aktif: rekaman slide menggantikan unggahan utuh.
                    clearUploadedNarrationState();
                    clearRecordedVoiceOverState();
                    refreshVoiceOverAfterChange('notice', '');
                    var sc = SCENES[clipIdx];
                    var slideSec = sc ? formatSecondsLabel(Math.max(0, (sc.endMs || 0) - (sc.startMs || 0))) : (dur + 0.3).toFixed(1);
                    setVoRecordStatus('notice', t('voiceOver.clipReady', { scene: clipIdx + 1, audio: dur.toFixed(1), slide: slideSec })
                      || ('Rekaman slide ' + (clipIdx + 1) + ' tersimpan (' + dur.toFixed(1) + ' dtk) · durasi slide dikunci ' + slideSec + ' dtk.'));
                    hideExportCheckBanner();
                  }, decodeFail);
                }, decodeFail);
              };

              try {
                recorder.start(250);
              } catch (_) {
                recorder.start();
              }

              voRecordTimer = setInterval(function () {
                if (!voIsRecording) return;
                var sec = (Date.now() - voRecordStartedAt) / 1000;
                var limitNow = voRecordingLimitForSession;
                if (sec >= limitNow) {
                  setVoRecordStatus('notice', t('voiceOver.clipLimit', { seconds: limitNow }) || ('Rekaman per slide dibatasi ' + limitNow + ' dtk dan berhenti otomatis.'));
                  stopSlideRecording();
                  return;
                }
                syncVoiceOverUI();
              }, 250);
            }, function (err) {
              if (token === activeRecordingToken) {
                recordingIntentActive = false;
                voRecordingPending = false;
                voRecordingSceneIdx = -1;
              }
              stopVoMicStream();
              clearPointerReleaseWatch();
              var errName = err && err.name ? String(err.name) : '';
              if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
                setVoRecordStatus('error', t('voiceOver.recordingPermissionDenied') || 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser lalu coba lagi.');
              } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
                setVoRecordStatus('error', t('voiceOver.recordingDeviceMissing') || 'Mikrofon tidak ditemukan di perangkat ini.');
              } else {
                setVoRecordStatus('error', t('voiceOver.recordingFailed') || 'Rekaman suara tidak dapat dimulai pada perangkat ini.');
              }
            });
          } catch (_) {
            recordingIntentActive = false;
            voRecordingPending = false;
            voRecordingSceneIdx = -1;
            stopVoMicStream();
            clearPointerReleaseWatch();
            setVoRecordStatus('error', t('voiceOver.recordingUnsupported') || 'Perangkat atau browser ini belum mendukung rekaman mikrofon.');
          }
        }

        function toggleVoiceOverReplay() {
          var buf = getActiveVoBuffer();
          if (!buf || voIsRecording) return;
          if (voIsReplaying || voClipSceneIdx >= 0) {
            stopVoiceOverPlayback();
            return;
          }
          if (isPlaying) stopPreviewForVoiceCheck();
          SoundEngine.unlock();
          voIsReplaying = true;
          syncVoiceOverUI();
          renderVoSceneList();
          if (!playActiveVoFrom(0, null, true)) {
            voIsReplaying = false;
            syncVoiceOverUI();
            renderVoSceneList();
          }
        }

        function buildVoScriptText() {
          var parts = [];
          for (var i = 0; i < SCENES.length; i++) {
            var line = String(SCENES[i].text || '').trim();
            if (line) parts.push(line);
          }
          return parts.join('\n\n');
        }

        // Perintah lengkap untuk agent AI/server: naskah bernomor + aturan jeda
        // yang cocok dengan pendeteksi batas adegan.
        function buildVoAgentText() {
          var parts = buildVoScriptText().split('\n\n').filter(Boolean);
          var script = parts.map(function (line, i) { return (i + 1) + '. ' + line; }).join('\n');
          return t('voiceOver.agentPrompt', { count: parts.length, seconds: Math.round(TOTAL_DURATION_MS / 1000), script: script });
        }

        // Ganti karakter suara: selalu dihitung ulang dari rekaman asli.
        function setVoMask(id) {
          if (voIsRecording || voRecordingPending) return;
          voMaskId = id;
          var btns = voMaskRow ? voMaskRow.querySelectorAll('[data-vo-mask]') : [];
          var name = id;
          for (var b = 0; b < btns.length; b++) {
            var on = btns[b].getAttribute('data-vo-mask') === id;
            setClassState(btns[b], 'is-active', on);
            btns[b].setAttribute('aria-pressed', on ? 'true' : 'false');
            if (on) name = btns[b].textContent.trim();
          }
          var has = hasSlideClips();
          if (has) {
            stopVoiceOverPlayback();
            voSlideClips.forEach(function (clip) { if (clip) clip.buffer = maskBuffer(clip.source, id); });
            hideExportCheckBanner();
            if (isPlaying) syncRecordedVoiceOverWithPreview(elapsedMs / 1000);
          }
          setVoRecordStatus('notice', t(has ? 'voiceOver.maskReady' : 'voiceOver.maskNext', { name: name }));
        }

        function copyVoScriptToClipboard(forAgent) {
          var text = forAgent ? buildVoAgentText() : buildVoScriptText();
          var doneMsg = forAgent ? t('voiceOver.copyAgentDone') : t('voiceOver.copyDone') || 'Naskah disalin. Buat suaranya (rekam/TTS), lalu unggah di sini.';
          var fallback = function () {
            if (voScriptFallback) {
              voScriptFallback.hidden = false;
              voScriptFallback.value = text;
              try {
                voScriptFallback.focus();
                voScriptFallback.select();
              } catch (_) {}
            }
            setVoRecordStatus('notice', t('voiceOver.copyFallback') || 'Clipboard tidak tersedia. Teks sudah dipilih — salin manual.');
          };
          SoundEngine.unlock();
          SoundEngine.play('click', false);
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
              navigator.clipboard.writeText(text).then(function () {
                setVoRecordStatus('notice', doneMsg);
              }, fallback);
              return;
            } catch (_) {}
          }
          fallback();
        }

        // Hapus sumber VO yang sedang aktif (unggahan atau rekaman).
        function clearActiveVoiceOver() {
          clearUploadedNarrationState();
          clearRecordedVoiceOverState();
          clearAllSlideClips();
          refreshVoiceOverAfterChange('deleted', '');
          hideExportCheckBanner();
        }

        // =========================================================================
        // CEK TEMPO BACA (PRATINJAU) — speechSynthesis, bukan Voice Over.
        // Suara pratinjau hanya keluar dari perangkat dan tidak masuk ke MP4.
        // =========================================================================
        function stopPaceCheckSpeech() {
          voPaceSpeakSeq += 1;
          voIsSpeaking = false;
          try {
            if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
              window.speechSynthesis.cancel();
            }
          } catch (_) {}
          if (voPaceStatus) {
            voPaceStatus.hidden = true;
            voPaceStatus.textContent = '';
          }
          if (voPaceCheckBtn) voPaceCheckBtn.textContent = t('voiceOver.paceCheckBtn') || 'Cek Tempo Baca (Pratinjau)';
        }

        function startPaceCheck() {
          SoundEngine.unlock();
          if (voIsSpeaking) {
            stopPaceCheckSpeech();
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.ttsStopped') || 'Pratinjau teks-ke-suara dihentikan.';
            }
            return;
          }
          var texts = [];
          for (var i = 0; i < SCENES.length; i++) {
            var line = String(SCENES[i].text || '').trim();
            if (line) texts.push(line);
          }
          if (!texts.length) {
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.paceCheckEmpty') || 'Belum ada teks slide untuk dibaca.';
            }
            return;
          }
          // QC Syariat tetap berlaku: teks dengan istilah terlarang tidak dibacakan.
          var hits = findShariaForbiddenTerms(texts.join(' '));
          if (hits.length) {
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.paceCheckBlocked', { terms: hits.join(', ') })
                || ('Cek tempo diblokir QC Syariat: teks mengandung istilah terlarang (' + hits.join(', ') + ').');
            }
            return;
          }
          if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.ttsUnsupported') || 'Browser ini belum mendukung pratinjau teks-ke-suara.';
            }
            return;
          }
          try {
            window.speechSynthesis.cancel();
            var seq = voPaceSpeakSeq + 1;
            voPaceSpeakSeq = seq;
            voIsSpeaking = true;
            var utter = new window.SpeechSynthesisUtterance(texts.join('. '));
            utter.lang = currentLang === 'en' ? 'en-US' : 'id-ID';
            utter.rate = 1;
            utter.onend = function () {
              if (voPaceSpeakSeq !== seq) return;
              voIsSpeaking = false;
              if (voPaceCheckBtn) voPaceCheckBtn.textContent = t('voiceOver.paceCheckBtn') || 'Cek Tempo Baca (Pratinjau)';
              if (voPaceStatus) {
                voPaceStatus.hidden = false;
                voPaceStatus.textContent = t('voiceOver.ttsStopped') || 'Pratinjau teks-ke-suara dihentikan.';
              }
            };
            utter.onerror = function () {
              if (voPaceSpeakSeq !== seq) return;
              voIsSpeaking = false;
              if (voPaceCheckBtn) voPaceCheckBtn.textContent = t('voiceOver.paceCheckBtn') || 'Cek Tempo Baca (Pratinjau)';
            };
            window.speechSynthesis.speak(utter);
            if (voPaceCheckBtn) voPaceCheckBtn.textContent = t('voiceOver.paceCheckStop') || 'Hentikan Cek Tempo';
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.ttsPlaying') || 'Memutar pratinjau teks-ke-suara (tidak masuk MP4)…';
            }
          } catch (_) {
            voIsSpeaking = false;
            if (voPaceStatus) {
              voPaceStatus.hidden = false;
              voPaceStatus.textContent = t('voiceOver.ttsUnsupported') || 'Browser ini belum mendukung pratinjau teks-ke-suara.';
            }
          }
        }

        function bindVoiceOverControls() {
          safeOn(voCopyScriptBtn, 'click', function () { copyVoScriptToClipboard(false); });
          safeOn(voCopyAgentBtn, 'click', function () { copyVoScriptToClipboard(true); });
          safeOn(voMaskRow, 'click', function (ev) {
            var btn = ev.target && ev.target.closest ? ev.target.closest('[data-vo-mask]') : null;
            if (btn) setVoMask(btn.getAttribute('data-vo-mask'));
          });

          safeOn(voPaceCheckBtn, 'click', startPaceCheck);

          safeOn(voReplayBtn, 'click', function () {
            toggleVoiceOverReplay();
          });

          safeOn(voVolumeSlider, 'input', function () {
            var raw = parseInt(voVolumeSlider.value, 10);
            voiceOverVolume = isNaN(raw) ? 1 : Math.max(0, Math.min(1, raw / 100));
            if (SoundEngine.setPreviewVoVolume) SoundEngine.setPreviewVoVolume(voiceOverVolume);
            syncVoiceOverUI();
          });

          safeOn(voSoundKitVolumeSlider, 'input', function () {
            var raw = parseInt(voSoundKitVolumeSlider.value, 10);
            voiceOverSoundKitVolume = isNaN(raw) ? 75 : Math.max(0, Math.min(1, raw / 100));
            syncVoiceOverUI();
            hideExportCheckBanner();
          });

          updateVoSceneUI();
        }

        // =========================================================================
        // BILINGUAL UI SWITCHER & PWA / OFFLINE STATUS BANNER + SERVICE WORKER
        // =========================================================================
        var PWA_IOS_DISMISSED_KEY = 'mg_studio_pwa_ios_dismissed_v1';
        var deferredPwaInstallPrompt = null;
        var pwaInstallDismissed = false;
        var pwaIosHintDismissed = false;
        var pwaUpdateWaitingWorker = null;
        var pwaUpdateDismissed = false;
        var pwaSwReloading = false;
        var pwaBannerMode = 'none'; // 'none' | 'offline' | 'online' | 'update' | 'install' | 'ios-install'
        var pwaOnlineFlashTimer = null;

        try {
          if (typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(PWA_IOS_DISMISSED_KEY) === '1') {
            pwaIosHintDismissed = true;
          }
        } catch (_) {}

        function isRunningStandalonePwa() {
          try {
            if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
              return true;
            }
            if (typeof navigator !== 'undefined' && navigator.standalone === true) {
              return true;
            }
          } catch (_) {}
          return false;
        }


        // Ajakan pasang aplikasi hanya muncul di menu Lainnya agar layar utama ringkas.
        function isMoreMenuOpen() {
          var menu = document.getElementById('dailyMoreOptions');
          return !!(menu && menu.open);
        }

        function renderPwaStatusBanner() {
          if (!pwaStatusBanner || !pwaStatusText) return;
          var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

          if (isOffline) {
            pwaBannerMode = 'offline';
            pwaStatusText.textContent = t('pwa.offlineNotice') || 'Mode offline aktif · Reel Studio tetap berjalan lokal di browser.';
            setClassState(pwaStatusBanner, 'is-offline', true);
            setClassState(pwaStatusBanner, 'is-visible', true);
            if (pwaStatusActions) pwaStatusActions.style.display = 'none';
            return;
          }

          if (pwaBannerMode === 'online') {
            pwaStatusText.textContent = t('pwa.onlineRestored') || 'Koneksi internet tersambung kembali.';
            setClassState(pwaStatusBanner, 'is-offline', false);
            setClassState(pwaStatusBanner, 'is-visible', true);
            if (pwaStatusActions) pwaStatusActions.style.display = 'none';
            return;
          }

          if (pwaUpdateWaitingWorker && !pwaUpdateDismissed) {
            pwaBannerMode = 'update';
            pwaStatusText.textContent = t('pwa.updateAvailable') || 'Pembaruan Reel Studio tersedia.';
            setClassState(pwaStatusBanner, 'is-offline', false);
            setClassState(pwaStatusBanner, 'is-visible', true);
            if (pwaStatusActions) pwaStatusActions.style.display = '';
            if (pwaInstallBtn) {
              pwaInstallBtn.style.display = '';
              pwaInstallBtn.textContent = t('pwa.updateReloadBtn') || 'Perbarui';
            }
            if (pwaDismissBtn) {
              pwaDismissBtn.textContent = t('pwa.dismissBtn') || 'Nanti';
            }
            return;
          }

          if (isMoreMenuOpen() && !isRunningStandalonePwa() && deferredPwaInstallPrompt && !pwaInstallDismissed) {
            pwaBannerMode = 'install';
            pwaStatusText.textContent = t('pwa.installPrompt') || 'Pasang Reel Studio di layar utama agar lebih cepat dibuka setiap hari.';
            setClassState(pwaStatusBanner, 'is-offline', false);
            setClassState(pwaStatusBanner, 'is-visible', true);
            if (pwaStatusActions) pwaStatusActions.style.display = '';
            if (pwaInstallBtn) {
              pwaInstallBtn.style.display = '';
              pwaInstallBtn.textContent = t('pwa.installBtn') || 'Pasang';
            }
            if (pwaDismissBtn) {
              pwaDismissBtn.textContent = t('pwa.dismissBtn') || 'Nanti';
            }
            return;
          }

          if (isMoreMenuOpen() && !isRunningStandalonePwa() && isIosSafariBrowser() && !pwaIosHintDismissed) {
            pwaBannerMode = 'ios-install';
            pwaStatusText.textContent = t('pwa.iosInstallHint') || 'Di Safari iPhone/iPad: tekan Bagikan lalu pilih Tambahkan ke Layar Utama.';
            setClassState(pwaStatusBanner, 'is-offline', false);
            setClassState(pwaStatusBanner, 'is-visible', true);
            if (pwaStatusActions) pwaStatusActions.style.display = '';
            if (pwaInstallBtn) pwaInstallBtn.style.display = 'none';
            if (pwaDismissBtn) {
              pwaDismissBtn.textContent = t('pwa.dismissBtn') || 'Nanti';
            }
            return;
          }

          pwaBannerMode = 'none';
          setClassState(pwaStatusBanner, 'is-visible', false);
        }

        function registerPwaServiceWorker() {
          if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
          if (!('serviceWorker' in navigator)) return;
          try {
            var proto = window.location ? window.location.protocol : '';
            if (proto !== 'https:' && proto !== 'http:') return;
          } catch (_) {
            return;
          }

          var doRegister = function () {
            try {
              navigator.serviceWorker.register('./sw.js', { scope: './' }).then(function (reg) {
                if (!reg) return;
                if (reg.waiting && navigator.serviceWorker.controller) {
                  pwaUpdateWaitingWorker = reg.waiting;
                  pwaUpdateDismissed = false;
                  renderPwaStatusBanner();
                }
                reg.addEventListener('updatefound', function () {
                  var nextWorker = reg.installing;
                  if (!nextWorker) return;
                  nextWorker.addEventListener('statechange', function () {
                    if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
                      pwaUpdateWaitingWorker = nextWorker;
                      pwaUpdateDismissed = false;
                      renderPwaStatusBanner();
                    }
                  });
                });
              }).catch(function () {
                // Silent fallback if SW is unavailable in restricted preview environments
              });

              navigator.serviceWorker.addEventListener('controllerchange', function () {
                if (pwaSwReloading || isExportingVideo) return;
                pwaSwReloading = true;
                try {
                  window.location.reload();
                } catch (_) {}
              });
            } catch (_) {}
          };

          if (document.readyState === 'complete') {
            doRegister();
          } else {
            safeOn(window, 'load', doRegister);
          }
        }

        function bindPwaAndOfflineHandlers() {
          safeOn(window, 'offline', function () {
            if (pwaOnlineFlashTimer) {
              clearTimeout(pwaOnlineFlashTimer);
              pwaOnlineFlashTimer = null;
            }
            renderPwaStatusBanner();
          });

          safeOn(window, 'online', function () {
            pwaBannerMode = 'online';
            renderPwaStatusBanner();
            if (pwaOnlineFlashTimer) clearTimeout(pwaOnlineFlashTimer);
            pwaOnlineFlashTimer = setTimeout(function () {
              pwaBannerMode = 'none';
              pwaOnlineFlashTimer = null;
              renderPwaStatusBanner();
            }, 3400);
          });

          safeOn(document.getElementById('dailyMoreOptions'), 'toggle', renderPwaStatusBanner);
          safeOn(window, 'beforeinstallprompt', function (e) {
            if (e && typeof e.preventDefault === 'function') {
              e.preventDefault();
            }
            deferredPwaInstallPrompt = e;
            pwaInstallDismissed = false;
            renderPwaStatusBanner();
          });

          safeOn(window, 'appinstalled', function () {
            deferredPwaInstallPrompt = null;
            pwaInstallDismissed = true;
            renderPwaStatusBanner();
            showThemeFeedback(t('pwa.installedToast') || 'Reel Studio berhasil dipasang di perangkat Anda.', false);
          });

          safeOn(pwaInstallBtn, 'click', function () {
            if (pwaBannerMode === 'update' && pwaUpdateWaitingWorker) {
              try {
                pwaUpdateWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
              } catch (_) {
                try { window.location.reload(); } catch (__) {}
              }
              return;
            }
            if (!deferredPwaInstallPrompt) return;
            try {
              deferredPwaInstallPrompt.prompt();
              if (deferredPwaInstallPrompt.userChoice && typeof deferredPwaInstallPrompt.userChoice.then === 'function') {
                deferredPwaInstallPrompt.userChoice.then(function () {
                  deferredPwaInstallPrompt = null;
                  renderPwaStatusBanner();
                });
              }
            } catch (_) {
              deferredPwaInstallPrompt = null;
              renderPwaStatusBanner();
            }
          });

          safeOn(pwaDismissBtn, 'click', function () {
            if (pwaBannerMode === 'update') {
              pwaUpdateDismissed = true;
            } else if (pwaBannerMode === 'ios-install') {
              pwaIosHintDismissed = true;
              try {
                if (typeof window !== 'undefined' && window.localStorage) {
                  window.localStorage.setItem(PWA_IOS_DISMISSED_KEY, '1');
                }
              } catch (_) {}
            } else {
              pwaInstallDismissed = true;
            }
            renderPwaStatusBanner();
          });

          registerPwaServiceWorker();
          renderPwaStatusBanner();
        }

        function rebuildPreviewModalNote() {
          if (!previewModalNote) return;
          while (previewModalNote.firstChild) {
            previewModalNote.removeChild(previewModalNote.firstChild);
          }
          var beforeTxt = t('stage.previewModalNoteBefore') || 'Di Safari iPad, tekan lama pada gambar di bawah lalu pilih ';
          var strongTxt = t('stage.previewModalNoteStrong') || 'Simpan ke Foto';
          var afterTxt = t('stage.previewModalNoteAfter') || ' jika unduhan tidak otomatis tersimpan.';
          previewModalNote.appendChild(document.createTextNode(beforeTxt));
          var strongEl = document.createElement('strong');
          strongEl.textContent = strongTxt;
          previewModalNote.appendChild(strongEl);
          previewModalNote.appendChild(document.createTextNode(afterTxt));
        }

        function syncLocalizedDefaultPresetsAndScenes(shouldRefreshActiveContent) {
          var locHooks = getI18nValue(currentLang, 'defaultHookPresets');
          if (Array.isArray(locHooks) && locHooks.length === HOOK_PRESETS.length) {
            for (var h = 0; h < HOOK_PRESETS.length; h++) {
              if (locHooks[h] && locHooks[h].text) {
                HOOK_PRESETS[h].text = locHooks[h].text;
                if (Array.isArray(locHooks[h].lines)) {
                  HOOK_PRESETS[h].lines = locHooks[h].lines;
                }
              }
            }
          }

          var panelLabels = getI18nValue(currentLang, 'studio.scenePanelLabels');
          var defScenes = getI18nValue(currentLang, 'defaultScenes');
          for (var i = 0; i < SCENES.length; i++) {
            if (Array.isArray(panelLabels) && panelLabels[i]) {
              SCENES[i].panelLabel = panelLabels[i];
            }
            // Label waktu selalu dari batas adegan nyata (auto-pacing / VO /
            // durasi manual), bukan string i18n statis 20 dtk yang bisa
            // menyesatkan saat total bukan 20 dtk.
            if (isFinite(SCENES[i].startMs) && isFinite(SCENES[i].endMs)) {
              SCENES[i].timeRange = formatSecondsLabel(SCENES[i].startMs) + '\u2013' + formatSecondsLabel(SCENES[i].endMs) + ' dtk';
            }
            if (Array.isArray(defScenes) && defScenes[i]) {
              SCENES[i].defaultText = defScenes[i];
            }
            if (i === 0 && HOOK_PRESETS[0] && Array.isArray(HOOK_PRESETS[0].lines)) {
              SCENES[0].defaultLines = HOOK_PRESETS[0].lines;
            }
          }
          // Durasi bisa bukan 20 dtk (mis. Blueprint 30 dtk); hitung ulang
          // label waktu supaya tidak kembali ke angka tema dasar.
          applyTimelineKeepingVo(TOTAL_DURATION_MS);

          if (!shouldRefreshActiveContent) return;

          // If the active video uses the initial default or a built-in theme and hasn't been manually overwritten,
          // re-apply its localized version cleanly when switching ID <-> EN.
          if (!isSceneTextUserModified && currentThemeId === '__default__') {
            currentThemeTitle = t('daily.defaultThemeTitle') || DEFAULT_THEME_META.title;
            currentThemeDuration = t('daily.defaultThemeDuration') || '15 menit';
            var hookPreset = HOOK_PRESETS[currentHookIndex] || HOOK_PRESETS[0];
            SCENES[0].text = hookPreset ? hookPreset.text : SCENES[0].defaultText;
            for (var d = 1; d < SCENES.length; d++) {
              SCENES[d].text = SCENES[d].defaultText;
            }
            setActiveThemeBanner(currentThemeTitle, t('daily.defaultThemeMeta') || DEFAULT_THEME_META.meta);
            updateAllScenesDOM();
          } else if (!isSceneTextUserModified && currentThemeId && findThemeBankItemById(currentThemeId)) {
            var locTheme = getLocalizedThemeById(currentThemeId, currentLang);
            if (locTheme) {
              currentThemeTitle = locTheme.title;
              currentThemeDuration = locTheme.duration;
              SCENES[0].text = locTheme.hook;
              SCENES[1].text = locTheme.mainMessage;
              SCENES[2].text = locTheme.steps[0] || '';
              SCENES[3].text = locTheme.steps[1] || '';
              SCENES[4].text = locTheme.steps[2] || '';
              SCENES[5].text = locTheme.cta;
              var metaStr = locTheme.duration + ' \u00B7 ' + getThemeGroupLabel(locTheme.group);
              if (currentThemeMetaState && currentThemeMetaState.type === 'bankIndex') {
                metaStr = t('daily.bankThemeMeta', {
                  duration: locTheme.duration,
                  index: currentThemeMetaState.index,
                  total: currentThemeMetaState.total || THEME_BANK.length
                }) || metaStr;
              } else if (currentThemeMetaState && currentThemeMetaState.type === 'queue') {
                metaStr = locTheme.duration + ' \u00B7 ' + getThemeGroupLabel(locTheme.group) + ' \u00B7 ' + getLocalizedQueueDay(currentThemeMetaState.dayIndex || 0);
              }
              setActiveThemeBanner(currentThemeTitle, metaStr);
              updateAllScenesDOM();
            }
          } else if (currentThemeMetaState) {
            if (currentThemeMetaState.type === 'custom') {
              setActiveThemeBanner(currentThemeTitle, t('daily.customThemeMeta') || '15\u201330 menit \u00B7 Tema Kustom');
            } else if (currentThemeMetaState.type === 'ownScript') {
              setActiveThemeBanner(currentThemeTitle, t('daily.ownScriptMeta') || 'Naskah sendiri');
            } else if (currentThemeMetaState.type === 'history') {
              var hDate = formatHistoryDate(currentThemeMetaState.createdAt);
              setActiveThemeBanner(currentThemeTitle, t('daily.historyThemeMeta', { date: hDate }) || ('Riwayat \u00B7 ' + hDate));
            } else if (currentThemeMetaState.type === 'variation') {
              setActiveThemeBanner(currentThemeTitle, t('daily.variationThemeMeta', { title: currentThemeMetaState.title || currentThemeTitle }) || ('Variasi baru \u00B7 ' + currentThemeTitle));
            } else if (currentThemeMetaState.type === 'favorite') {
              var fDur = currentThemeMetaState.duration || currentThemeDuration || '15 menit';
              setActiveThemeBanner(currentThemeTitle, t('daily.favoriteThemeMeta', { duration: fDur }) || (fDur + ' \u00B7 Tema Favorit'));
            }
          }
          // Teks bisa baru saja diganti versi bahasa aktif → hitung ulang pacing.
          if (typeof recomputeSlidePacing === 'function') recomputeSlidePacing();
          if (typeof renderVoSlideList === 'function') renderVoSlideList();
        }

        function applyStaticDomTranslations() {
          var textNodes = document.querySelectorAll('[data-i18n]');
          for (var i = 0; i < textNodes.length; i++) {
            var el = textNodes[i];
            var key = el.getAttribute('data-i18n');
            var tr = t(key);
            if (tr) {
              el.textContent = tr;
            }
          }

          var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
          for (var a = 0; a < ariaNodes.length; a++) {
            var aEl = ariaNodes[a];
            var aKey = aEl.getAttribute('data-i18n-aria');
            var aTr = t(aKey);
            if (aTr) {
              aEl.setAttribute('aria-label', aTr);
            }
          }

          var phNodes = document.querySelectorAll('[data-i18n-placeholder]');
          for (var p = 0; p < phNodes.length; p++) {
            var pEl = phNodes[p];
            var pKey = pEl.getAttribute('data-i18n-placeholder');
            var pTr = t(pKey);
            if (pTr) {
              pEl.setAttribute('placeholder', pTr);
            }
          }

          var titleNodes = document.querySelectorAll('[data-i18n-title]');
          for (var tt = 0; tt < titleNodes.length; tt++) {
            var tEl = titleNodes[tt];
            var tKey = tEl.getAttribute('data-i18n-title');
            var tTr = t(tKey);
            if (tTr) {
              tEl.setAttribute('title', tTr);
            }
          }

          var altNodes = document.querySelectorAll('[data-i18n-alt]');
          for (var m = 0; m < altNodes.length; m++) {
            var mEl = altNodes[m];
            var mKey = mEl.getAttribute('data-i18n-alt');
            var mTr = t(mKey);
            if (mTr) {
              mEl.setAttribute('alt', mTr);
            }
          }

          rebuildPreviewModalNote();
        }

        function syncLanguageToggleButtons() {
          for (var i = 0; i < langToggleBtns.length; i++) {
            var btn = langToggleBtns[i];
            var btnLang = btn.getAttribute('data-lang-btn');
            var isAct = btnLang === currentLang;
            setClassState(btn, 'is-active', isAct);
            btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
          }
        }

        function applyLanguage(nextLang, opts) {
          var normalized = nextLang === 'en' ? 'en' : 'id';
          var options = opts || {};
          currentLang = normalized;

          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(LANG_STORAGE_KEY, normalized);
            }
          } catch (_) {}

          if (document.documentElement) {
            document.documentElement.setAttribute('lang', normalized);
          }

          // Update document title and meta tags
          var pageTitle = t('meta.pageTitle');
          if (pageTitle) {
            document.title = pageTitle;
          }
          var descMeta = document.querySelector('meta[name="description"]');
          var descVal = t('meta.pageDescription');
          if (descMeta && descVal) descMeta.setAttribute('content', descVal);
          var ogTitleMeta = document.querySelector('meta[property="og:title"]');
          var ogTitleVal = t('meta.ogTitle');
          if (ogTitleMeta && ogTitleVal) ogTitleMeta.setAttribute('content', ogTitleVal);
          var ogDescMeta = document.querySelector('meta[property="og:description"]');
          var ogDescVal = t('meta.ogDescription');
          if (ogDescMeta && ogDescVal) ogDescMeta.setAttribute('content', ogDescVal);

          syncLanguageToggleButtons();
          applyStaticDomTranslations();
          // Label alat bantu cek tempo mengikuti status bicara setelah bahasa diganti.
          if (voPaceCheckBtn) {
            voPaceCheckBtn.textContent = voIsSpeaking
              ? (t('voiceOver.paceCheckStop') || 'Hentikan Cek Tempo')
              : (t('voiceOver.paceCheckBtn') || 'Cek Tempo Baca (Pratinjau)');
          }
          if (voPaceStatus) {
            voPaceStatus.hidden = true;
            voPaceStatus.textContent = '';
          }
          syncDurationLabels(TOTAL_DURATION_MS);
          syncLocalizedDefaultPresetsAndScenes(true);
          buildPictureOptions();

          // Re-render all dynamic controls and panels in the newly selected language
          var prevThemeSel = dailyThemeSelect ? dailyThemeSelect.value : '';
          populateDailyThemeSelect();
          if (dailyThemeSelect && prevThemeSel) {
            dailyThemeSelect.value = prevThemeSel;
          }

          populateIconSelects();
          syncAllIconControlsFromScenes();
          buildVisualStyleOptions();
          syncVisualFavoriteIndicators();
          buildSceneList();
          syncAllInputsFromScenes();
          refreshThemeMotionProfile();
          syncPlayButtonUI();
          syncSoundButtonUI();
          syncIconFoleyUI();
          syncVoiceOverUI();
          if (typeof updateVoSceneUI === 'function') updateVoSceneUI();
          renderProgressUI(elapsedMs);
          renderFavoriteThemes();
          evaluateQualityChecklist();
          renderShariaQcReport();
          renderVideoHistory();
          renderPwaStatusBanner();

          // If a result card is currently visible, refresh its localized labels & theme title
          if (activeResultMeta && videoFeedback && videoFeedback.classList.contains('is-visible')) {
            activeResultMeta.themeTitle = currentThemeTitle || activeResultMeta.themeTitle;
            if (videoResultSpecs) {
              videoResultSpecs.textContent = t('resultCard.specsLine', {
                ext: activeResultMeta.extUpper || 'MP4',
                seconds: activeResultMeta.durationSec || Math.round(TOTAL_DURATION_MS / 1000)
              }) || ((activeResultMeta.extUpper || 'MP4') + ' \u2022 1080 \u00D7 1920 \u2022 ' + (activeResultMeta.durationSec || 20) + ' detik \u2022 Stereo');
            }
            var alreadyDl = !!(activeResultMeta.signature && downloadedVideoSignatures[activeResultMeta.signature]);
            updateResultDownloadState(alreadyDl, !!activeResultMeta.showFileName);
            lastExportedCaptionSnapshot = captureCurrentContentSnapshot();
            syncShareResultButton();
            setResultShareNote('');
          }

          // Re-run pre-export check text if banner is currently visible
          if (exportCheckBanner && exportCheckBanner.classList.contains('is-visible')) {
            var recheck = runPreExportQualityCheck();
            if (recheck.ok) {
              hideExportCheckBanner();
            } else {
              showExportCheckBanner(recheck.issues, pendingExportModeAfterCheck, recheck.fixTab);
            }
          }

          // Refresh preview modal tabs if open
          if (previewModal && previewModal.classList.contains('is-open')) {
            renderModalFrameTabs();
          }

          // Keep 9:16 stage scale & placeholder visibility completely intact across language toggles
          setPreviewPlaceholderVisible(!hasCreatedPreviewVideo);
          scheduleStageScale();

          if (!options.silent) {
            showThemeFeedback(t('lang.switchedToast') || (normalized === 'en' ? 'Language switched to English.' : 'Bahasa diubah ke Bahasa Indonesia.'), false, 2400);
          }
        }

        function bindLanguageSwitcher() {
          for (var i = 0; i < langToggleBtns.length; i++) {
            (function (btn) {
              safeOn(btn, 'click', function () {
                var chosen = btn.getAttribute('data-lang-btn');
                if (chosen !== 'id' && chosen !== 'en') return;
                if (chosen === currentLang) return;
                SoundEngine.unlock();
                SoundEngine.play('click', false);
                applyLanguage(chosen, { silent: false });
              });
            })(langToggleBtns[i]);
          }
          syncLanguageToggleButtons();
        }

        function bindProductionFeatures() {
          loadVideoHistory();
          renderVideoHistory();
          renderShariaQcReport();

          safeOn(copyCaptionBtn, 'click', handleCopyCaptionClick);
          safeOn(shareVideoBtn, 'click', handleShareVideoClick);
          captionPlatformBtns.forEach(function (chip) {
            safeOn(chip, 'click', function () {
              captionPlatform = normalizeCaptionPlatform(chip.getAttribute('data-caption-platform'));
              syncCaptionPlatformUI();
              showThemeFeedback((t('caption.platformSelected', { platform: chip.textContent.trim() }) || ('Caption ' + chip.textContent.trim() + ' dipilih')), false, 2500);
            });
          });
          syncCaptionPlatformUI();
          safeOn(dismissVideoResultBtn, 'click', hideVideoFeedback);
          safeOn(newVideoBtn, 'click', handleCreateNewVideo);
          safeOn(videoManualDownloadLink, 'click', function () {
            if (activeResultMeta && activeResultMeta.signature) {
              downloadedVideoSignatures[activeResultMeta.signature] = true;
            }
            updateResultDownloadState(true, true);
          });

          safeOn(proceedExportBtn, 'click', function () {
            var modeToRun = pendingExportModeAfterCheck || 'auto';
            hideExportCheckBanner();
            exportVideo(modeToRun);
          });

          safeOn(fixExportIssuesBtn, 'click', function () {
            hideExportCheckBanner();
            setAdvancedPanelOpen(true);
            setActiveInspectorTab(lastExportCheckFixTab || 'teks');
          });

          safeOn(dismissExportCheckBtn, 'click', hideExportCheckBanner);

          // Clear stale export check banner whenever user edits scene text or toggles sound
          for (var i = 0; i < sceneInputs.length; i++) {
            safeOn(sceneInputs[i], 'input', hideExportCheckBanner);
          }
          safeOn(toggleSoundBtn, 'click', hideExportCheckBanner);
        }

        // ---- Kirim masukan dari aplikasi (disamakan dengan Murajaah-play MP-23) ----
        // Tampilan saja: semua pemeriksaan, penyusunan JSON, dan pengiriman ada
        // di src/lib/masukan.js. Draf isian disimpan terpisah dari riwayat supaya
        // tulisan pengguna tidak hilang saat memuat ulang, dan kegagalan kirim
        // tidak pernah menghapus tulisan.
        var VERSI_MASUKAN = 'reel-studio-v4';
        var KUNCI_DRAF_MASUKAN = 'reelstudio_masukan_draf_v1';

        function bindMasukanForm() {
          var form = document.getElementById('formMasukan');
          if (!form) return;
          var inpNama = document.getElementById('masukanNama');
          var inpIsi = document.getElementById('masukanIsi');
          var inpJebakan = document.getElementById('masukanJebakan');
          var btn = document.getElementById('btnKirimMasukan');
          var btnTeks = document.getElementById('btnKirimMasukanTeks');
          var statusEl = document.getElementById('masukanStatus');
          var sedangKirim = false;

          function ambilIsian() {
            return {
              nama: inpNama ? inpNama.value : '',
              masukan: inpIsi ? inpIsi.value : '',
              jebakan: inpJebakan ? inpJebakan.value : '',
            };
          }

          function simpanDraf() {
            try {
              var isian = ambilIsian();
              localStorage.setItem(KUNCI_DRAF_MASUKAN, JSON.stringify({ nama: isian.nama, masukan: isian.masukan }));
            } catch (_) {
              // Penyimpanan penuh atau diblokir: isian tetap ada selama halaman terbuka.
            }
          }

          function pulihkanDraf() {
            try {
              var teks = localStorage.getItem(KUNCI_DRAF_MASUKAN);
              if (!teks) return;
              var draf = JSON.parse(teks);
              if (inpNama && typeof draf?.nama === 'string') inpNama.value = draf.nama;
              if (inpIsi && typeof draf?.masukan === 'string') inpIsi.value = draf.masukan;
            } catch (_) {
              // Draf rusak diabaikan; isian dimulai kosong.
            }
          }

          function tampilkanStatus(pesan, gagal) {
            if (!statusEl) return;
            statusEl.textContent = pesan;
            if (gagal) statusEl.classList.add('is-error');
            else statusEl.classList.remove('is-error');
            statusEl.hidden = false;
          }

          function aturTombol(mengirim) {
            if (btn) btn.disabled = mengirim;
            if (btnTeks) {
              var kunci = mengirim ? 'masukan.mengirim' : 'masukan.kirim';
              btnTeks.setAttribute('data-i18n', kunci);
              btnTeks.textContent = t(kunci) || (mengirim ? 'Mengirim…' : 'Kirim');
            }
          }

          function pesanGalat(periksa) {
            if (periksa.galat.masukan === 'terlalu-pendek') return t('masukan.errPendek');
            if (periksa.galat.masukan === 'terlalu-panjang') return t('masukan.errPanjang');
            if (periksa.galat.nama === 'nama-panjang') return t('masukan.errNamaPanjang');
            return '';
          }

          form.addEventListener('submit', async function (event) {
            event.preventDefault();
            if (sedangKirim) return;
            var isian = ambilIsian();
            var periksa = periksaIsian({ nama: isian.nama, masukan: isian.masukan });
            if (!periksa.sah) {
              tampilkanStatus(pesanGalat(periksa), true);
              return;
            }

            sedangKirim = true;
            aturTombol(true);
            tampilkanStatus(t('masukan.mengirim'), false);

            var hasil;
            try {
              hasil = await kirimMasukan({
                nama: periksa.nilai.nama,
                masukan: periksa.nilai.masukan,
                versi: VERSI_MASUKAN,
                jebakan: isian.jebakan,
              });
            } catch (_) {
              hasil = { status: 'gagal', sebab: 'jaringan' };
            } finally {
              sedangKirim = false;
              aturTombol(false);
            }

            if (hasil.status === 'terkirim') {
              tampilkanStatus(t('masukan.terkirim'), false);
              if (inpIsi) inpIsi.value = '';
              simpanDraf();
              return;
            }
            if (hasil.status === 'ditolak') {
              tampilkanStatus(t('masukan.ditolak'), true);
              return;
            }
            // Offline, lewat batas waktu, atau gagal jaringan: tulisan tetap utuh.
            tampilkanStatus(t('masukan.gagal'), true);
            simpanDraf();
          });

          if (inpNama) inpNama.addEventListener('input', simpanDraf);
          if (inpIsi) inpIsi.addEventListener('input', simpanDraf);
          pulihkanDraf();
        }

        // Initialize safely once DOM is ready
        var hasInitialized = false;

        if (typeof window !== 'undefined') {
          window.__onReelStudioI18nLoaded = function () {
            if (hasInitialized) {
              applyLanguage(currentLang, { initial: true, silent: true });
            }
          };
        }

        // Diagnosa ringan: ?audiodebug=1 menampilkan status audio kecil di layar.
        function setupAudioDebugBox() {
          if (typeof location === 'undefined' || typeof document === 'undefined' || !document.body) return null;
          var enabled = false;
          try {
            enabled = new URLSearchParams(location.search).get('audiodebug') === '1';
          } catch (_) {
            enabled = /[?&]audiodebug=1(&|$)/.test(location.search);
          }
          if (!enabled) return null;
          var box = document.getElementById('audioDebugBox');
          if (!box) {
            box = document.createElement('div');
            box.id = 'audioDebugBox';
            box.className = 'audio-debug-box';
            document.body.appendChild(box);
          }
          var micPermission = 'n/a';
          var bindMicPermission = function () {
            try {
              if (typeof navigator === 'undefined' || !navigator.permissions || typeof navigator.permissions.query !== 'function') return;
              var req = navigator.permissions.query({ name: 'microphone' });
              if (!req || typeof req.then !== 'function') return;
              req.then(function (status) {
                if (!status) return;
                micPermission = status.state || 'unknown';
                try {
                  status.onchange = function () { micPermission = status.state || 'unknown'; };
                } catch (_) {}
              }, function () { micPermission = 'n/a'; });
            } catch (_) {
              micPermission = 'n/a';
            }
          };
          bindMicPermission();
          var update = function () {
            var info = SoundEngine.getAudioDebugInfo ? SoundEngine.getAudioDebugInfo() : null;
            if (!info) return;
            var when = info.lastUnlockAt ? new Date(info.lastUnlockAt).toLocaleTimeString() : '-';
            box.textContent = 'ctx.state: ' + info.state +
              '\nsampleRate: ' + (info.sampleRate || '-') +
              '\naudioSession.type: ' + (info.audioSessionType || 'n/a') +
              '\nmic permission: ' + micPermission +
              '\nunlock: ' + when + ' · ' + (info.lastUnlockEvent || '-') +
              '\nVO: ' + (info.voPlaying ? 'ya' : 'tidak');
          };
          update();
          if (!box.__audioDebugTimer) box.__audioDebugTimer = setInterval(update, 400);
          return box;
        }

        function initApp() {
          if (hasInitialized) return;
          hasInitialized = true;
          try {
            cacheDomRefs();
            setupDurationControl();
            bindViewportScaling();
            updateStageScale();
            bindInspectorTabs();
            bindMoodPicker();
            bindSoundKitControls();
            bindVoiceOverControls();
            populateIconSelects();
            bindVisualStylePicker();
            bindMotionPresetPicker();
            bindPicturePicker();
            bindTextSheet();
            bindOwnScriptBox();
            buildSceneList();
            syncAllInputsFromScenes();
            syncAllIconControlsFromScenes();
            refreshThemeMotionProfile();
            bindThemePanel();
            bindTemplateEditor();
            bindProductionFeatures();
            bindMasukanForm();
            bindControls();
            bindGlobalAudioUnlock();
            bindLanguageSwitcher();
            bindPwaAndOfflineHandlers();
            applyLanguage(currentLang, { initial: true, silent: true });
            initializePreviewIdleState();
            hydrateFirstRunPreview();
            setupAudioDebugBox();
            updateStageScale();
            scheduleFrame(updateStageScale);
          } catch (_) {
            // Even in restricted contexts, guarantee the 9:16 preview scale is valid
            try { updateStageScale(); } catch (__) {}
          }
        }

        // Debug lokal: buka ?debug=frame untuk merender satu frame ekspor ke PNG.
        // Dipakai untuk memeriksa hasil render tanpa menjalankan ekspor penuh.
        if (typeof location !== 'undefined' && location.search.indexOf('debug=frame') !== -1) {
          // Debug audio: merender campuran audio ekspor lalu mengembalikan statistik
          // per cue, supaya variasi suara bisa diukur tanpa mengunduh video.
          window.__debugAudioWav = async function () {
            var buf = await renderMixedVideoAudioBuffer(48000);
            return audioBufferToWavBase64(buf);
          };
          window.__debugAudioMix = async function () {
            var buf = await renderMixedVideoAudioBuffer(48000);
            if (!buf) return { error: 'OfflineAudioContext tidak tersedia' };
            var sr = buf.sampleRate;
            var L = buf.getChannelData(0);
            var R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
            var cues = (typeof buildDynamicSfxTimeline === 'function' ? buildDynamicSfxTimeline() : []).map(function (c) {
              return { id: c.id, ms: c.ms, sfx: c.sfx, variant: undefined };
            });
            // Jendela pendek 45 ms tepat setelah cue, supaya ambience pelan tidak
            // mendominasi ukuran. Ambang 0.012 membuang sisa noise dasar.
            function statsAt(ms) {
              var from = Math.max(0, Math.floor((ms + 4) / 1000 * sr));
              var to = Math.min(L.length, Math.floor((ms + 49) / 1000 * sr));
              var sum = 0, peak = 0, zeroCross = 0, prev = 0;
              for (var i = from; i < to; i++) {
                var v = (L[i] + R[i]) / 2;
                sum += v * v;
                if (Math.abs(v) > peak) peak = Math.abs(v);
                if (Math.abs(v) > 0.012 && Math.abs(prev) > 0.012 && (v >= 0) !== (prev >= 0)) zeroCross += 1;
                prev = v;
              }
              var n = Math.max(1, to - from);
              var durSec = n / sr;
              return {
                rms: Math.round(Math.sqrt(sum / n) * 10000) / 10000,
                peak: Math.round(peak * 1000) / 1000,
                centroidHz: Math.round((zeroCross / 2) / durSec)
              };
            }
            var out = cues.map(function (c) {
              var s = statsAt(c.ms);
              // Cuplikan 1024 sampel (~21 ms) untuk analisis spektrum di luar browser.
              var from = Math.max(0, Math.floor((c.ms + 2) / 1000 * sr));
              var slice = [];
              for (var k = 0; k < 1024 && from + k < L.length; k++) {
                slice.push(Math.round(((L[from + k] + R[from + k]) / 2) * 1000) / 1000);
              }
              return { id: c.id, ms: c.ms, sfx: c.sfx, rms: s.rms, peak: s.peak, centroidHz: s.centroidHz, samples: slice };
            });
            // Sampel di jendela sepi (tanpa cue) untuk membuktikan ambience bernapas.
            var ambPoints = [0.15, 0.7, 1.6, 5.2, 9.0, 11.2, 12.4, 16.2, 19.7];
            var ambience = ambPoints.map(function (sec) {
              var from = Math.floor(sec * sr);
              var to = Math.min(L.length, from + Math.floor(sr * 0.25));
              var sum = 0, n = 0;
              for (var k = from; k < to; k++) {
                var v = (L[k] + R[k]) / 2;
                sum += v * v;
                n += 1;
              }
              return { t: sec, rms: Math.round(Math.sqrt(sum / Math.max(1, n)) * 10000) / 10000 };
            });
            return { sampleRate: sr, durationSec: Math.round(buf.duration * 100) / 100, cues: out, ambience: ambience };
          };

          window.__debugAudioState = function () {
            return {state: SoundEngine.getState(), duck: SoundEngine.getDuckGainValue ? SoundEngine.getDuckGainValue() : null, hasAudioSession: !!(typeof navigator !== 'undefined' && navigator.audioSession), audioSession: (typeof navigator !== 'undefined' && navigator.audioSession) ? navigator.audioSession.type : null};
          };

          window.__debugTimeline = function () {
            return {
              totalMs: TOTAL_DURATION_MS,
              scenes: SCENES.map(function (s) { return { id: s.id, startMs: s.startMs, endMs: s.endMs }; })
            };
          };
          // Status voice note per slide + target pacing (untuk uji otomatis).
          window.__debugVoState = function () {
            return {
              totalMs: TOTAL_DURATION_MS,
              targets: buildSlidePacingTargets(),
              clips: voSlideClips.map(function (c) { return c ? { durationSec: c.durationSec, mime: c.mime } : null; }),
              hasUpload: !!uploadedNarrationBuffer,
              speaking: voIsSpeaking,
              recording: voIsRecording,
              boundaries: (voTimelineActive ? voBoundariesMs : []).slice()
            };
          };
          window.__renderDebugFrame = function (ms) {
            var theme = VISUAL_STYLES[currentVisualStyle] || VISUAL_STYLES.warm;
            var backdrop = buildVideoBackdropCanvas(theme, getActiveMotionProfile());
            var canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 1920;
            renderVideoFrameAtTime(canvas.getContext('2d'), ms || 0, backdrop, theme);
            return canvas.toDataURL('image/png');
          };
          // Kartu hasil tiruan untuk menguji tombol berbagi tanpa render penuh.
          window.__debugShowResultCard = function (opts) {
            opts = opts || {};
            var ext = opts.ext === 'webm' ? 'webm' : 'mp4';
            var type = ext === 'webm' ? 'video/webm' : 'video/mp4';
            var blob = new Blob([new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 109, 112, 52, 50, 0, 0, 0, 0])], { type: type });
            var fileName = opts.fileName || buildVideoFileName(ext);
            if (lastVideoBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              try { URL.revokeObjectURL(lastVideoBlobUrl); } catch (_) {}
            }
            var blobUrl = URL.createObjectURL(blob);
            lastVideoBlobUrl = blobUrl;
            showVideoReadyCard({ blob: blob, blobUrl: blobUrl, fileName: fileName, ext: ext, signature: 'debug-result', alreadyDownloaded: true, warnInterrupted: !!opts.warnInterrupted });
            return { fileName: fileName, size: blob.size, type: blob.type };
          };
          window.__debugResultShareState = function () {
            function tampak(el) {
              if (!el || el.hasAttribute('hidden')) return false;
              var s = getComputedStyle(el);
              return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
            }
            var r = shareVideoBtn ? shareVideoBtn.getBoundingClientRect() : null;
            return {
              shareVisible: tampak(shareVideoBtn),
              shareLabel: shareVideoLabel ? shareVideoLabel.textContent : '',
              shareHeight: r ? Math.round(r.height) : 0,
              copyClass: copyCaptionBtn ? copyCaptionBtn.className : '',
              copyPrimary: !!(copyCaptionBtn && copyCaptionBtn.classList.contains('btn-primary')),
              hasBlob: !!activeResultBlob,
              blobSize: activeResultBlob ? activeResultBlob.size : 0,
              blobType: activeResultBlob ? activeResultBlob.type : '',
              note: resultShareNote && !resultShareNote.hasAttribute('hidden') ? resultShareNote.textContent : '',
              noteError: !!(resultShareNote && resultShareNote.classList.contains('is-error')),
              wakeWarning: videoResultWakeWarning && !videoResultWakeWarning.hasAttribute('hidden') ? videoResultWakeWarning.textContent : '',
              overflow: document.documentElement.scrollWidth - innerWidth
            };
          };
          window.__debugHideResultCard = hideVideoFeedback;
          window.__debugWakeLockStart = function () { exportWakeLock.start(); syncExportProgressHint(); return true; };
          window.__debugWakeLockStop = function () { exportWakeLock.stop(); return true; };
          window.__debugWakeLockState = function () {
            return {
              held: exportWakeLock.isHeld(),
              wasHidden: exportWakeLock.wasHidden(),
              paused: exportHintPaused,
              hint: videoProgressHint ? videoProgressHint.textContent : '',
              hintVisible: !!(videoProgressHint && getComputedStyle(videoProgressHint).display !== 'none')
            };
          };
          window.__debugShowExportProgress = function (label, pct) {
            setVideoProgressUI(true, label || t('export.renderingMp4') || 'Merender video MP4 (1080\u00D71920)...', pct || 42);
            return true;
          };
          window.__debugHideExportProgress = function () { setVideoProgressUI(false, '', 0); return true; };
          window.__debugCaption = function (platform, lang) {
            return buildPostingCaption(null, lang || currentLang, platform || 'instagram');
          };
          window.__debugIconAudit = function (lang) {
            var auditLang = lang === 'en' ? 'en' : 'id';
            var out = [];
            for (var ti = 0; ti < THEME_BANK.length; ti++) {
              var th = getLocalizedThemeById(THEME_BANK[ti].id, auditLang) || THEME_BANK[ti];
              var texts = [th.hook, th.mainMessage].concat(th.steps || []).concat([th.cta]);
              var combined = th.title + ' ' + texts.join(' ');
              var cat = detectThemeCategory(combined);
              var baseTheme = null;
              for (var bt = 0; bt < THEME_BANK.length; bt++) {
                if (THEME_BANK[bt].id === th.id) { baseTheme = THEME_BANK[bt]; break; }
              }
              var explicitIcons = baseTheme && Array.isArray(baseTheme.icons) && baseTheme.icons.length === 6
                ? baseTheme.icons.map(function (id) { return resolveIconDef(id).id; })
                : null;
              var icons = explicitIcons || computeMappedIconsForCurrentTheme(th.title, texts);
              var scenes = texts.map(function (txt, idx) {
                var def = resolveIconDef(icons[idx]);
                var low = String(txt || '').toLowerCase();
                var kws = def.keywords || [];
                var match = false;
                for (var k = 0; k < kws.length; k++) {
                  if (keywordMatchesText(kws[k], low)) { match = true; break; }
                }
                return {
                  index: idx + 1,
                  text: txt,
                  icon: icons[idx],
                  category: def.category,
                  keywords: kws.slice(),
                  matched: match,
                  score: scoreIconForScene(def, txt, th.title, idx, cat, {})
                };
              });
              out.push({
                id: th.id,
                group: th.group,
                title: th.title,
                category: cat,
                icons: icons,
                scenes: scenes
              });
            }
            return out;
          };
          window.__debugPreExportCheck = function () {
            return runPreExportQualityCheck();
          };
          window.__debugShortThemeTag = function (title) {
            return buildShortThemeTag(title == null ? currentThemeTitle : title);
          };
          window.__debugWidgetAudit = function (lang) {
            var auditLang = lang === 'en' ? 'en' : 'id';
            var keys = ['chatBubble', 'commentPlaceholder', 'strikeWord', 'barCaption', 'stampText', 'ctaLockText'];
            var out = [];
            for (var ti = 0; ti < THEME_BANK.length; ti++) {
              var th = getLocalizedThemeById(THEME_BANK[ti].id, auditLang) || THEME_BANK[ti];
              var texts = [th.hook, th.mainMessage].concat(th.steps || []).concat([th.cta]);
              var profile = buildThemeMotionProfile(th.title, currentVisualStyle, texts, auditLang);
              var expectedCat = resolveWidgetCategory(profile.category);
              var expectedSet = getI18nValue(auditLang, 'stage.motionWidgets.' + expectedCat) || {};
              var actual = {
                chatBubble: profile.chatBubbleText,
                commentPlaceholder: profile.commentPlaceholder,
                strikeWord: profile.strikeWord,
                barCaption: profile.barCaption,
                stampText: profile.stampText,
                ctaLockText: profile.ctaLockText
              };
              var badKeys = [];
              for (var ki = 0; ki < keys.length; ki++) {
                var kk = keys[ki];
                if (!expectedSet[kk] || actual[kk] !== expectedSet[kk]) badKeys.push(kk);
              }
              out.push({
                id: th.id,
                title: th.title,
                category: profile.category,
                widgetCat: profile.widgetCat,
                expectedCat: expectedCat,
                ok: profile.widgetCat === expectedCat && badKeys.length === 0,
                badKeys: badKeys,
                texts: actual
              });
            }
            return out;
          };

          // Audit muat-teks kanvas: 13 gaya x 6 adegan x 5 pola teks.
          window.__debugTextFitAudit = function () {
            var styleIds = Object.keys(VISUAL_STYLES);
            var veryLong = 'Anak rewel sekali malam ini? Coba satu langkah kecil dulu supaya suasana rumah kembali tenang sebelum tidur. ';
            while (veryLong.length < 600) veryLong += veryLong;
            var cases = [
              { id: 'pendek', text: 'Anak rewel? Cukup 15 menit.' },
              { id: 'panjang', text: 'Anak rewel sekali malam ini? Coba satu langkah kecil dulu supaya suasana rumah kembali tenang sebelum tidur.' },
              { id: 'sangat-panjang', text: veryLong.slice(0, 600) },
              { id: 'url', text: 'https://reels.example.com/berita-hari-ini/artikel-panjang-tanpa-spasi-1234567890' },
              { id: 'emoji', text: 'Anak rewel 😭? Coba peluk dulu 🤗 lalu tarik napas 🌙✨' }
            ];
            var canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 1920;
            var ctx = canvas.getContext('2d');
            var results = {
              styles: styleIds.length,
              cases: cases.length,
              total: 0,
              overflow: 0,
              collision: 0,
              truncated: 0,
              minFontSize: 999,
              failures: []
            };
            window.__textFitAuditActive = true;
            try {
              for (var st = 0; st < styleIds.length; st++) {
                var theme = VISUAL_STYLES[styleIds[st]];
                for (var ci = 0; ci < cases.length; ci++) {
                  for (var sIdx = 0; sIdx < 6; sIdx++) {
                    var baseScene = SCENES[sIdx];
                    var testScene = Object.assign({}, baseScene, {
                      text: cases[ci].text,
                      defaultText: '__audit_' + sIdx,
                      defaultLines: baseScene.defaultLines
                    });
                    window.__lastTextLayout = null;
                    drawAnimatedSceneContentCanvas(ctx, testScene, sIdx, 3000, theme, false);
                    var layout = window.__lastTextLayout;
                    results.total += 1;
                    if (!layout) {
                      results.overflow += 1;
                      results.failures.push({ style: styleIds[st], scene: sIdx + 1, case: cases[ci].id, reason: 'tidak ada layout' });
                      continue;
                    }
                    var overflow = layout.textLeft < TEXT_SAFE_LEFT - 0.5 ||
                      layout.textRight > TEXT_SAFE_RIGHT + 0.5 ||
                      layout.textTop < TEXT_SAFE_TOP - 0.5 ||
                      layout.textBottom > TEXT_SAFE_BOTTOM + 0.5;
                    var hitIcon = layout.textTop < layout.iconBottom - 0.5;
                    var hitPanel = layout.textBottom > layout.panelTop + 0.5;
                    if (overflow) results.overflow += 1;
                    if (hitIcon || hitPanel) results.collision += 1;
                    if (overflow || hitIcon || hitPanel) {
                      results.failures.push({
                        style: styleIds[st],
                        scene: sIdx + 1,
                        case: cases[ci].id,
                        size: layout.headlineSize,
                        overflow: overflow,
                        hitIcon: hitIcon,
                        hitPanel: hitPanel,
                        left: Math.round(layout.textLeft),
                        right: Math.round(layout.textRight),
                        top: Math.round(layout.textTop),
                        bottom: Math.round(layout.textBottom),
                        iconBottom: Math.round(layout.iconBottom),
                        panelTop: Math.round(layout.panelTop)
                      });
                    }
                    if (layout.headlineSize < results.minFontSize) results.minFontSize = layout.headlineSize;
                    if (layout.text && layout.text.slice(-1) === '…') results.truncated += 1;
                  }
                }
              }
            } finally {
              window.__textFitAuditActive = false;
            }
            return results;
          };
        }

        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initApp);
        } else {
          initApp();
        }
      })();
    