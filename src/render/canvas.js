// Renderer kanvas murni: tata letak teks, ikon, latar, dan step bar.
// Dipakai ekspor PNG/MP4; menerima scene/theme/profile sebagai argumen.

import {drawRoundedRect, traceSvgPathToCanvas} from '../lib/canvas-shapes.js';
import {resolveIconDef} from '../icons/mapping.js';
import {VISUAL_STYLES} from '../data/visual-styles.js';
import {HOOK_PRESETS} from '../data/themes.js';

export function computeAdaptiveFontSize(scene, text) {
  var len = text.length;
  if (scene.hook) {
    if (len > 48) return 76;
    if (len > 34) return 92;
    return 112;
  }
  if (scene.closing) {
    if (len > 40) return 68;
    if (len > 26) return 80;
    return 94;
  }
  if (len > 44) return 64;
  if (len > 30) return 72;
  return 82;
}

// Batas area aman teks di kanvas 1080x1920: di bawah step bar/ikon
// dan di atas area UI bawah Reels. Teks panjang dikecilkan sampai
// ukuran minimum yang masih terbaca, lalu dipotong dengan elipsis.
export var HEADLINE_MIN_SIZE = 44;
export var TEXT_SAFE_TOP = 342;
export var TEXT_SAFE_BOTTOM = 1620;
export var TEXT_SAFE_LEFT = 110;
export var TEXT_SAFE_RIGHT = 990;
var graphemeSegmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null;

export function splitGraphemes(str) {
  if (graphemeSegmenter) {
    var out = [];
    var iter = graphemeSegmenter.segment(String(str || ''));
    for (var it = iter[Symbol.iterator](); ;) {
      var step = it.next();
      if (step.done) break;
      out.push(step.value.segment);
    }
    return out;
  }
  return Array.from(String(str || ''));
}

export function breakWordToFit(ctx, word, maxWidth) {
  if (ctx.measureText(word).width <= maxWidth) return [word];
  var chars = splitGraphemes(word);
  var parts = [];
  var cur = '';
  for (var i = 0; i < chars.length; i++) {
    var next = cur + chars[i];
    if (cur && ctx.measureText(next).width > maxWidth) {
      parts.push(cur);
      cur = chars[i];
    } else {
      cur = next;
    }
  }
  if (cur) parts.push(cur);
  return parts.length ? parts : [word];
}

export function buildHeadlineSegments(scene) {
  var rawText = scene && scene.text != null ? String(scene.text) : '';
  var normalized = rawText.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return [{ text: ' ', color: '#2E261F', accent: false }];
  }
  if (scene.hook) {
    for (var h = 0; h < HOOK_PRESETS.length; h++) {
      if (normalized === HOOK_PRESETS[h].text) {
        return HOOK_PRESETS[h].lines;
      }
    }
  }
  if (normalized === scene.defaultText) {
    return scene.defaultLines;
  }

  // Split naturally on punctuation if present in Hook
  if (scene.accentMode === 'hook') {
    var punctMatch = normalized.match(/^(.+?[?!.])\s+(.+)$/);
    if (punctMatch) {
      return [
        { text: punctMatch[1], color: '#2E261F', accent: false },
        { text: punctMatch[2], color: scene.accentColor, accent: true }
      ];
    }
  }

  var words = normalized.split(' ');
  if (words.length === 1) {
    return [
      {
        text: words[0],
        color: scene.accentMode === 'first-word' ? scene.accentColor : '#2E261F',
        accent: scene.accentMode === 'first-word'
      }
    ];
  }

  if (scene.accentMode === 'first-word') {
    return [
      { text: words[0], color: scene.accentColor, accent: true },
      { text: words.slice(1).join(' '), color: '#2E261F', accent: false }
    ];
  }

  if (scene.accentMode === 'after-first') {
    return [
      { text: words[0], color: '#2E261F', accent: false },
      { text: words.slice(1).join(' '), color: scene.accentColor, accent: true }
    ];
  }

  var splitIdx = Math.ceil(words.length / 2);
  return [
    { text: words.slice(0, splitIdx).join(' '), color: '#2E261F', accent: false },
    { text: words.slice(splitIdx).join(' '), color: scene.accentColor, accent: true }
  ];
}


export function easeOutCubic(t) {
  var inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

export function easeOutBack(t) {
  var x = Math.max(0, Math.min(1, t));
  var c1 = 1.70158;
  var c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}


export function drawSceneIconCanvas(ctx, iconType, centerX, centerY, theme) {
  var activeTheme = theme || VISUAL_STYLES.warm;
  var primaryColor = activeTheme.iconPrimary;
  var secondaryColor = activeTheme.iconSecondary;
  var cap = activeTheme.iconCap || 'round';
  var def = resolveIconDef(iconType);

  ctx.save();
  // Map 24x24 minimalist Lucide-style viewBox proportionally inside active style's icon frame
  var wrapSize = activeTheme.iconWrapSize || 236;
  var iconPx = Math.round(wrapSize * 0.52);
  var scale = iconPx / 24;
  ctx.translate(centerX - iconPx / 2, centerY - iconPx / 2);
  ctx.scale(scale, scale);
  ctx.lineWidth = 2;
  ctx.lineCap = cap;
  ctx.lineJoin = cap === 'square' ? 'miter' : 'round';

  for (var i = 0; i < def.shapes.length; i++) {
    var shape = def.shapes[i];
    ctx.strokeStyle = shape.role === 'primary' ? primaryColor : secondaryColor;
    if (shape.t === 'path') {
      traceSvgPathToCanvas(ctx, shape.d);
      ctx.stroke();
    } else if (shape.t === 'circle') {
      ctx.beginPath();
      ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (shape.t === 'rect') {
      drawRoundedRect(ctx, shape.x, shape.y, shape.w, shape.h, shape.rx || 0);
      ctx.stroke();
    } else if (shape.t === 'line') {
      ctx.beginPath();
      ctx.moveTo(shape.x1, shape.y1);
      ctx.lineTo(shape.x2, shape.y2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderSceneToCanvas(scene, styleId, totalMs) {
  var canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  var ctx = canvas.getContext('2d');
  if (!ctx) return null;

  var theme = VISUAL_STYLES[styleId] || VISUAL_STYLES.warm;

  // Active Style Soft Gradient Background
  if (typeof ctx.createLinearGradient === 'function' && theme.canvasGradStart && theme.canvasGradEnd) {
    var bgGrad = ctx.createLinearGradient(0, 0, 260, 1920);
    bgGrad.addColorStop(0, theme.canvasGradStart);
    bgGrad.addColorStop(0.54, theme.canvasBg);
    bgGrad.addColorStop(1, theme.canvasGradEnd);
    ctx.fillStyle = bgGrad;
  } else {
    ctx.fillStyle = theme.canvasBg;
  }
  ctx.fillRect(0, 0, 1080, 1920);

  // Style-specific ambient background shapes (omitted on Editorial Minimal for generous whitespace)
  if (theme.ambientShape !== 'none') {
    if (theme.ambientShape === 'swiss-blocks') {
      ctx.fillStyle = theme.ambientTop;
      ctx.fillRect(1080 - 340, 0, 340, 340);

      ctx.fillStyle = theme.ambientBottom;
      ctx.fillRect(0, 1920 - 170, 480, 170);
    } else if (theme.ambientShape === 'storybook-hill') {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 140, 100, 310, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.ambientBottom;
      ctx.save();
      ctx.translate(540, 1920 + 10);
      ctx.scale(1.22, 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 520, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme.ambientShape === 'playful-circles') {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 130, 100, 270, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.ambientBottom;
      ctx.beginPath();
      ctx.arc(100, 1920 - 80, 230, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 150, 150, 370, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.ambientBottom;
      ctx.beginPath();
      ctx.arc(140, 1920 - 120, 410, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle texture layer matching active visual style
  if (theme.textureType && theme.textureType !== 'none') {
    ctx.save();
    ctx.fillStyle = theme.textureColor || 'rgba(0, 0, 0, 0.04)';
    ctx.strokeStyle = theme.textureColor || 'rgba(0, 0, 0, 0.04)';
    if (theme.textureType === 'dots' || theme.textureType === 'polka' || theme.textureType === 'paper' || theme.textureType === 'stars') {
      var step = theme.textureType === 'stars' ? 118 : theme.textureType === 'polka' ? 66 : theme.textureType === 'paper' ? 36 : 44;
      var dotR = theme.textureType === 'polka' ? 2.2 : theme.textureType === 'paper' ? 1.1 : 1.4;
      for (var ty = 40; ty < 1920; ty += step) {
        for (var tx = 40; tx < 1080; tx += step) {
          ctx.beginPath();
          ctx.arc(tx, ty, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (theme.textureType === 'lines' || theme.textureType === 'grid') {
      ctx.lineWidth = 1;
      var colStep = theme.id === 'editorial' ? 108 : 90;
      for (var lx = colStep; lx < 1080; lx += colStep) {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 1920);
        ctx.stroke();
      }
      if (theme.textureType === 'grid') {
        for (var ly = 90; ly < 1920; ly += 90) {
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(1080, ly);
          ctx.stroke();
        }
      }
    } else if (theme.textureType === 'diagonal') {
      ctx.lineWidth = 1.5;
      for (var d = -1920; d < 1080; d += 44) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + 1920, 1920);
        ctx.stroke();
      }
    }
    if (theme.id === 'night-calm' && typeof ctx.createRadialGradient === 'function') {
      var moonGlow = ctx.createRadialGradient(540, 650, 40, 540, 650, 540);
      moonGlow.addColorStop(0, 'rgba(124, 224, 195, 0.095)');
      moonGlow.addColorStop(1, 'rgba(124, 224, 195, 0)');
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    ctx.restore();
  }

  // Subtle perimeter ambient particles (strictly outside headline safe area; omitted on ultra-clean styles)
  if (theme.particleA || theme.particleB) {
    var particleList = [
      { x: 129, y: 243, r: 7, fill: true, color: theme.particleA },
      { x: 941, y: 279, r: 10, fill: false, color: theme.particleB },
      { x: 113, y: 765, r: 5, fill: true, color: theme.particleB, mid: true },
      { x: 966, y: 1086, r: 6, fill: true, color: theme.particleA, mid: true },
      { x: 142, y: 1662, r: 9, fill: false, color: theme.particleA },
      { x: 937, y: 1689, r: 7, fill: true, color: theme.particleB }
    ];
    ctx.save();
    particleList.forEach(function (pt) {
      if (!pt.color) return;
      if (theme.particleCount === 4 && pt.mid) return;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      if (theme.particleShape === 'diamond') {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.rect(-pt.r, -pt.r, pt.r * 2, pt.r * 2);
      } else if (theme.particleShape === 'square') {
        drawRoundedRect(ctx, -pt.r, -pt.r, pt.r * 2, pt.r * 2, 2);
      } else if (theme.particleShape === 'leaf') {
        ctx.rotate(-0.32);
        ctx.beginPath();
        ctx.moveTo(0, -pt.r * 1.25);
        ctx.quadraticCurveTo(pt.r * 1.15, -pt.r * 0.1, 0, pt.r * 1.15);
        ctx.quadraticCurveTo(-pt.r * 1.15, -pt.r * 0.1, 0, -pt.r * 1.25);
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
      }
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

  // Subtle framing hairline (omitted on Editorial Minimal & Playful Clean for open space)
  if (theme.frameStyle !== 'none' && theme.frameLine && theme.frameLine !== 'transparent') {
    ctx.save();
    ctx.strokeStyle = theme.frameLine;
    ctx.lineWidth = theme.frameStyle === 'dashed' ? 3.5 : theme.id === 'night-calm' ? 1 : 2;
    if (theme.frameStyle === 'dashed' && typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([12, 10]);
    }
    drawRoundedRect(ctx, 76, 76, 1080 - 152, 1920 - 152, theme.frameRadius);
    ctx.stroke();
    if (theme.frameStyle === 'double') {
      drawRoundedRect(ctx, 84, 84, 1080 - 168, 1920 - 168, Math.max(4, theme.frameRadius - 4));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Top thin progress bar inside top safe zone with 6-scene hairline ticks
  var trackX = 140;
  var trackY = 176;
  var trackW = 1080 - 280;
  var trackH = theme.progressHeight || 5;
  var trackR = typeof theme.progressRadius === 'number' ? theme.progressRadius : trackH / 2;
  ctx.fillStyle = theme.progressTrack;
  drawRoundedRect(ctx, trackX, trackY, trackW, trackH, trackR);
  ctx.fill();

  var sceneProgress = scene.endMs / totalMs;
  ctx.fillStyle = theme.progressFill;
  drawRoundedRect(ctx, trackX, trackY, trackW * sceneProgress, trackH, trackR);
  ctx.fill();

  var tickFractions = [0.15, 0.35, 0.515, 0.685, 0.85];
  ctx.fillStyle = theme.progressTick || theme.canvasBg;
  tickFractions.forEach(function (frac) {
    ctx.fillRect(trackX + trackW * frac, trackY, 3, trackH);
  });

  // Wrap live user-edited segments safely inside safe width (max 2 fonts: sans + serif)
  var isLeftAligned = theme.layoutAlign === 'left';
  var leftX = 140;
  var centerX = 540;
  var safeWidth = theme.id === 'editorial' ? 840 : 800;
  var safeCenterY = 900;
  var sansStack = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  var serifStack = '"New York", "Iowan Old Style", Georgia, "Palatino Linotype", "Times New Roman", serif';
  var headlineFontStack = theme.headlineFont === 'serif' ? serifStack : sansStack;
  var normalizedText = String(scene.text == null ? '' : scene.text).trim().replace(/\s+/g, ' ');
  var baseHeadlineSize = computeAdaptiveFontSize(scene, normalizedText);
  var headlineScale = theme.headlineScale || 1;
  var maxAllowedHeadline = scene.hook ? 132 : scene.closing ? 118 : 114;
  var headlineSize = Math.min(maxAllowedHeadline, Math.round(baseHeadlineSize * headlineScale));
  var headlineWeight = scene.hook ? (theme.headlineFont === 'serif' ? '700' : '800') : (theme.id === 'playful-clean' || theme.id === 'modern' ? '800' : '700');
  var lineHeight = Math.round(headlineSize * (scene.hook ? 1.14 : theme.id === 'editorial' ? 1.18 : scene.closing ? 1.2 : 1.28));
  var accentHex = scene.accentClass === 'scene-headline-warm' ? theme.secondary : theme.primary;
  var kwHighlightColor = scene.accentClass === 'scene-headline-warm' ? theme.kwSecondaryColor : theme.kwPrimaryColor;

  ctx.font = headlineWeight + ' ' + headlineSize + 'px ' + headlineFontStack;
  var rawSegments = buildHeadlineSegments(scene);
  var wrappedLines = [];

  rawSegments.forEach(function (seg) {
    var segColor = seg.accent ? accentHex : theme.ink;
    var words = seg.text.split(/\s+/);
    var current = '';
    words.forEach(function (word) {
      var candidate = current ? current + ' ' + word : word;
      if (ctx.measureText(candidate).width <= safeWidth || !current) {
        current = candidate;
      } else {
        wrappedLines.push({ text: current, color: segColor, accent: !!seg.accent });
        current = word;
      }
    });
    if (current) {
      wrappedLines.push({ text: current, color: segColor, accent: !!seg.accent });
    }
  });

  if (!wrappedLines.length) {
    wrappedLines.push({ text: '', color: theme.ink, accent: false });
  }

  var iconWrapSize = theme.iconWrapSize || 248;
  var iconSvgSize = theme.iconSvgSize || 156;
  var iconWrapGap = theme.iconWrapGap || 100;
  var ruleGap = theme.id === 'modern' ? 72 : theme.id === 'editorial' ? 84 : 92;
  var haloSize = Math.round(iconWrapSize * 0.92);
  var haloHalf = haloSize / 2;
  var ringRadius = Math.round(iconWrapSize * 0.53);
  var textBlockH = wrappedLines.length * lineHeight;
  var totalH = iconWrapSize + iconWrapGap + 4 + ruleGap + textBlockH;
  if (scene.stepIndex) {
    totalH += 36 + 72 + 102 + (theme.stepHeight || 8);
  }

  var cursorY = safeCenterY - totalH / 2;
  var iconCenterX = isLeftAligned ? leftX + iconWrapSize / 2 : centerX;

  // Step index (01 / 03)
  if (scene.stepIndex) {
    ctx.fillStyle = theme.secondary;
    ctx.font = '600 ' + (theme.id === 'editorial' ? '26px ' : '32px ') + sansStack;
    ctx.textAlign = isLeftAligned ? 'left' : 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0' + scene.stepIndex + ' / 0' + scene.stepTotal, isLeftAligned ? leftX : centerX, cursorY + 18);
    cursorY += 36 + 72;
  }

  // Icon Highlight Ring + Halo + Style-Specific Icon
  var iconCenterY = cursorY + iconWrapSize / 2;
  ctx.save();
  if (theme.highlightRingColor) {
    ctx.strokeStyle = theme.highlightRingColor;
    ctx.lineWidth = 1.5;
    if (theme.highlightRingDashed && typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([8, 8]);
    }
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
    if (theme.highlightDotColor) {
      var dotOffset = Math.round(ringRadius * 0.71);
      ctx.fillStyle = theme.highlightDotColor;
      ctx.beginPath();
      ctx.arc(iconCenterX + dotOffset, iconCenterY - dotOffset, theme.id === 'playful-clean' ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme.haloShape !== 'none') {
    ctx.fillStyle = scene.haloWarm ? theme.haloWarmBg : theme.haloPrimaryBg;
    ctx.strokeStyle = scene.haloWarm ? theme.haloWarmBorder : theme.haloPrimaryBorder;
    ctx.lineWidth = theme.haloShape === 'dashed-circle' || theme.id === 'playful-clean' ? 3.5 : theme.haloShape === 'modern-box' ? 2.5 : theme.id === 'warm' ? 1.5 : 2;
    if (theme.haloShape === 'squircle' || theme.haloShape === 'squircle-soft' || theme.haloShape === 'editorial-box' || theme.haloShape === 'retro-box' || theme.haloShape === 'modern-box') {
      var boxR = theme.haloShape === 'modern-box' ? 0 : theme.haloShape === 'retro-box' ? 32 : theme.haloShape === 'squircle-soft' ? 66 : 48;
      if ((theme.haloShape === 'retro-box' || theme.haloShape === 'modern-box') && theme.haloOuterRing) {
        var shadowShift = theme.haloShape === 'modern-box' ? 14 : 10;
        ctx.save();
        ctx.fillStyle = theme.haloOuterRing;
        drawRoundedRect(ctx, iconCenterX - haloHalf + shadowShift, iconCenterY - haloHalf + shadowShift, haloSize, haloSize, boxR);
        ctx.fill();
        ctx.restore();
      }
      drawRoundedRect(ctx, iconCenterX - haloHalf, iconCenterY - haloHalf, haloSize, haloSize, boxR);
      if (ctx.fillStyle && ctx.fillStyle !== 'transparent') ctx.fill();
      if (ctx.strokeStyle && ctx.strokeStyle !== 'transparent') ctx.stroke();
    } else {
      if (theme.haloShape === 'dashed-circle' && typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([10, 8]);
      }
      ctx.beginPath();
      ctx.arc(iconCenterX, iconCenterY, haloHalf, 0, Math.PI * 2);
      if (ctx.fillStyle && ctx.fillStyle !== 'transparent') ctx.fill();
      if (ctx.strokeStyle && ctx.strokeStyle !== 'transparent') ctx.stroke();
      if ((theme.haloShape === 'double-circle' || theme.haloShape === 'dashed-circle') && theme.haloOuterRing) {
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        ctx.strokeStyle = theme.haloOuterRing;
        ctx.lineWidth = theme.id === 'night-calm' ? 16 : 12;
        ctx.beginPath();
        ctx.arc(iconCenterX, iconCenterY, haloHalf + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(iconCenterX, iconCenterY);
  ctx.scale(iconSvgSize / 190, iconSvgSize / 190);
  ctx.translate(-iconCenterX, -iconCenterY);
  drawSceneIconCanvas(ctx, scene.icon, iconCenterX, iconCenterY, theme);
  ctx.restore();

  // Divider Rule
  cursorY += iconWrapSize + iconWrapGap;
  var rW = theme.ruleWidth || 88;
  var rH = theme.ruleHeight || 4;
  var rRad = theme.id === 'modern' || theme.id === 'editorial' ? 0 : rH / 2;
  var ruleX = isLeftAligned ? leftX : centerX - rW / 2;
  ctx.fillStyle = theme.ruleColor;
  drawRoundedRect(ctx, ruleX, cursorY, rW, rH, rRad);
  ctx.fill();

  // Headline Lines with subtle keyword underline / marker highlight
  cursorY += 4 + ruleGap + lineHeight / 2;
  ctx.font = headlineWeight + ' ' + headlineSize + 'px ' + headlineFontStack;
  ctx.textAlign = isLeftAligned ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  var textAnchorX = isLeftAligned ? leftX : centerX;

  wrappedLines.forEach(function (lineObj, i) {
    var ly = cursorY + i * lineHeight;
    if (lineObj.accent && lineObj.text && kwHighlightColor) {
      var measuredW = Math.min(safeWidth, ctx.measureText(lineObj.text).width);
      var hlX = isLeftAligned ? leftX : centerX - measuredW / 2;
      ctx.save();
      ctx.fillStyle = kwHighlightColor;
      if (theme.kwStyle === 'marker') {
        var mh = Math.round(headlineSize * 0.34);
        drawRoundedRect(ctx, hlX - 4, ly + headlineSize * 0.14, measuredW + 8, mh, 6);
        ctx.fill();
      } else {
        var uh = Math.max(3, Math.round(headlineSize * 0.08));
        var uRad = theme.id === 'modern' || theme.id === 'editorial' ? 0 : uh / 2;
        drawRoundedRect(ctx, hlX, ly + headlineSize * 0.42, measuredW, uh, uRad);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = lineObj.color;
    ctx.fillText(lineObj.text, textAnchorX, ly, safeWidth);
  });

  // Step Progress Bars / Dots for Scenes 3–5
  if (scene.stepIndex) {
    var dotsY = cursorY - lineHeight / 2 + textBlockH + 102;
    var isDotStyle = theme.stepStyle === 'dots';
    var stepH = isDotStyle ? 20 : (theme.stepHeight || 8);
    var stepR = isDotStyle ? 10 : (typeof theme.stepRadius === 'number' ? theme.stepRadius : stepH / 2);
    var widths = [1, 2, 3].map(function (n) {
      if (isDotStyle) return n === scene.stepIndex ? 58 : 20;
      return n === scene.stepIndex ? 96 : 48;
    });
    var gap = 24;
    var totalW = widths[0] + widths[1] + widths[2] + gap * 2;
    var startX = isLeftAligned ? leftX : centerX - totalW / 2;

    widths.forEach(function (w, idx) {
      var stepNum = idx + 1;
      if (stepNum === scene.stepIndex) {
        ctx.fillStyle = theme.primary;
      } else if (stepNum < scene.stepIndex) {
        ctx.fillStyle = theme.stepDone;
      } else {
        ctx.fillStyle = theme.stepIdle;
      }
      drawRoundedRect(ctx, startX, dotsY, w, stepH, stepR);
      ctx.fill();
      startX += w + gap;
    });
  }

  return canvas;
}


export function buildVideoBackdropCanvas(theme, profile) {
  var bgCanvas = document.createElement('canvas');
  bgCanvas.width = 1080;
  bgCanvas.height = 1920;
  var ctx = bgCanvas.getContext('2d');
  if (!ctx) return null;

  if (typeof ctx.createLinearGradient === 'function' && theme.canvasGradStart && theme.canvasGradEnd) {
    var bgGrad = ctx.createLinearGradient(0, 0, 260, 1920);
    bgGrad.addColorStop(0, theme.canvasGradStart);
    bgGrad.addColorStop(0.54, theme.canvasBg);
    bgGrad.addColorStop(1, theme.canvasGradEnd);
    ctx.fillStyle = bgGrad;
  } else {
    ctx.fillStyle = theme.canvasBg;
  }
  ctx.fillRect(0, 0, 1080, 1920);

  if (theme.ambientShape !== 'none') {
    if (theme.ambientShape === 'swiss-blocks') {
      ctx.fillStyle = theme.ambientTop;
      ctx.fillRect(1080 - 340, 0, 340, 340);
      ctx.fillStyle = theme.ambientBottom;
      ctx.fillRect(0, 1920 - 170, 480, 170);
    } else if (theme.ambientShape === 'storybook-hill') {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 140, 100, 310, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.ambientBottom;
      ctx.save();
      ctx.translate(540, 1920 + 10);
      ctx.scale(1.22, 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 520, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme.ambientShape === 'playful-circles') {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 130, 100, 270, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.ambientBottom;
      ctx.beginPath();
      ctx.arc(100, 1920 - 80, 230, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = theme.ambientTop;
      ctx.beginPath();
      ctx.arc(1080 - 150, 150, 370, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.ambientBottom;
      ctx.beginPath();
      ctx.arc(140, 1920 - 120, 410, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme.textureType && theme.textureType !== 'none') {
    ctx.save();
    ctx.fillStyle = theme.textureColor || 'rgba(0, 0, 0, 0.04)';
    ctx.strokeStyle = theme.textureColor || 'rgba(0, 0, 0, 0.04)';
    if (theme.textureType === 'dots' || theme.textureType === 'polka' || theme.textureType === 'paper' || theme.textureType === 'stars') {
      var step = theme.textureType === 'stars' ? 118 : theme.textureType === 'polka' ? 66 : theme.textureType === 'paper' ? 36 : 44;
      var dotR = theme.textureType === 'polka' ? 2.2 : theme.textureType === 'paper' ? 1.1 : 1.4;
      for (var ty = 40; ty < 1920; ty += step) {
        for (var tx = 40; tx < 1080; tx += step) {
          ctx.beginPath();
          ctx.arc(tx, ty, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (theme.textureType === 'lines' || theme.textureType === 'grid') {
      ctx.lineWidth = 1;
      var colStep = theme.id === 'editorial' ? 108 : 90;
      for (var lx = colStep; lx < 1080; lx += colStep) {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 1920);
        ctx.stroke();
      }
      if (theme.textureType === 'grid') {
        for (var ly = 90; ly < 1920; ly += 90) {
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(1080, ly);
          ctx.stroke();
        }
      }
    } else if (theme.textureType === 'diagonal') {
      ctx.lineWidth = 1.5;
      for (var d = -1920; d < 1080; d += 44) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + 1920, 1920);
        ctx.stroke();
      }
    }
    if (theme.id === 'night-calm' && typeof ctx.createRadialGradient === 'function') {
      var moonGlow = ctx.createRadialGradient(540, 650, 40, 540, 650, 540);
      moonGlow.addColorStop(0, 'rgba(124, 224, 195, 0.095)');
      moonGlow.addColorStop(1, 'rgba(124, 224, 195, 0)');
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    ctx.restore();
  }

  if (theme.frameStyle !== 'none' && theme.frameLine && theme.frameLine !== 'transparent') {
    ctx.save();
    ctx.strokeStyle = theme.frameLine;
    ctx.lineWidth = theme.frameStyle === 'dashed' ? 3.5 : theme.id === 'night-calm' ? 1 : 2;
    if (theme.frameStyle === 'dashed' && typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([12, 10]);
    }
    drawRoundedRect(ctx, 76, 76, 1080 - 152, 1920 - 152, theme.frameRadius);
    ctx.stroke();
    if (theme.frameStyle === 'double') {
      drawRoundedRect(ctx, 84, 84, 1080 - 168, 1920 - 168, Math.max(4, theme.frameRadius - 4));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle Minimalist Grid Background (Storytelling Anchor #7)
  ctx.save();
  ctx.globalAlpha = theme.id === 'night-calm' ? 0.16 : 0.28;
  ctx.strokeStyle = theme.frameLine && theme.frameLine !== 'transparent' ? theme.frameLine : 'rgba(60, 60, 60, 0.14)';
  ctx.lineWidth = 1;
  for (var gx = 54; gx < 1080; gx += 54) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 1920);
    ctx.stroke();
  }
  for (var gy = 54; gy < 1920; gy += 54) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(1080, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Dynamic Background Variation (#8): Subtle Scrapbook Paper Texture OR Thin Curved Accent Arcs
  var bgProf = profile;
  ctx.save();
  if (bgProf.bgVariation === 'scrapbook') {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = theme.haloWarmBg || 'rgba(180, 111, 85, 0.14)';
    ctx.strokeStyle = theme.haloWarmBorder || 'rgba(180, 111, 85, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.save();
    ctx.translate(128, 82);
    ctx.rotate(-0.31);
    ctx.fillRect(-73, -17, 146, 34);
    ctx.strokeRect(-73, -17, 146, 34);
    ctx.restore();
    ctx.save();
    ctx.translate(952, 1835);
    ctx.rotate(-0.28);
    ctx.fillRect(-73, -17, 146, 34);
    ctx.strokeRect(-73, -17, 146, 34);
    ctx.restore();
  } else {
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = theme.primary;
    ctx.beginPath();
    ctx.moveTo(-40, 310);
    ctx.bezierCurveTo(160, 220, 260, 110, 310, -30);
    ctx.stroke();
    ctx.strokeStyle = theme.secondary;
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.moveTo(790, 1950);
    ctx.bezierCurveTo(830, 1760, 940, 1650, 1120, 1580);
    ctx.stroke();
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
  }
  ctx.restore();

  return bgCanvas;
}


export function drawPersistentStepBarCanvas(ctx, timeMs, sceneIdx, theme) {
  if (timeMs < 1050 && sceneIdx < 1) return;
  var appearP = Math.min(1, Math.max(0, (timeMs - 1050) / 360));
  var alpha = sceneIdx >= 1 ? 1 : easeOutCubic(appearP);
  var liftY = sceneIdx >= 1 ? 0 : (1 - easeOutBack(appearP)) * -16;
  var activeStep = sceneIdx === 2 ? 1 : sceneIdx === 3 ? 2 : sceneIdx === 4 ? 3 : sceneIdx >= 5 ? 4 : 0;
  var sansStack = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  var isNight = theme.id === 'night-calm';
  var cardBg = isNight ? '#1D2D46' : '#FFFFFF';
  var cardBorder = isNight ? 'rgba(124, 224, 195, 0.34)' : theme.stepIdle;
  var activeInk = isNight ? '#101D30' : '#FFFFFF';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, liftY);

  var boxSize = 56;
  var linkW = 54;
  var gap = 20;
  var totalW = boxSize * 3 + linkW * 2 + gap * 4;
  var x = 540 - totalW / 2;
  var centerY = 246;

  // Progres antar langkah: pengisi penghubung bergerak terus selama
  // 3-15 dtk, jadi frame tidak pernah benar-benar diam.
  var stepSpanStart = 3000;
  var stepSpanEnd = 15000;
  var stepFill = Math.min(1, Math.max(0, (timeMs - stepSpanStart) / (stepSpanEnd - stepSpanStart)));

  for (var n = 1; n <= 3; n++) {
    var isAct = activeStep === n;
    var isDone = activeStep > n;
    var scale = isAct ? 1.12 + 0.035 * Math.sin(timeMs / 420) : 1;
    var cx = x + boxSize / 2;

    ctx.save();
    ctx.translate(cx, centerY);
    ctx.scale(scale, scale);
    ctx.fillStyle = isAct ? theme.primary : (isDone ? (theme.kwPrimaryColor || theme.stepDone) : cardBg);
    ctx.strokeStyle = (isAct || isDone) ? theme.primary : cardBorder;
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -boxSize / 2, -boxSize / 2, boxSize, boxSize, 14);
    ctx.fill();
    ctx.stroke();

    if (isDone) {
      // Langkah selesai ditandai centang, bukan angka.
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 1);
      ctx.lineTo(-2, 9);
      ctx.lineTo(10, -7);
      ctx.stroke();
    } else {
      ctx.fillStyle = isAct ? activeInk : theme.secondary;
      ctx.font = '700 25px ' + sansStack;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n), 0, 1);
    }
    ctx.restore();

    x += boxSize + gap;
    if (n < 3) {
      ctx.fillStyle = cardBorder;
      drawRoundedRect(ctx, x, centerY - 1.5, linkW, 3, 2);
      ctx.fill();
      var linkFill = Math.min(1, Math.max(0, (stepFill - (n - 1) / 3) * 3));
      if (linkFill > 0) {
        ctx.fillStyle = theme.primary;
        drawRoundedRect(ctx, x, centerY - 1.5, linkW * linkFill, 3, 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + linkW * linkFill, centerY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      x += linkW + gap;
    }
  }

  ctx.restore();
}


export function drawVisualAnchorCanvas(ctx, sceneIdx, theme) {
  var anchorPercents = [0.16, 0.33, 0.52, 0.68, 0.84, 1.0];
  var frac = anchorPercents[sceneIdx] || 0.16;
  var trackW = 220;
  var trackX = 540 - trackW / 2;
  var trackY = 312;
  ctx.save();
  ctx.fillStyle = theme.frameLine && theme.frameLine !== 'transparent' ? theme.frameLine : theme.stepIdle;
  drawRoundedRect(ctx, trackX, trackY, trackW, 3, 2);
  ctx.fill();
  ctx.fillStyle = theme.primary;
  drawRoundedRect(ctx, trackX, trackY, trackW * frac, 3, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(trackX + trackW * frac, trackY + 1.5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = theme.canvasBg;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}


// Grain film: tile noise abu-abu yang digambar ulang tiap frame dengan
// offset berbeda. Deterministik (LCG tetap) supaya hasil ekspor konsisten.
var grainTileCanvas = null;
var grainPatternCache = null;
var vignetteCanvasCache = null;

// Vignette dibuat sekali di kanvas kecil lalu diregangkan. Jauh lebih
// murah daripada membuat radial gradient + blend multiply tiap frame.
export function getVignetteCanvas() {
  if (vignetteCanvasCache) return vignetteCanvasCache;
  var w = 270, h = 480;
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  var g = c.getContext('2d');
  var grad = g.createRadialGradient(w * 0.5, h * 0.427, h * 0.219, w * 0.5, h * 0.5, h * 0.635);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.99)');
  grad.addColorStop(1, 'rgba(238, 228, 212, 0.93)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  vignetteCanvasCache = c;
  return c;
}

export function getGrainTileCanvas() {
  if (grainTileCanvas) return grainTileCanvas;
  var size = 256;
  var c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  var g = c.getContext('2d');
  var img = g.createImageData(size, size);
  var seedVal = 20261213;
  for (var i = 0; i < img.data.length; i += 4) {
    seedVal = (seedVal * 1103515245 + 12345) & 0x7fffffff;
    var v = 128 + ((seedVal / 0x7fffffff) * 2 - 1) * 52;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTileCanvas = c;
  return c;
}

export function getGrainPattern(ctx) {
  if (!grainPatternCache) {
    var grainTile = getGrainTileCanvas();
    grainPatternCache = grainTile ? ctx.createPattern(grainTile, 'repeat') : null;
  }
  return grainPatternCache;
}
