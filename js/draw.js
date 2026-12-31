// Canvas helpers shared by the board and the booth: the palette, the fonts, rounded shapes, retro window chrome,
// SVG stickers as images, and pixel text that wraps.

export const C = {
  rose: '#b8547a', shadow: '#f2a7c4', pink: '#f7b8cf', pinkL: '#fcdbe7', mint: '#bdeee4', teal: '#8fd8cf',
  butter: '#fde9a8', yellow: '#f9d56e', peach: '#fbc79a', orange: '#f6a96b', lime: '#d4f5a8', green: '#9ed97a',
  sky: '#b9d0f6', blue: '#9ab8f2', lilac: '#d6d0f8', purple: '#a99cec', white: '#fffdfb', ink: '#4a4148', grid: '#f6c7d8',
};
// the reference's paint palette, for doodles, text and notes
export const PALETTE = ['#f39abd', '#f6a96b', '#f9d56e', '#8ed07a', '#8fb8f2', '#a99cec', '#fffdfb', '#4a4148', '#b8547a'];
export const FONTS = {
  pixel: '"Pixelify Sans", monospace',
  hand: '"Gaegu", cursive',
  round: '"Nunito", sans-serif',
};
export const fontReady = Promise.all([
  document.fonts.load('600 40px "Pixelify Sans"'), document.fonts.load('400 40px "Pixelify Sans"'),
  document.fonts.load('700 40px "Gaegu"'), document.fonts.load('400 40px "Gaegu"'), document.fonts.load('800 40px "Nunito"'),
]).catch(() => {});

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// a filled + outlined rounded box with the pink offset shadow
export function box(ctx, x, y, w, h, { r = 14, fill = C.white, stroke = C.rose, lw = 4, shadow = 6, shadowColor = C.shadow } = {}) {
  if (shadow) { rr(ctx, x + shadow, y + shadow, w, h, r); ctx.fillStyle = shadowColor; ctx.fill(); }
  rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// retro window: title bar in a pastel, title in pixel caps, the three dots on the right; returns the body rect
export function windowChrome(ctx, x, y, w, h, { title = '', bar = C.lime, r = 16, lw = 4, shadow = 7, barH = 0, fill = C.white } = {}) {
  barH = barH || Math.max(30, Math.min(60, h * 0.16));
  box(ctx, x, y, w, h, { r, lw: 0, shadow, fill });
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = bar; ctx.fillRect(x, y, w, barH);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(x, y + barH); ctx.lineTo(x + w, y + barH); ctx.lineWidth = lw; ctx.strokeStyle = C.rose; ctx.stroke();
  rr(ctx, x, y, w, h, r); ctx.lineWidth = lw; ctx.strokeStyle = C.rose; ctx.stroke();
  const d = barH * 0.36, gap = d * 0.55;
  [C.yellow, C.green, C.pink].forEach((col, i) => {
    const cx = x + w - barH * 0.42 - (2 - i) * (d + gap) - d / 2, cy = y + barH / 2;
    ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = lw * 0.75; ctx.stroke();
  });
  if (title) {
    ctx.fillStyle = C.rose; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let fs = barH * 0.5; ctx.font = `500 ${fs}px ${FONTS.pixel}`;
    const maxW = w - barH * 0.5 - 3 * (d + gap) - barH * 0.6;
    while (ctx.measureText(title.toUpperCase()).width > maxW && fs > 8) { fs -= 1; ctx.font = `500 ${fs}px ${FONTS.pixel}`; }
    ctx.fillText(title.toUpperCase(), x + barH * 0.42, y + barH / 2 + 1);
  }
  return { x, y: y + barH, w, h: h - barH, barH };
}

// wrap text to a width; returns lines
export function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

// fit wrapped text into a box: shrinks the font until it fits; draws centred
export function fitText(ctx, text, x, y, w, h, { font = FONTS.pixel, weight = 500, max = 60, min = 10, color = C.rose, upper = true, lh = 1.12, align = 'center' } = {}) {
  const t = upper ? String(text).toUpperCase() : String(text);
  let fs = max, lines;
  for (; fs >= min; fs -= 1) {
    ctx.font = `${weight} ${fs}px ${font}`;
    lines = wrap(ctx, t, w);
    if (lines.length * fs * lh <= h && lines.every((l) => ctx.measureText(l).width <= w)) break;
  }
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const total = lines.length * fs * lh;
  const tx = align === 'center' ? x + w / 2 : align === 'left' ? x : x + w;
  lines.forEach((l, i) => ctx.fillText(l, tx, y + h / 2 - total / 2 + fs * lh * (i + 0.5)));
  return fs;
}

// SVG string → cached Image
const svgCache = new Map();
export function svgImage(svg) {
  let e = svgCache.get(svg);
  if (!e) {
    const img = new Image();
    e = { img, ready: new Promise((r) => { img.onload = () => r(img); img.onerror = () => r(img); }) };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    svgCache.set(svg, e);
  }
  return e;
}
export const svgURL = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// heart path centred at (0,0), size s (width)
export function heartPath(ctx, cx, cy, s) {
  const k = s / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + k * 0.85);
  ctx.bezierCurveTo(cx - k * 1.15, cy + k * 0.05, cx - k * 1.0, cy - k * 0.95, cx, cy - k * 0.38);
  ctx.bezierCurveTo(cx + k * 1.0, cy - k * 0.95, cx + k * 1.15, cy + k * 0.05, cx, cy + k * 0.85);
  ctx.closePath();
}

// grid paper (the desktop's), for photo backgrounds
export function gridPaper(ctx, w, h, { step = 56, line = 'rgba(236,150,186,.34)', top = '#c3eee6', mid = '#f9d6e4', bottom = '#fdf0c9', lw = 2 } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top); g.addColorStop(0.52, mid); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.beginPath();
  for (let x = 0; x <= w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
}

// seeded random, so both laptops draw the same grain and the same sprinkles
export function rng(seed) {
  let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) | 0;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export function download(canvas, name) {
  return new Promise((res) => canvas.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, 'image/png'));
}

// a file / blob / dataURL → a downscaled dataURL (keeps PNG when it may have transparency)
export async function shrinkImage(src, max = 1400) {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
  let alpha = false;
  const type = typeof src === 'string' ? (src.slice(5, 14)) : (src.type || '');
  if (/png|gif|webp|svg/.test(type)) {
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) { alpha = true; break; }
  }
  if (typeof src !== 'string') URL.revokeObjectURL(url);
  return { data: alpha ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.88), w, h };
}
