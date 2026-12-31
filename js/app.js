// Katttt ♥ Peppa OS: the desktop. Who's on this laptop, the menu bar (both clocks, the line to the other laptop),
// icons, windows, and the little things: hugs, kisses, love mail, the two new-year midnights.

import { C, svgURL, fontReady } from './draw.js';
import { STICKERS, ICONS, character } from './stickers.js';
import { net, other } from './net.js';
import { store } from './store.js';
import { sfx } from './sound.js';
import { initBoards, openBoard, addPhotoFile, addPastedText, boardKey, boardOpen } from './board.js';
import { openBooth, boothOpen, boothPaste, setWindowMaker, showPhoto } from './booth.js';

const Q = new URLSearchParams(location.search);
const NAME = { cat: 'Katttt', shark: 'Peppa' };
const CITY = { cat: 'India', shark: 'Bremen' };
const TZ = { cat: 'Asia/Kolkata', shark: 'Europe/Berlin' };
let role = Q.get('as') || localStorage.getItem('katshark-role');
const $ = (s, el = document) => el.querySelector(s);
const LINKS = { meet: 'https://meet.google.com/xwq-jwgs-nqn', puzzle: 'https://tanggle.io/' };
const FALLBACK = {
  meet: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect x="14" y="26" width="92" height="64" rx="12" fill="#b9d0f6" stroke="#b8547a" stroke-width="5"/><rect x="24" y="36" width="34" height="44" rx="6" fill="#fcdbe7" stroke="#b8547a" stroke-width="4"/><rect x="62" y="36" width="34" height="44" rx="6" fill="#fde9a8" stroke="#b8547a" stroke-width="4"/><path d="M40 98h40" stroke="#b8547a" stroke-width="5" stroke-linecap="round"/></svg>',
  puzzle: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><path d="M24 34h22a10 10 0 1 1 20 0h22v22a10 10 0 1 1 0 20v22H66a10 10 0 1 0-20 0H24V76a10 10 0 1 0 0-20z" fill="#d4f5a8" stroke="#b8547a" stroke-width="5" stroke-linejoin="round"/></svg>',
};
// tonight's plan, in order
const PLAN = [
  { id: 'movie', title: 'Movie night', sub: 'Kalakalappu @ Masala Cafe', icon: ['popcorn', 'film-clapper', 'film'] },
  { id: 'pizza', title: 'Pizza night', sub: 'dine in, together', icon: ['pizza'] },
  { id: 'booth', title: 'Photo booth fun', sub: 'pull the meme faces', icon: ['camera'], open: 'booth' },
  { id: 'grateful', title: 'Things we are grateful for', sub: 'a talk, then making our flags', icon: ['cake-flag', 'bunting', 'flag'] },
  { id: 'cake', title: 'Cake cutting', sub: 'anniversary + new year, flags on top', icon: ['cake'] },
  { id: 'vision', title: 'Vision board making', sub: '2027, one board each', icon: ['vision'], open: 'vision' },
];
const sticker = (...keys) => { for (const k of keys) { const s = STICKERS.find((x) => x.id === k) || STICKERS.find((x) => x.id.includes(k)); if (s) return s.svg; } return null; };

// ── windows ──
let z = 100, cascade = 0;
const wins = new Map();
function makeWindow({ id, title, color = 't-green', w = 600, h = 420, x, y }) {
  if (wins.has(id) && document.body.contains(wins.get(id))) { wins.get(id).focusWin(); return wins.get(id); }
  const el = document.createElement('section');
  el.className = `win ${color}`;
  w = Math.min(w, innerWidth - 24); h = Math.min(h, innerHeight - 70);
  x ??= Math.max(12, (innerWidth - w) / 2 + 60 + (cascade % 5) * 26); y ??= Math.max(56, (innerHeight - h) / 2 + 10 + (cascade % 5) * 22);
  cascade++;
  Object.assign(el.style, { width: w + 'px', height: h + 'px', left: Math.min(x, innerWidth - w - 12) + 'px', top: Math.min(y, innerHeight - h - 12) + 'px', zIndex: ++z });
  el.innerHTML = `<header><span class="t"></span><span class="dots"><i title="Hide"></i><i title="Big"></i><i title="Close"></i></span></header><div class="body"></div>`;
  $('.t', el).textContent = title;
  document.body.appendChild(el);
  el.focusWin = () => { el.style.display = ''; el.style.zIndex = ++z; };
  el.closeWin = () => { el.classList.add('closing'); setTimeout(() => { el.remove(); wins.delete(id); el.dispatchEvent(new Event('winclose')); }, 170); };
  const [hide, big, close] = el.querySelectorAll('.dots i');
  hide.onclick = (e) => { e.stopPropagation(); el.style.display = 'none'; };
  big.onclick = (e) => { e.stopPropagation(); el.classList.toggle('max'); };
  close.onclick = (e) => { e.stopPropagation(); el.closeWin(); };
  el.addEventListener('pointerdown', () => { el.style.zIndex = ++z; }, true);
  const head = $('header', el);
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.dots') || el.classList.contains('max')) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const mv = (ev) => { el.style.left = Math.max(-r.width + 120, Math.min(innerWidth - 120, ev.clientX - dx)) + 'px'; el.style.top = Math.max(48, Math.min(innerHeight - 50, ev.clientY - dy)) + 'px'; };
    const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); };
    head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up);
  });
  head.addEventListener('dblclick', (e) => { if (!e.target.closest('.dots')) el.classList.toggle('max'); });
  wins.set(id, el);
  return el;
}
setWindowMaker(makeWindow);

function toast(text, who = other(role), expr = 'love') {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<img src="${svgURL(character(who, expr))}" alt=""><span></span>`; t.querySelector('span').textContent = text;
  document.body.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .4s, transform .4s'; t.style.opacity = '0'; t.style.transform = 'translate(-50%,-20px)'; setTimeout(() => t.remove(), 450); }, 3600);
}

// ── who is this ──
function pickRole() {
  const w = makeWindow({ id: 'who', title: 'who.exe', color: 't-pink', w: 560, h: 420 });
  $('.dots', w).style.visibility = role ? '' : 'hidden';
  $('.body', w).innerHTML = `<p class="who-intro">Whose laptop is this? (Pick once; it remembers.)</p><div class="who"></div>`;
  ['cat', 'shark'].forEach((r) => {
    const b = document.createElement('button');
    b.innerHTML = `<img src="${svgURL(character(r, 'happy'))}" alt=""><b>${NAME[r]}</b><small>${r === 'cat' ? 'Venkat · India' : 'Suma · Bremen'}</small>`;
    b.onclick = () => { localStorage.setItem('katshark-role', r); const u = new URL(location.href); u.searchParams.delete('as'); location.href = u.toString(); };
    $('.who', w).appendChild(b);
  });
}

// ── menu bar ──
function menubar() {
  const bar = document.createElement('div'); bar.id = 'menubar';
  bar.innerHTML = `
    <div class="brand"><img src="${svgURL(character('cat', 'love'))}" alt=""><span>Katttt ♥ Peppa</span><img src="${svgURL(character('shark', 'love'))}" alt=""></div>
    <div id="clocks"></div>
    <div id="status"><i></i><span>connecting</span></div>
    <button id="mute" title="Sound">${sfx.muted ? '🔇' : '🔈'}</button>
    <button id="me" title="Switch laptop">I'm ${NAME[role]}</button>`;
  document.body.appendChild(bar);
  const clocks = $('#clocks');
  ['cat', 'shark'].forEach((r) => {
    const c = document.createElement('div'); c.className = 'clock';
    c.innerHTML = `<img src="${svgURL(character(r, r === 'shark' ? 'happy' : 'happy'))}" alt=""><span>${NAME[r]} · ${CITY[r]}</span><b data-tz="${TZ[r]}"></b>`;
    clocks.appendChild(c);
  });
  const fmt = (tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const tickC = () => document.querySelectorAll('#clocks b').forEach((b) => (b.textContent = fmt(b.dataset.tz)));
  tickC(); setInterval(tickC, 1000);
  $('#me').onclick = pickRole;
  $('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔈'; };
  const st = $('#status');
  net.addEventListener('status', (e) => {
    const { state, detail } = e.detail, o = NAME[other(role)];
    st.className = state === 'connected' ? 'on' : state === 'error' ? 'err' : '';
    $('span', st).textContent = state === 'connected' ? `${o} is here ♥` : state === 'waiting' ? `waiting for ${o}…` : state === 'error' ? (detail === 'taken' ? 'already open in another tab' : 'no line… retrying') : 'connecting…';
    if (state === 'connected') { sfx.chime(); toast(`${o} just arrived ♥`, other(role), 'happy'); }
  });
}

// ── icons ──
function icons() {
  const box = document.createElement('nav'); box.id = 'icons';
  const jokeWho = other(role);
  const list = [
    ['vision', 'Vision', ICONS.vision, () => openBoard(makeWindow)],
    ['booth', 'Booth', ICONS.booth, () => openBooth(makeWindow, role)],
    ['album', 'Album', ICONS.folder, album],
    ['mail', 'Love mail', ICONS.mail, mail],
    ['hug', 'Send hug', ICONS.hug, () => send('hug')],
    ['kiss', 'Send kiss', ICONS.kiss, () => send('kiss')],
    ['party', 'New year', ICONS.party, party],
    ['meet', 'Our call', ICONS.meet || FALLBACK.meet, () => open(LINKS.meet, '_blank', 'noopener')],
    ['puzzle', 'Puzzle', ICONS.puzzle || FALLBACK.puzzle, () => open(LINKS.puzzle, '_blank', 'noopener')],
    ['joke', `${jokeWho === 'shark' ? 'pigs' : 'cats'}.exe`, svgURLraw(character(jokeWho, 'smug')), () => tooMany(jokeWho)],
  ];
  list.forEach(([id, label, svg, fn]) => {
    const b = document.createElement('button'); b.className = 'icon'; b.dataset.id = id;
    b.innerHTML = `<img src="${svg.startsWith('data:') ? svg : svgURL(svg)}" alt=""><span></span>`; $('span', b).textContent = label;
    b.onclick = () => { sfx.pop(); fn(); };
    box.appendChild(b);
  });
  document.body.appendChild(box);
}
const svgURLraw = (s) => svgURL(s);

// ── hugs and kisses ──
function send(kind) {
  if (!net.connected) { toast(`${NAME[other(role)]} isn't here yet`, role, 'pout'); return; }
  net.send({ type: kind, from: role });
  floatHearts(10);
  toast(kind === 'hug' ? `hug sent to ${NAME[other(role)]}` : `kiss sent ♥`, role, kind === 'hug' ? 'happy' : 'kiss');
}
function receive(kind) {
  sfx.chime();
  const hugSticker = STICKERS.find((s) => s.group === 'us' && /hug/.test(s.id));
  const img = document.createElement('img'); img.className = 'hugger';
  img.src = kind === 'hug' && hugSticker ? svgURL(hugSticker.svg) : svgURL(character(other(role), kind === 'hug' ? 'love' : 'kiss'));
  document.body.appendChild(img); setTimeout(() => img.remove(), 2700);
  floatHearts(26);
  toast(kind === 'hug' ? `${NAME[other(role)]} sent you a hug` : `${NAME[other(role)]} sent you a kiss`, other(role), kind === 'hug' ? 'love' : 'kiss');
}
net.addEventListener('msg:hug', () => receive('hug'));
net.addEventListener('msg:kiss', () => receive('kiss'));

function floatHearts(n) {
  const fx = $('#fx');
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'); s.className = 'float';
    s.textContent = ['♥', '♥', '✦', '♡'][i % 4];
    const col = [C.pink, C.rose, '#f39abd', C.yellow][i % 4];
    Object.assign(s.style, { left: 10 + Math.random() * 80 + 'vw', top: '100vh', color: col, fontSize: 22 + Math.random() * 40 + 'px', textShadow: `3px 3px 0 ${C.white}` });
    fx.appendChild(s);
    const d = 2200 + Math.random() * 1800;
    s.animate([{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: `translateY(-${70 + Math.random() * 40}vh) rotate(${(Math.random() - 0.5) * 80}deg)`, opacity: 0 }], { duration: d, delay: Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => s.remove();
  }
}

// ── love mail ──
async function mail() {
  const w = makeWindow({ id: 'mail', title: 'love mail', color: 't-butter', w: 560, h: 560 });
  const body = $('.body', w);
  body.innerHTML = `<div class="mail-body"><textarea placeholder="Dear ${NAME[other(role)]},"></textarea><div class="row"><span class="pixel" style="color:#c98aa4;font-size:13px">arrives on ${NAME[other(role)]}'s screen</span><button class="btn primary">Send ♥</button></div><div class="inbox"></div></div>`;
  const ta = $('textarea', body), btn = $('.btn', body);
  btn.onclick = async () => {
    const text = ta.value.trim(); if (!text) return;
    if (!net.connected) { toast(`${NAME[other(role)]} isn't here yet; it'll wait here`, role, 'pout'); return; }
    net.send({ type: 'mail', from: role, text, at: Date.now() });
    ta.value = ''; sfx.pop(); toast('sent ♥', role, 'kiss');
  };
  const inbox = $('.inbox', body);
  const letters = (await store.get('mail')) || [];
  if (!letters.length) inbox.innerHTML = `<small style="color:#a1808f">no letters yet</small>`;
  letters.slice().reverse().forEach((m) => {
    const b = document.createElement('button'); b.innerHTML = `<span></span><small>${new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>`;
    $('span', b).textContent = m.text.split('\n')[0]; b.onclick = () => letter(m); inbox.appendChild(b);
  });
}
function letter(m) {
  const w = makeWindow({ id: 'letter-' + m.at, title: `from ${NAME[m.from]}.txt`, color: 't-pink', w: 520, h: 440 });
  const d = document.createElement('div'); d.className = 'letter'; d.textContent = m.text;
  const s = document.createElement('small'); s.textContent = `${NAME[m.from]} · ${new Date(m.at).toLocaleString()}`; d.appendChild(s);
  $('.body', w).appendChild(d);
}
net.addEventListener('msg:mail', async (e) => {
  const m = e.detail; const letters = (await store.get('mail')) || []; letters.push(m); store.set('mail', letters);
  sfx.chime(); toast(`you've got mail from ${NAME[m.from]}`, m.from, 'love');
  const env = makeWindow({ id: 'got-' + m.at, title: "you've got mail", color: 't-butter', w: 380, h: 330 });
  $('.body', env).innerHTML = `<div class="err-body"><img src="${svgURL(ICONS.mail)}" style="width:120px;height:120px" alt=""><button class="btn primary">Open</button></div>`;
  $('.btn', env).onclick = () => { env.closeWin(); letter(m); };
});

// ── album ──
async function album() {
  const w = makeWindow({ id: 'album', title: 'album', color: 't-lilac', w: 980, h: 680 });
  const body = $('.body', w); body.innerHTML = '<div class="album"></div>';
  const grid = $('.album', body);
  const keys = ((await store.keys()) || []).filter((k) => String(k).startsWith('photo:'));
  const photos = (await Promise.all(keys.map((k) => store.get(k)))).filter(Boolean).sort((a, b) => b.at - a.at);
  if (!photos.length) grid.innerHTML = '<p>No photos yet. Open the booth and snap one together.</p>';
  photos.forEach((p) => { const b = document.createElement('button'); b.innerHTML = `<img alt="">`; $('img', b).src = p.data; b.onclick = () => showPhoto(p.data, p.id); grid.appendChild(b); });
}
document.addEventListener('katshark:photo', () => { if (wins.has('album') && document.body.contains(wins.get('album'))) { wins.get('album').remove(); wins.delete('album'); album(); } });

// ── the joke ──
function tooMany(who) {
  const n = 26, els = [];
  for (let i = 0; i < n; i++) {
    const im = document.createElement('img'); im.className = 'raining';
    const ex = ['happy', 'love', 'smug', 'wink', 'chipmunk', 'kiss'][i % 6];
    im.src = svgURL(character(who, ex));
    Object.assign(im.style, { left: Math.random() * (innerWidth - 90) + 'px', top: 60 + Math.random() * (innerHeight - 160) + 'px', width: 60 + Math.random() * 70 + 'px' });
    document.body.appendChild(im); els.push(im);
    im.animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: `scale(1) rotate(${(Math.random() - 0.5) * 40}deg)` }], { duration: 380, delay: i * 45, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'both' });
    setTimeout(() => sfx.boop(), i * 45);
  }
  setTimeout(() => {
    const w = makeWindow({ id: 'err', title: 'error', color: 't-pink', w: 420, h: 250 });
    w.style.zIndex = 8700;
    $('.body', w).innerHTML = `<div class="err-body">too many ${who === 'shark' ? 'pigs' : 'cats'}<button class="btn">OK</button></div>`;
    const done = () => { els.forEach((e) => e.remove()); w.closeWin(); };
    $('.btn', w).onclick = done; w.addEventListener('winclose', () => els.forEach((e) => e.remove()));
  }, n * 45 + 400);
}

// ── new year: two midnights, India first, then Bremen ──
function midnights() {
  const y = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(new Date());
  const month = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', month: 'numeric' }).format(new Date());
  const ny = month === 1 ? y : y + 1;
  return { year: ny, cat: Date.parse(`${ny}-01-01T00:00:00+05:30`), shark: Date.parse(`${ny}-01-01T00:00:00+01:00`) };
}
function party() {
  const w = makeWindow({ id: 'party', title: 'new year.exe', color: 't-mint', w: 520, h: 470 });
  const m = midnights();
  $('.body', w).innerHTML = `<div class="party">
    ${['cat', 'shark'].map((r) => `<div class="cd" data-r="${r}"><img src="${svgURL(character(r, 'happy'))}" alt=""><div><small>${CITY[r]} → ${m.year}</small><b>--:--:--</b></div></div>`).join('')}
    <div class="cd"><img src="${svgURL(ICONS.party)}" alt=""><div><small>Anniversary</small><b style="font-size:26px">01.01 ♥ ${NAME.cat} & ${NAME.shark}</b></div></div>
    <p>Confetti goes off at both midnights, India first, Bremen four and a half hours later.</p></div>`;
  const upd = () => {
    if (!document.body.contains(w)) return clearInterval(t);
    w.querySelectorAll('.cd[data-r]').forEach((d) => {
      const left = m[d.dataset.r] - Date.now(), b = $('b', d);
      if (left <= 0) { d.classList.add('done'); b.textContent = 'Happy ' + m.year + '!'; return; }
      const s = Math.floor(left / 1000); b.textContent = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    });
  };
  const t = setInterval(upd, 1000); upd();
}
function watchMidnights() {
  const m = midnights(), fired = new Set(JSON.parse(sessionStorage.getItem('katshark-fired') || '[]'));
  const check = () => {
    for (const r of ['cat', 'shark']) {
      if (Date.now() >= m[r] && Date.now() - m[r] < 3600e3 && !fired.has(r)) {
        fired.add(r); sessionStorage.setItem('katshark-fired', JSON.stringify([...fired]));
        celebrate(r === 'cat' ? `Happy ${m.year}, Katttt! India made it` : `Happy ${m.year}, Peppa! Bremen made it too ♥ happy anniversary`);
      }
    }
  };
  check(); setInterval(check, 1000);
  if (Q.get('party')) setTimeout(() => celebrate(`Happy ${m.year}! (test)`), 800);
}
function celebrate(text) {
  sfx.chime(); confetti(); floatHearts(30);
  const w = makeWindow({ id: 'yay-' + Date.now(), title: 'happy new year', color: 't-butter', w: 600, h: 360 });
  w.style.zIndex = 8600;
  $('.body', w).innerHTML = `<div class="err-body"><div style="display:flex;gap:10px"><img src="${svgURL(character('cat', 'love'))}" style="width:130px" alt=""><img src="${svgURL(character('shark', 'love'))}" style="width:130px" alt=""></div><span></span><button class="btn primary">♥ ♥ ♥</button></div>`;
  $('.err-body > span', w).textContent = text; $('.btn', w).onclick = () => w.closeWin();
}
function confetti() {
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;z-index:9100;pointer-events:none'; document.body.appendChild(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const cols = [C.pink, C.yellow, C.sky, C.lime, C.lilac, C.peach, C.mint, C.rose];
  const ps = Array.from({ length: 220 }, (_, i) => ({ x: i % 2 ? -20 : innerWidth + 20, y: innerHeight * (0.55 + Math.random() * 0.4), vx: (i % 2 ? 1 : -1) * (5 + Math.random() * 9), vy: -(10 + Math.random() * 12), r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.3, s: 7 + Math.random() * 9, c: cols[i % cols.length], k: i % 3 }));
  const t0 = performance.now();
  const step = (now) => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.strokeStyle = C.rose; g.lineWidth = 1.5;
      if (p.k === 0) { g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      else if (p.k === 1) { g.beginPath(); g.arc(0, 0, p.s / 2.4, 0, 7); g.fill(); g.stroke(); }
      else { g.font = `${p.s * 2}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', 0, 0); }
      g.restore();
    }
    if (now - t0 < 5200) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}


// ── tonight's plan: a card pinned to the right of the desktop ──
function planCard() {
  const el = document.createElement('aside'); el.id = 'plan';
  const flower = (keys, cls) => { const svg = sticker(...keys); return svg ? `<img class="pl-fl ${cls}" src="${svgURL(svg)}" alt="">` : ''; };
  const pig = sticker('proposal-pig');
  el.innerHTML = `
    ${flower(['tulip-pink', 'tulip'], 'f1')}${flower(['daisy', 'flower'], 'f2')}${flower(['cherry-blossom', 'sparkle'], 'f3')}${flower(['flower-sprig', 'flower'], 'f4')}${flower(['sunflower', 'flower'], 'f5')}
    <div class="pl-card">
      <header><span>tonight.txt</span><span class="dots"><i></i><i></i><i></i></span></header>
      <div class="pl-body">
        <div class="pl-head"><b>Our night</b><small>31.12 → 01.01 · anniversary + new year</small></div>
        <ol class="pl-list"></ol>
        <div class="pl-foot"><a class="btn small primary pl-call" href="${LINKS.meet}" target="_blank" rel="noopener">Join call</a></div>
      </div>
    </div>
    ${pig ? `<img class="pl-pig" src="${svgURL(pig)}" alt="">` : ''}`;
  document.body.appendChild(el);
  const list = $('.pl-list', el);
  PLAN.forEach((it, i) => {
    const li = document.createElement('li'); li.className = 'pl-item'; li.dataset.id = it.id;
    const icon = sticker(...it.icon) || (it.icon[0] === 'vision' ? ICONS.vision : ICONS.party);
    const src = it.icon[0] === 'vision' ? ICONS.vision : icon;
    li.innerHTML = `<span class="pl-n pixel">${String(i + 1).padStart(2, '0')}</span><img src="${svgURL(src)}" alt=""><div class="pl-t"><b></b><small></small></div>${it.open ? `<button class="chip pl-open">open</button>` : ''}`;
    $('b', li).textContent = it.title; $('small', li).textContent = it.sub;
    const op = $('.pl-open', li);
    if (op) op.onclick = () => { sfx.pop(); it.open === 'booth' ? openBooth(makeWindow, role) : openBoard(makeWindow); };
    list.appendChild(li);
  });
  const fit = () => { const k = Math.min(1, (innerHeight - 70) / (el.scrollHeight + 30), (innerWidth * 0.3) / 390); el.style.setProperty('--k', Math.max(0.62, k)); };
  addEventListener('resize', fit); fontReady.then(fit); fit();
}

// ── first visit ──
function hello() {
  if (localStorage.getItem('katshark-hi')) return;
  localStorage.setItem('katshark-hi', '1');
  const w = makeWindow({ id: 'hi', title: 'read me.txt', color: 't-lilac', w: 480, h: 400, x: 300, y: innerHeight - 470 });
  $('.body', w).innerHTML = `<div class="hi">Hi ${NAME[role]} <b>♥</b> this little desktop is for tonight.<ol>
    <li><b>Booth</b>: open it together, pull the meme face, hit Snap. You both get the same photo.</li>
    <li><b>Vision</b>: your own 2027 board. Peek at ${NAME[other(role)]}'s live.</li>
    <li><b>Hug, kiss, love mail</b>: they pop up on ${NAME[other(role)]}'s screen.</li></ol>Confetti at both midnights.</div>`;
}

// ── paste + keys ──
function topWin() { let best = null, bz = -1; for (const [id, el] of wins) if (document.body.contains(el) && el.style.display !== 'none' && +el.style.zIndex > bz) { bz = +el.style.zIndex; best = id; } return best; }
addEventListener('paste', (e) => {
  if (e.target.closest?.('textarea, input')) return;
  const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
  const top = topWin();
  if (files.length) {
    e.preventDefault();
    if (top === 'booth' && boothOpen()) { boothPaste(files[0]); return; }
    if (!boardOpen()) openBoard(makeWindow);
    files.forEach((f) => addPhotoFile(f));
    return;
  }
  const text = e.clipboardData?.getData('text/plain');
  if (text && top === 'vision') { e.preventDefault(); addPastedText(text); }
});
addEventListener('keydown', (e) => {
  if (e.target.closest?.('textarea, input')) return;
  if (topWin() === 'vision' && boardKey(e)) e.preventDefault();
});

// ── start ──
async function start() {
  const fx = document.createElement('div'); fx.id = 'fx'; document.body.appendChild(fx);
  if (role !== 'cat' && role !== 'shark') { role = null; pickRole(); return; }
  document.title = `${NAME[role]} ♥ ${NAME[other(role)]}`;
  menubar(); icons(); planCard();
  await initBoards(role);
  net.start(role);
  watchMidnights();
  hello();
  if (Q.get('open') === 'booth') openBooth(makeWindow, role);
  if (Q.get('open') === 'vision') openBoard(makeWindow);
  fontReady.then(() => document.body.classList.add('fonts'));
}
start();
