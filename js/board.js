// VISION.EXE: two vision boards, Katttt's and Shark's. You edit your own; the other one shows your partner's board
// live (view only) while you're connected. Everything is drawn on one canvas, so Save PNG is exactly what you see.

import { C, PALETTE, FONTS, rr, box, windowChrome, wrap, fitText, svgImage, svgURL, heartPath, rng, download, shrinkImage, fontReady } from './draw.js';
import { STICKERS, GROUPS, ICONS, character } from './stickers.js';
import { store } from './store.js';
import { net, other } from './net.js';

export const BW = 1600, BH = 1000;
const NAME = { cat: 'Katttt', shark: 'Shark' };
const uid = () => Math.random().toString(36).slice(2, 10);
const stickerById = new Map(STICKERS.map((s) => [s.id, s]));
const findSticker = (...keys) => STICKERS.find((s) => keys.some((k) => s.id.includes(k)));

// ── pictures: id → { data, img } (data URLs kept in IndexedDB) ──
const pics = new Map();
function pic(id) {
  let p = pics.get(id);
  if (!p) {
    p = { data: null, img: null, loading: true };
    pics.set(id, p);
    store.get('img:' + id).then((data) => { if (data) setPic(id, data); });
  }
  return p;
}
function setPic(id, data) {
  const p = pics.get(id) || {};
  p.data = data; p.loading = false;
  const img = new Image(); img.onload = () => { p.img = img; dirty(); }; img.src = data;
  pics.set(id, p);
}
async function addPic(data) { const id = uid(); setPic(id, data); await store.set('img:' + id, data); return id; }

// ── boards ──
const boards = { cat: blank('cat'), shark: blank('shark') };
function blank(owner) { return { owner, bg: 'grid', els: [] }; }
let role = 'cat', view = 'cat';
let sel = null, tool = 'select', pen = { color: PALETTE[0], width: 10 };
let history = [], future = [];
let needs = true; const dirty = () => { needs = true; };

// sizes of framed pictures, from the picture's own base size
const FRAME_PAD = { polaroid: [22, 22, 22, 92], tape: [0, 0, 0, 0], window: [10, 58, 10, 10], heart: [0, 0, 0, 0], circle: [0, 0, 0, 0], plain: [0, 0, 0, 0] };
function frameSize(el) {
  if (el.frame === 'heart' || el.frame === 'circle') { const s = Math.max(el.iw, el.ih) * 0.9; return [s, s]; }
  const [l, t, r, b] = FRAME_PAD[el.frame] || FRAME_PAD.plain;
  return [el.iw + l + r, el.ih + t + b];
}

// text elements measure themselves
const mctx = document.createElement('canvas').getContext('2d');
function textFont(el, fs = el.fs) { return el.font === 'hand' ? `700 ${fs}px ${FONTS.hand}` : el.font === 'round' ? `800 ${fs}px ${FONTS.round}` : `500 ${fs}px ${FONTS.pixel}`; }
function textLines(el) { const t = el.font === 'pixel' ? el.text.toUpperCase() : el.text; return t.split('\n'); }
function measureText(el) {
  mctx.font = textFont(el);
  const lines = textLines(el);
  const tw = Math.max(20, ...lines.map((l) => mctx.measureText(l).width));
  const lh = el.fs * (el.font === 'hand' ? 1.0 : 1.12);
  const padX = el.style === 'pill' ? el.fs * 0.6 : el.fs * 0.22, padY = el.style === 'pill' ? el.fs * 0.34 : el.fs * 0.12;
  el.w = tw + padX * 2; el.h = lines.length * lh + padY * 2;
}

// ── element factories ──
function place(el) {
  el.id = uid(); el.rot ??= (Math.random() - 0.5) * 0.2; el.s ??= 1;
  el.x ??= BW / 2 + (Math.random() - 0.5) * 900; el.y ??= BH / 2 + (Math.random() - 0.5) * 480;
  return el;
}
export function makeSticker(sid, at) {
  const st = stickerById.get(sid); if (!st) return null;
  const k = 170 / Math.max(st.w, st.h);
  return place({ type: 'sticker', sid, w: st.w * k, h: st.h * k, ...at });
}
function makeImage(id, w, h, frame = 'polaroid', at) {
  const k = 380 / Math.max(w, h);
  const el = place({ type: 'image', img: id, iw: w * k, ih: h * k, frame, caption: '', title: 'dream.jpg', ...at });
  [el.w, el.h] = frameSize(el); return el;
}
function makeText(text, opts = {}) {
  const el = place({ type: 'text', text, font: 'pixel', style: 'sticker', color: C.rose, fill: C.pinkL, fs: 64, ...opts });
  measureText(el); return el;
}
function makeNote(color = C.butter, text = '') { return place({ type: 'note', text: text || 'write me', color, w: 290, h: 290 }); }
const POPUPS = [
  { title: 'Error', body: 'Too many dreams', kind: 'ok', bar: C.pinkL },
  { title: 'Loading 2027', body: 'please wait while we glow up', kind: 'loading', pct: 62, bar: C.sky },
  { title: 'New message', body: 'I miss you', kind: 'reply', bar: C.lime },
  { title: 'Are you sure?', body: "You can't undo falling in love", kind: 'yesyes', bar: C.butter },
  { title: 'Downloading', body: 'courage.exe', kind: 'loading', pct: 84, bar: C.lilac },
  { title: 'Level up!', body: 'New skill: long distance', kind: 'ok', bar: C.mint },
];
function makePopup(i = 0) { const p = POPUPS[i % POPUPS.length]; return place({ type: 'popup', ...p, w: 440, h: 250 }); }
function makeSpecial(kind) {
  if (kind === 'flight') return place({ type: 'flight', w: 620, h: 250, rot: 0 });
  if (kind === 'clocks') return place({ type: 'clocks', w: 520, h: 250, rot: 0 });
  if (kind === 'stamp') return place({ type: 'stamp', w: 300, h: 360, rot: 0.08 });
  return null;
}
const WORDS = ['2027', 'our year', 'dream big', 'same city soon', 'next visit', 'love you more', 'goals', 'glow up', 'healthy era',
  'create more', 'soft life', 'level up', 'travel', 'save money (lol)', 'Katttt & Shark', 'India ↔ Bremen', 'learn german', 'adventure', 'be brave', 'more dates'];

// ── state helpers ──
const mine = () => boards[role];
const viewing = () => boards[view];
const editable = () => view === role;
const els = () => viewing().els;
const byId = (id) => els().find((e) => e.id === id);

function snapshot() { return JSON.stringify(mine()); }
function commit() {
  history.push(lastSaved); if (history.length > 80) history.shift();
  future = []; lastSaved = snapshot(); save();
}
let lastSaved = '';
let saveT = 0;
function save() {
  dirty();
  clearTimeout(saveT);
  saveT = setTimeout(() => { store.set('board:' + role, mine()); sync(); }, 250);
}
function undo() { if (!history.length) return; future.push(snapshot()); boards[role] = JSON.parse(history.pop()); lastSaved = snapshot(); sel = null; save(); ctxbar(); }
function redo() { if (!future.length) return; history.push(snapshot()); boards[role] = JSON.parse(future.pop()); lastSaved = snapshot(); sel = null; save(); ctxbar(); }

function add(el) {
  if (!el || !editable()) return;
  mine().els.push(el); sel = el.id; commit(); ctxbar();
  pulse = { id: el.id, t: performance.now() };
}
let pulse = null;

// ── sync with the partner ──
const sent = new Set();
function sync() {
  if (!net.connected) return;
  const b = mine();
  for (const e of b.els) if (e.type === 'image' && !sent.has(e.img)) {
    const p = pics.get(e.img);
    if (p?.data) { net.send({ type: 'img', id: e.img, data: p.data }); sent.add(e.img); }
  }
  net.send({ type: 'board', board: b });
}
net.addEventListener('connected', () => { sent.clear(); sync(); });
net.addEventListener('msg:img', (e) => { setPic(e.detail.id, e.detail.data); store.set('img:' + e.detail.id, e.detail.data); });
net.addEventListener('msg:board', (e) => {
  const b = e.detail.board; if (!b || b.owner === role) return;
  boards[b.owner] = b; store.set('board:' + b.owner, b);
  if (view === b.owner) dirty();
  if (win && view !== b.owner) tabs();
});

// ── rendering ──
function drawBg(ctx, b) {
  const bg = b.bg || 'grid';
  const fills = { grid: C.white, mint: '#d8f4ee', butter: '#fff6d6', lilac: '#ebe7fd', pink: '#fde6ee', dream: null };
  if (bg === 'dream') {
    const g = ctx.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#c9f0e9'); g.addColorStop(0.5, '#fadbe7'); g.addColorStop(1, '#fdf1cf');
    ctx.fillStyle = g;
  } else ctx.fillStyle = fills[bg] || C.white;
  ctx.fillRect(0, 0, BW, BH);
  const line = bg === 'grid' ? '#f6cddd' : bg === 'dream' ? 'rgba(236,150,186,.32)' : 'rgba(255,255,255,.85)';
  if (bg === 'butter') {
    ctx.fillStyle = '#f3d98e';
    for (let y = 25; y < BH; y += 50) for (let x = 25; x < BW; x += 50) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  } else {
    ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let x = 0; x <= BW; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, BH); }
    for (let y = 0; y <= BH; y += 80) { ctx.moveTo(0, y); ctx.lineTo(BW, y); }
    ctx.stroke();
  }
}

const TZ = { cat: 'Asia/Kolkata', shark: 'Europe/Berlin' };
function timeIn(tz) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date());
  const g = (t) => +p.find((x) => x.type === t).value;
  return { h: g('hour') % 24, m: g('minute'), s: g('second') };
}

function drawEl(ctx, el, now, px) {
  ctx.save();
  ctx.translate(el.x, el.y); ctx.rotate(el.rot || 0); ctx.scale(el.s, el.s);
  if (now !== null && pulse && pulse.id === el.id) {
    const t = (now - pulse.t) / 380;
    if (t < 1) { const k = 1 + Math.sin(t * Math.PI) * 0.12 * (1 - t); ctx.scale(k, k); } else pulse = null;
  }
  const w = el.w, h = el.h, x = -w / 2, y = -h / 2;
  const sh = (on = true) => { ctx.shadowColor = on ? C.shadow : 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = on ? 5 * px * el.s : 0; ctx.shadowBlur = 0; };
  switch (el.type) {
    case 'sticker': {
      const st = stickerById.get(el.sid); if (!st) break;
      const im = svgImage(st.svg).img;
      if (el.flip) ctx.scale(-1, 1);
      sh(); if (im.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h); sh(false);
      break;
    }
    case 'image': drawImage(ctx, el, x, y, w, h, sh); break;
    case 'text': {
      const lines = textLines(el), lh = el.fs * (el.font === 'hand' ? 1.0 : 1.12);
      ctx.font = textFont(el); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (el.style === 'pill') {
        sh(); rr(ctx, x, y, w, h, Math.min(h / 2, el.fs * 0.7)); ctx.fillStyle = el.fill || C.pinkL; ctx.fill(); sh(false);
        ctx.lineWidth = 4.5; ctx.strokeStyle = C.rose; ctx.stroke();
      }
      lines.forEach((l, i) => {
        const ty = -((lines.length - 1) * lh) / 2 + i * lh + (el.font === 'pixel' ? el.fs * 0.05 : el.fs * 0.06);
        if (el.style === 'sticker') {
          ctx.lineJoin = 'round'; ctx.lineWidth = el.fs * 0.3; ctx.strokeStyle = C.white;
          ctx.shadowColor = C.shadow; ctx.shadowOffsetX = ctx.shadowOffsetY = 4 * px * el.s;
          ctx.strokeText(l, 0, ty); sh(false);
        }
        ctx.fillStyle = el.color; ctx.fillText(l, 0, ty);
      });
      break;
    }
    case 'note': {
      sh(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - 46); ctx.lineTo(x + w - 46, y + h); ctx.lineTo(x, y + h); ctx.closePath();
      ctx.fillStyle = el.color; ctx.fill(); sh(false); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w, y + h - 46); ctx.lineTo(x + w - 40, y + h - 40); ctx.lineTo(x + w - 46, y + h); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.stroke();
      // a bit of tape on top
      ctx.save(); ctx.translate(0, y + 2); ctx.rotate(-0.05); rr(ctx, -54, -16, 108, 32, 4); ctx.fillStyle = 'rgba(185,208,246,.82)'; ctx.fill(); ctx.restore();
      drawNoteText(ctx, el, x + 26, y + 36, w - 52, h - 80);
      break;
    }
    case 'popup': drawPopup(ctx, el, x, y, w, h); break;
    case 'doodle': {
      const pts = el.pts; if (!pts || pts.length < 2) break;
      ctx.lineCap = ctx.lineJoin = 'round';
      const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]); };
      path(); ctx.lineWidth = el.width + 7; ctx.strokeStyle = C.white; ctx.stroke();
      path(); ctx.lineWidth = el.width; ctx.strokeStyle = el.color; ctx.stroke();
      break;
    }
    case 'flight': drawFlight(ctx, el, x, y, w, h, now); break;
    case 'clocks': drawClocks(ctx, el, x, y, w, h); break;
    case 'stamp': drawStamp(ctx, el, x, y, w, h, sh); break;
  }
  ctx.restore();
}

function drawImage(ctx, el, x, y, w, h, sh) {
  const p = pic(el.img), im = p.img;
  const cover = (dx, dy, dw, dh) => {
    if (!im) { ctx.fillStyle = C.pinkL; ctx.fillRect(dx, dy, dw, dh); return; }
    const k = Math.max(dw / im.naturalWidth, dh / im.naturalHeight), sw = dw / k, shh = dh / k;
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - shh) / 2, sw, shh, dx, dy, dw, dh);
  };
  const f = el.frame;
  if (f === 'polaroid') {
    const [l, t, r, b] = FRAME_PAD.polaroid;
    sh(); rr(ctx, x, y, w, h, 8); ctx.fillStyle = C.white; ctx.fill(); sh(false);
    ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke();
    cover(x + l, y + t, w - l - r, h - t - b);
    ctx.lineWidth = 3; ctx.strokeRect(x + l, y + t, w - l - r, h - t - b);
    if (el.caption) { ctx.save(); fitText(ctx, el.caption, x + l, y + h - b + 6, w - l - r, b - 14, { font: FONTS.hand, weight: 700, max: 46, upper: false, color: C.ink }); ctx.restore(); }
  } else if (f === 'window') {
    const body = windowChrome(ctx, x, y, w, h, { title: el.title || 'dream.jpg', bar: C.sky, barH: 48, shadow: 6, lw: 4 });
    ctx.save(); ctx.beginPath(); ctx.rect(body.x + 2, body.y + 2, body.w - 4, body.h - 4); ctx.clip(); cover(body.x, body.y, body.w, body.h); ctx.restore();
    ctx.save(); rr(ctx, x, y, w, h, 16); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke(); ctx.restore();
  } else if (f === 'heart' || f === 'circle') {
    const s = w;
    const shape = () => { if (f === 'heart') heartPath(ctx, 0, s * 0.04, s * 1.02); else { ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, Math.PI * 2); } };
    sh(); shape(); ctx.fillStyle = C.white; ctx.fill(); sh(false);
    ctx.save(); shape(); ctx.clip(); cover(-s / 2, -s / 2, s, s); ctx.restore();
    shape(); ctx.lineWidth = 7; ctx.strokeStyle = C.white; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke();
  } else {
    sh(); rr(ctx, x, y, w, h, 10); ctx.fillStyle = C.white; ctx.fill(); sh(false);
    ctx.save(); rr(ctx, x, y, w, h, 10); ctx.clip(); cover(x, y, w, h); ctx.restore();
    rr(ctx, x, y, w, h, 10); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke();
    if (f === 'tape') {
      const tape = (tx, ty, a, col) => { ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); rr(ctx, -62, -18, 124, 36, 4); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(184,84,122,.35)'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.stroke(); ctx.restore(); };
      tape(x + 18, y + 8, -0.7, 'rgba(247,184,207,.85)'); tape(x + w - 18, y + 8, 0.7, 'rgba(212,245,168,.85)');
    }
  }
}

function drawNoteText(ctx, el, x, y, w, h) {
  let fs = 42; const lines = () => { ctx.font = `700 ${fs}px ${FONTS.hand}`; return wrap(ctx, el.text, w - 4); };
  let ls = lines(); while (ls.length * fs * 1.0 > h && fs > 14) { fs -= 2; ls = lines(); }
  ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ls.forEach((l, i) => {
    const ly = y + i * fs;
    const m = l.match(/^\s*\[( |x|X)?\]\s*/);
    if (m) {
      const bs = fs * 0.62; rr(ctx, x, ly + fs * 0.2, bs, bs, 5); ctx.lineWidth = 3; ctx.strokeStyle = C.rose; ctx.fillStyle = C.white; ctx.fill(); ctx.stroke();
      if (m[1] && m[1].trim()) { ctx.beginPath(); ctx.moveTo(x + bs * 0.2, ly + fs * 0.2 + bs * 0.5); ctx.lineTo(x + bs * 0.42, ly + fs * 0.2 + bs * 0.75); ctx.lineTo(x + bs * 0.85, ly + fs * 0.2 + bs * 0.18); ctx.stroke(); }
      ctx.fillStyle = C.ink; ctx.fillText(l.slice(m[0].length), x + bs + 10, ly);
    } else ctx.fillText(l, x, ly);
  });
}

function drawPopup(ctx, el, x, y, w, h) {
  const body = windowChrome(ctx, x, y, w, h, { title: el.title, bar: el.bar || C.pinkL, barH: 54, shadow: 6, lw: 4 });
  const btnH = 46, hasBtns = el.kind !== 'loading';
  const tH = body.h - (hasBtns ? btnH + 34 : 70);
  fitText(ctx, el.body, body.x + 24, body.y + 14, body.w - 48, tH, { max: 34, min: 12, color: C.rose });
  const by = body.y + body.h - btnH - 18;
  const btn = (bx, label) => {
    ctx.font = `500 24px ${FONTS.pixel}`; const bw = Math.max(80, ctx.measureText(label).width + 36);
    box(ctx, bx - bw / 2, by, bw, btnH, { r: 8, fill: C.sky, lw: 4, shadow: 4 });
    ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, bx, by + btnH / 2 + 1);
    return bw;
  };
  if (el.kind === 'ok') btn(0, 'OK');
  else if (el.kind === 'reply') btn(0, 'REPLY');
  else if (el.kind === 'yesyes') { btn(-70, 'YES'); btn(70, 'YES'); }
  else if (el.kind === 'loading') {
    const bw = body.w - 64, bx = body.x + 32, bh = 34, yy = body.y + body.h - bh - 26;
    rr(ctx, bx, yy, bw, bh, 8); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke();
    const n = 14, gap = 5, sw = (bw - 12 - gap * (n - 1)) / n, on = Math.round((el.pct || 60) / 100 * n);
    for (let i = 0; i < n; i++) { rr(ctx, bx + 6 + i * (sw + gap), yy + 6, sw, bh - 12, 3); ctx.fillStyle = i < on ? C.pink : '#f6e7ee'; ctx.fill(); }
  }
}

function drawFlight(ctx, el, x, y, w, h, now) {
  const a = { x: x + 95, y: y + h - 95 }, b = { x: x + w - 95, y: y + h - 95 };
  const peak = y + 22;
  const pt = (t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * (x + w / 2) + t * t * b.x, y: u * u * a.y + 2 * u * t * (peak - 40) + t * t * b.y }; };
  ctx.setLineDash([3, 18]); ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = C.rose;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(x + w / 2, peak - 40, b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  [[a, 'cat', C.pink], [b, 'shark', C.sky]].forEach(([p, who, col]) => {
    ctx.save(); ctx.shadowColor = C.shadow; ctx.shadowOffsetX = ctx.shadowOffsetY = 5;
    heartPath(ctx, p.x, p.y + 4, 170); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    heartPath(ctx, p.x, p.y + 4, 170); ctx.lineWidth = 4.5; ctx.strokeStyle = C.rose; ctx.stroke();
    const im = svgImage(character(who, 'love')).img;
    if (im.complete && im.naturalWidth) ctx.drawImage(im, p.x - 58, p.y - 60, 116, 116);
  });
  ctx.font = `500 26px ${FONTS.pixel}`; ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('INDIA', a.x, a.y + 78); ctx.fillText('BREMEN', b.x, b.y + 78);
  const T = now === null ? 0.5 : ((now / 4200) % 2);
  const t = T < 1 ? T : 2 - T, dir = T < 1 ? 1 : -1;
  const p = pt(0.08 + t * 0.84), q = pt(0.08 + t * 0.84 + 0.01 * dir);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
  const plane = findSticker('plane');
  if (plane) { const im = svgImage(plane.svg).img; const s = 96 / Math.max(plane.w, plane.h); if (im.complete && im.naturalWidth) ctx.drawImage(im, -plane.w * s / 2, -plane.h * s / 2, plane.w * s, plane.h * s); }
  else { ctx.fillStyle = C.white; ctx.strokeStyle = C.rose; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(-30, -14); ctx.lineTo(-30, 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

function drawClocks(ctx, el, x, y, w, h) {
  [['cat', 'Katttt · India', C.pinkL], ['shark', 'Shark · Bremen', '#e3edfd']].forEach(([who, label, col], i) => {
    const cx = x + w * (i ? 0.75 : 0.25), cy = y + h * 0.42, r = h * 0.33;
    ctx.save(); ctx.shadowColor = C.shadow; ctx.shadowOffsetX = ctx.shadowOffsetY = 5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.lineWidth = 5; ctx.strokeStyle = C.rose; ctx.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8, k % 3 ? 3 : 5.5, 0, 7); ctx.fillStyle = C.rose; ctx.fill(); }
    const t = timeIn(TZ[who]);
    const hand = (ang, len, lw) => { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ang) * len, cy - Math.cos(ang) * len); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.strokeStyle = C.ink; ctx.stroke(); };
    hand(((t.h % 12) + t.m / 60) / 12 * Math.PI * 2, r * 0.48, 8);
    hand((t.m + t.s / 60) / 60 * Math.PI * 2, r * 0.7, 5.5);
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fillStyle = C.rose; ctx.fill();
    ctx.font = `500 24px ${FONTS.pixel}`; ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(label.toUpperCase(), cx, cy + r + 14);
  });
}

function drawStamp(ctx, el, x, y, w, h, sh) {
  // a postage stamp: perforated edge, a heart, the date
  const per = () => {
    ctx.beginPath(); const r = 11, step = 30;
    ctx.moveTo(x, y);
    for (let i = x; i < x + w; i += step) { ctx.lineTo(i + step / 2 - r, y); ctx.arc(i + step / 2, y, r, Math.PI, 0, true); }
    ctx.lineTo(x + w, y);
    for (let i = y; i < y + h; i += step) { ctx.lineTo(x + w, i + step / 2 - r); ctx.arc(x + w, i + step / 2, r, -Math.PI / 2, Math.PI / 2, true); }
    ctx.lineTo(x + w, y + h);
    for (let i = x + w; i > x; i -= step) { ctx.lineTo(i - step / 2 + r, y + h); ctx.arc(i - step / 2, y + h, r, 0, Math.PI, true); }
    ctx.lineTo(x, y + h);
    for (let i = y + h; i > y; i -= step) { ctx.lineTo(x, i - step / 2 + r); ctx.arc(x, i - step / 2, r, Math.PI / 2, -Math.PI / 2, true); }
    ctx.closePath();
  };
  sh(); per(); ctx.fillStyle = C.white; ctx.fill(); sh(false); ctx.lineWidth = 4; ctx.strokeStyle = C.rose; ctx.stroke();
  rr(ctx, x + 24, y + 24, w - 48, h - 48, 6); ctx.fillStyle = C.pinkL; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  heartPath(ctx, 0, y + h * 0.36, w * 0.42); ctx.fillStyle = C.pink; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
  const a = svgImage(character('cat', 'happy')).img, b = svgImage(character('shark', 'happy')).img;
  if (a.complete && a.naturalWidth) ctx.drawImage(a, -w * 0.36, y + h * 0.12, w * 0.32, w * 0.32);
  if (b.complete && b.naturalWidth) ctx.drawImage(b, w * 0.04, y + h * 0.12, w * 0.32, w * 0.32);
  ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `500 46px ${FONTS.pixel}`; ctx.fillText('01.01', 0, y + h * 0.66);
  ctx.font = `500 22px ${FONTS.pixel}`; ctx.fillText('ANNIVERSARY', 0, y + h * 0.78);
  ctx.font = `500 18px ${FONTS.pixel}`; ctx.fillText('2027 · ♥ · POST', 0, y + h * 0.86);
}

function renderBoard(ctx, b, { px = 1, ui = 1, now = performance.now(), selection = null } = {}) {
  drawBg(ctx, b);
  for (const el of b.els) drawEl(ctx, el, now, px);
  if (selection) {
    const el = b.els.find((e) => e.id === selection);
    if (el) {
      ctx.save(); ctx.translate(el.x, el.y); ctx.rotate(el.rot || 0);
      const hw = el.w * el.s / 2 + 10 / ui, hh = el.h * el.s / 2 + 10 / ui;
      ctx.setLineDash([10 / ui, 8 / ui]); ctx.lineWidth = 2.5 / ui; ctx.strokeStyle = C.rose; ctx.strokeRect(-hw, -hh, hw * 2, hh * 2); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(0, -hh - 34 / ui); ctx.stroke();
      const dot = (dx, dy, col) => { ctx.beginPath(); ctx.arc(dx, dy, 9 / ui, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3 / ui; ctx.strokeStyle = C.rose; ctx.stroke(); };
      [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].forEach(([dx, dy]) => dot(dx, dy, C.white));
      dot(0, -hh - 34 / ui, C.yellow);
      ctx.restore();
    }
  }
  // frame line
  ctx.lineWidth = 6; ctx.strokeStyle = C.rose; rr(ctx, 3, 3, BW - 6, BH - 6, 18); ctx.stroke();
}

// ── the window ──
let win = null, cv = null, ctx2 = null, area = null, ctxBarEl = null, tabsEl = null, railEl = null, drawerEl = null, editor = null, trashEl = null;
let vs = 1, ox = 0, oy = 0, dpr = 1;

export async function initBoards(r) {
  role = r; view = r;
  const [a, b] = await Promise.all([store.get('board:cat'), store.get('board:shark')]);
  if (a) boards.cat = a; if (b) boards.shark = b;
  if (!mine().els.length) starter();
  lastSaved = snapshot();
  for (const bd of [boards.cat, boards.shark]) for (const e of bd.els) if (e.type === 'text') measureText(e);
  fontReady.then(() => { for (const bd of [boards.cat, boards.shark]) for (const e of bd.els) if (e.type === 'text') measureText(e); dirty(); });
}

function starter() {
  const b = mine();
  b.els.push(place({ ...makeText(`${NAME[role]}'s 2027`, { style: 'sticker', fs: 92, color: C.rose }), x: 400, y: 110, rot: -0.04 }));
  b.els.push(place({ ...makeSpecial('stamp'), x: 1420, y: 210, rot: 0.1 }));
  const sp = findSticker('sparkle'); if (sp) b.els.push(place({ ...makeSticker(sp.id), x: 880, y: 70, s: 0.55, rot: 0.2 }));
  const fl = findSticker('flower'); if (fl) b.els.push(place({ ...makeSticker(fl.id), x: 120, y: 880, s: 0.8, rot: -0.2 }));
  b.els.push(place({ ...makePopup(0), x: 1270, y: 820, rot: 0.03, s: 0.85 }));
}

export function openBoard(makeWindow) {
  if (win && document.body.contains(win)) { win.focusWin(); return; }
  win = makeWindow({ id: 'vision', title: 'vision.exe', color: 't-green', w: Math.min(innerWidth - 180, 1500), h: Math.min(innerHeight - 90, 960) });
  win.classList.add('boardwin');
  const body = win.querySelector('.body');
  body.innerHTML = `
    <div class="bw">
      <div class="bw-tabs"></div>
      <div class="bw-rail"></div>
      <div class="bw-ctx"></div>
      <div class="bw-area"><canvas></canvas><div class="bw-trash" title="Drop here to delete"></div><div class="bw-peek pixel"></div></div>
      <div class="bw-drawer"></div>
    </div>`;
  tabsEl = body.querySelector('.bw-tabs'); railEl = body.querySelector('.bw-rail'); ctxBarEl = body.querySelector('.bw-ctx');
  area = body.querySelector('.bw-area'); cv = area.querySelector('canvas'); ctx2 = cv.getContext('2d'); drawerEl = body.querySelector('.bw-drawer');
  trashEl = area.querySelector('.bw-trash');
  trashEl.innerHTML = `<img src="${svgURL(ICONS.trash)}" alt="">`;
  tabs(); rail(); drawer(); ctxbar();
  const ro = new ResizeObserver(layout); ro.observe(area);
  bindPointer(); bindDrop();
  win.addEventListener('winclose', () => { ro.disconnect(); win = null; });
  loop();
}

function layout() {
  if (!area) return;
  // clientWidth/Height ignore the window's pop-in scale, which getBoundingClientRect would catch mid-animation
  const r = { width: area.clientWidth, height: area.clientHeight }; dpr = Math.min(devicePixelRatio || 1, 2);
  const pad = 22;
  vs = Math.min((r.width - pad * 2) / BW, (r.height - pad * 2) / BH);
  const w = BW * vs, h = BH * vs; ox = (r.width - w) / 2; oy = (r.height - h) / 2;
  cv.style.left = ox + 'px'; cv.style.top = oy + 'px'; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  dirty();
}

function loop() {
  if (!win) return;
  requestAnimationFrame(loop);
  const anim = els().some((e) => e.type === 'flight' || e.type === 'clocks') || pulse;
  if (!needs && !anim && drag?.mode !== 'pen') return;
  needs = false;
  const k = vs * dpr;
  ctx2.setTransform(k, 0, 0, k, 0, 0);
  renderBoard(ctx2, viewing(), { px: k, ui: vs, selection: editable() ? sel : null });
  if (drag?.mode === 'pen') strokePreview();
}

// ── tabs / rail / drawer / context bar ──
function tabs() {
  if (!tabsEl) return;
  tabsEl.innerHTML = '';
  ['cat', 'shark'].forEach((who) => {
    const b = document.createElement('button');
    b.className = 'bw-tab'; b.setAttribute('aria-pressed', String(view === who));
    const live = who !== role ? (net.connected ? ' · live' : ' · last seen') : '';
    b.innerHTML = `<img src="${svgURL(character(who, 'happy'))}" alt=""><span class="pixel">${NAME[who]}'s board</span><small>${who === role ? 'yours' : 'peek' + live}</small>`;
    b.onclick = () => { view = who; sel = null; stopEdit(); tabs(); ctxbar(); rail(); drawer(); dirty(); peek(); };
    tabsEl.appendChild(b);
  });
  const sp = document.createElement('div'); sp.style.flex = '1'; tabsEl.appendChild(sp);
  const saveB = document.createElement('button'); saveB.className = 'btn small primary'; saveB.innerHTML = 'Save PNG';
  saveB.onclick = exportPNG; tabsEl.appendChild(saveB);
  peek();
}
function peek() {
  const p = area?.querySelector('.bw-peek'); if (!p) return;
  p.textContent = editable() ? '' : (net.connected ? `peeking at ${NAME[view]}'s board · live` : `${NAME[view]}'s board · when you were last connected`);
  p.style.display = editable() ? 'none' : '';
  win?.querySelector('.bw')?.classList.toggle('readonly', !editable());
}

const RAIL = [
  ['select', 'Move', '<path d="M7 4l12 7-5.5 1.5L17 19l-2.5 1.2-3-6.3L7 18z"/>'],
  ['pen', 'Pen', '<path d="M4 20l1.2-4.6L15.8 4.8a2 2 0 012.8 0l.6.6a2 2 0 010 2.8L8.6 18.8z"/><path d="M13.5 7l3.5 3.5"/>'],
  ['text', 'Text', '<path d="M5 6h14M12 6v13M9 19h6"/>'],
  ['note', 'Note', '<path d="M5 4h14v10l-5 6H5z"/><path d="M14 20v-6h5"/>'],
  ['popup', 'Popup', '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/>'],
  ['photo', 'Photo', '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M5 18l5-5 3 3 2.5-2.5L20 18"/>'],
  ['sprinkle', 'Sprinkle', '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'],
  ['bg', 'Paper', '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>'],
];
function rail() {
  if (!railEl) return;
  railEl.innerHTML = '';
  RAIL.forEach(([id, label, svg]) => {
    const b = document.createElement('button');
    b.className = 'rail-btn'; b.title = label; b.setAttribute('aria-pressed', String(tool === id && (id === 'select' || id === 'pen')));
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg><span>${label}</span>`;
    b.onclick = () => railAction(id);
    railEl.appendChild(b);
  });
  const sep = document.createElement('div'); sep.className = 'rail-sep'; railEl.appendChild(sep);
  [['undo', 'Undo', '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'], ['redo', 'Redo', '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>']].forEach(([id, label, svg]) => {
    const b = document.createElement('button'); b.className = 'rail-btn'; b.title = label;
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg><span>${label}</span>`;
    b.onclick = id === 'undo' ? undo : redo; railEl.appendChild(b);
  });
}
let popupI = 1, noteI = 0;
function railAction(id) {
  if (!editable()) return;
  stopEdit();
  if (id === 'select' || id === 'pen') { tool = id; sel = null; rail(); ctxbar(); dirty(); cv.style.cursor = id === 'pen' ? 'crosshair' : ''; return; }
  tool = 'select'; cv.style.cursor = '';
  if (id === 'text') { const el = makeText('type here', { style: 'sticker' }); add(el); setTimeout(() => startEdit(el), 30); }
  if (id === 'note') { const cols = [C.butter, C.pinkL, C.mint, C.lilac, '#e3edfd']; add(makeNote(cols[noteI++ % cols.length], '[ ] visit each other\n[ ] '));  }
  if (id === 'popup') add(makePopup(popupI++));
  if (id === 'photo') pickPhoto();
  if (id === 'sprinkle') sprinkle();
  if (id === 'bg') { const order = ['grid', 'pink', 'mint', 'butter', 'lilac', 'dream']; const b = mine(); b.bg = order[(order.indexOf(b.bg || 'grid') + 1) % order.length]; commit(); }
  rail();
}

function pickPhoto() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
  inp.onchange = () => [...inp.files].forEach((f) => addPhotoFile(f));
  inp.click();
}
export async function addPhotoFile(file, at) {
  if (!editable()) { view = role; tabs(); rail(); drawer(); }
  const { data, w, h } = await shrinkImage(file);
  const id = await addPic(data);
  const frames = ['polaroid', 'polaroid', 'tape', 'window', 'heart'];
  add(makeImage(id, w, h, frames[Math.floor(Math.random() * frames.length)], at));
}
export function addPastedText(t) {
  if (!editable()) return;
  t = t.trim().slice(0, 200); if (!t) return;
  add(makeText(t, { style: t.length > 24 ? 'pill' : 'sticker', font: t.length > 24 ? 'hand' : 'pixel' }));
}

function sprinkle() {
  const pool = STICKERS.filter((s) => s.group === 'cute' && /star|sparkle|flower|heart|cloud|cherr|bow|tulip|butterfly|moon/.test(s.id))
    .concat(STICKERS.filter((s) => s.group === 'love' && /heart/.test(s.id)));
  if (!pool.length) return;
  const r = rng(Date.now());
  const n = 7;
  for (let i = 0; i < n; i++) {
    const st = pool[Math.floor(r() * pool.length)];
    const edge = Math.floor(r() * 4);
    const x = edge === 0 ? 70 + r() * 120 : edge === 1 ? BW - 70 - r() * 120 : 140 + r() * (BW - 280);
    const y = edge === 2 ? 70 + r() * 110 : edge === 3 ? BH - 70 - r() * 110 : 120 + r() * (BH - 240);
    const el = makeSticker(st.id, { x, y, s: 0.42 + r() * 0.32, rot: (r() - 0.5) * 0.8 });
    if (el) mine().els.push(el);
  }
  commit();
}

function drawer() {
  if (!drawerEl) return;
  drawerEl.innerHTML = `<div class="dr-tabs"></div><div class="dr-grid"></div>`;
  const tabsBox = drawerEl.querySelector('.dr-tabs'), grid = drawerEl.querySelector('.dr-grid');
  const groups = [...GROUPS, { id: 'words', label: 'Words' }, { id: 'extras', label: 'Extras' }];
  drawer.cur ??= 'us';
  groups.forEach((g) => {
    const b = document.createElement('button'); b.className = 'chip'; b.textContent = g.label; b.setAttribute('aria-pressed', String(drawer.cur === g.id));
    b.onclick = () => { drawer.cur = g.id; drawer(); };
    tabsBox.appendChild(b);
  });
  const cell = (html, onAdd, dragData, cls = '') => {
    const d = document.createElement('button'); d.className = 'dr-cell ' + cls; d.innerHTML = html;
    d.onclick = () => onAdd(); d.draggable = true;
    d.ondragstart = (e) => { e.dataTransfer.setData('text/katshark', JSON.stringify(dragData)); e.dataTransfer.effectAllowed = 'copy'; };
    grid.appendChild(d);
  };
  if (drawer.cur === 'words') {
    grid.classList.add('words');
    const fills = [C.pinkL, C.lime, C.sky, C.butter, C.lilac, C.mint];
    WORDS.forEach((w, i) => cell(`<span class="pixel" style="background:${fills[i % fills.length]}">${w}</span>`, () => add(makeText(w, { style: 'pill', fill: fills[i % fills.length], fs: 52 })), { k: 'word', w, fill: fills[i % fills.length] }, 'word'));
  } else if (drawer.cur === 'extras') {
    grid.classList.add('words');
    const ex = [
      ['flight', 'Plane between us', 'India ✈ Bremen, flying'], ['clocks', 'Our two clocks', 'your time and hers, live'], ['stamp', 'Anniversary stamp', '01.01 · 2027'],
    ];
    ex.forEach(([k, t, s]) => cell(`<b class="pixel">${t}</b><small>${s}</small>`, () => add(makeSpecial(k)), { k: 'special', kind: k }, 'extra'));
    POPUPS.forEach((p, i) => cell(`<b class="pixel">${p.title}</b><small>${p.body}</small>`, () => add(makePopup(i)), { k: 'popup', i }, 'extra'));
    [[C.butter, 'Sticky note'], [C.pinkL, 'Pink note'], [C.mint, 'Mint note']].forEach(([col, t]) => cell(`<b class="pixel" style="background:${col}">${t}</b><small>checklist: start a line with [ ]</small>`, () => add(makeNote(col, '[ ] ')), { k: 'note', col }, 'extra'));
  } else {
    STICKERS.filter((s) => s.group === drawer.cur).forEach((s) => cell(`<img src="${svgURL(s.svg)}" alt="${s.label}" title="${s.label}">`, () => add(makeSticker(s.id)), { k: 'sticker', id: s.id }));
  }
}

function swatches(colors, cur, on) {
  const d = document.createElement('div'); d.className = 'swatches';
  colors.forEach((c) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-pressed', String(cur === c)); b.onclick = () => on(c); d.appendChild(b); });
  return d;
}
function chips(items, cur, on) {
  const d = document.createElement('div'); d.className = 'chips';
  items.forEach(([v, label]) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', String(cur === v)); b.onclick = () => on(v); d.appendChild(b); });
  return d;
}
function ctxbar() {
  if (!ctxBarEl) return;
  ctxBarEl.innerHTML = '';
  const el = editable() && sel ? byId(sel) : null;
  if (!el) {
    const tip = document.createElement('p'); tip.className = 'ctx-tip';
    tip.textContent = !editable() ? '' : tool === 'pen' ? 'Draw on the board. Pick a colour and a size:' : 'Paste a photo (⌘V) or drop one in · click a sticker to add it · double-click text to edit';
    ctxBarEl.appendChild(tip);
    if (tool === 'pen') {
      ctxBarEl.appendChild(swatches(PALETTE, pen.color, (c) => { pen.color = c; ctxbar(); }));
      ctxBarEl.appendChild(chips([[6, 'Thin'], [10, 'Mid'], [18, 'Fat']], pen.width, (v) => { pen.width = v; ctxbar(); }));
    }
    return;
  }
  const set = (patch, remeasure) => { Object.assign(el, patch); if (remeasure) measureText(el); if (el.type === 'image') [el.w, el.h] = frameSize(el); commit(); ctxbar(); };
  if (el.type === 'text') {
    ctxBarEl.appendChild(chips([['pixel', 'Pixel'], ['hand', 'Hand'], ['round', 'Round']], el.font, (v) => set({ font: v }, true)));
    ctxBarEl.appendChild(chips([['sticker', 'Sticker'], ['pill', 'Pill'], ['plain', 'Plain']], el.style, (v) => set({ style: v }, true)));
    ctxBarEl.appendChild(swatches(el.style === 'pill' ? [C.pinkL, C.lime, C.sky, C.butter, C.lilac, C.mint, C.white] : PALETTE, el.style === 'pill' ? el.fill : el.color, (c) => set(el.style === 'pill' ? { fill: c } : { color: c })));
  }
  if (el.type === 'note') ctxBarEl.appendChild(swatches([C.butter, C.pinkL, C.mint, C.lilac, '#e3edfd', C.peach], el.color, (c) => set({ color: c })));
  if (el.type === 'popup') {
    ctxBarEl.appendChild(swatches([C.pinkL, C.lime, C.sky, C.butter, C.lilac, C.mint], el.bar, (c) => set({ bar: c })));
    ctxBarEl.appendChild(chips([['ok', 'OK'], ['yesyes', 'Yes Yes'], ['reply', 'Reply'], ['loading', 'Loading']], el.kind, (v) => set({ kind: v })));
  }
  if (el.type === 'doodle') ctxBarEl.appendChild(swatches(PALETTE, el.color, (c) => set({ color: c })));
  if (el.type === 'image') ctxBarEl.appendChild(chips([['polaroid', 'Polaroid'], ['tape', 'Tape'], ['window', 'Window'], ['heart', 'Heart'], ['circle', 'Circle'], ['plain', 'Plain']], el.frame, (v) => set({ frame: v })));
  const acts = document.createElement('div'); acts.className = 'chips acts';
  const act = (label, fn) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.onclick = fn; acts.appendChild(b); };
  if (['text', 'note', 'popup'].includes(el.type) || (el.type === 'image' && (el.frame === 'polaroid' || el.frame === 'window'))) act('Edit', () => startEdit(el));
  if (el.type === 'sticker') act('Flip', () => set({ flip: !el.flip }));
  act('Front', () => { const a = mine().els; a.splice(a.indexOf(el), 1); a.push(el); commit(); });
  act('Back', () => { const a = mine().els; a.splice(a.indexOf(el), 1); a.unshift(el); commit(); });
  act('Copy', () => duplicate(el));
  act('Delete', () => remove(el));
  ctxBarEl.appendChild(acts);
}

function duplicate(el) { const c = JSON.parse(JSON.stringify(el)); c.id = uid(); c.x += 40; c.y += 40; mine().els.push(c); sel = c.id; commit(); ctxbar(); }
function remove(el) { const a = mine().els; const i = a.indexOf(el); if (i < 0) return; a.splice(i, 1); sel = null; commit(); ctxbar(); }

// ── editing text in place ──
function startEdit(el) {
  stopEdit();
  if (!editable()) return;
  sel = el.id; ctxbar();
  const ta = document.createElement('textarea'); ta.className = 'bw-edit';
  const isPopup = el.type === 'popup', isCap = el.type === 'image';
  ta.value = isPopup ? `${el.title}\n${el.body}` : isCap ? (el.frame === 'window' ? el.title : el.caption) : el.text;
  if (el.type === 'text' && el.text === 'type here') ta.value = '';
  ta.placeholder = isPopup ? 'title (first line)\nmessage' : isCap ? 'caption' : 'type here';
  const w = Math.max(260, el.w * el.s * vs), h = Math.max(90, el.h * el.s * vs * 0.8);
  const fs = el.type === 'text' ? Math.max(16, el.fs * el.s * vs * 0.7) : 22;
  Object.assign(ta.style, { left: ox + el.x * vs - w / 2 + 'px', top: oy + el.y * vs - h / 2 + 'px', width: w + 'px', height: h + 'px', fontSize: fs + 'px' });
  ta.classList.add(el.type === 'text' ? 'f-' + el.font : 'f-hand');
  area.appendChild(ta); ta.focus(); ta.select();
  editor = { ta, el };
  ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) stopEdit(); });
  ta.addEventListener('blur', () => setTimeout(stopEdit, 0));
}
function stopEdit() {
  if (!editor) return;
  const { ta, el } = editor; editor = null;
  const v = ta.value; ta.remove();
  if (el.type === 'popup') { const [t, ...rest] = v.split('\n'); el.title = (t || 'untitled').slice(0, 40); el.body = rest.join('\n').trim(); }
  else if (el.type === 'image') { if (el.frame === 'window') el.title = v.trim().slice(0, 40) || 'dream.jpg'; else el.caption = v.trim().slice(0, 60); }
  else if (el.type === 'text') { if (!v.trim()) { remove(el); return; } el.text = v; measureText(el); }
  else el.text = v;
  commit(); ctxbar();
}

// ── pointer ──
function toBoard(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / vs, y: (e.clientY - r.top) / vs }; }
function local(el, p) { const dx = p.x - el.x, dy = p.y - el.y, c = Math.cos(-el.rot), s = Math.sin(-el.rot); return { x: (dx * c - dy * s) / el.s, y: (dx * s + dy * c) / el.s }; }
function hit(p) { const a = els(); for (let i = a.length - 1; i >= 0; i--) { const l = local(a[i], p); if (Math.abs(l.x) <= a[i].w / 2 && Math.abs(l.y) <= a[i].h / 2) return a[i]; } return null; }
function handleAt(el, p) {
  const l = local(el, p), k = 1 / el.s, pad = 10 / vs, hw = el.w / 2 + pad * k, hh = el.h / 2 + pad * k, r = 16 / vs * k;
  if (Math.hypot(l.x, l.y + hh + 34 / vs * k) < r) return 'rotate';
  for (const [cx, cy] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) if (Math.hypot(l.x - cx, l.y - cy) < r) return 'scale';
  return null;
}
let drag = null;
function bindPointer() {
  cv.addEventListener('pointerdown', (e) => {
    if (!editable()) return;
    stopEdit();
    cv.setPointerCapture(e.pointerId);
    const p = toBoard(e);
    if (tool === 'pen') { drag = { mode: 'pen', pts: [[p.x, p.y]] }; return; }
    const cur = sel && byId(sel);
    const hnd = cur && handleAt(cur, p);
    if (hnd) { drag = { mode: hnd, el: cur, p0: p, s0: cur.s, r0: cur.rot, d0: Math.hypot(p.x - cur.x, p.y - cur.y), a0: Math.atan2(p.y - cur.y, p.x - cur.x) }; return; }
    const el = hit(p);
    sel = el ? el.id : null; ctxbar(); dirty();
    if (el) drag = { mode: 'move', el, dx: p.x - el.x, dy: p.y - el.y, moved: false };
  });
  cv.addEventListener('pointermove', (e) => {
    const p = toBoard(e);
    if (!drag) { if (tool === 'select' && editable()) { const cur = sel && byId(sel); cv.style.cursor = cur && handleAt(cur, p) ? (handleAt(cur, p) === 'rotate' ? 'grab' : 'nwse-resize') : hit(p) ? 'move' : ''; } return; }
    if (drag.mode === 'pen') { const l = drag.pts[drag.pts.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) > 2.5) drag.pts.push([p.x, p.y]); drawPenPreview(); return; }
    const el = drag.el;
    if (drag.mode === 'move') { el.x = p.x - drag.dx; el.y = p.y - drag.dy; drag.moved = true; overTrash(e); }
    if (drag.mode === 'scale') el.s = Math.max(0.15, Math.min(8, drag.s0 * Math.hypot(p.x - el.x, p.y - el.y) / Math.max(1, drag.d0)));
    if (drag.mode === 'rotate') { let r = drag.r0 + Math.atan2(p.y - el.y, p.x - el.x) - drag.a0; if (e.shiftKey) r = Math.round(r / (Math.PI / 12)) * (Math.PI / 12); el.rot = r; }
    drag.changed = true; dirty();
  });
  const up = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.mode === 'pen') {
      if (d.pts.length > 1) {
        const xs = d.pts.map((q) => q[0]), ys = d.pts.map((q) => q[1]);
        const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
        const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, pad = pen.width;
        mine().els.push({ id: uid(), type: 'doodle', x: cx, y: cy, rot: 0, s: 1, w: maxx - minx + pad * 2, h: maxy - miny + pad * 2, color: pen.color, width: pen.width, pts: d.pts.map(([x, y]) => [Math.round((x - cx) * 10) / 10, Math.round((y - cy) * 10) / 10]) });
        commit();
      }
      dirty(); return;
    }
    if (d.mode === 'move' && trashEl.classList.contains('hot')) { trashEl.classList.remove('hot'); poof(e); remove(d.el); return; }
    if (d.changed) commit();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('dblclick', (e) => { const el = hit(toBoard(e)); if (el && ['text', 'note', 'popup', 'image'].includes(el.type)) startEdit(el); });
}
function overTrash(e) {
  const r = trashEl.getBoundingClientRect();
  trashEl.classList.toggle('hot', e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20);
}
function poof(e) {
  const fx = document.getElementById('fx');
  for (let i = 0; i < 10; i++) {
    const s = document.createElement('div'); s.className = 'float'; s.textContent = ['✦', '♥', '✧'][i % 3];
    Object.assign(s.style, { left: e.clientX + 'px', top: e.clientY + 'px', color: [C.pink, C.rose, C.yellow][i % 3], fontSize: 18 + Math.random() * 16 + 'px' });
    fx.appendChild(s);
    const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
    s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d - 10}px, ${Math.sin(a) * d - 10}px) scale(.4)`, opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
  }
}
function drawPenPreview() { dirty(); }
function strokePreview() {
  const pts = drag.pts; ctx2.lineCap = ctx2.lineJoin = 'round';
  ctx2.beginPath(); ctx2.moveTo(pts[0][0], pts[0][1]); pts.forEach((q) => ctx2.lineTo(q[0], q[1]));
  ctx2.lineWidth = pen.width + 7; ctx2.strokeStyle = C.white; ctx2.stroke(); ctx2.lineWidth = pen.width; ctx2.strokeStyle = pen.color; ctx2.stroke();
}

function bindDrop() {
  area.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; area.classList.add('dropping'); });
  area.addEventListener('dragleave', () => area.classList.remove('dropping'));
  area.addEventListener('drop', async (e) => {
    e.preventDefault(); area.classList.remove('dropping');
    if (!editable()) return;
    const p = toBoard(e), at = { x: Math.max(60, Math.min(BW - 60, p.x)), y: Math.max(60, Math.min(BH - 60, p.y)) };
    const k = e.dataTransfer.getData('text/katshark');
    if (k) {
      const d = JSON.parse(k);
      if (d.k === 'sticker') add(makeSticker(d.id, at));
      if (d.k === 'word') add({ ...makeText(d.w, { style: 'pill', fill: d.fill, fs: 52 }), ...at });
      if (d.k === 'special') add({ ...makeSpecial(d.kind), ...at });
      if (d.k === 'popup') add({ ...makePopup(d.i), ...at });
      if (d.k === 'note') add({ ...makeNote(d.col, '[ ] '), ...at });
      return;
    }
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    files.forEach((f, i) => addPhotoFile(f, { x: at.x + i * 40, y: at.y + i * 40 }));
  });
}

export function boardKey(e) {
  if (!win || editor || !editable()) return false;
  const el = sel && byId(sel);
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.shiftKey ? redo() : undo(); return true; }
  if (mod && e.key.toLowerCase() === 'd' && el) { duplicate(el); return true; }
  if (!el) return false;
  if (e.key === 'Delete' || e.key === 'Backspace') { remove(el); return true; }
  if (e.key === 'Escape') { sel = null; ctxbar(); dirty(); return true; }
  if (e.key === 'Enter' && ['text', 'note', 'popup'].includes(el.type)) { startEdit(el); return true; }
  const n = e.shiftKey ? 20 : 4;
  const mv = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
  if (mv) { el.x += mv[0]; el.y += mv[1]; commit(); return true; }
  return false;
}
export const boardOpen = () => !!win;

async function exportPNG() {
  await fontReady;
  const k = 2, out = document.createElement('canvas'); out.width = BW * k; out.height = BH * k;
  const c = out.getContext('2d'); c.scale(k, k);
  renderBoard(c, viewing(), { px: k, now: null });
  await download(out, `${NAME[view].toLowerCase()}-vision-board-2027.png`);
}
