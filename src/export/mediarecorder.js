// Ekspor MediaRecorder: canvas.captureStream(30) + SoundEngine mix langsung.
// Semua state masuk lewat satu objek params; tidak membaca variabel global.
export function exportVideoViaMediaRecorder(params) {
  var VISUAL_STYLES = params.visualStyles;
  var currentVisualStyle = params.currentVisualStyle;
  var buildVideoBackdropCanvas = params.buildVideoBackdropCanvas;
  var TOTAL_DURATION_MS = params.totalDurationMs;
  var setVideoProgressUI = params.setVideoProgressUI;
  var t = params.t;
  var SoundEngine = params.SoundEngine;
  var soundEnabled = params.soundEnabled;
  var uploadedNarrationBuffer = params.uploadedNarrationBuffer;
  var uploadedNarrationUrl = params.uploadedNarrationUrl;
  var getEffectiveSoundKitGain = params.getEffectiveSoundKitGain;
  var hasActiveRecordedVoiceOver = params.hasActiveRecordedVoiceOver;
  var recordedVoiceOverBuffer = params.recordedVoiceOverBuffer;
  var voiceOverVolume = params.voiceOverVolume;
  var duckEnvelope = params.duckEnvelope || null;
  var isCancelled = params.isCancelled;
  var setActiveMediaRecorder = params.setActiveMediaRecorder;
  var renderVideoFrameAtTime = params.renderVideoFrameAtTime;
  var scheduleFrame = params.scheduleFrame;
  var format = params.format;
  var resumePromise = params.resumePromise;
  var renderExportAudioBuffer = params.renderExportAudioBuffer || null;
  return new Promise(function (resolve, reject) {
    var theme = VISUAL_STYLES[currentVisualStyle] || VISUAL_STYLES.warm;
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    var ctx = canvas.getContext('2d');
    if (!ctx || typeof canvas.captureStream !== 'function') {
      reject(new Error('UNSUPPORTED'));
      return;
    }

    var backdropCanvas = buildVideoBackdropCanvas(theme);
    var durationSec = TOTAL_DURATION_MS / 1000;
    var warmupMs = 60;
    setVideoProgressUI(true, t('export.preparingStream', { ext: format.ext.toUpperCase() }) || ('Menyiapkan stream audio stereo & ' + format.ext.toUpperCase() + '...'), 3);

    var readyPromise = resumePromise && typeof resumePromise.then === 'function'
      ? resumePromise
      : SoundEngine.resumeAsync();

    readyPromise.then(function () {
      if (isCancelled()) {
        reject(new Error('CANCELLED'));
        return;
      }

      // Campuran audio offline (normalisasi -1 dBFS) dibuat lebih dulu supaya
      // level MediaRecorder sama dengan ekspor WebCodecs. Bila gagal, jalur
      // live lama tetap dipakai.
      var mixPromise = typeof renderExportAudioBuffer === 'function'
        ? renderExportAudioBuffer().catch(function () { return null; })
        : Promise.resolve(null);
      return mixPromise.then(function (mixBuffer) {
      // Draw frame 0 first so canvas track is immediately active
      renderVideoFrameAtTime(ctx, 0, backdropCanvas, theme);

      var videoStream = canvas.captureStream(30);
      var audioStream = SoundEngine.startRecordingMix(
        durationSec,
        soundEnabled,
        uploadedNarrationBuffer,
        uploadedNarrationUrl,
        warmupMs / 1000,
        {
          soundKitGain: getEffectiveSoundKitGain(),
          voiceOverBuf: hasActiveRecordedVoiceOver() ? recordedVoiceOverBuffer : null,
          voiceOverGain: voiceOverVolume,
          duckEnvelope: duckEnvelope,
          mixBuffer: mixBuffer
        }
      );

      var videoTracks = videoStream && typeof videoStream.getVideoTracks === 'function'
        ? videoStream.getVideoTracks()
        : [];
      var audioTracks = audioStream && typeof audioStream.getAudioTracks === 'function'
        ? audioStream.getAudioTracks()
        : [];
      var combinedTracks = videoTracks.concat(audioTracks);
      var combinedStream = typeof window.MediaStream === 'function'
        ? new window.MediaStream(combinedTracks)
        : videoStream;

      var chunks = [];
      var recorder = null;
      var recorderOptionCandidates = [
        { mimeType: format.mimeType, videoBitsPerSecond: 5500000, audioBitsPerSecond: 128000 },
        { mimeType: format.mimeType, audioBitsPerSecond: 128000 },
        { videoBitsPerSecond: 5500000, audioBitsPerSecond: 128000 },
        { audioBitsPerSecond: 128000 },
        null
      ];
      var lastRecorderErr = null;
      for (var optIdx = 0; optIdx < recorderOptionCandidates.length; optIdx++) {
        try {
          recorder = recorderOptionCandidates[optIdx]
            ? new window.MediaRecorder(combinedStream, recorderOptionCandidates[optIdx])
            : new window.MediaRecorder(combinedStream);
          break;
        } catch (err) {
          lastRecorderErr = err;
        }
      }
      if (!recorder) {
        SoundEngine.stopRecordingMix();
        reject(lastRecorderErr || new Error('MediaRecorder init failed'));
        return;
      }

      var warmupTimer = null;
      function cleanupLiveCapture() {
        if (warmupTimer) {
          clearTimeout(warmupTimer);
          warmupTimer = null;
        }
        SoundEngine.stopRecordingMix();
        var vTracks = videoStream && typeof videoStream.getVideoTracks === 'function' ? videoStream.getVideoTracks() : [];
        for (var t = 0; t < vTracks.length; t++) {
          try {
            if (vTracks[t] && typeof vTracks[t].stop === 'function') vTracks[t].stop();
          } catch (_) {}
        }
      }

      setActiveMediaRecorder(recorder);
      recorder.ondataavailable = function (ev) {
        if (ev && ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };
      recorder.onerror = function (err) {
        cleanupLiveCapture();
        reject(err || new Error('MediaRecorder error'));
      };
      recorder.onstop = function () {
        setActiveMediaRecorder(null);
        cleanupLiveCapture();
        if (isCancelled()) {
          reject(new Error('CANCELLED'));
          return;
        }
        var outType = format.ext === 'mp4' ? 'video/mp4' : 'video/webm';
        var blob = new Blob(chunks, { type: outType });
        resolve({ blob: blob, ext: format.ext });
      };

      // Allow Web Audio render quantums (~60ms) to populate audioDest.stream before recorder.start() so Safari/iOS locks onto 2-channel stereo immediately
      warmupTimer = setTimeout(function () {
        warmupTimer = null;
        if (isCancelled()) {
          cleanupLiveCapture();
          reject(new Error('CANCELLED'));
          return;
        }

        renderVideoFrameAtTime(ctx, 0, backdropCanvas, theme);
        try {
          recorder.start(250);
        } catch (err) {
          cleanupLiveCapture();
          reject(err);
          return;
        }

        var startedAt = Date.now();
        function stepRecordFrame() {
          if (isCancelled()) {
            try {
              if (recorder.state !== 'inactive') recorder.stop();
            } catch (_) {}
            return;
          }

          var nowElapsed = Date.now() - startedAt;
          var clampedMs = Math.min(TOTAL_DURATION_MS, nowElapsed);
          renderVideoFrameAtTime(ctx, clampedMs, backdropCanvas, theme);

          var pct = 5 + Math.round((clampedMs / TOTAL_DURATION_MS) * 93);
          setVideoProgressUI(true, t('export.recordingVideo', { ext: format.ext.toUpperCase() }) || ('Merekam video ' + format.ext.toUpperCase() + ' + audio stereo...'), pct);

          if (clampedMs < TOTAL_DURATION_MS) {
            scheduleFrame(stepRecordFrame);
          } else {
            setVideoProgressUI(true, t('export.finalizingVideo') || 'Menyelesaikan file video...', 99);
            setTimeout(function () {
              try {
                if (recorder.state !== 'inactive') recorder.stop();
              } catch (_) {}
            }, 120);
          }
        }

        scheduleFrame(stepRecordFrame);
      }, warmupMs);
      }).catch(function (err) {
        SoundEngine.stopRecordingMix();
        reject(err || new Error('MediaRecorder error'));
      });
    }, function (err) {
      SoundEngine.stopRecordingMix();
      reject(err || new Error('AudioContext resume failed'));
    });
  });
}
