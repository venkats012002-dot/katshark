// Tiny synthesized sounds (no files): countdown blips, the shutter, pops for hugs and mail. Quiet by default.
let ac = null, muted = localStorage.getItem('katshark-muted') === '1';
const ctx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());

function tone(freq, dur = 0.12, { type = 'sine', vol = 0.12, at = 0, slide = 0 } = {}) {
  if (muted) return;
  const a = ctx(), t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.08, vol = 0.18) {
  if (muted) return;
  const a = ctx(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
}
export const sfx = {
  blip: () => tone(880, 0.11, { type: 'triangle', vol: 0.1 }),
  go: () => { tone(1320, 0.16, { type: 'triangle', vol: 0.12 }); },
  shutter: () => { noise(0.05, 0.25); setTimeout(() => noise(0.07, 0.18), 70); },
  pop: () => tone(520, 0.14, { type: 'sine', vol: 0.14, slide: 2.2 }),
  chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.08, at: i * 0.09 })); },
  boop: () => tone(330, 0.12, { type: 'square', vol: 0.05, slide: 1.5 }),
  get muted() { return muted; },
  toggle() { muted = !muted; localStorage.setItem('katshark-muted', muted ? '1' : '0'); return muted; },
};
