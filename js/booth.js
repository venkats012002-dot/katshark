// BOOTH.EXE: a two-laptop photo booth. Each laptop frames its own face (auto-framing with MediaPipe when it loads),
// sends that picture live to the other, and on SNAP both run the same countdown, each shoots its own half at full
// size and sends it over, and both draw the identical photo: the meme on the side, Katttt left, Shark right.

import { C, FONTS, rr, box, windowChrome, fitText, wrap, svgImage, svgURL, heartPath, gridPaper, rng, download, shrinkImage, fontReady } from './draw.js';
import { character as drawChar } from './stickers.js';
const character = (who, expr) => { try { return drawChar(who, expr); } catch { return drawChar(who, 'happy'); } };
import { net, other } from './net.js';
import { store } from './store.js';
import { sfx } from './sound.js';

const NAME = { cat: 'Katttt', shark: 'Shark' };
const HW = 900, HH = 1200;            // one half of the photo, in final pixels (3:4)
const MW = 720;                        // the meme panel's width
const CW = MW + HW * 2, CH = HH;       // the content: meme + two halves
const LW = 540, LH = 720;              // the live picture each laptop sends
const uid = () => Math.random().toString(36).slice(2, 10);

export const MEMES = [
  { expr: 'shocked', cap: 'when the flight prices drop' },
  { expr: ['heart-left', 'heart-right'], cap: 'make one heart. half each', across: true },
  { expr: 'side-eye', cap: 'when the other one says "5 more minutes"' },
  { expr: 'kiss', cap: 'long distance smooch' },
  { expr: 'lol', cap: 'laughing at your own joke' },
  { expr: ['high-five-left', 'high-five-right'], cap: 'high five through the screen', across: true },
  { expr: 'ugly-cry', cap: 'airport goodbyes' },
  { expr: 'smug', cap: 'when I was right. again.' },
  { expr: ['boop-left', 'boop-right'], cap: "boop each other's nose", across: true },
  { expr: 'sleepy', cap: 'time zones be like' },
  { expr: 'scream', cap: 'seeing the phone bill' },
  { expr: 'pout', cap: 'you ate my snack' },
  { expr: 'chipmunk', cap: 'cheeks full of air' },
  { expr: 'gasp', cap: 'the DRAMA' },
  { expr: 'wink', cap: 'hey you' },
  { expr: 'love', cap: 'looking at you on video' },
];
const exprFor = (m, who) => (Array.isArray(m.expr) ? m.expr[who === 'cat' ? 0 : 1] : m.expr);

const FILTERS = {
  none: { label: 'Clear', css: 'none' },
  peach: { label: 'Peach', css: 'saturate(1.08) contrast(0.96) brightness(1.05)', tint: ['#ffb0c8', 0.28] },
  dreamy: { label: 'Dreamy', css: 'brightness(1.08) contrast(0.9) saturate(0.85)', tint: ['#c7b6ff', 0.3] },
  mono: { label: 'Mono', css: 'grayscale(1) contrast(1.12) brightness(1.05)' },
  film: { label: 'Film', css: 'sepia(0.22) contrast(1.06) saturate(1.08)', grain: 0.16 },
};
const SEAMS = { blend: 'Blend', zipper: 'Zipper', torn: 'Torn', hearts: 'Hearts' };

let role = 'cat';
let state = { meme: 0, custom: null, seam: 'blend', filter: 'peach', mode: 'single' };
let auto = true;
let win = null, stage = null, sctx = null, video = null, live = null, lctx = null, remoteVideo = null, overlay = null;
let stream = null, camError = '', detector = null, lastDetect = 0;
let crop = null, cropT = null;
let busy = false, runMeme = null;
const frames = new Map();   // snap id → { cat: [], shark: [] }
const customPics = new Map(); // id → Image

// ── shared state ──
function setState(patch, broadcast = true) {
  Object.assign(state, patch);
  if (broadcast) net.send({ type: 'booth', state });
  controls();
}
net.addEventListener('msg:booth', (e) => { Object.assign(state, e.detail.state); if (win) controls(); });
net.addEventListener('msg:meme-img', (e) => { loadCustom(e.detail.id, e.detail.data); store.set('img:' + e.detail.id, e.detail.data); });
net.addEventListener('msg:snap', (e) => { if (win && !busy) run(e.detail); });
net.addEventListener('msg:frame', (e) => {
  const d = e.detail; const f = frames.get(d.id) || { cat: [], shark: [] };
  const im = new Image(); im.src = d.data; f[d.who][d.i] = im; frames.set(d.id, f);
});
net.addEventListener('connected', () => { if (win) net.send({ type: 'booth', state }); });
net.addEventListener('msg:video-off', () => { if (remoteVideo) remoteVideo.srcObject = null; });
net.addEventListener('stream', (e) => { if (remoteVideo) { remoteVideo.srcObject = e.detail; remoteVideo.play().catch(() => {}); } });
function loadCustom(id, data) { const im = new Image(); im.src = data; customPics.set(id, im); }

// ── the window ──
export function openBooth(makeWindow, r) {
  role = r;
  if (win && document.body.contains(win)) { win.focusWin(); return; }
  win = makeWindow({ id: 'booth', title: 'booth.exe', color: 't-blue', w: Math.min(innerWidth - 180, 1420), h: Math.min(innerHeight - 90, 900) });
  const body = win.querySelector('.body');
  body.innerHTML = `
    <div class="bo">
      <div class="bo-stage"><canvas></canvas><div class="bo-over"></div></div>
      <div class="bo-bar">
        <div class="bo-group bo-meme"></div>
        <div class="bo-group bo-look"></div>
        <div class="bo-shoot"></div>
      </div>
      <video class="bo-hidden" playsinline muted></video>
      <video class="bo-hidden" playsinline muted autoplay></video>
    </div>`;
  stage = body.querySelector('.bo-stage canvas'); sctx = stage.getContext('2d');
  overlay = body.querySelector('.bo-over');
  [video, remoteVideo] = body.querySelectorAll('video');
  if (net.remoteStream) { remoteVideo.srcObject = net.remoteStream; remoteVideo.play().catch(() => {}); }
  live = document.createElement('canvas'); live.width = LW; live.height = LH; lctx = live.getContext('2d');
  controls();
  const ro = new ResizeObserver(fit); ro.observe(body.querySelector('.bo-stage'));
  win.addEventListener('winclose', () => { ro.disconnect(); stopCam(); win = null; });
  startCam();
  loadDetector();
  if (net.connected) net.send({ type: 'booth', state });
  tick();
}

function fit() {
  const box = { width: stage.parentElement.clientWidth, height: stage.parentElement.clientHeight };
  const k = Math.min((box.width - 32) / CW, (box.height - 32) / CH);
  const w = CW * k, h = CH * k, dpr = Math.min(devicePixelRatio || 1, 2);
  Object.assign(stage.style, { width: w + 'px', height: h + 'px' });
  stage.width = Math.round(w * dpr); stage.height = Math.round(h * dpr);
  Object.assign(overlay.style, { width: w + 'px', height: h + 'px' });
}

async function startCam() {
  camError = '';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' }, audio: false });
    video.srcObject = stream; await video.play();
    net.setLocalStream(live.captureStream(30));
  } catch (e) {
    camError = e.name === 'NotAllowedError' ? 'camera blocked: allow it in the address bar' : e.name === 'NotReadableError' ? 'camera busy: turn it off in Meet for a sec, then reopen the booth' : 'no camera found';
    controls();
  }
}
function stopCam() {
  stream?.getTracks().forEach((t) => t.stop()); stream = null;
  net.setLocalStream(null);
}

async function loadDetector() {
  try {
    const v = '0.10.14';
    const m = await import(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${v}/vision_bundle.mjs`);
    const fs = await m.FilesetResolver.forVisionTasks(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${v}/wasm`);
    detector = await m.FaceDetector.createFromOptions(fs, {
      baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: 'GPU' },
      runningMode: 'VIDEO', minDetectionConfidence: 0.5,
    });
    controls();
  } catch (e) { console.warn('[booth] no auto-framing', e); detector = null; }
}

// where to cut the camera picture so the face sits at the same height and size in both halves
function targetCrop(vw, vh, face) {
  const a = HW / HH;
  let ch = vh, cw = ch * a;
  if (cw > vw) { cw = vw; ch = cw / a; }
  let cx = vw / 2, cy = vh / 2;
  if (face && auto) {
    ch = Math.min(vh, Math.max(vh * 0.45, face.h / 0.34)); cw = ch * a;
    if (cw > vw) { cw = vw; ch = cw / a; }
    cx = face.x + face.w / 2; cy = face.y + face.h / 2 + ch * 0.06;
  }
  cx = Math.max(cw / 2, Math.min(vw - cw / 2, cx)); cy = Math.max(ch / 2, Math.min(vh - ch / 2, cy));
  return { x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch };
}

function updateCrop(now) {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw) return;
  if (detector && auto && now - lastDetect > 110) {
    lastDetect = now;
    try {
      const r = detector.detectForVideo(video, now);
      const d = r.detections?.[0]?.boundingBox;
      cropT = targetCrop(vw, vh, d ? { x: d.originX, y: d.originY, w: d.width, h: d.height } : null);
    } catch { /* a frame it couldn't read */ }
  }
  if (!cropT || !auto) cropT = targetCrop(vw, vh, null);
  if (!crop) crop = { ...cropT };
  for (const k of ['x', 'y', 'w', 'h']) crop[k] += (cropT[k] - crop[k]) * 0.12;
}

// the camera, cropped and mirrored, into a canvas of the given size
function drawMe(ctx, w, h) {
  if (!crop) return;
  ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1);
  ctx.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
  ctx.restore();
}

function tick(now = performance.now()) {
  if (!win) return;
  requestAnimationFrame(tick);
  if (stream && video.readyState >= 2) { updateCrop(now); drawMe(lctx, LW, LH); }
  const k = stage.width / CW;
  sctx.setTransform(k, 0, 0, k, 0, 0);
  const meme = runMeme ?? state.meme;
  drawContent(sctx, {
    cat: sourceFor('cat'), shark: sourceFor('shark'),
  }, { ...state, meme }, { live: true, now });
}
function sourceFor(who) {
  if (who === role) return stream && crop ? live : null;
  return net.connected && remoteVideo.readyState >= 2 && remoteVideo.videoWidth ? remoteVideo : null;
}

// ── drawing the photo (live and final use the same code) ──
function drawContent(ctx, src, st, { live: isLive = false, now = 0, seed = 'x', compact = false } = {}) {
  drawMemePanel(ctx, 0, 0, MW, CH, st, { now, compact });
  drawHalves(ctx, MW, 0, src, st, { isLive, seed });
}

function cover(ctx, im, x, y, w, h) {
  const iw = im.videoWidth || im.naturalWidth || im.width, ih = im.videoHeight || im.naturalHeight || im.height;
  if (!iw || !ih) return;
  const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
  ctx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

function placeholder(ctx, who, x, y, w, h) {
  ctx.fillStyle = who === 'cat' ? '#fde3ec' : '#e3edfd'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let gx = x; gx <= x + w; gx += 60) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
  for (let gy = y; gy <= y + h; gy += 60) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
  ctx.stroke();
  const im = svgImage(character(who, who === role ? 'happy' : 'sleepy')).img;
  if (im.complete && im.naturalWidth) ctx.drawImage(im, x + w / 2 - w * 0.3, y + h * 0.28, w * 0.6, w * 0.6);
  const msg = who === role ? (camError || 'starting camera…') : `waiting for ${NAME[who]}`;
  fitText(ctx, msg, x + 40, y + h * 0.28 + w * 0.6 + 20, w - 80, 120, { max: 40, color: C.rose });
}

function drawHalves(ctx, x, y, src, st, { isLive, seed }) {
  const f = FILTERS[st.filter] || FILTERS.none;
  const canFilter = 'filter' in ctx;
  const half = (who, hx, extra = 0) => {
    const s = src[who];
    if (!s) { placeholder(ctx, who, hx, y, HW + extra, HH); return; }
    if (canFilter && f.css !== 'none') ctx.filter = f.css;
    cover(ctx, s, hx, y, HW + extra, HH);
    if (canFilter) ctx.filter = 'none';
  };
  const blend = st.seam === 'blend' && src.cat && src.shark, O = 110;
  // blending: the right half also runs under the fade zone, so the left one melts into it rather than into paper
  if (blend) half('shark', x + HW - O, O); else half('shark', x + HW);
  if (blend) {
    // the left half runs a little into the right one and fades out over it, so the two rooms melt into one
    const tmp = blendCanvas(HW + O, HH);
    const t = tmp.getContext('2d'); t.clearRect(0, 0, HW + O, HH);
    if (canFilter && f.css !== 'none') t.filter = f.css;
    cover(t, src.cat, 0, 0, HW + O, HH); t.filter = 'none';
    // one gradient over the whole canvas: solid up to HW - O, gone by HW + O (destination-in clears outside the shape)
    const g = t.createLinearGradient(HW - O, 0, HW + O, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    t.globalCompositeOperation = 'destination-in'; t.fillStyle = g; t.fillRect(0, 0, HW + O, HH); t.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, x, y);
  } else half('cat', x);
  // one grade over both, so they read as one picture
  if (f.tint) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = f.tint[1]; ctx.fillStyle = f.tint[0]; ctx.fillRect(x, y, HW * 2, HH); ctx.restore(); }
  if (f.grain) { ctx.save(); ctx.globalAlpha = f.grain; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(grainTile(seed), 'repeat'); ctx.fillRect(x, y, HW * 2, HH); ctx.restore(); }
  drawSeam(ctx, x + HW, y, HH, st.seam);
  // name tags
  tag(ctx, x + 26, y + HH - 74, NAME.cat, C.pinkL);
  tag(ctx, x + HW * 2 - 26, y + HH - 74, NAME.shark, C.sky, true);
}
let _blend = null;
function blendCanvas(w, h) { if (!_blend || _blend.width !== w || _blend.height !== h) { _blend = document.createElement('canvas'); _blend.width = w; _blend.height = h; } return _blend; }
const grains = new Map();
function grainTile(seed) {
  if (grains.has(seed)) return grains.get(seed);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256), r = rng(seed);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); grains.set(seed, c); return c;
}
function tag(ctx, x, y, text, fill, right = false) {
  ctx.font = `500 34px ${FONTS.pixel}`; const w = ctx.measureText(text.toUpperCase()).width + 36;
  const bx = right ? x - w : x;
  box(ctx, bx, y, w, 52, { r: 26, fill, lw: 4, shadow: 4 });
  ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text.toUpperCase(), bx + w / 2, y + 28);
}

function drawSeam(ctx, sx, y, h, seam) {
  ctx.save();
  if (seam === 'zipper') {
    ctx.fillStyle = C.lilac; ctx.fillRect(sx - 22, y, 44, h);
    ctx.strokeStyle = C.rose; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - 22, y); ctx.lineTo(sx - 22, y + h); ctx.moveTo(sx + 22, y); ctx.lineTo(sx + 22, y + h); ctx.stroke();
    for (let ty = y + 8, i = 0; ty < y + h; ty += 26, i++) { rr(ctx, i % 2 ? sx - 2 : sx - 16, ty, 18, 14, 4); ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
    const py = y + h * 0.22;
    rr(ctx, sx - 20, py, 40, 56, 10); ctx.fillStyle = C.pink; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
    rr(ctx, sx - 13, py + 50, 26, 70, 12); ctx.fillStyle = C.pink; ctx.fill(); ctx.stroke();
    heartPath(ctx, sx, py + 86, 18); ctx.fillStyle = C.white; ctx.fill();
  } else if (seam === 'torn') {
    const r = rng('torn');
    const pts = []; for (let ty = y; ty <= y + h; ty += 22) pts.push([sx - 14 - r() * 14, ty]);
    const pts2 = []; for (let ty = y + h; ty >= y; ty -= 22) pts2.push([sx + 14 + r() * 14, ty]);
    ctx.shadowColor = 'rgba(184,84,122,.35)'; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 0; ctx.shadowBlur = 6;
    ctx.beginPath(); [...pts, ...pts2].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
    ctx.fillStyle = '#fffaf6'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(236,150,186,.5)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let ty = y + 30; ty < y + h; ty += 30) { ctx.moveTo(sx - 10, ty); ctx.lineTo(sx + 10, ty); } ctx.stroke();
  } else if (seam === 'hearts') {
    ctx.fillStyle = 'rgba(255,253,251,.92)'; ctx.fillRect(sx - 30, y, 60, h);
    ctx.strokeStyle = C.rose; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - 30, y); ctx.lineTo(sx - 30, y + h); ctx.moveTo(sx + 30, y); ctx.lineTo(sx + 30, y + h); ctx.stroke();
    for (let ty = y + 40, i = 0; ty < y + h; ty += 70, i++) { heartPath(ctx, sx, ty, 40); ctx.fillStyle = [C.pink, C.yellow, C.sky, C.lime][i % 4]; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke(); }
  }
  ctx.restore();
}

function drawMemePanel(ctx, x, y, w, h, st, { compact = false } = {}) {
  ctx.save();
  ctx.fillStyle = '#fff4f8'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f6cddd'; ctx.lineWidth = 3; ctx.beginPath();
  for (let gx = x; gx <= x + w; gx += 60) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
  for (let gy = y; gy <= y + h; gy += 60) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
  ctx.stroke();
  const pad = compact ? 26 : 40;
  if (st.custom && customPics.get(st.custom)?.naturalWidth) {
    const im = customPics.get(st.custom);
    const bodyR = windowChrome(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, { title: 'meme.jpg', bar: C.lime, barH: compact ? 44 : 64, shadow: 7, lw: 5 });
    ctx.save(); ctx.beginPath(); ctx.rect(bodyR.x + 3, bodyR.y + 3, bodyR.w - 6, bodyR.h - 6); ctx.clip();
    const k = Math.min((bodyR.w - 30) / im.naturalWidth, (bodyR.h - 30) / im.naturalHeight);
    ctx.drawImage(im, bodyR.x + (bodyR.w - im.naturalWidth * k) / 2, bodyR.y + (bodyR.h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    ctx.restore();
    ctx.restore(); return;
  }
  const mi = ((st.meme % MEMES.length) + MEMES.length) % MEMES.length, m = MEMES[mi];
  const win = windowChrome(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, { title: 'meme.exe', bar: C.pinkL, barH: compact ? 44 : 64, shadow: 7, lw: 5 });
  const ix = win.x + 24, iw = win.w - 48;
  // one centred group: the ask, the caption, the two of them pulling the face side by side (like the photo), names
  const fs = Math.min(iw / 2, win.h * 0.42);
  const askH = compact ? 0 : 40, capH = Math.min(win.h * 0.3, 250), namesH = compact ? 0 : 50, gapA = compact ? 0 : 14, gapB = compact ? 8 : 26;
  const total = askH + gapA + capH + gapB + fs + namesH;
  let gy = win.y + Math.max(compact ? 8 : 20, (win.h - total) / 2 - (compact ? 0 : 16));
  if (!compact) { ctx.font = `500 28px ${FONTS.pixel}`; ctx.fillStyle = '#c98aa4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('MAKE THIS FACE', win.x + win.w / 2, gy + askH / 2); }
  gy += askH + gapA;
  fitText(ctx, m.cap, ix, gy, iw, capH, { max: compact ? 64 : 62, min: 14, color: C.rose });
  gy += capH + gapB;
  const a = svgImage(character('cat', exprFor(m, 'cat'))).img, b = svgImage(character('shark', exprFor(m, 'shark'))).img;
  const cx = win.x + win.w / 2;
  if (a.complete && a.naturalWidth) ctx.drawImage(a, cx - fs, gy, fs, fs);
  if (b.complete && b.naturalWidth) ctx.drawImage(b, cx, gy, fs, fs);
  if (!compact) {
    ctx.font = `500 32px ${FONTS.pixel}`; ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('KATTTT', cx - fs / 2, gy + fs + 8); ctx.fillText('SHARK', cx + fs / 2, gy + fs + 8);
    ctx.font = `500 24px ${FONTS.pixel}`; ctx.fillStyle = '#c98aa4'; ctx.textBaseline = 'bottom';
    ctx.fillText(`${mi + 1} / ${MEMES.length}`, cx, win.y + win.h - 20);
  }
  ctx.restore();
}

// ── controls ──
function controls() {
  if (!win) return;
  const memeBox = win.querySelector('.bo-meme'), look = win.querySelector('.bo-look'), shoot = win.querySelector('.bo-shoot');
  memeBox.innerHTML = ''; look.innerHTML = ''; shoot.innerHTML = '';
  const btn = (label, fn, cls = 'btn small', title = '') => { const b = document.createElement('button'); b.className = cls; b.innerHTML = label; b.title = title; b.onclick = fn; b.disabled = busy; return b; };
  memeBox.append(
    lab('Meme'),
    btn('◀', () => setState({ meme: state.meme - 1, custom: null })),
    btn('▶', () => setState({ meme: state.meme + 1, custom: null })),
    btn('Shuffle', () => setState({ meme: Math.floor(Math.random() * MEMES.length), custom: null })),
    btn(state.custom ? 'Our meme ✓' : 'Paste a meme', () => (state.custom ? setState({ custom: null }) : pickMeme()), 'btn small', 'or press ⌘V with the booth open'),
  );
  look.append(lab('Seam'), chipRow(SEAMS, state.seam, (v) => setState({ seam: v })), lab('Look'), chipRow(Object.fromEntries(Object.entries(FILTERS).map(([k, f]) => [k, f.label])), state.filter, (v) => setState({ filter: v })));
  const af = document.createElement('button'); af.className = 'chip'; af.textContent = detector ? 'Auto-frame' : 'Auto-frame…'; af.setAttribute('aria-pressed', String(auto)); af.title = 'keeps your face at the same height and size as theirs';
  af.onclick = () => { auto = !auto; controls(); }; look.append(af);
  shoot.append(
    btn('Strip ×4', () => snap('strip'), 'btn'),
    btn('Snap!', () => snap('single'), 'btn primary big'),
  );
  if (camError) shoot.prepend(Object.assign(document.createElement('span'), { className: 'bo-err', textContent: camError }));
}
const lab = (t) => Object.assign(document.createElement('span'), { className: 'bo-lab pixel', textContent: t });
function chipRow(map, cur, on) {
  const d = document.createElement('div'); d.className = 'chips';
  for (const [v, label] of Object.entries(map)) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', String(cur === v)); b.onclick = () => on(v); b.disabled = busy; d.appendChild(b); }
  return d;
}
function pickMeme() { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => i.files[0] && useMeme(i.files[0]); i.click(); }
export async function useMeme(file) {
  if (!win) return;
  const { data } = await shrinkImage(file, 1000);
  const id = uid(); loadCustom(id, data); store.set('img:' + id, data);
  net.send({ type: 'meme-img', id, data });
  setState({ custom: id });
}
export const boothOpen = () => !!win;

// ── snapping ──
function snap(mode) {
  if (busy || !win) return;
  const shots = mode === 'strip' ? pickFour() : [state.meme];
  const msg = { type: 'snap', id: Date.now().toString(36) + uid().slice(0, 4), mode, shots, state: { ...state }, by: role };
  net.send(msg);
  run(msg);
}
function pickFour() {
  if (state.custom) return [state.meme, state.meme, state.meme, state.meme];
  const out = [((state.meme % MEMES.length) + MEMES.length) % MEMES.length];
  while (out.length < 4) { const i = Math.floor(Math.random() * MEMES.length); if (!out.includes(i)) out.push(i); }
  return out;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run({ id, mode, shots, state: st }) {
  busy = true; Object.assign(state, st); controls();
  frames.set(id, frames.get(id) || { cat: [], shark: [] });
  for (let i = 0; i < shots.length; i++) {
    runMeme = shots[i];
    await countdown(mode === 'strip' ? `${i + 1} / 4` : '');
    const data = shoot();
    const f = frames.get(id);
    if (data) { const im = new Image(); im.src = data; f[role][i] = im; net.send({ type: 'frame', id, i, who: role, data }); }
    flash();
    await wait(mode === 'strip' ? 1200 : 500);
  }
  runMeme = null;
  say('developing…');
  // wait for the other half (up to 20 s, or not at all when alone)
  const need = shots.length, t0 = Date.now();
  while (net.connected && frames.get(id).shark.filter(Boolean).length + frames.get(id).cat.filter(Boolean).length < need * 2 && Date.now() - t0 < 20000) await wait(150);
  const f = frames.get(id);
  await Promise.all([...f.cat, ...f.shark].filter(Boolean).map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
  await fontReady;
  const out = mode === 'strip' ? composeStrip(f, shots, st, id) : composeSingle(f, shots[0], st, id);
  say('');
  busy = false; controls();
  const data = out.toDataURL('image/jpeg', 0.93);
  store.set('photo:' + id, { id, data, mode, at: Date.now() });
  frames.delete(id);
  showPhoto(data, id);
  document.dispatchEvent(new CustomEvent('katshark:photo'));
}

function countdown(label) {
  return new Promise(async (res) => {
    for (const n of [3, 2, 1]) {
      say(`<b>${n}</b>${label ? `<small>${label}</small>` : ''}`); sfx.blip(); await wait(850);
    }
    say('<b class="smile">smile!</b>'); sfx.go(); await wait(350);
    res();
  });
}
function say(html) { if (overlay) { overlay.innerHTML = html ? `<div class="bo-say pixel">${html}</div>` : ''; } }
function flash() { sfx.shutter(); const f = document.createElement('div'); f.className = 'bo-flash'; overlay.appendChild(f); setTimeout(() => f.remove(), 500); say(''); }

function shoot() {
  if (!stream || !crop) return null;
  const c = document.createElement('canvas'); c.width = HW; c.height = HH;
  drawMe(c.getContext('2d'), HW, HH);
  return c.toDataURL('image/jpeg', 0.9);
}

function today() {
  const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

function composeSingle(f, memeI, st, seed) {
  const P = 64, BAR = 84, FOOT = 150;
  const W = CW + P * 2 + 10, H = P + BAR + CH + FOOT + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  gridPaper(ctx, W, H, { step: 70 });
  const body = windowChrome(ctx, P, P - 20, CW + 10, BAR + CH + 10, { title: 'katttt ♥ shark.jpg', bar: C.lime, barH: BAR, shadow: 10, lw: 5 });
  ctx.save(); ctx.beginPath(); ctx.rect(body.x + 5, body.y + 2.5, CW, CH); ctx.clip(); ctx.translate(body.x + 5, body.y + 2.5);
  drawContent(ctx, { cat: f.cat[0] || null, shark: f.shark[0] || null }, { ...st, meme: memeI }, { seed });
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(body.x + 5 + MW, body.y); ctx.lineTo(body.x + 5 + MW, body.y + CH + 5); ctx.lineWidth = 5; ctx.strokeStyle = C.rose; ctx.stroke();
  footer(ctx, W, H - FOOT + 10, FOOT - 20);
  return c;
}

function composeStrip(f, shots, st, seed) {
  // four rows: the meme small on the left, then the two of you
  const P = 54, BAR = 70, FOOT = 140, RH = 600, gap = 22, k = RH / CH, RW = CW * k + 28;
  const W = RW + P * 2 + 10, H = P + BAR + RH * 4 + gap * 5 + FOOT + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  gridPaper(ctx, W, H, { step: 64 });
  const body = windowChrome(ctx, P, P - 20, RW + 10, BAR + RH * 4 + gap * 5 + 10, { title: 'photo strip ♥', bar: C.sky, barH: BAR, shadow: 10, lw: 5 });
  shots.forEach((mi, i) => {
    const y = body.y + gap + i * (RH + gap), x = body.x + 5;
    ctx.save(); rr(ctx, x + 14, y, RW - 28, RH, 14); ctx.clip();
    // the 2520 x 1200 content, scaled into the row
    ctx.translate(x + 14, y); ctx.scale(k, k);
    drawMemePanel(ctx, 0, 0, MW, CH, { ...st, meme: mi }, { compact: false });
    drawHalves(ctx, MW, 0, { cat: f.cat[i] || null, shark: f.shark[i] || null }, st, { seed: seed + i });
    ctx.restore();
    rr(ctx, x + 14, y, RW - 28, RH, 14); ctx.lineWidth = 5; ctx.strokeStyle = C.rose; ctx.stroke();
  });
  footer(ctx, W, H - FOOT + 6, FOOT - 16);
  return c;
}

function footer(ctx, W, y, h) {
  const a = svgImage(character('cat', 'love')).img, b = svgImage(character('shark', 'love')).img;
  const s = h * 0.95;
  ctx.font = `500 ${Math.round(h * 0.38)}px ${FONTS.pixel}`; ctx.fillStyle = C.rose; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = `KATTTT ♥ SHARK · ${today()}`;
  const tw = ctx.measureText(text).width;
  ctx.fillText(text, W / 2, y + h * 0.42);
  ctx.font = `500 ${Math.round(h * 0.2)}px ${FONTS.pixel}`; ctx.fillStyle = '#c98aa4';
  ctx.fillText('HAPPY ANNIVERSARY · HAPPY NEW YEAR · INDIA ↔ BREMEN', W / 2, y + h * 0.82);
  if (a.complete && a.naturalWidth) ctx.drawImage(a, W / 2 - tw / 2 - s - 16, y - s * 0.1, s, s);
  if (b.complete && b.naturalWidth) ctx.drawImage(b, W / 2 + tw / 2 + 16, y - s * 0.1, s, s);
}

// ── the result ──
let makeWin = null;
export function setWindowMaker(fn) { makeWin = fn; }
export function showPhoto(data, id) {
  if (!makeWin) return;
  const im = new Image(); im.src = data;
  im.onload = () => {
    const maxW = Math.min(innerWidth - 240, 1100), maxH = innerHeight - 220;
    const k = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
    const w = Math.max(600, Math.round(im.naturalWidth * k) + 40), h = Math.round(im.naturalHeight * k) + 50 + 76;
    const pw = makeWin({ id: 'photo-' + id, title: 'photo.jpg', color: 't-pink', w, h });
    const body = pw.querySelector('.body');
    body.innerHTML = `<div class="ph"><img alt="our photo"><div class="ph-bar"><span class="pixel">saved in the album ♥</span><button class="btn small">Close</button><button class="btn small primary">Save PNG</button></div></div>`;
    const img = body.querySelector('img'); img.src = data; img.style.width = Math.round(im.naturalWidth * k) + 'px';
    const [closeB, saveB] = body.querySelectorAll('button');
    closeB.onclick = () => pw.closeWin();
    saveB.onclick = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); download(c, `katttt-shark-${id}.png`); };
  };
}

export function boothPaste(file) { if (win) useMeme(file); }
