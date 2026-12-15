// Bentuk dasar kanvas: persegi membulat dan penelusur SVG path.
// Hanya memakai argumen (ctx / d) dan fungsi bawaan; tanpa state aplikasi.

export function drawRoundedRect(ctx, x, y, w, h, r) {
  var radius = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath();
  if (radius <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// Deterministic SVG Path Tracer for Canvas 2D (supports M, L, H, V, C, Q, Z across all browsers & Safari iPad)
export function traceSvgPathToCanvas(ctx, d) {
  var tokens = String(d || '').match(/[a-zA-Z]|-?\d*\.?\d+/g);
  if (!tokens || !tokens.length) return;
  var idx = 0;
  var cmd = '';
  var curX = 0;
  var curY = 0;
  var startX = 0;
  var startY = 0;

  ctx.beginPath();
  while (idx < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[idx])) {
      cmd = tokens[idx++];
    }
    if (cmd === 'M') {
      curX = parseFloat(tokens[idx++]);
      curY = parseFloat(tokens[idx++]);
      startX = curX;
      startY = curY;
      ctx.moveTo(curX, curY);
      cmd = 'L';
    } else if (cmd === 'L') {
      curX = parseFloat(tokens[idx++]);
      curY = parseFloat(tokens[idx++]);
      ctx.lineTo(curX, curY);
    } else if (cmd === 'H') {
      curX = parseFloat(tokens[idx++]);
      ctx.lineTo(curX, curY);
    } else if (cmd === 'V') {
      curY = parseFloat(tokens[idx++]);
      ctx.lineTo(curX, curY);
    } else if (cmd === 'C') {
      var x1 = parseFloat(tokens[idx++]);
      var y1 = parseFloat(tokens[idx++]);
      var x2 = parseFloat(tokens[idx++]);
      var y2 = parseFloat(tokens[idx++]);
      curX = parseFloat(tokens[idx++]);
      curY = parseFloat(tokens[idx++]);
      ctx.bezierCurveTo(x1, y1, x2, y2, curX, curY);
    } else if (cmd === 'Q') {
      var qx = parseFloat(tokens[idx++]);
      var qy = parseFloat(tokens[idx++]);
      curX = parseFloat(tokens[idx++]);
      curY = parseFloat(tokens[idx++]);
      ctx.quadraticCurveTo(qx, qy, curX, curY);
    } else if (cmd === 'Z' || cmd === 'z') {
      ctx.closePath();
      curX = startX;
      curY = startY;
      cmd = '';
    } else {
      idx++;
    }
  }
}
