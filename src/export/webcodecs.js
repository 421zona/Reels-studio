// Ekspor WebCodecs: H.264 + AAC stereo lewat window.__Mp4Muxer.
// Semua state masuk lewat satu objek params; tidak membaca variabel global.
import {buildAacAudioSpecificConfig} from '../lib/audio-config.js';
import {renderMixedVideoAudioBuffer} from './audio-mix.js';

export function exportVideoViaWebCodecs(params) {
  var VISUAL_STYLES = params.visualStyles;
  var currentVisualStyle = params.currentVisualStyle;
  var TOTAL_DURATION_MS = params.totalDurationMs;
  var soundEnabled = params.soundEnabled;
  var uploadedNarrationBuffer = params.uploadedNarrationBuffer;
  var hasActiveRecordedVoiceOver = params.hasActiveRecordedVoiceOver;
  var recordedVoiceOverBuffer = params.recordedVoiceOverBuffer;
  var setVideoProgressUI = params.setVideoProgressUI;
  var t = params.t;
  var buildVideoBackdropCanvas = params.buildVideoBackdropCanvas;
  var renderVideoFrameAtTime = params.renderVideoFrameAtTime;
  var stripAdtsHeaderIfPresent = params.stripAdtsHeaderIfPresent;
  var isValidStereoAacAsc = params.isValidStereoAacAsc;
  var toUint8ArraySafe = params.toUint8ArraySafe;
  var verifyMp4HasValidStereoAudio = params.verifyMp4HasValidStereoAudio;
  var isCancelled = params.isCancelled;
  var support = params.support;
  return new Promise(function (resolve, reject) {
    var theme = VISUAL_STYLES[currentVisualStyle] || VISUAL_STYLES.warm;
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    var ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas context unavailable'));
      return;
    }

    var backdropCanvas = buildVideoBackdropCanvas(theme);
    var hasAudio = !!(support.audioConfig && (soundEnabled || uploadedNarrationBuffer || (hasActiveRecordedVoiceOver() && recordedVoiceOverBuffer)));
    var targetSampleRate = support.audioConfig && support.audioConfig.sampleRate === 44100 ? 44100 : 48000;
    var fps = 30;
    var totalFrames = Math.round((TOTAL_DURATION_MS / 1000) * fps);

    setVideoProgressUI(true, t('export.preparingAacMp4') || 'Menyiapkan audio stereo AAC & MP4...', 4);

    var audioMixParams = Object.assign({
    totalDurationMs: TOTAL_DURATION_MS,
    soundEnabled: soundEnabled,
    uploadedNarrationBuffer: uploadedNarrationBuffer,
    hasActiveRecordedVoiceOver: hasActiveRecordedVoiceOver,
    recordedVoiceOverBuffer: recordedVoiceOverBuffer
  }, params.audioMix || {});
  var audioPromise = hasAudio ? renderMixedVideoAudioBuffer(Object.assign({sampleRate: targetSampleRate}, audioMixParams)) : Promise.resolve(null);
    audioPromise.then(function (audioBuffer) {
      if (isCancelled()) {
        reject(new Error('CANCELLED'));
        return;
      }

      var includeAudio = !!(hasAudio && audioBuffer);
      var sr = includeAudio && (audioBuffer.sampleRate === 44100 || audioBuffer.sampleRate === 48000)
        ? audioBuffer.sampleRate
        : targetSampleRate;
      var standardAsc = buildAacAudioSpecificConfig(sr, 2);

      var target = new window.__Mp4Muxer.ArrayBufferTarget();
      var muxerOpts = {
        target: target,
        video: {
          codec: 'avc',
          width: 1080,
          height: 1920
        },
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset'
      };
      if (includeAudio) {
        muxerOpts.audio = {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: sr
        };
      }

      var muxer = new window.__Mp4Muxer.Muxer(muxerOpts);
      var encoderFailed = false;
      var audioChunksMuxed = 0;

      var videoEncoder = new window.VideoEncoder({
        output: function (chunk, meta) {
          muxer.addVideoChunk(chunk, meta);
        },
        error: function (err) {
          encoderFailed = true;
          reject(err || new Error('VideoEncoder error'));
        }
      });
      videoEncoder.configure(support.videoConfig);

      var audioEncoder = null;
      if (includeAudio) {
        audioEncoder = new window.AudioEncoder({
          output: function (chunk, meta) {
            try {
              // Copy encoded bytes and strip accidental ADTS framing so MP4 contains pure raw AAC-LC frames
              var rawBytes = new Uint8Array(chunk.byteLength);
              chunk.copyTo(rawBytes);
              var cleanBytes = stripAdtsHeaderIfPresent(rawBytes);
              if (!cleanBytes || cleanBytes.byteLength === 0) return;

              // Sanitize decoderConfig so mp4-muxer NEVER writes 0-channel or empty esds AudioSpecificConfig
              var origDesc = meta && meta.decoderConfig ? meta.decoderConfig.description : null;
              var safeAsc = isValidStereoAacAsc(origDesc, sr) ? toUint8ArraySafe(origDesc) : standardAsc;
              var safeMeta = audioChunksMuxed === 0
                ? {
                    decoderConfig: {
                      codec: 'mp4a.40.2',
                      sampleRate: sr,
                      numberOfChannels: 2,
                      description: safeAsc
                    }
                  }
                : undefined;
              var chunkDur = chunk.duration && chunk.duration > 0
                ? chunk.duration
                : Math.round((1024 / sr) * 1000000);

              if (typeof muxer.addAudioChunkRaw === 'function') {
                muxer.addAudioChunkRaw(cleanBytes, chunk.type || 'key', chunk.timestamp, chunkDur, safeMeta);
              } else {
                muxer.addAudioChunk(chunk, safeMeta);
              }
              audioChunksMuxed += 1;
            } catch (err) {
              encoderFailed = true;
              reject(err || new Error('AAC mux error'));
            }
          },
          error: function (err) {
            encoderFailed = true;
            reject(err || new Error('AudioEncoder error'));
          }
        });

        var aEncConfig = {
          codec: 'mp4a.40.2',
          sampleRate: sr,
          numberOfChannels: 2,
          bitrate: 128000
        };
        if (support.audioConfig && support.audioConfig.aac) {
          aEncConfig.aac = { format: 'aac' };
        }
        audioEncoder.configure(aEncConfig);

        // Encode 20s stereo PCM (padded to exact 1024-sample AAC frames) into stereo AAC-LC
        setVideoProgressUI(true, t('export.muxingAac') || 'Menggabungkan audio stereo AAC...', 12);
        var ch0 = audioBuffer.getChannelData(0);
        var ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
        var chunkFrames = 1024;
        for (var offset = 0; offset < audioBuffer.length; offset += chunkFrames) {
          var copyLen = Math.min(chunkFrames, audioBuffer.length - offset);
          var planar = new Float32Array(chunkFrames * 2);
          planar.set(ch0.subarray(offset, offset + copyLen), 0);
          planar.set(ch1.subarray(offset, offset + copyLen), chunkFrames);
          var audioData = new window.AudioData({
            format: 'f32-planar',
            sampleRate: sr,
            numberOfFrames: chunkFrames,
            numberOfChannels: 2,
            timestamp: Math.round((offset / sr) * 1000000),
            data: planar
          });
          audioEncoder.encode(audioData);
          audioData.close();
        }
      }

      var frameIdx = 0;
      var encodeStartTs = 0;
      // Satu frame per task: panggung tetap responsif, progress bar benar-benar bergerak,
      // dan tombol Batal bisa ditekan. Sebelumnya 3 frame per task membuat UI membeku
      // puluhan detik di perangkat tanpa GPU.
      function encodeBatch() {
        if (encoderFailed) return;
        if (isCancelled()) {
          try { videoEncoder.close(); } catch (_) {}
          if (audioEncoder) { try { audioEncoder.close(); } catch (_) {} }
          reject(new Error('CANCELLED'));
          return;
        }

        if (!encodeStartTs) encodeStartTs = Date.now();

        if (videoEncoder.encodeQueueSize > 8) {
          setTimeout(encodeBatch, 14);
          return;
        }

        var batchEnd = Math.min(totalFrames, frameIdx + 1);
        try {
          for (; frameIdx < batchEnd; frameIdx++) {
            var timeMs = (frameIdx / fps) * 1000;
            renderVideoFrameAtTime(ctx, timeMs, backdropCanvas, theme);
            var ts = Math.round((frameIdx * 1000000) / fps);
            var dur = Math.round(1000000 / fps);
            var vf = new window.VideoFrame(canvas, { timestamp: ts, duration: dur });
            videoEncoder.encode(vf, { keyFrame: frameIdx % 60 === 0 });
            vf.close();
          }
        } catch (err) {
          reject(err);
          return;
        }

        var pct = 15 + Math.round((frameIdx / totalFrames) * 80);
        var doneRatio = totalFrames ? frameIdx / totalFrames : 1;
        var baseLabel = t('export.renderingMp4') || 'Merender video MP4 (1080\u00D71920)...';
        if (doneRatio > 0 && doneRatio < 1) {
          var elapsedMs = Date.now() - encodeStartTs;
          var etaSec = Math.max(1, Math.round((elapsedMs / doneRatio - elapsedMs) / 1000));
          var etaLabel = t('export.etaRemaining', { sec: etaSec });
          if (etaLabel && etaLabel.indexOf('export.') !== 0) {
            baseLabel = baseLabel + ' \u00B7 ' + etaLabel;
          }
        }
        setVideoProgressUI(true, baseLabel, pct);

        if (frameIdx < totalFrames) {
          setTimeout(encodeBatch, 0);
        } else {
          setVideoProgressUI(true, t('export.verifyingMp4') || 'Memverifikasi audio & MP4...', 97);
          var flushes = [videoEncoder.flush()];
          if (audioEncoder) flushes.push(audioEncoder.flush());
          Promise.all(flushes).then(function () {
            try { videoEncoder.close(); } catch (_) {}
            if (audioEncoder) { try { audioEncoder.close(); } catch (_) {} }
            if (includeAudio && audioChunksMuxed === 0) {
              reject(new Error('EMPTY_AAC_TRACK'));
              return;
            }
            muxer.finalize();
            if (includeAudio && !verifyMp4HasValidStereoAudio(target.buffer)) {
              reject(new Error('INVALID_AAC_TRACK'));
              return;
            }
            var blob = new Blob([target.buffer], { type: 'video/mp4' });
            resolve({ blob: blob, ext: 'mp4' });
          }, function (err) {
            reject(err);
          });
        }
      }

      encodeBatch();
    }, reject);
  });
}
