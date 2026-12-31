// Sticker art for Katttt & Suma (the cat and the pig; Suma's API key stays 'shark'): pastel, chunky rose outlines, tiny faces. Every piece is a plain SVG string
// (no fonts, no <text>, no filters, no ids) so it draws onto a canvas through an Image.
// Exports: PAL, character(who, expr), EXPRESSIONS, STICKERS, GROUPS, ICONS.

export const PAL = {
  rose: '#b8547a', pink: '#f7b8cf', lightPink: '#fcdbe7', mint: '#bdeee4', teal: '#8fd8cf', butter: '#fde9a8',
  yellow: '#f9d56e', peach: '#fbc79a', orange: '#f6a96b', lime: '#cdf3a2', green: '#9ed97a', sky: '#b5cdf7',
  blue: '#9ab8f2', lilac: '#c9c1f5', purple: '#a99cec', white: '#fffdfb', ink: '#4a4148', blush: '#f6a1bf',
  fur: '#5b5160', berry: '#ef8fb0', mouth: '#d9668f', silver: '#e6e1ec',
};
const P = PAL;

// ── tiny SVG kit ─────────────────────────────────────────────────────────────
const n = (v) => +(+v).toFixed(2);
const NS = 'stroke="none"';
const sw = (w) => `stroke-width="${w}"`;
const st = (c, w) => `stroke="${c}"` + (w != null ? ` stroke-width="${w}"` : '');
const C = (cx, cy, r, fill, a = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${a}/>`;
const E = (cx, cy, rx, ry, fill, a = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${a}/>`;
const Rc = (x, y, w, h, r, fill, a = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" ${a}/>`;
const Pa = (d, fill = 'none', a = '') => `<path d="${d}" fill="${fill}" ${a}/>`;
const G = (t, body, a = '') => `<g transform="${t}" ${a}>${body}</g>`;
const svg = (w, h, body, s = 5) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
  `<g fill="none" stroke="${P.rose}" stroke-width="${s}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

// a path drawn in unit coordinates (absolute M/L/C/Q/Z only), placed at (cx, cy) and scaled
function tf(d, cx, cy, sx, sy = sx) {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (v) => n(i++ % 2 === 0 ? cx + +v * sx : cy + +v * sy));
}
// an outlined tube along a path: the rose outline under a coloured core
const tube = (d, col, w = 12, ow = 5) => Pa(d, 'none', st(P.rose, w + ow * 2)) + Pa(d, 'none', st(col, w));

const HEART = 'M0 1 C-0.2 0.8 -1 0.35 -1 -0.25 C-1 -0.65 -0.7 -0.9 -0.42 -0.9 C-0.2 -0.9 -0.05 -0.75 0 -0.55 C0.05 -0.75 0.2 -0.9 0.42 -0.9 C0.7 -0.9 1 -0.65 1 -0.25 C1 0.35 0.2 0.8 0 1 Z';
const HEART_L = 'M0 -0.55 C-0.05 -0.75 -0.2 -0.9 -0.42 -0.9 C-0.7 -0.9 -1 -0.65 -1 -0.25 C-1 0.35 -0.2 0.8 0 1';
const DROP = 'M0 -1 C0.45 -0.35 0.8 0.05 0.8 0.42 C0.8 0.85 0.42 1.1 0 1.1 C-0.42 1.1 -0.8 0.85 -0.8 0.42 C-0.8 0.05 -0.45 -0.35 0 -1 Z';
const heart = (cx, cy, r, fill, a = '') => Pa(tf(HEART, cx, cy, r), fill, a);
const drop = (cx, cy, r, fill, rot = 0, a = '') => G(`translate(${n(cx)} ${n(cy)}) rotate(${rot})`, Pa(tf(DROP, 0, 0, r), fill, a));
function starPts(cx, cy, R, r, k = 5, rot = -90) {
  const pts = [];
  for (let i = 0; i < k * 2; i++) {
    const a = ((rot + (i * 180) / k) * Math.PI) / 180, rr = i % 2 ? r : R;
    pts.push(`${n(cx + rr * Math.cos(a))},${n(cy + rr * Math.sin(a))}`);
  }
  return pts.join(' ');
}
const star = (cx, cy, R, fill, a = '', r = R * 0.5) => `<polygon points="${starPts(cx, cy, R, r)}" fill="${fill}" ${a}/>`;
function sparkle(cx, cy, R, fill, a = '') {
  const k = R * 0.16;
  return Pa(`M${n(cx)} ${n(cy - R)} Q${n(cx + k)} ${n(cy - k)} ${n(cx + R)} ${n(cy)} Q${n(cx + k)} ${n(cy + k)} ${n(cx)} ${n(cy + R)} Q${n(cx - k)} ${n(cy + k)} ${n(cx - R)} ${n(cy)} Q${n(cx - k)} ${n(cy - k)} ${n(cx)} ${n(cy - R)} Z`, fill, a);
}
// shapes that should read as one outlined blob: outline every part, then fill every part on top
function blob(parts, fill, w) {
  const outline = parts.map((p) => p.replace('/>', ` fill="${fill}" ${w ? sw(w * 2) : sw(10)}/>`)).join('');
  const fills = parts.map((p) => p.replace('/>', ` fill="${fill}" ${NS}/>`)).join('');
  return outline + fills;
}
const bc = (cx, cy, r) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`;
const be = (cx, cy, rx, ry) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/>`;
const br = (x, y, w, h, r) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}"/>`;

// a small kawaii face for objects
function kf(cx, cy, s = 1, o = {}) {
  const g = (o.gap ?? 9) * s, col = o.eye || P.ink, out = [];
  if (o.closed) {
    const arc = (x) => `M${n(x - 3.6 * s)} ${n(cy - 0.5 * s)} Q${n(x)} ${n(cy + 3.6 * s)} ${n(x + 3.6 * s)} ${n(cy - 0.5 * s)}`;
    out.push(Pa(arc(cx - g) + ' ' + arc(cx + g), 'none', st(col, n(2.3 * s))));
  } else {
    out.push(C(cx - g, cy, 2.7 * s, col, NS), C(cx + g, cy, 2.7 * s, col, NS));
  }
  if (o.blush !== false) out.push(E(cx - g - 4.5 * s, cy + 5 * s, 4.2 * s, 2.6 * s, P.blush, NS), E(cx + g + 4.5 * s, cy + 5 * s, 4.2 * s, 2.6 * s, P.blush, NS));
  const my = cy + 2.6 * s;
  if (o.mouth === 'o') out.push(E(cx, my + 1.6 * s, 2.2 * s, 2.6 * s, P.mouth, st(col, n(1.8 * s))));
  else if (o.mouth === 'smile') out.push(Pa(`M${n(cx - 4 * s)} ${n(my)} Q${n(cx)} ${n(my + 5 * s)} ${n(cx + 4 * s)} ${n(my)}`, 'none', st(col, n(2.2 * s))));
  else out.push(Pa(`M${n(cx - 4.6 * s)} ${n(my)} Q${n(cx - 2.3 * s)} ${n(my + 4 * s)} ${n(cx)} ${n(my)} Q${n(cx + 2.3 * s)} ${n(my + 4 * s)} ${n(cx + 4.6 * s)} ${n(my)}`, 'none', st(col, n(2.2 * s))));
  return out.join('');
}

// ── the couple ──────────────────────────────────────────────────────────────
// Katttt: a soft black cat with a pink collar and a bell. Suma ('shark' in the API): a rosy-peach pig in a little coral
// dress with a white collar, front-facing, with a round snout and ears whose tips flop forward.
const PIG = { skin: '#f9b8c2', deep: '#f2a0b3', dress: '#f2737f', blush: '#ec7f9c' };
const CH = {
  cat: { base: P.fur, eye: P.white, line: P.white, tear: P.sky, blush: P.blush, ey: 106, my: 123, cy: 121 },
  shark: { base: PIG.skin, eye: P.ink, line: P.ink, tear: P.sky, blush: PIG.blush, ey: 93, my: 136, cy: 114 },
};

function catBase() {
  const b = P.fur;
  return [
    Pa('M34 194 C34 162 64 150 100 150 C136 150 166 162 166 194 Z', b),
    Pa('M56 151 Q100 179 144 151 L147 161 Q100 193 53 161 Z', P.pink, sw(6)),
    C(100, 182, 8.5, P.yellow, sw(5)), Pa('M94 184 L106 184', 'none', sw(3)),
    Pa('M40 92 L46 32 Q49 20 60 26 L100 58 Z', b),
    Pa('M160 92 L154 32 Q151 20 140 26 L100 58 Z', b),
    Pa('M53 74 L56 41 L83 60 Z', P.pink, NS),
    Pa('M147 74 L144 41 L117 60 Z', P.pink, NS),
    E(100, 104, 66, 54, b),
    Pa('M22 108 L44 113 M22 124 L44 121 M178 108 L156 113 M178 124 L156 121', 'none', sw(3.5)),
  ].join('');
}
// one ear, left side: a small triangle whose tip folds forward
const PIG_EAR = G('translate(64 70) scale(0.84) translate(-64 -70)', Pa('M48 84 C40 66 34 46 31 32 Q30 24 38 26 C57 33 76 43 92 56 Z', PIG.skin) +
  Pa('M52 72 C47 60 42 48 40 38 C53 45 64 52 76 60 Z', PIG.deep, NS) +
  Pa('M31 32 Q30 24 38 26 C44 28 50 31 55 34 C47 38 42 44 38 51 C35 44 33 38 31 32 Z', PIG.skin, sw(6)), 'stroke-width="9"');
function pigBase(body = true) {
  const b = PIG.skin;
  return [
    body ? Pa('M34 194 C34 162 64 150 100 150 C136 150 166 162 166 194 Z', PIG.dress) : '',
    body ? Pa('M100 160 C94 177 72 181 60 167 C68 159 86 157 100 160 Z', P.white, sw(6)) + Pa('M100 160 C106 177 128 181 140 167 C132 159 114 157 100 160 Z', P.white, sw(6)) +
      heart(100, 184, 5.5, P.white, sw(3)) : '',
    PIG_EAR, mir(PIG_EAR),
    E(100, 102, 66, 60, b),
    E(100, 114, 21, 12.5, PIG.deep, sw(6)), E(92, 114, 3.6, 5.4, P.rose, NS), E(108, 114, 3.6, 5.4, P.rose, NS),
    E(91, 106.5, 4, 1.8, P.white, NS + ' opacity="0.75"'),
  ].join('');
}

function arm(who, d) { return who === 'shark' ? tube(d, PIG.skin, 14, 5) : tube(d, P.fur, 12, 5); }
function paw(who, x, y, rot = 0, palm = false, s = 1) {
  const c = CH[who];
  let g;
  if (who === 'cat') {
    g = Pa('M-15 6 C-17 -9 -10 -19 0 -19 C10 -19 17 -9 15 6 C13 15 7 18 0 18 C-7 18 -13 15 -15 6 Z', c.base, sw(5.5));
    g += palm
      ? E(0, 6, 7, 5.5, P.pink, NS) + C(-8, -7, 3.4, P.pink, NS) + C(0, -11, 3.4, P.pink, NS) + C(8, -7, 3.4, P.pink, NS)
      : Pa('M-5 -18 L-5 -11 M5 -18 L5 -11', 'none', sw(3.5));
  } else {
    // a trotter: a soft round hand with a two-toed hoof cap
    g = Pa('M-14 8 C-16 -8 -10 -18 0 -18 C10 -18 16 -8 14 8 C12 16 6 18 0 18 C-6 18 -12 16 -14 8 Z', c.base, sw(5.5)) +
      Pa('M-12.5 -6 C-10 -14 -5 -18 0 -18 C5 -18 10 -14 12.5 -6 Q0 -2 -12.5 -6 Z', PIG.deep, sw(4)) + Pa('M0 -18 L0 -4', 'none', sw(3.5));
    if (palm) g += E(0, 6, 5.5, 4, PIG.blush, NS);
  }
  return G(`translate(${n(x)} ${n(y)}) rotate(${rot}) scale(${s})`, g);
}
// the part of a circle that lies outside an ellipse, as an open path (for bulges that grow out of a head)
function outerArc(cx, cy, r, ex, ey, rx, ry) {
  const N = 240, at = (i) => { const a = (i / N) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const inside = (i) => { const [x, y] = at(i); return ((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 < 0.985; };
  let start = 0; while (start < N && !inside(start)) start++;
  const pts = [];
  for (let k = 0; k <= N; k++) { const i = (start + k) % N; if (!inside(i) || (pts.length && !inside((i + 1) % N)) || (!pts.length && !inside((i + 1) % N))) pts.push(at(i)); }
  return 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L');
}
const mir = (body) => G('matrix(-1 0 0 1 200 0)', body);
const Z = (x, y, s, fill = P.lilac) =>
  `<polygon points="${[[0, 0], [1, 0], [1, 0.24], [0.38, 0.76], [1, 0.76], [1, 1], [0, 1], [0, 0.76], [0.62, 0.24], [0, 0.24]].map(([a, b]) => `${n(x + a * s)},${n(y + b * s)}`).join(' ')}" fill="${fill}" ${sw(3)}/>`;

function face(who, e) {
  const c = CH[who], L = 78, R = 122, y = c.ey, m = c.my, cy = c.cy, sh = who === 'shark';
  const ln = (d, w = 4.5, col = c.line) => Pa(d, 'none', st(col, w));
  const dot = (x, yy = y, r = 6) => sh
    ? C(x, yy, r, P.ink, NS) + C(x - 2, yy - 2.2, r * 0.32, P.white, NS)
    : C(x, yy, r, P.white, NS);
  const big = (x, r = 11, pr = 5.5, dx = 0, dy = 1) =>
    C(x, y, r, P.white, sh ? st(P.ink, 3) : NS) + C(x + dx, y + dy, pr, P.ink, NS) + C(x + dx - pr * 0.4, y + dy - pr * 0.45, pr * 0.38, P.white, NS);
  const happy = (x) => ln(`M${x - 8} ${y + 3} Q${x} ${y - 8} ${x + 8} ${y + 3}`);
  const closed = (x, d = 0) => ln(`M${x - 8} ${y - 1 + d} Q${x} ${y + 7 + d} ${x + 8} ${y - 1 + d}`);
  const cheeks = (rx = 10, ry = 6, dy = 0) => E(sh ? 56 : 60, cy + dy, rx, ry, c.blush, NS) + E(sh ? 144 : 140, cy + dy, rx, ry, c.blush, NS);
  const nose = sh ? '' : Pa('M95 114 L105 114 L100 119.5 Z', P.pink, st(P.pink, 3.5));
  const omega = (yy = m) => (sh
    ? ln(`M91 ${yy} Q95.5 ${yy + 5.5} 100 ${yy} Q104.5 ${yy + 5.5} 109 ${yy}`, 3.6)
    : ln(`M100 119 L100 ${yy} M90 ${yy - 1} Q95 ${yy + 6} 100 ${yy} Q105 ${yy + 6} 110 ${yy - 1}`, 3.6));
  const openMouth = (d, tongue) => Pa(d, P.mouth, NS) + (tongue ? Pa(tongue, P.pink, NS) : '') + Pa(d, 'none', st(c.line, 3.6));
  const tearCol = c.tear;

  switch (e) {
    case 'happy':
      return happy(L) + happy(R) + cheeks() + nose + omega();
    case 'shocked':
      return big(L, sh ? 10.5 : 12, 3.6) + big(R, sh ? 10.5 : 12, 3.6) + cheeks(8, 5, 4) + nose +
        openMouth(`M100 ${m - 1} C106 ${m - 1} 107 ${m + 13} 100 ${m + 13} C93 ${m + 13} 94 ${m - 1} 100 ${m - 1} Z`) +
        ln('M30 60 L18 48 M24 78 L10 74 M170 60 L182 48 M176 78 L190 74', 5, P.rose) + drop(168, 92, 9, P.sky, 20, sw(3.5));
    case 'side-eye': {
      const eye = (x) => Pa(`M${x - 10} ${y - 3} Q${x} ${y + 12} ${x + 10} ${y - 3} Z`, P.white, sh ? st(P.ink, 2.5) : NS) +
        C(x + 5.5, y + 1.5, 4, P.ink, NS) + ln(`M${x - 12} ${y - 3.5} L${x + 12} ${y - 4.5}`, 4.5);
      return eye(L) + eye(R) + ln(`M${L - 10} ${y - 15} L${L + 9} ${y - 13} M${R - 9} ${y - 14} L${R + 10} ${y - 18}`, 4) +
        cheeks(8, 5) + nose + ln(`M92 ${m + 3} L110 ${m}`, 3.6);
    }
    case 'kiss':
      return closed(L) + closed(R) + cheeks(12, 7) + nose +
        ln(`M96 ${m - 4} C104 ${m - 6} 108 ${m - 1} 101 ${m + 2} C108 ${m + 5} 104 ${m + 10} 96 ${m + 8}`, 3.8) +
        heart(176, 84, 11, P.pink, sw(4)) + heart(184, 58, 6.5, P.pink, sw(3.5));
    case 'lol':
      return ln(`M${L - 8} ${y - 7} L${L + 6} ${y} L${L - 8} ${y + 7} M${R + 8} ${y - 7} L${R - 6} ${y} L${R + 8} ${y + 7}`, 4.8) +
        cheeks(11, 6.5, 2) + nose +
        openMouth(`M84 ${m - 2} L116 ${m - 2} Q116 ${m + 20} 100 ${m + 20} Q84 ${m + 20} 84 ${m - 2} Z`, `M91 ${m + 14} Q100 ${m + 7} 109 ${m + 14} Q105 ${m + 19} 100 ${m + 19} Q95 ${m + 19} 91 ${m + 14} Z`) +
        drop(22, y - 12, 8, tearCol, -60, sw(3.5)) + drop(178, y - 12, 8, tearCol, 60, sw(3.5)) + drop(16, y + 10, 5.5, tearCol, -80, sw(3)) + drop(184, y + 10, 5.5, tearCol, 80, sw(3));
    case 'ugly-cry': {
      const stream = (x, dir) => Pa(`M${x - 6} ${y + 5} C${x - 7 + dir * 2} ${y + 22} ${x - 10 + dir * 4} ${y + 34} ${x - 8 + dir * 4} ${y + 48} L${x + 5 + dir * 4} ${y + 48} C${x + 4 + dir * 4} ${y + 34} ${x + 6} ${y + 20} ${x + 6} ${y + 5} Z`, tearCol, sw(3.5));
      return stream(L, -1) + stream(R, 1) +
        ln(`M${L - 9} ${y - 2} Q${L} ${y + 5} ${L + 9} ${y - 2} M${R - 9} ${y - 2} Q${R} ${y + 5} ${R + 9} ${y - 2}`, 5) +
        ln(`M${L - 11} ${y - 11} L${L + 8} ${y - 19} M${R + 11} ${y - 11} L${R - 8} ${y - 19}`, 4.2) + nose +
        openMouth(`M82 ${m + 1} Q88 ${m - 6} 94 ${m + 1} Q100 ${m - 6} 106 ${m + 1} Q112 ${m - 6} 118 ${m + 1} Q117 ${m + 21} 100 ${m + 21} Q83 ${m + 21} 82 ${m + 1} Z`, `M90 ${m + 16} Q100 ${m + 9} 110 ${m + 16} Q105 ${m + 20} 100 ${m + 20} Q95 ${m + 20} 90 ${m + 16} Z`) +
        drop(30, y - 20, 6, tearCol, -40, sw(3)) + drop(170, y - 20, 6, tearCol, 40, sw(3));
    }
    case 'smug': {
      const eye = (x) => Pa(`M${x - 9} ${y} Q${x} ${y + 10} ${x + 9} ${y} Z`, sh ? P.ink : P.white, NS) + ln(`M${x - 10} ${y} L${x + 10} ${y}`, 4.5);
      return eye(L) + eye(R) + ln(`M${L - 10} ${y - 11} L${L + 9} ${y - 10} M${R - 9} ${y - 15} Q${R} ${y - 22} ${R + 10} ${y - 15}`, 4) +
        cheeks(10, 6) + nose + ln(`M90 ${m + 3} Q102 ${m + 7} 112 ${m - 4}`, 3.8);
    }
    case 'pout':
      return dot(L) + dot(R) + ln(`M${L - 11} ${y - 15} L${L + 8} ${y - 9} M${R + 11} ${y - 15} L${R - 8} ${y - 9}`, 4.2) +
        cheeks(13, 8, 1) + nose + ln(`M91 ${m + 6} Q100 ${m - 3} 109 ${m + 6}`, 3.8) +
        ln('M168 50 Q169 57 176 58 M182 50 Q181 57 174 58 M168 72 Q169 65 176 64 M182 72 Q181 65 174 64', 4.5, P.berry);
    case 'sleepy': {
      const bubble = sh ? C(129, 119, 7.5, '#e3edfd', sw(3)) + C(126.5, 116.5, 2, P.white, NS) : C(114, 121, 8, '#e3edfd', sw(3)) + C(111, 118, 2.2, P.white, NS);
      return closed(L, 2) + closed(R, 2) + cheeks(10, 6, 2) + nose + ln(`M95 ${m + 4} Q100 ${m + 7} 105 ${m + 4}`, 3.4) + bubble +
        Z(164, 52, 17) + Z(182, 30, 11);
    }
    case 'scream':
      return E(L, y + 1, 7, 10, P.white, sh ? st(P.ink, 3) : NS) + E(R, y + 1, 7, 10, P.white, sh ? st(P.ink, 3) : NS) +
        C(L, y + 3, 2.6, P.ink, NS) + C(R, y + 3, 2.6, P.ink, NS) + nose +
        openMouth(sh ? `M100 ${m - 3} C108 ${m - 3} 108 ${m + 18} 100 ${m + 18} C92 ${m + 18} 92 ${m - 3} 100 ${m - 3} Z` : `M100 ${m - 3} C110 ${m - 3} 110 ${m + 27} 100 ${m + 27} C90 ${m + 27} 90 ${m - 3} 100 ${m - 3} Z`) +
        arm(who, 'M40 198 C40 170 44 150 50 132') + arm(who, 'M160 198 C160 170 156 150 150 132') +
        paw(who, 52, 126, -12, false) + paw(who, 148, 126, 12, false) +
        ln('M28 52 L16 40 M172 52 L184 40 M100 18 L100 6', 5, P.rose);
    case 'heart': // left half of a two-person heart, on the right edge
      return happy(L) + happy(R) + cheeks(11, 6.5) + nose + omega() +
        Pa(tf(HEART_L + ' Z', 200, 88, 34), P.pink, NS) + Pa(tf(HEART_L, 200, 88, 34), 'none') +
        Pa('M182 70 Q186 62 192 62', 'none', st(P.white, 4)) +
        arm(who, 'M150 196 C158 176 168 150 176 132') + paw(who, 180, 126, 30, true);
    case 'boop':
      return dot(L + 4) + dot(R + 4) + cheeks(11, 6.5) + nose +
        (sh ? ln(`M95 ${m} Q100 ${m + 5} 105 ${m}`, 3.6) : ln(`M100 119 L100 ${m} M94 ${m} Q100 ${m + 5} 106 ${m}`, 3.6)) +
        arm(who, 'M148 192 C160 172 172 150 186 128') + paw(who, 188, 122, 52, false) +
        ln('M180 96 L186 88 M192 102 L197 98', 3.5, P.rose);
    case 'high-five':
      return happy(L) + happy(R) + cheeks(11, 6.5) + nose +
        openMouth(`M88 ${m - 2} L112 ${m - 2} Q112 ${m + 13} 100 ${m + 13} Q88 ${m + 13} 88 ${m - 2} Z`, `M93 ${m + 9} Q100 ${m + 4} 107 ${m + 9} Q104 ${m + 12} 100 ${m + 12} Q96 ${m + 12} 93 ${m + 9} Z`) +
        arm(who, 'M152 192 C164 160 174 120 178 92') + paw(who, 180, 80, 14, true, 1.15) +
        ln('M192 50 L197 44 M194 64 L198 62', 3.5, P.rose);
    case 'hold':
      return happy(L) + happy(R) + cheeks(11, 6.5) + nose + omega() +
        arm(who, 'M150 196 C162 184 176 176 188 172') + paw(who, 188, 170, 78, false);
    case 'wave':
      return happy(L) + happy(R) + cheeks(11, 6.5) + nose +
        openMouth(`M89 ${m - 2} L111 ${m - 2} Q111 ${m + 12} 100 ${m + 12} Q89 ${m + 12} 89 ${m - 2} Z`, `M94 ${m + 8} Q100 ${m + 4} 106 ${m + 8} Q103 ${m + 11} 100 ${m + 11} Q97 ${m + 11} 94 ${m + 8} Z`) +
        arm(who, 'M154 192 C166 162 170 122 168 96') + paw(who, 168, 84, 16, true, 1.1) +
        ln('M186 66 Q193 78 188 92 M178 48 Q188 50 192 58', 4, P.rose);
    case 'chipmunk': {
      const puff = c.base, hd = sh ? [100, 102, 66, 60] : [100, 104, 66, 54];
      const puffs = [44, 156].map((x) => C(x, cy + 8, 25, puff, NS) + Pa(outerArc(x, cy + 8, 25, ...hd), 'none')).join('');
      return puffs + E(46, cy + 10, 11, 6.5, c.blush, NS) + E(154, cy + 10, 11, 6.5, c.blush, NS) +
        dot(L + 2, y - 2, 6.5) + dot(R - 2, y - 2, 6.5) + nose + ln(`M95 ${m + 3} Q97.5 ${m + 6} 100 ${m + 3} Q102.5 ${m + 6} 105 ${m + 3}`, 3.4);
    }
    case 'wink':
      return dot(L) + ln(`M${R - 9} ${y + 2} Q${R} ${y - 8} ${R + 9} ${y + 2}`) + ln(`M${R + 9} ${y + 2} L${R + 13} ${y - 1}`, 3.5) +
        cheeks(11, 6.5) + nose + ln(`M89 ${m} Q100 ${m + 9} 111 ${m}`, 3.8) +
        Pa(`M100 ${m + 4.5} Q100 ${m + 16} 107 ${m + 15} Q112 ${m + 12} 109 ${m + 2.5}`, P.pink, st(c.line, 3.2)) +
        sparkle(150, y - 22, 10, P.yellow, sw(3.5));
    case 'gasp':
      return big(L, sh ? 11 : 12.5, sh ? 6.5 : 7.5, 0, 1.5) + big(R, sh ? 11 : 12.5, sh ? 6.5 : 7.5, 0, 1.5) + C(L + 4, y + 5, 1.8, P.white, NS) + C(R + 4, y + 5, 1.8, P.white, NS) +
        ln(`M${L - 10} ${y - 20} Q${L} ${y - 26} ${L + 10} ${y - 21} M${R - 10} ${y - 21} Q${R} ${y - 26} ${R + 10} ${y - 20}`, 4) +
        cheeks(9, 5.5, 3) + nose +
        openMouth(`M100 ${m} C108 ${m} 108 ${m + 14} 100 ${m + 14} C92 ${m + 14} 92 ${m} 100 ${m} Z`) +
        arm(who, 'M66 198 C72 190 80 184 88 180') + paw(who, 96, 174, 48, false, 1.1) +
        sparkle(22, 62, 10, P.yellow, sw(3.5)) + sparkle(178, 44, 8, P.yellow, sw(3)) + (sh ? '' : '');
    case 'love':
      return heart(L, y - (sh ? 3 : 0), 11, P.berry, sw(3.5)) + heart(R, y - (sh ? 3 : 0), 11, P.berry, sw(3.5)) + C(L - 4, y - 4 - (sh ? 3 : 0), 2.2, P.white, NS) + C(R - 4, y - 4 - (sh ? 3 : 0), 2.2, P.white, NS) +
        cheeks(11, 6.5, 2) + nose +
        openMouth(`M89 ${m - 1} Q100 ${m + 15} 111 ${m - 1} Z`) +
        heart(22, 70, 8, P.pink, sw(3.5)) + heart(178, 74, 10, P.pink, sw(3.5)) + heart(186, 46, 6, P.lilac, sw(3));
    default:
      return happy(L) + happy(R) + cheeks() + nose + omega();
  }
}

export const EXPRESSIONS = ['happy', 'shocked', 'side-eye', 'kiss', 'lol', 'ugly-cry', 'smug', 'pout', 'sleepy', 'scream',
  'heart-left', 'heart-right', 'boop-left', 'boop-right', 'high-five-left', 'high-five-right', 'chipmunk', 'wink', 'gasp', 'love'];

// the character's inner markup at 200×200 (for nesting inside other stickers)
function charInner(who, expr = 'happy', headOnly = false) {
  who = who === 'shark' || who === 'pig' ? 'shark' : 'cat';
  const m = /^(.*)-(left|right)$/.exec(expr);
  const base = m ? m[1] : expr, side = m ? m[2] : null;
  const body = (who === 'cat' ? catBase() : pigBase(!headOnly)) + face(who, base);
  return `<g stroke-width="8">${side === 'right' ? mir(body) : body}</g>`;
}
export function character(who, expr = 'happy') { return svg(200, 200, charInner(who, expr), 8); }
const bust = (who, e, x, y, s, extra = '') => G(`translate(${n(x)} ${n(y)}) ${extra} scale(${s})`, charInner(who, e));

// ── stickers ────────────────────────────────────────────────────────────────
const S = [];
const add = (group, id, label, w, h, body, s = 5) => S.push({ id, label, group, w, h, svg: svg(w, h, body, s) });

// us
add('us', 'kat-face', 'Katttt', 120, 120, bust('cat', 'happy', 6, 6, 0.54));
add('us', 'pig-face', 'Suma', 120, 120, bust('shark', 'happy', 6, 6, 0.54));
add('us', 'kat-wave', 'Katttt waves', 120, 120, bust('cat', 'wave', 6, 6, 0.54));
add('us', 'pig-wave', 'Suma waves', 120, 120, bust('shark', 'wave', 6, 6, 0.54));
add('us', 'kat-love', 'Katttt in love', 120, 120, bust('cat', 'love', 6, 6, 0.54));
add('us', 'pig-kiss', 'Suma kiss', 120, 120, bust('shark', 'kiss', 6, 6, 0.54));
add('us', 'hug', 'Cheek to cheek', 170, 130,
  bust('shark', 'happy', 70, 26, 0.5) + bust('cat', 'love', 8, 26, 0.5) + paw('cat', 100, 104, 24, false, 0.55) + heart(87, 18, 10, P.pink, sw(4)));
add('us', 'holding-hands', 'Holding hands', 190, 120,
  bust('cat', 'hold-left', 2, 14, 0.5) + bust('shark', 'hold-right', 88, 14, 0.5) + heart(95, 58, 9, P.pink, sw(4)));
add('us', 'kat-envelope', 'Katttt in the mail', 120, 120,
  Pa('M12 56 L60 22 L108 56 Z', P.pink) + Rc(12, 50, 96, 60, 8, P.lightPink) + bust('cat', 'happy', 22, 12, 0.38) +
  paw('cat', 44, 77, -8, false, 0.42) + paw('cat', 76, 77, 8, false, 0.42) +
  Pa('M12 58 L60 88 L108 58 L108 102 Q108 110 100 110 L20 110 Q12 110 12 102 Z', P.white) + heart(60, 95, 8, P.berry, sw(3.5)));
add('us', 'pig-mug', 'Suma in a mug', 120, 120,
  bust('shark', 'happy', 18, 10, 0.38) + tube('M86 66 C106 64 108 96 86 96', P.pink, 7, 5) + Rc(20, 58, 68, 54, 12, P.pink) +
  paw('shark', 38, 60, -20, false, 0.4) + paw('shark', 70, 60, 20, false, 0.4) + heart(54, 86, 9, P.white, sw(3.5)) +
  heart(100, 30, 7, P.lilac, sw(3.5)) + heart(108, 12, 4.5, P.lilac, sw(3)));
add('us', 'phone-call', 'Video call', 190, 120,
  Rc(8, 12, 80, 96, 12, P.butter) + Rc(16, 20, 64, 66, 6, P.mint) + bust('cat', 'happy', 18, 24, 0.31) + C(48, 97, 4, P.white, sw(3.5)) +
  Rc(102, 12, 80, 96, 12, P.lilac) + Rc(110, 20, 64, 66, 6, P.lightPink) + bust('shark', 'happy', 112, 24, 0.31) + C(142, 97, 4, P.white, sw(3.5)) +
  heart(95, 52, 8, P.pink, sw(3.5)) + C(95, 30, 2.5, P.rose, NS) + C(95, 74, 2.5, P.rose, NS));
add('us', 'moon-nap', 'Asleep on the moon', 160, 120,
  bust('cat', 'sleepy', 24, 18, 0.38) + bust('shark', 'sleepy', 74, 18, 0.38) +
  Pa('M12 58 A68 52 0 0 0 148 58 A68 34 0 0 1 12 58 Z', P.butter) + kf(80, 98, 0.9, { closed: true }) +
  star(146, 22, 9, P.yellow, sw(3.5)) + sparkle(16, 26, 7, P.white, sw(3)));

const trotter = (x, y, rot, sc) => paw('shark', x, y, rot, false, sc);
add('us', 'proposal-pig', 'Suma with the ring', 140, 170,
  Rc(52, 134, 14, 26, 6, PIG.skin) + Rc(74, 134, 14, 26, 6, PIG.skin) +
  Pa('M52 150 L66 150 L66 154 Q66 160 60 160 L58 160 Q52 160 52 154 Z M74 150 L88 150 L88 154 Q88 160 82 160 L80 160 Q74 160 74 154 Z', PIG.deep, sw(4)) +
  Pa('M59 152 L59 159 M81 152 L81 159', 'none', sw(2.5)) +
  Pa('M106 122 C120 122 122 108 113 108 C106 108 107 118 114 117', 'none', sw(4)) +
  Pa('M50 80 Q70 74 90 80 L110 142 Q70 152 30 142 Z', PIG.dress) + Pa('M38 132 Q70 141 102 132', 'none', st(P.white, 4)) +
  Pa('M70 81 C66 92 52 94 46 85 C52 79 62 78 70 81 Z', P.white, sw(4)) + Pa('M70 81 C74 92 88 94 94 85 C88 79 78 78 70 81 Z', P.white, sw(4)) +
  G('translate(20 0) scale(0.5)', charInner('shark', 'happy', true)) +
  tube('M52 88 C44 98 42 108 46 114', PIG.skin, 8, 4) + tube('M88 88 C96 98 98 108 94 114', PIG.skin, 8, 4) +
  Pa('M54 100 L58 84 L82 84 L86 100 Z', P.purple, sw(4)) + Rc(50, 98, 40, 24, 5, P.lilac, sw(4.5)) + E(70, 100, 15, 4.5, P.lightPink, sw(3)) +
  C(70, 92, 7, 'none', st(P.rose, 8.5)) + C(70, 92, 7, 'none', st(P.yellow, 3.6)) +
  `<polygon points="70,78 76,83 70,88 64,83" fill="${P.mint}" ${sw(3)}/>` +
  trotter(47, 116, -40, 0.45) + trotter(93, 116, 40, 0.45) +
  sparkle(98, 72, 7, P.yellow, sw(3)) + sparkle(40, 74, 5, P.yellow, sw(2.5)) + heart(70, 11, 7, P.berry, sw(3.5)) + heart(104, 22, 5, P.pink, sw(3)));

// love
const heartSticker = (fill, extra = '') => heart(60, 60, 48, fill) + Pa('M30 44 Q31 32 43 29', 'none', st(P.white, 6)) + extra;
add('love', 'heart-pink', 'Pink heart', 120, 120, heartSticker(P.pink));
add('love', 'heart-face', 'Happy heart', 120, 120, heartSticker(P.pink, kf(60, 62, 1.3)));
add('love', 'heart-lilac', 'Lilac heart', 120, 120, heartSticker(P.lilac));
add('love', 'heart-mint', 'Mint heart', 120, 120, heartSticker(P.mint));
add('love', 'heart-butter', 'Butter heart', 120, 120, heartSticker(P.butter));
add('love', 'heart-bandaid', 'Mended heart', 120, 120,
  heartSticker(P.berry) + G('rotate(-32 60 62)', Rc(26, 51, 68, 22, 10, P.butter) + Rc(50, 51, 20, 22, 3, P.peach, sw(3.5)) +
  C(36, 58, 1.6, P.rose, NS) + C(36, 66, 1.6, P.rose, NS) + C(84, 58, 1.6, P.rose, NS) + C(84, 66, 1.6, P.rose, NS)));
add('love', 'love-letter', 'Love letter', 120, 110,
  Rc(12, 26, 96, 70, 8, P.white) + Pa('M14 30 L60 64 L106 30 M14 92 L48 62 M106 92 L72 62', 'none') + heart(60, 64, 13, P.berry, sw(4)) +
  heart(100, 14, 6, P.pink, sw(3)));
add('love', 'linked-hearts', 'Two hearts', 140, 110,
  G('rotate(-12 50 58)', heart(50, 58, 36, P.lilac)) + G('rotate(12 90 58)', heart(90, 58, 36, P.pink)) +
  Pa('M78 36 Q79 28 87 26', 'none', st(P.white, 5)) + sparkle(124, 16, 8, P.yellow, sw(3)));
add('love', 'heart-balloon', 'Heart balloon', 110, 140,
  Pa('M55 97 C47 109 65 116 55 128 C49 134 53 136 56 134', 'none', sw(3.5)) + heart(55, 50, 40, P.berry) + Pa('M50 98 L55 91 L60 98 Z', P.berry, sw(3.5)) +
  Pa('M30 36 Q31 26 41 23', 'none', st(P.white, 5)));
add('love', 'rose', 'Rose', 110, 140,
  tube('M55 70 C55 92 52 110 54 132', P.green, 5, 4) + Pa('M54 104 C40 94 26 100 24 110 C37 116 47 113 54 104 Z', P.green) +
  Pa('M55 94 C66 82 82 84 86 92 C76 100 63 101 55 94 Z', P.green) +
  Pa('M24 38 C24 18 44 12 55 20 C66 12 86 18 86 38 C86 62 72 74 55 74 C38 74 24 62 24 38 Z', P.berry) +
  Pa('M50 40 C50 32 64 32 64 42 C64 54 44 54 44 42 C44 28 68 24 72 42 M34 40 C34 56 46 64 56 64', 'none', sw(4)));
add('love', 'ring-box', 'Ring box', 120, 120,
  Pa('M26 64 L32 26 Q33 20 39 20 L81 20 Q87 20 88 26 L94 64 Z', P.purple) + Rc(18, 62, 84, 46, 8, P.lilac) + E(60, 64, 32, 9, P.lightPink, sw(4)) +
  C(60, 52, 15, 'none', st(P.rose, 11)) + C(60, 52, 15, 'none', st(P.yellow, 4.5)) +
  `<polygon points="60,26 70,34 60,42 50,34" fill="${P.mint}" ${sw(4)}/>` + sparkle(96, 16, 8, P.yellow, sw(3)) + sparkle(24, 14, 6, P.white, sw(3)));

// travel
add('travel', 'plane', 'Plane', 160, 110,
  Pa('M34 46 L24 18 Q23 12 29 12 L44 12 L62 42 Z', P.pink) + Pa('M80 44 L66 12 Q65 8 70 8 L82 8 L106 44 Z', P.pink) +
  Pa('M22 56 C22 45 38 40 56 40 L118 40 C138 40 150 48 150 56 C150 64 138 72 118 72 L56 72 C38 72 22 67 22 56 Z', P.white) +
  Pa('M126 45 Q141 47 146 56 L126 56 Z', P.sky, sw(4)) + C(64, 54, 4.5, P.sky, sw(3.5)) + C(80, 54, 4.5, P.sky, sw(3.5)) + C(96, 54, 4.5, P.sky, sw(3.5)) +
  E(134, 64, 4, 2.4, P.blush, NS) +
  Pa('M80 66 L64 98 Q63 102 68 102 L82 102 L108 66 Z', P.pink) +
  heart(12, 76, 5, P.pink, sw(3)) + Pa('M20 64 Q14 70 10 68', 'none', st(P.rose, 3)));
add('travel', 'boarding-pass', 'Boarding pass', 200, 100,
  Pa('M16 10 L138 10 A8 8 0 0 0 154 10 L184 10 Q192 10 192 18 L192 82 Q192 90 184 90 L154 90 A8 8 0 0 0 138 90 L16 90 Q8 90 8 82 L8 18 Q8 10 16 10 Z', P.white) +
  Pa('M16 10 L138 10 A8 8 0 0 0 154 10 L184 10 Q192 10 192 18 L192 30 L8 30 L8 18 Q8 10 16 10 Z', P.pink) +
  heart(172, 20, 5, P.white, sw(2.5)) + C(22, 20, 3, P.white, NS) + C(32, 20, 3, P.white, NS) +
  Pa('M146 24 L146 82', 'none', 'stroke-dasharray="1 8" ' + sw(3.5)) +
  bust('cat', 'happy', 14, 34, 0.2) + bust('shark', 'happy', 94, 34, 0.2) +
  Pa('M58 58 Q76 36 94 58', 'none', 'stroke-dasharray="1 7" ' + sw(3)) + heart(76, 48, 5.5, P.berry, sw(2.5)) +
  Rc(18, 79, 34, 5, 2.5, P.lightPink, NS) + Rc(98, 79, 30, 5, 2.5, P.lightPink, NS) +
  [158, 163, 166, 171, 176, 179, 184].map((x, i) => Rc(x, 40, i % 3 === 0 ? 3.5 : 2, 38, 0.5, P.rose, NS)).join(''));
add('travel', 'suitcase', 'Suitcase', 120, 120,
  Pa('M44 32 L44 20 Q44 13 51 13 L69 13 Q76 13 76 20 L76 32', 'none', sw(6)) + C(32, 108, 5.5, P.lilac, sw(4)) + C(88, 108, 5.5, P.lilac, sw(4)) +
  Rc(14, 30, 92, 74, 12, P.peach) + Pa('M36 30 L36 104 M84 30 L84 104', 'none', st(P.rose, 4)) +
  heart(60, 56, 10, P.pink, sw(3.5)) + star(56, 84, 8, P.yellow, sw(3)) + Rc(66, 76, 12, 14, 2, P.mint, sw(3)));
add('travel', 'globe', 'Globe', 120, 120,
  Pa('M60 98 L60 106', 'none', sw(6)) + Rc(38, 104, 44, 9, 4.5, P.lilac) + C(60, 56, 42, P.sky) +
  Pa('M36 34 C42 26 55 28 57 38 C59 48 47 50 43 58 C39 66 29 62 28 54 C27 46 31 40 36 34 Z', P.green, sw(4)) +
  Pa('M70 60 C78 54 90 58 92 68 C93 80 82 88 74 84 C66 80 64 66 70 60 Z', P.green, sw(4)) +
  Pa('M80 32 C86 30 92 34 90 40 C88 44 82 42 80 38 Z', P.green, sw(3.5)) +
  Pa('M46 40 Q56 2 80 68', 'none', 'stroke-dasharray="1 7" ' + sw(3.5)) + heart(80, 70, 6.5, P.berry, sw(3)) + heart(46, 42, 6.5, P.berry, sw(3)));
add('travel', 'passport', 'Passport', 110, 130,
  Rc(16, 10, 80, 110, 10, P.lilac) + Pa('M26 12 L26 118', 'none', st(P.purple, 4)) + C(60, 56, 20, 'none', sw(4)) + E(60, 56, 9, 20, 'none', sw(3.5)) +
  Pa('M40 56 L80 56', 'none', sw(3.5)) + Rc(38, 88, 44, 6, 3, P.purple, NS) + Rc(44, 100, 32, 5, 2.5, P.purple, NS) + heart(86, 22, 5, P.pink, sw(2.5)));
add('travel', 'pretzel', 'Pretzel (Bremen)', 120, 110,
  tube('M60 42 C50 22 18 22 18 50 C18 76 44 92 60 92 C76 92 102 76 102 50 C102 22 70 22 60 42', P.orange, 13, 5) +
  tube('M40 84 C46 66 70 64 64 44', P.orange, 13, 5) + tube('M80 84 C74 66 50 64 56 44', P.orange, 13, 5) +
  [[30, 40], [86, 36], [24, 64], [96, 62], [60, 86], [44, 88], [76, 88], [60, 62]].map(([x, y], i) => Rc(x - 2.5, y - 1.5, 5, 3, 1.5, P.white, NS + ` transform="rotate(${i * 37} ${x} ${y})"`)).join(''));
add('travel', 'chai', 'Chai (India)', 110, 120,
  Pa('M40 34 C34 26 46 20 40 10 M56 32 C50 24 62 18 56 8 M72 34 C66 26 78 20 72 10', 'none', st(P.rose, 4)) +
  Pa('M20 42 L90 42 L80 104 Q79 110 72 110 L38 110 Q31 110 30 104 Z', P.orange) + E(55, 42, 35, 7, P.peach) +
  Pa('M24 54 L86 54', 'none', st(P.rose, 3.5)) + kf(55, 80, 1.1));
add('travel', 'bremen', 'Bremen Town Musicians', 130, 170,
  // donkey
  E(20, 88, 5, 15, P.lilac, sw(4)) + E(32, 86, 5, 15, P.lilac, sw(4)) +
  Rc(38, 138, 11, 24, 5, P.lilac, sw(4)) + Rc(56, 138, 11, 24, 5, P.lilac, sw(4)) + Rc(82, 138, 11, 24, 5, P.lilac, sw(4)) + Rc(100, 138, 11, 24, 5, P.lilac, sw(4)) +
  Rc(30, 116, 86, 34, 16, P.lilac) + Pa('M116 124 C124 128 124 140 118 144', 'none', sw(4)) +
  E(26, 112, 17, 19, P.lilac) + E(20, 124, 12, 8, P.lightPink, sw(4)) + C(30, 106, 2.6, P.ink, NS) + C(16, 123, 1.6, P.rose, NS) + C(23, 123, 1.6, P.rose, NS) +
  // dog
  Rc(44, 94, 60, 26, 13, P.butter) + E(46, 88, 15, 14, P.butter) + Pa('M38 80 C28 80 26 96 34 100 C40 98 42 88 38 80 Z', P.peach, sw(4)) +
  C(50, 86, 2.6, P.ink, NS) + C(60, 92, 3, P.ink, NS) + Pa('M104 100 Q114 94 112 86', 'none', sw(4)) +
  // cat (black, like Katttt)
  Pa('M50 60 L52 48 L60 56 Z M64 56 L70 48 L72 60 Z', P.fur, sw(4)) + Rc(56, 72, 42, 24, 12, P.fur) + E(61, 66, 14, 12, P.fur) +
  C(56, 65, 2.4, P.white, NS) + C(66, 65, 2.4, P.white, NS) + E(54, 71, 3, 1.8, P.blush, NS) + E(68, 71, 3, 1.8, P.blush, NS) + Pa('M98 82 Q108 78 106 68', 'none', st(P.rose, 4)) +
  // rooster
  Pa('M88 50 C98 40 106 46 104 56', P.teal, sw(4)) + Pa('M86 50 C94 34 104 34 104 44', P.mint, sw(4)) +
  E(80, 56, 16, 12, P.white) + C(70, 40, 10, P.white) + Pa('M64 32 Q64 24 70 26 Q72 20 77 24 Q81 22 80 31 Z', P.berry, sw(3.5)) +
  Pa('M61 40 L53 43 L61 46 Z', P.yellow, sw(3)) + Pa('M62 47 Q60 54 65 53 Z', P.berry, sw(3)) + C(68, 38, 2.2, P.ink, NS) +
  sparkle(112, 18, 7, P.yellow, sw(3)) + Pa('M18 30 Q22 22 28 24 L28 38', 'none', st(P.rose, 3.5)) + C(25, 39, 3.5, P.rose, NS));
add('travel', 'home-heart', 'Home', 120, 120,
  Rc(80, 20, 12, 24, 3, P.peach) + Rc(22, 50, 76, 58, 5, P.butter) + Pa('M12 58 L60 16 L108 58 Z', P.pink) +
  Pa('M50 108 L50 84 Q50 74 60 74 Q70 74 70 84 L70 108 Z', P.peach) + C(65, 92, 2, P.rose, NS) +
  Rc(28, 64, 16, 16, 3, P.sky, sw(4)) + Rc(76, 64, 16, 16, 3, P.sky, sw(4)) + heart(60, 46, 8, P.white, sw(3.5)) + heart(92, 10, 5, P.pink, sw(2.5)));
add('travel', 'map-pin', 'Map pin', 110, 130,
  E(55, 118, 18, 5, P.lightPink, NS) +
  Pa('M55 112 C40 90 20 70 20 48 C20 28 36 14 55 14 C74 14 90 28 90 48 C90 70 70 90 55 112 Z', P.berry) + heart(55, 48, 16, P.white, sw(4)));

// party
const flute = Pa('M-13 -46 L13 -46 L10 2 Q0 12 -10 2 Z', P.white) + Pa('M-11.7 -28 L11.7 -28 L10 2 Q0 12 -10 2 Z', P.butter, NS) +
  Pa('M-13 -46 L13 -46 L10 2 Q0 12 -10 2 Z', 'none') + Pa('M0 10 L0 30', 'none', sw(5)) + E(0, 32, 13, 4.5, P.white, sw(4)) +
  C(-3, -14, 2.2, P.white, NS) + C(4, -6, 1.7, P.white, NS) + C(1, -20, 1.5, P.white, NS);
add('party', 'cheers', 'Cheers', 130, 120,
  G('translate(48 72) rotate(-14)', flute) + G('translate(82 72) rotate(14)', flute) + sparkle(65, 18, 10, P.yellow, sw(3.5)) +
  Pa('M46 12 L50 20 M86 10 L82 18', 'none', sw(3.5)));
add('party', 'fireworks', 'Fireworks', 120, 120,
  [P.berry, P.yellow, P.mint, P.lilac, P.pink, P.butter, P.teal, P.purple].map((c, i) => G(`rotate(${i * 45} 60 60)`, Rc(55.5, 10, 9, 28, 4.5, c, sw(4)))).join('') +
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = ((i * 45 + 22.5) * Math.PI) / 180; return C(60 + 36 * Math.cos(a), 60 + 36 * Math.sin(a), 3.5, P.yellow, sw(3)); }).join('') +
  star(60, 61, 13, P.yellow, sw(4)));
add('party', 'party-hat', 'Party hat', 110, 120,
  Pa('M55 18 L92 102 Q55 114 18 102 Z', P.pink) +
  [[50, 44], [62, 58], [44, 72], [70, 84], [36, 94], [56, 92], [80, 98]].map(([x, y], i) => C(x, y, 3.6, [P.butter, P.mint, P.lilac][i % 3], NS)).join('') +
  blob([bc(22, 104, 8), bc(36, 108, 8), bc(50, 110, 8), bc(64, 110, 8), bc(78, 108, 8), bc(90, 104, 8)], P.white, 2.5) + C(55, 16, 10, P.butter));
add('party', 'confetti', 'Confetti', 120, 120,
  [[22, 26, 20, P.pink], [72, 18, -30, P.mint], [98, 46, 40, P.butter], [40, 64, -12, P.lilac], [84, 90, 25, P.berry], [24, 98, 60, P.sky]].map(([x, y, r, c]) => Rc(x - 8, y - 4, 16, 8, 2, c, sw(3.5) + ` transform="rotate(${r} ${x} ${y})"`)).join('') +
  C(52, 30, 4.5, P.yellow, sw(3)) + C(94, 70, 4, P.pink, sw(3)) + C(58, 100, 4.5, P.mint, sw(3)) + C(16, 64, 3.5, P.butter, sw(3)) +
  tube('M58 52 Q64 44 70 52 Q76 60 82 52', P.teal, 3.5, 3) + tube('M36 80 Q42 72 48 80 Q54 88 60 80', P.yellow, 3.5, 3) + tube('M84 22 Q90 30 98 24', P.purple, 3.5, 3));
add('party', 'cake', 'Cake', 120, 120,
  E(60, 106, 50, 9, P.white) + Rc(18, 70, 84, 34, 8, P.pink) + Pa('M18 78 Q26 86 32 78 Q40 88 48 78 Q56 86 64 78 Q72 88 80 78 Q88 86 102 78 L102 76 Q102 70 96 70 L24 70 Q18 70 18 76 Z', P.white, sw(4)) +
  Rc(32, 44, 56, 28, 8, P.lightPink) + Pa('M32 52 Q40 58 46 52 Q54 60 60 52 Q66 58 74 52 Q80 60 88 52 L88 50 Q88 44 82 44 L38 44 Q32 44 32 50 Z', P.white, sw(4)) +
  Rc(42, 26, 6, 18, 3, P.mint, sw(3.5)) + Rc(57, 22, 6, 22, 3, P.butter, sw(3.5)) + Rc(72, 26, 6, 18, 3, P.lilac, sw(3.5)) +
  drop(45, 17, 5.5, P.yellow, 0, sw(3)) + drop(60, 13, 5.5, P.yellow, 0, sw(3)) + drop(75, 17, 5.5, P.yellow, 0, sw(3)) +
  heart(36, 90, 5.5, P.berry, sw(3)) + heart(60, 92, 5.5, P.berry, sw(3)) + heart(84, 90, 5.5, P.berry, sw(3)));
add('party', 'balloons', 'Balloons', 120, 140,
  Pa('M60 58 Q56 90 60 122 M36 66 Q44 96 60 122 M84 68 Q76 98 60 122', 'none', sw(3)) +
  E(60, 34, 20, 24, P.butter) + Pa('M56 58 L60 54 L64 58 Z', P.butter, sw(3)) +
  E(34, 48, 20, 24, P.berry) + Pa('M30 72 L34 68 L38 72 Z', P.berry, sw(3)) +
  E(86, 50, 20, 24, P.mint) + Pa('M82 74 L86 70 L90 74 Z', P.mint, sw(3)) +
  Pa('M24 38 Q26 30 32 28 M76 40 Q78 32 84 30', 'none', st(P.white, 4.5)) +
  Pa('M52 122 Q60 116 60 122 Q60 116 68 122 Q60 128 60 122 Q60 128 52 122 Z', P.pink, sw(3)));
add('party', 'disco', 'Disco ball', 120, 120,
  Pa('M60 4 L60 16', 'none', sw(4)) + Rc(52, 14, 16, 8, 2, P.purple, sw(4)) + C(60, 62, 40, P.lilac) +
  Pa('M24 46 Q60 38 96 46 M20 62 L100 62 M24 78 Q60 86 96 78', 'none', sw(2.5)) +
  E(60, 62, 14, 40, 'none', sw(2.5)) + E(60, 62, 30, 40, 'none', sw(2.5)) +
  Rc(66, 30, 10, 10, 1, P.white, NS + ' opacity="0.9"') + Rc(46, 48, 10, 10, 1, P.white, NS + ' opacity="0.8"') + Rc(78, 66, 8, 8, 1, P.white, NS + ' opacity="0.8"') +
  C(60, 62, 40, 'none') + sparkle(102, 22, 9, P.yellow, sw(3)) + sparkle(16, 96, 7, P.yellow, sw(3)));
add('party', 'calendar-1', 'January 1', 110, 120,
  Rc(12, 22, 86, 88, 10, P.white) + Pa('M12 34 Q12 22 24 22 L86 22 Q98 22 98 34 L98 46 L12 46 Z', P.pink) +
  Rc(28, 12, 8, 18, 4, P.lilac, sw(4)) + Rc(74, 12, 8, 18, 4, P.lilac, sw(4)) + heart(55, 34, 6, P.white, sw(2.5)) +
  tube('M46 66 L58 59 L58 96 M46 97 L70 97', P.berry, 9, 4.5));
const digit = (d, x, y, col, rot = 0) => G(`translate(${x} ${y}) rotate(${rot})`,
  d === '0' ? E(0, 0, 15, 25, 'none', st(P.rose, 24)) + E(0, 0, 15, 25, 'none', st(col, 13))
    : tube(d === '2' ? 'M-15 -12 C-15 -30 16 -30 16 -11 C16 3 -3 10 -16 25 L17 25' : 'M-16 -25 L16 -25 L-3 25', col, 13, 5.5));
add('party', 'year-2027', '2027', 230, 100,
  digit('2', 38, 50, P.berry, -6) + digit('0', 90, 48, P.butter, 3) + digit('2', 140, 50, P.mint, -4) + digit('7', 192, 50, P.lilac, 6) +
  sparkle(216, 14, 8, P.yellow, sw(3)) + sparkle(14, 86, 6, P.yellow, sw(3)));

add('party', 'popcorn', 'Popcorn', 110, 130,
  blob([bc(32, 46, 13), bc(50, 34, 14), bc(70, 36, 13), bc(86, 48, 12), bc(44, 54, 12), bc(66, 52, 13), bc(24, 58, 10), bc(86, 60, 10)], P.butter, 4) +
  C(48, 30, 5, P.white, NS) + C(70, 32, 4, P.white, NS) + C(30, 44, 4, P.white, NS) +
  Pa('M18 58 L92 58 L81 124 L29 124 Z', P.white, NS) +
  [1, 3, 5].map((b) => Pa(`M${n(18 + (74 / 7) * b)} 58 L${n(18 + (74 / 7) * (b + 1))} 58 L${n(29 + (52 / 7) * (b + 1))} 124 L${n(29 + (52 / 7) * b)} 124 Z`, P.berry, NS)).join('') +
  Pa('M18 58 L92 58 L81 124 L29 124 Z', 'none') + Rc(14, 54, 82, 10, 4, P.white) +
  C(55, 92, 11, P.white, sw(3.5)) + heart(55, 92, 6, P.berry, NS));
const stripes = (x0, x1, y, h, col) => { let o = ''; for (let x = x0; x < x1 - 8; x += 20) o += Pa(`M${x} ${y} L${x + 10} ${y} L${x + 4} ${y + h} L${x - 6} ${y + h} Z`, col, NS); return o; };
add('party', 'film-clapper', 'Movie night', 130, 120,
  Rc(16, 50, 98, 60, 6, P.lilac) + Rc(26, 76, 46, 6, 3, P.purple, NS) + Rc(26, 90, 62, 6, 3, P.purple, NS) + heart(96, 92, 7, P.pink, sw(3)) +
  Rc(16, 50, 98, 15, 3, P.white, NS) + stripes(28, 112, 50, 15, P.ink) + Rc(16, 50, 98, 15, 3, 'none') +
  G('rotate(-16 18 47)', Rc(16, 31, 98, 15, 3, P.white, NS) + stripes(26, 112, 31, 15, P.ink) + Rc(16, 31, 98, 15, 3, 'none')) +
  C(20, 48, 4.5, P.purple, sw(3)) + sparkle(110, 18, 7, P.yellow, sw(3)));
add('party', 'pizza', 'Pizza', 120, 130,
  Pa('M14 34 Q60 16 106 34 L63 120 Q60 126 57 120 Z', P.butter) + Pa('M30 60 Q34 74 40 70 M84 58 Q82 72 78 66', 'none', st(P.yellow, 4)) +
  C(36, 46, 8, P.berry, sw(3.5)) + C(84, 46, 8, P.berry, sw(3.5)) + C(60, 96, 7, P.berry, sw(3.5)) + C(72, 76, 3, P.green, NS) + C(46, 84, 3, P.green, NS) +
  kf(60, 60, 1.1) + tube('M12 34 Q60 13 108 34', P.orange, 10, 5));
const bunt = (() => {
  const cols = [P.pink, P.mint, P.butter, P.lilac, P.sky, P.peach, P.berry];
  let o = Pa('M8 14 Q110 46 212 14', 'none', sw(4));
  cols.forEach((c, i) => {
    const t = (i + 0.5) / cols.length, x = (1 - t) ** 2 * 8 + 2 * (1 - t) * t * 110 + t * t * 212, y = (1 - t) ** 2 * 14 + 2 * (1 - t) * t * 46 + t * t * 14;
    const ang = (Math.atan2(2 * (1 - t) * (46 - 14) + 2 * t * (14 - 46), 2 * (1 - t) * (110 - 8) + 2 * t * (212 - 110)) * 180) / Math.PI;
    o += G(`translate(${n(x)} ${n(y)}) rotate(${n(ang)})`, `<polygon points="-13.5,0 13.5,0 0,34" fill="${c}" ${sw(4)}/>` + (i % 2 ? heart(0, 11, 4.2, P.white, NS) : C(0, 11, 3.4, P.white, NS)));
  });
  return o;
})();
add('party', 'bunting', 'Bunting', 220, 80, bunt);
add('party', 'cake-flag', 'Cake topper flag', 80, 130,
  tube('M30 30 L30 122', P.peach, 4, 3) + Pa('M32 18 L72 18 L63 33 L72 48 L32 48 Z', P.pink) + heart(48, 33, 7, P.berry, sw(3)) + C(30, 16, 5, P.yellow, sw(3.5)));

// cute
function pixelFlower() {
  // a 19×19 pixel flower: four round petals, a sunny middle, rose pixel outline
  const N = 19, cell = 5.6, ox = 6.8, oy = 6.8, grid = [], c0 = 9.5;
  const petals = [[c0, c0 - 5.1], [c0 + 5.1, c0], [c0, c0 + 5.1], [c0 - 5.1, c0]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i + 0.5, y = j + 0.5;
    if (Math.hypot(x - c0, y - c0) < 2.5) { grid.push('y'); continue; }
    const k = petals.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 3.75);
    grid.push(k < 0 ? '.' : String(k));
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? '.' : grid[j * N + i]);
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let out = '';
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let k = at(i, j);
    if (k === '.' && nb.some(([a, b]) => at(i + a, j + b) !== '.')) k = 'o';
    // a rose seam where two petals touch, so each reads as its own petal
    else if (/\d/.test(k) && nb.some(([a, b]) => { const q = at(i + a, j + b); return /\d/.test(q) && q > k; })) k = 'o';
    const col = k === 'y' ? P.yellow : k === 'o' ? P.rose : /\d/.test(k) ? (k % 2 ? P.lightPink : P.pink) : null;
    if (col) out += `<rect x="${n(ox + i * cell)}" y="${n(oy + j * cell)}" width="${cell + 0.3}" height="${cell + 0.3}" fill="${col}" ${NS}/>`;
  }
  return out + [[8, 2], [9, 3], [14, 8], [9, 9]].map(([i, j]) => `<rect x="${n(ox + i * cell)}" y="${n(oy + j * cell)}" width="${cell}" height="${cell}" fill="${P.white}" ${NS}/>`).join('');
}
add('cute', 'pixel-flower', 'Pixel flower', 120, 120, pixelFlower());
add('cute', 'tulip', 'Tulip', 110, 130,
  tube('M55 74 C55 92 54 108 55 124', P.green, 4, 4) + Pa('M55 114 C40 106 30 90 34 78 C46 84 54 98 55 114 Z', P.green) +
  Pa('M55 104 C68 96 78 84 76 74 C64 78 57 90 55 104 Z', P.green) +
  Pa('M30 28 L42 42 L55 22 L68 42 L80 28 L82 54 C82 72 70 80 55 80 C40 80 28 72 28 54 Z', P.berry) + Pa('M55 46 L55 72', 'none', st(P.rose, 3.5)));
add('cute', 'tulip-pink', 'Pink tulip', 110, 130,
  tube('M55 74 C55 92 54 108 55 124', P.green, 4, 4) + Pa('M55 114 C40 106 30 90 34 78 C46 84 54 98 55 114 Z', P.green) +
  Pa('M55 104 C68 96 78 84 76 74 C64 78 57 90 55 104 Z', P.green) +
  Pa('M30 28 L42 42 L55 22 L68 42 L80 28 L82 54 C82 72 70 80 55 80 C40 80 28 72 28 54 Z', P.pink) +
  Pa('M42 42 C40 56 44 68 52 76 M68 42 C70 56 66 68 58 76', 'none', st(P.rose, 3)) + Pa('M36 52 Q37 44 42 42', 'none', st(P.white, 4)));
const miniDaisy = (cx, cy, r, petal = P.white) =>
  Array.from({ length: 8 }, (_, i) => G(`rotate(${i * 45} ${cx} ${cy})`, E(cx, cy - r * 0.62, r * 0.3, r * 0.55, petal, sw(3)))).join('') + C(cx, cy, r * 0.34, P.yellow, sw(3));
const blossom = (cx, cy, r, col) =>
  Array.from({ length: 5 }, (_, i) => { const a = ((i * 72 - 90) * Math.PI) / 180; return C(cx + r * Math.cos(a), cy + r * Math.sin(a), r * 0.82, col, sw(2.6)); }).join('') + C(cx, cy, r * 0.6, P.yellow, sw(2.4));
add('cute', 'daisy', 'Daisy', 120, 120,
  Array.from({ length: 10 }, (_, i) => G(`rotate(${i * 36} 60 60)`, E(60, 33, 9.5, 21, P.white, sw(4.5)))).join('') + C(60, 60, 16, P.yellow) + kf(60, 61, 0.82));
add('cute', 'sunflower', 'Sunflower', 110, 140,
  tube('M55 80 C55 100 54 116 55 134', P.green, 5, 4) + Pa('M55 114 C42 102 28 106 26 116 C38 122 48 120 55 114 Z', P.green) +
  Pa('M55 102 C66 92 80 94 84 102 C74 110 62 109 55 102 Z', P.green) +
  Array.from({ length: 14 }, (_, i) => G(`rotate(${(i * 360) / 14} 55 55)`, Pa('M55 36 C61 28 61 18 55 9 C49 18 49 28 55 36 Z', i % 2 ? P.yellow : P.butter, sw(4)))).join('') +
  C(55, 55, 21, '#d9a476') + [[-8, -10], [6, -12], [-14, 2], [14, 0], [-6, 12], [8, 12], [0, -2]].map(([dx, dy]) => C(55 + dx, 55 + dy, 1.8, '#b07a52', NS)).join('') +
  kf(55, 57, 0.95));
add('cute', 'flower-bouquet', 'Bouquet', 130, 150,
  tube('M44 56 L62 112 M86 58 L68 112 M65 40 L65 112', P.green, 4, 3.5) +
  Pa('M40 76 C26 68 16 54 20 44 C32 50 40 62 40 76 Z', P.green) + Pa('M90 76 C104 68 114 54 110 44 C98 50 90 62 90 76 Z', P.green) +
  Pa('M30 44 L36 52 L42 40 L48 52 L54 44 L55 60 C55 70 48 74 42 74 C36 74 30 70 30 60 Z', P.pink, sw(4)) +
  miniDaisy(88, 52, 20) +
  C(65, 34, 16, P.berry) + Pa('M62 34 C62 28 71 28 71 35 C71 42 58 42 58 34 C58 24 74 22 76 34', 'none', sw(3.5)) +
  blossom(46, 24, 6, P.lilac) + blossom(102, 28, 5.5, P.butter) +
  Pa('M24 70 L106 70 L74 142 L56 142 Z', P.lilac) + Pa('M24 70 L65 92 L106 70', 'none', sw(4)) + Pa('M48 88 L58 128 M82 88 L72 128', 'none', st(P.white, 3)) +
  Pa('M65 114 C56 104 40 104 42 112 C44 120 58 118 65 114 Z', P.pink, sw(4)) + Pa('M65 114 C74 104 90 104 88 112 C86 120 72 118 65 114 Z', P.pink, sw(4)) +
  Pa('M62 116 L54 134 L60 131 L64 138 Z M68 116 L76 134 L70 131 L66 138 Z', P.pink, sw(3.5)) + C(65, 114, 5, P.berry, sw(3.5)));
const CB_PETAL = 'M0 0 C-13 -6 -17 -26 -7 -34 L0 -28 L7 -34 C17 -26 13 -6 0 0 Z';
add('cute', 'cherry-blossom', 'Cherry blossom', 120, 120,
  [0, 1, 2, 3, 4].map((i) => G(`translate(58 64) rotate(${i * 72})`, Pa(CB_PETAL, i % 2 ? P.lightPink : P.pink, sw(4.5)) + Pa('M0 -6 L0 -18', 'none', st(P.berry, 2.5)))).join('') +
  [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = ((i * 51 - 90) * Math.PI) / 180; return Pa(`M58 64 L${n(58 + 13 * Math.cos(a))} ${n(64 + 13 * Math.sin(a))}`, 'none', st(P.berry, 2)) + C(58 + 13 * Math.cos(a), 64 + 13 * Math.sin(a), 2.3, P.yellow, NS); }).join('') +
  C(58, 64, 5, P.berry, NS) +
  E(100, 22, 7, 9, P.pink, sw(3.5)) + Pa('M93 28 Q100 36 107 28 L106 32 Q100 38 94 32 Z', P.green, sw(3)) + Pa('M100 36 Q104 44 112 46', 'none', sw(3)) +
  G('translate(20 104) rotate(-30) scale(0.45)', Pa(CB_PETAL, P.pink, sw(7))));
add('cute', 'flower-sprig', 'Flower sprig', 100, 140,
  tube('M30 132 C32 100 44 64 70 20', P.green, 4, 3.5) +
  [[34, 112, -50], [40, 88, 50], [48, 70, -40], [58, 50, 45]].map(([x, y, r]) => G(`translate(${x} ${y}) rotate(${r})`, Pa('M0 0 C-6 -6 -6 -16 0 -22 C6 -16 6 -6 0 0 Z', P.lime, sw(3.5)))).join('') +
  blossom(70, 18, 5, P.lilac) + blossom(52, 42, 4.5, P.white) + blossom(80, 46, 4, P.pink) + blossom(26, 82, 4.5, P.pink) + blossom(62, 70, 4, P.lilac));
add('cute', 'star', 'Star', 120, 120, star(60, 64, 52, P.yellow, '', 27) + kf(60, 70, 1.15));
add('cute', 'sparkle', 'Sparkle', 120, 120, sparkle(54, 62, 46, P.butter) + sparkle(98, 24, 15, P.pink, sw(4)) + C(96, 92, 5, P.mint, sw(3.5)));
add('cute', 'cloud', 'Cloud', 130, 100,
  blob([bc(38, 58, 22), bc(64, 44, 27), bc(94, 56, 22), br(26, 54, 80, 30, 15)], P.white, 5) + kf(66, 62, 1));
add('cute', 'rainbow', 'Rainbow', 140, 100,
  [[58, P.berry], [46, P.butter], [34, P.mint], [22, P.sky]].map(([r, c]) => Pa(`M${70 - r} 84 A${r} ${r} 0 0 1 ${70 + r} 84 Z`, c)).join('') +
  Pa('M60 84 A10 10 0 0 1 80 84 Z', P.white) +
  blob([bc(14, 84, 10), bc(28, 80, 12), bc(40, 86, 9)], P.white, 5) + blob([bc(100, 86, 9), bc(112, 80, 12), bc(126, 84, 10)], P.white, 5));
add('cute', 'moon', 'Moon', 110, 120,
  Pa('M58.05 16.03 A46 46 0 1 0 100.35 74.23 A36 36 0 1 1 58.05 16.03 Z', P.butter) + kf(32, 74, 0.95, { closed: true, gap: 7 }) +
  star(90, 26, 8, P.yellow, sw(3)) + sparkle(98, 100, 6, P.yellow, sw(3)));
add('cute', 'sun', 'Sun', 120, 120,
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => G(`rotate(${i * 45} 60 60)`, Pa('M53 24 L60 7 L67 24 Z', i % 2 ? P.orange : P.yellow, sw(4)))).join('') +
  C(60, 60, 33, P.yellow) + kf(60, 62, 1.35));
add('cute', 'cherries', 'Cherries', 110, 120,
  tube('M36 82 C40 60 52 36 66 18', P.green, 3.5, 3.5) + tube('M78 86 C76 64 70 40 66 18', P.green, 3.5, 3.5) +
  Pa('M66 18 C78 8 94 12 98 22 C86 28 74 26 66 18 Z', P.green, sw(4)) +
  C(34, 88, 19, P.berry) + C(78, 92, 19, P.berry) + Pa('M24 80 Q26 74 31 73 M68 84 Q70 78 75 77', 'none', st(P.white, 4.5)) +
  kf(34, 92, 0.8, { blush: false }) + kf(78, 96, 0.8, { blush: false }));
add('cute', 'strawberry', 'Strawberry', 110, 120,
  Pa('M55 108 C30 96 18 70 22 52 C26 38 42 34 55 38 C68 34 84 38 88 52 C92 70 80 96 55 108 Z', P.berry) +
  [[38, 56], [72, 56], [32, 76], [78, 76], [55, 92], [44, 98], [66, 98], [55, 50]].map(([x, y]) => E(x, y, 2, 3, P.butter, NS)).join('') +
  Pa('M55 42 L40 30 L52 32 L55 18 L60 32 L72 28 L64 42 Q55 48 55 42 Z', P.green, sw(4)) + kf(55, 72, 1));
add('cute', 'mushroom', 'Mushroom', 110, 120,
  Pa('M38 62 L36 98 Q36 108 46 108 L64 108 Q74 108 74 98 L72 62 Z', P.butter) +
  Pa('M14 64 C14 30 34 16 55 16 C76 16 96 30 96 64 Q55 74 14 64 Z', P.berry) +
  C(36, 38, 6, P.white, NS) + C(60, 28, 5, P.white, NS) + C(78, 46, 7, P.white, NS) + C(50, 54, 4, P.white, NS) + kf(55, 86, 0.9));
add('cute', 'butterfly', 'Butterfly', 120, 110,
  G('rotate(-20 36 40)', E(36, 40, 24, 19, P.lilac)) + G('rotate(20 84 40)', E(84, 40, 24, 19, P.lilac)) +
  G('rotate(25 40 76)', E(40, 76, 17, 14, P.pink)) + G('rotate(-25 80 76)', E(80, 76, 17, 14, P.pink)) +
  C(34, 38, 6, P.white, NS) + C(86, 38, 6, P.white, NS) + C(42, 78, 4, P.butter, NS) + C(78, 78, 4, P.butter, NS) +
  Rc(54, 28, 12, 62, 6, P.purple) + Pa('M57 30 C53 18 47 14 42 12 M63 30 C67 18 73 14 78 12', 'none', sw(3.5)) + C(42, 12, 3.5, P.rose, NS) + C(78, 12, 3.5, P.rose, NS));
add('cute', 'bow', 'Bow', 130, 100,
  Pa('M60 56 L44 90 L54 86 L60 94 L68 60 Z', P.pink) + Pa('M70 56 L86 90 L76 86 L70 94 L62 60 Z', P.pink) +
  Pa('M65 48 C50 26 14 22 14 44 C14 66 48 68 65 48 Z', P.pink) + Pa('M65 48 C80 26 116 22 116 44 C116 66 82 68 65 48 Z', P.pink) +
  Pa('M28 40 Q40 42 50 48 M102 40 Q90 42 80 48', 'none', sw(3.5)) + Rc(55, 36, 20, 24, 8, P.berry));
const washi = (id, label, col, deco) => add('cute', id, label, 200, 60,
  Pa('M14 10 L186 10 L180 17 L186 24 L180 31 L186 38 L180 45 L186 50 L14 50 L8 45 L14 38 L8 31 L14 24 L8 17 Z', col, sw(3.5) + ' fill-opacity="0.85"') + deco);
washi('washi-mint', 'Washi tape, mint', P.mint, Array.from({ length: 12 }, (_, i) => Pa(`M${30 + i * 13} 13 L${20 + i * 13} 47`, 'none', st(P.white, 5) + ' opacity="0.8"')).join(''));
washi('washi-pink', 'Washi tape, dots', P.pink, Array.from({ length: 22 }, (_, i) => C(24 + (i >> 1) * 15 + (i % 2) * 7, i % 2 ? 37 : 23, 3.2, P.white, NS + ' opacity="0.9"')).join(''));
washi('washi-butter', 'Washi tape, hearts', P.butter, Array.from({ length: 8 }, (_, i) => heart(30 + i * 20, 30, 6, P.pink, NS)).join(''));
add('cute', 'paperclip', 'Paperclip', 70, 120,
  tube('M26 42 L26 92 C26 104 46 104 46 92 L46 26 C46 12 18 12 18 26 L18 96 C18 114 54 114 54 96 L54 36', P.lilac, 5, 4));
add('cute', 'pushpin', 'Pushpin', 100, 120, G('rotate(18 50 60)',
  tube('M50 72 L50 108', P.silver, 3, 3) + Rc(22, 58, 56, 14, 7, P.berry) + Pa('M36 32 L40 60 L60 60 L64 32 Z', P.pink) + Rc(28, 18, 44, 16, 8, P.berry) +
  Pa('M36 24 Q40 21 46 22', 'none', st(P.white, 3.5))));
add('cute', 'cursor', 'Cursor', 100, 120, Pa('M24 12 L24 94 L44 76 L56 104 L70 98 L58 70 L84 70 Z', P.white));
add('cute', 'floppy', 'Floppy disk', 120, 120,
  Pa('M18 22 Q18 14 26 14 L88 14 L104 30 L104 98 Q104 106 96 106 L26 106 Q18 106 18 98 Z', P.mint) +
  Rc(36, 14, 44, 28, 3, P.white) + Rc(62, 19, 10, 17, 2, P.teal, sw(3.5)) + Rc(30, 56, 62, 42, 4, P.white) + heart(61, 77, 11, P.berry, sw(3.5)));
add('cute', 'folder', 'Folder', 120, 110,
  Pa('M14 26 Q14 18 22 18 L46 18 L54 28 L98 28 Q106 28 106 36 L106 90 Q106 98 98 98 L22 98 Q14 98 14 90 Z', P.yellow) +
  Pa('M14 46 Q14 40 20 40 L100 40 Q106 40 106 46 L106 90 Q106 98 98 98 L22 98 Q14 98 14 90 Z', P.butter) + heart(84, 82, 7, P.pink, sw(3)));
add('cute', 'sticky-note', 'Sticky note', 110, 110, G('rotate(-4 55 55)',
  Pa('M18 20 L92 20 L92 74 L72 94 L18 94 Z', P.butter) + Pa('M92 74 L72 74 L72 94 Z', P.yellow) +
  Rc(40, 12, 30, 14, 2, P.pink, sw(3) + ' fill-opacity="0.85"') + Rc(28, 42, 48, 5, 2.5, P.peach, NS) + Rc(28, 56, 36, 5, 2.5, P.peach, NS) + heart(40, 76, 6, P.pink, sw(3))));

// mood
add('mood', 'coffee', 'Coffee', 110, 110,
  E(52, 100, 42, 7, P.white) + tube('M78 52 C96 50 98 78 76 80', P.pink, 6, 5) +
  Pa('M20 40 L84 40 L78 90 Q77 98 68 98 L36 98 Q27 98 26 90 Z', P.pink) + E(52, 40, 32, 7, P.peach) + heart(52, 40, 4.5, P.white, NS) +
  Pa('M42 28 C36 20 48 16 42 6 M60 28 C54 20 66 16 60 6', 'none', st(P.rose, 4)) + kf(52, 66, 1));
add('mood', 'dumbbell', 'Dumbbell', 130, 80,
  Rc(30, 34, 70, 12, 6, P.silver) + Rc(14, 14, 16, 52, 6, P.lilac) + Rc(30, 22, 10, 36, 4, P.purple) + Rc(100, 14, 16, 52, 6, P.lilac) + Rc(90, 22, 10, 36, 4, P.purple) +
  heart(65, 40, 5, P.pink, NS));
add('mood', 'headphones', 'Headphones', 120, 120,
  tube('M22 72 C22 30 42 16 60 16 C78 16 98 30 98 72', P.mint, 6, 5) + Rc(10, 58, 26, 42, 11, P.mint) + Rc(84, 58, 26, 42, 11, P.mint) +
  Rc(30, 64, 10, 30, 5, P.pink, sw(4)) + Rc(80, 64, 10, 30, 5, P.pink, sw(4)) + heart(23, 79, 6, P.berry, sw(3)) + heart(97, 79, 6, P.berry, sw(3)));
add('mood', 'console', 'Game console', 100, 130,
  Rc(14, 10, 72, 110, 12, P.lilac) + Rc(23, 19, 54, 46, 6, P.purple) + Rc(30, 26, 40, 32, 3, P.mint, sw(3.5)) + heart(50, 43, 7, P.pink, NS) +
  Rc(24, 84, 24, 8, 2, P.purple, sw(3.5)) + Rc(32, 76, 8, 24, 2, P.purple, sw(3.5)) + Rc(24, 84, 24, 8, 2, P.purple, NS) +
  C(70, 82, 6, P.berry, sw(3.5)) + C(58, 94, 6, P.pink, sw(3.5)) + Pa('M60 110 L66 104 M68 110 L74 104', 'none', sw(3)));
add('mood', 'palette', 'Paint palette', 120, 110,
  Pa('M60 14 C88 14 108 32 108 54 C108 72 94 78 84 74 C74 70 66 76 70 86 C74 96 66 100 56 100 C30 100 12 80 12 56 C12 32 32 14 60 14 Z', P.butter) +
  C(36, 40, 8, P.berry, sw(3.5)) + C(60, 32, 8, P.mint, sw(3.5)) + C(84, 42, 8, P.sky, sw(3.5)) + C(30, 66, 8, P.lilac, sw(3.5)) + C(52, 80, 7, P.yellow, sw(3.5)));
add('mood', 'books', 'Books', 120, 110,
  Rc(14, 78, 92, 20, 4, P.mint) + Rc(96, 80, 6, 16, 1, P.white, NS) + Rc(22, 58, 80, 20, 4, P.pink) + Rc(92, 60, 6, 16, 1, P.white, NS) +
  Rc(18, 38, 84, 20, 4, P.butter) + Rc(92, 40, 6, 16, 1, P.white, NS) + Pa('M30 78 L30 98 M38 58 L38 78 M34 38 L34 58', 'none', st(P.rose, 3.5)) +
  Pa('M70 38 L70 24 L76 30 L82 24 L82 38', P.berry, sw(3.5)));
add('mood', 'plant', 'Plant', 110, 130,
  [-42, -16, 14, 40].map((a, i) => G(`translate(55 72) rotate(${a})`, Pa('M0 0 C-11 -12 -11 -32 0 -44 C11 -32 11 -12 0 0 Z', i % 2 ? P.green : P.lime) + Pa('M0 -4 L0 -34', 'none', sw(3)))).join('') +
  Pa('M28 78 L82 78 L76 116 Q75 122 69 122 L41 122 Q35 122 34 116 Z', P.peach) + Rc(24, 70, 62, 14, 5, P.orange) + kf(55, 100, 0.95));
add('mood', 'camera', 'Camera', 130, 110,
  Rc(24, 18, 28, 16, 5, P.blush) + Rc(12, 28, 106, 70, 12, P.pink) + Pa('M12 46 L118 46', 'none', sw(4)) + C(65, 64, 25, P.white) + C(65, 64, 15, P.sky) +
  C(59, 58, 4, P.white, NS) + Rc(90, 34, 18, 9, 3, P.butter, sw(3.5)) + C(24, 38, 3.5, P.rose, NS));
add('mood', 'pencil', 'Pencil', 130, 130, G('rotate(-45 65 65)',
  Rc(16, 55, 76, 20, 2, P.yellow) + Pa('M16 61.5 L92 61.5 M16 68.5 L92 68.5', 'none', st(P.orange, 3)) + Pa('M92 55 L116 65 L92 75 Z', P.peach) +
  Pa('M109 62 L116 65 L109 68 Z', P.ink, NS) + Rc(8, 55, 12, 20, 1.5, P.lilac) + Rc(-2, 55, 14, 20, 5, P.pink)));

export const STICKERS = S;
export const GROUPS = [{ id: 'us', label: 'Us' }, { id: 'love', label: 'Love' }, { id: 'travel', label: 'Travel' },
  { id: 'party', label: 'Party' }, { id: 'cute', label: 'Cute' }, { id: 'mood', label: 'Mood' }];

// ── desktop icons ───────────────────────────────────────────────────────────
const icon = (body) => svg(120, 120, body, 5);
function floppyBody() {
  return Pa('M16 22 Q16 14 24 14 L88 14 L104 30 L104 100 Q104 108 96 108 L24 108 Q16 108 16 100 Z', P.mint) +
    Rc(34, 14, 46, 28, 3, P.white) + Rc(62, 19, 10, 17, 2, P.teal, sw(3.5)) + Rc(28, 54, 64, 46, 4, P.white);
}
export const ICONS = {
  vision: icon(bust('cat', 'happy', 46, 0, 0.36) + Rc(10, 46, 100, 64, 8, P.orange) + Rc(18, 54, 84, 48, 4, P.peach, sw(4)) +
    paw('cat', 70, 47, -6, false, 0.36) + paw('cat', 96, 47, 6, false, 0.36) +
    G('rotate(-6 36 76)', Rc(24, 60, 24, 30, 2, P.white, sw(3.5)) + Rc(28, 64, 16, 16, 1, P.sky, NS)) + C(36, 61, 3, P.berry, sw(2.5)) +
    G('rotate(5 70 80)', Rc(58, 68, 24, 24, 2, P.butter, sw(3.5))) + heart(70, 81, 6, P.pink, sw(2.5)) + C(70, 69, 3, P.mint, sw(2.5)) +
    star(92, 92, 6, P.yellow, sw(2.5))),
  booth: icon(Rc(16, 22, 88, 90, 8, P.mint) + Rc(26, 8, 68, 18, 5, P.pink) + star(42, 17, 4.5, P.white, sw(2)) + star(78, 17, 4.5, P.white, sw(2)) +
    Rc(26, 32, 68, 64, 4, P.lilac, sw(4)) + bust('shark', 'happy', 44, 40, 0.3) +
    Pa('M26 32 L58 32 C56 48 50 60 54 74 C56 84 50 92 46 96 L26 96 Z', P.berry, sw(4)) + Pa('M38 36 Q36 60 40 92 M48 36 Q46 56 48 70', 'none', st(P.rose, 3)) +
    Rc(84, 96, 14, 20, 2, P.white, sw(3.5) + ' transform="rotate(8 91 106)"') + Rc(26, 100, 40, 6, 3, P.teal, NS)),
  mail: icon(Pa('M12 58 L60 24 L108 58 Z', P.pink) + Rc(12, 52, 96, 58, 8, P.lightPink) + bust('cat', 'love', 22, 12, 0.38) +
    paw('cat', 44, 78, -8, false, 0.42) + paw('cat', 76, 78, 8, false, 0.42) +
    Pa('M12 60 L60 90 L108 60 L108 102 Q108 110 100 110 L20 110 Q12 110 12 102 Z', P.white) + heart(60, 96, 8, P.berry, sw(3.5))),
  trash: icon(bust('shark', 'happy', 24, 14, 0.36) +
    Pa('M20 62 L100 62 L92 108 Q91 114 84 114 L36 114 Q29 114 28 108 Z', P.lilac) + Pa('M44 72 L46 104 M60 72 L60 104 M76 72 L74 104', 'none', st(P.rose, 4)) +
    paw('shark', 40, 62, -20, false, 0.36) + paw('shark', 80, 62, 20, false, 0.36) +
    G('rotate(-24 22 30)', Rc(8, 24, 56, 11, 5.5, P.purple) + Rc(26, 17, 20, 9, 4.5, P.purple, sw(4)))),
  party: icon(Pa('M14 106 L40 50 L70 80 Z', P.pink) + Pa('M24 86 L48 98 M32 70 L58 88', 'none', st(P.butter, 5)) + Pa('M14 106 L40 50 L70 80 Z', 'none') +
    tube('M54 60 Q60 40 76 36', P.mint, 4, 3) + tube('M64 70 Q84 66 92 50', P.lilac, 4, 3) + tube('M50 52 Q48 34 58 22', P.yellow, 4, 3) +
    star(92, 22, 9, P.yellow, sw(3)) + C(102, 66, 5, P.berry, sw(3)) + C(76, 14, 4, P.mint, sw(3)) + heart(100, 96, 7, P.pink, sw(3)) +
    Rc(30, 22, 10, 6, 2, P.sky, sw(3) + ' transform="rotate(30 35 25)"')),
  hug: icon(G('rotate(-10 44 62)', heart(44, 62, 32, P.berry)) + G('rotate(10 78 62)', heart(78, 62, 32, P.lilac)) +
    kf(40, 64, 0.9, { closed: true }) + kf(80, 64, 0.9, { closed: true }) +
    tube('M30 84 Q46 96 64 80', P.berry, 6, 4) + tube('M92 84 Q76 96 58 80', P.lilac, 6, 4) + heart(61, 18, 7, P.pink, sw(3))),
  kiss: icon(Pa('M16 64 C28 44 46 42 60 52 C74 42 92 44 104 64 Q60 70 16 64 Z', P.berry) +
    Pa('M16 64 Q60 70 104 64 C94 88 78 96 60 96 C42 96 26 88 16 64 Z', P.pink) + Pa('M30 80 Q36 86 44 88', 'none', st(P.white, 4)) +
    heart(96, 24, 11, P.pink, sw(4)) + heart(78, 14, 6, P.lilac, sw(3))),
  save: icon(floppyBody() + Pa('M44 70 L46 56 L56 64 Z M76 70 L74 56 L64 64 Z', P.fur, sw(3.5)) + E(60, 78, 18, 14, P.fur, sw(4)) +
    C(53, 77, 2.4, P.white, NS) + C(67, 77, 2.4, P.white, NS) + Pa('M58 82 L62 82 L60 84.5 Z', P.pink, st(P.pink, 2)) + E(48, 83, 3, 1.8, P.blush, NS) + E(72, 83, 3, 1.8, P.blush, NS)),
  folder: icon(Pa('M12 28 Q12 20 20 20 L44 20 L52 30 L100 30 Q108 30 108 38 L108 98 Q108 106 100 106 L20 106 Q12 106 12 98 Z', P.yellow) +
    bust('shark', 'happy', 24, 14, 0.36) + G('rotate(-6 14 66)', Pa('M14 70 Q14 64 20 64 L102 64 Q108 64 108 70 L106 100 Q106 106 98 106 L22 106 Q14 106 14 100 Z', P.butter)) +
    paw('shark', 40, 62, -16, false, 0.36) + paw('shark', 82, 58, 16, false, 0.36)),
  meet: icon(Rc(14, 16, 92, 68, 8, P.lilac) + Rc(21, 23, 78, 54, 4, P.white, sw(4)) + C(60, 19.5, 2, P.rose, NS) +
    Rc(25, 27, 34, 46, 3, P.mint, sw(3.5)) + Rc(61, 27, 34, 46, 3, P.lightPink, sw(3.5)) +
    bust('cat', 'happy', 26, 36, 0.16) + bust('shark', 'happy', 62, 36, 0.16) +
    Pa('M6 86 L114 86 L106 100 Q105 104 100 104 L20 104 Q15 104 14 100 Z', P.purple) + Rc(48, 90, 24, 6, 3, P.lilac, NS) + heart(60, 10, 5, P.berry, sw(2.5))),
  puzzle: icon(Pa('M24 34 L44 34 C42 26 46 16 56 16 C66 16 70 26 68 34 L90 34 L90 54 C98 52 106 56 106 66 C106 76 98 80 90 78 L90 102 L68 102 C70 94 66 86 56 86 C46 86 42 94 44 102 L24 102 L24 80 C32 82 38 76 38 68 C38 60 32 54 24 56 Z', P.mint) +
    Pa('M30 42 Q31 38 36 38', 'none', st(P.white, 4)) + heart(62, 62, 12, P.berry, sw(3.5)) + sparkle(100, 20, 7, P.yellow, sw(3))),
  notes: icon(Rc(20, 20, 70, 90, 6, P.white) + [36, 52, 68, 84].map((y) => Pa(`M30 ${y + 14} L80 ${y + 14}`, 'none', st(P.lightPink, 3.5))).join('') +
    [32, 46, 60, 74].map((x) => Rc(x - 3, 12, 6, 16, 3, P.lilac, sw(3))).join('') + heart(44, 58, 7, P.berry, sw(3)) +
    G('rotate(-50 86 70)', Rc(48, 62, 56, 15, 2, P.yellow, sw(4)) + Pa('M104 62 L120 69.5 L104 77 Z', P.peach, sw(4)) + Rc(40, 62, 10, 15, 4, P.pink, sw(4)))),
};
