// The line between the two laptops. PeerJS (vendored, js/vendor/peerjs.min.js) does the handshake through its free
// server; video and data then go straight between the two browsers (WebRTC), through PeerJS's TURN relay when a
// network won't allow a direct path. Each person has a fixed peer id in the room: `<room>-cat` and `<room>-shark`.
// The cat dials, the shark answers; either can reload and they find each other again.

const Q = new URLSearchParams(location.search);
// previews on this laptop get their own room, so a forgotten preview tab can't hold tonight's place
const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
export const ROOM = Q.get('room') || 'katttt-shark-0101-v7q2m' + (LOCAL ? '-local' : '');
const CHUNK = 12000; // PeerJS refuses JSON messages over its 16300-byte MTU
export const other = (r) => (r === 'cat' ? 'shark' : 'cat');

class Net extends EventTarget {
  constructor() {
    super();
    this.role = null; this.peer = null; this.conn = null; this.state = 'offline';
    this.localStream = null; this.outCall = null; this.inCall = null; this.remoteStream = null;
    this.parts = new Map(); this.lastSeen = 0; this._dial = 0; this._beat = 0;
  }

  get connected() { return this.state === 'connected'; }

  _set(state, detail = '') {
    if (this.state === state && !detail) return;
    this.state = state;
    this.dispatchEvent(new CustomEvent('status', { detail: { state, detail } }));
  }

  start(role) {
    this.role = role;
    if (!window.Peer) { this._set('error', 'no-peerjs'); return; }
    this._open();
    clearInterval(this._beat);
    this._beat = setInterval(() => {
      if (!this.connected) return;
      this.send({ type: 'ping' });
      if (Date.now() - this.lastSeen > 16000) { try { this.conn.close(); } catch {} this._lost(); }
    }, 4000);
    addEventListener('beforeunload', () => { try { this.peer?.destroy(); } catch {} });
  }

  _open() {
    try { this.peer?.destroy(); } catch {}
    const peer = new window.Peer(`${ROOM}-${this.role}`, { debug: 1 });
    this.peer = peer;
    this._set('connecting');
    peer.on('open', () => { this._set('waiting'); if (this.role === 'cat') this._dialLoop(); });
    peer.on('connection', (c) => this._adopt(c));
    peer.on('call', (call) => this._incoming(call));
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch {} }, 1500); });
    peer.on('error', (e) => {
      if (e.type === 'peer-unavailable') return; // the other one isn't online yet; the dial loop keeps trying
      if (e.type === 'unavailable-id') { this._set('error', 'taken'); setTimeout(() => this._open(), 6000); return; }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { this._set('error', 'network'); setTimeout(() => this._open(), 5000); return; }
      console.warn('[net]', e.type, e);
    });
  }

  _dialLoop() {
    clearInterval(this._dial);
    const dial = () => {
      if (this.connected || !this.peer || this.peer.disconnected) return;
      const c = this.peer.connect(`${ROOM}-${other(this.role)}`, { reliable: true, serialization: 'json' });
      const t = setTimeout(() => { if (!c.open) try { c.close(); } catch {} }, 3500);
      c.on('open', () => { clearTimeout(t); this._adopt(c); });
    };
    dial();
    this._dial = setInterval(dial, 4000);
  }

  _adopt(c) {
    if (this.conn && this.conn !== c) { try { this.conn.close(); } catch {} }
    this.conn = c;
    const ready = () => {
      this.lastSeen = Date.now();
      this._set('connected');
      this.send({ type: 'hello', role: this.role });
      if (this.localStream) this._callOut();
      this.dispatchEvent(new Event('connected'));
    };
    if (c.open) ready(); else c.on('open', ready);
    c.on('data', (d) => this._data(d));
    c.on('close', () => { if (this.conn === c) this._lost(); });
    c.on('error', () => { if (this.conn === c) this._lost(); });
  }

  _lost() {
    if (this.state !== 'connected') return;
    this.conn = null;
    try { this.outCall?.close(); } catch {} try { this.inCall?.close(); } catch {}
    this.outCall = this.inCall = null;
    this._setRemote(null);
    this._set('waiting');
    this.dispatchEvent(new Event('lost'));
    if (this.role === 'cat') this._dialLoop();
  }

  // ── messages: JSON, split into chunks when big (photos) ──
  send(msg) {
    if (!this.conn || !this.conn.open) return false;
    const s = JSON.stringify(msg);
    if (s.length <= CHUNK) { this.conn.send({ m: s }); return true; }
    const id = Math.random().toString(36).slice(2), n = Math.ceil(s.length / CHUNK);
    for (let i = 0; i < n; i++) this.conn.send({ c: id, i, n, d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
    return true;
  }

  _data(d) {
    this.lastSeen = Date.now();
    let s = null;
    if (d && d.m) s = d.m;
    else if (d && d.c) {
      let p = this.parts.get(d.c);
      if (!p) { p = { n: d.n, got: 0, a: new Array(d.n) }; this.parts.set(d.c, p); }
      if (p.a[d.i] === undefined) { p.a[d.i] = d.d; p.got++; }
      this.dispatchEvent(new CustomEvent('progress', { detail: { id: d.c, got: p.got, n: p.n } }));
      if (p.got < p.n) return;
      this.parts.delete(d.c); s = p.a.join('');
    }
    if (!s) return;
    let msg; try { msg = JSON.parse(s); } catch { return; }
    if (msg.type === 'ping') return;
    if (msg.type === 'hello' && this.localStream && !this.outCall) this._callOut();
    this.dispatchEvent(new CustomEvent('msg', { detail: msg }));
    this.dispatchEvent(new CustomEvent('msg:' + msg.type, { detail: msg }));
  }

  // ── video: each side sends its own picture in its own call; the other answers receive-only ──
  setLocalStream(stream) {
    this.localStream = stream;
    try { this.outCall?.close(); } catch {}
    this.outCall = null;
    if (stream && this.connected) this._callOut();
    if (!stream) this.send({ type: 'video-off' });
  }

  _callOut() {
    if (!this.localStream || !this.peer) return;
    try { this.outCall?.close(); } catch {}
    const call = this.peer.call(`${ROOM}-${other(this.role)}`, this.localStream, { metadata: { from: this.role } });
    this.outCall = call;
    call?.on('close', () => { if (this.outCall === call) this.outCall = null; });
    call?.on('error', () => { if (this.outCall === call) this.outCall = null; });
  }

  _incoming(call) {
    try { this.inCall?.close(); } catch {}
    this.inCall = call;
    call.answer();
    call.on('stream', (s) => this._setRemote(s));
    call.on('close', () => { if (this.inCall === call) { this.inCall = null; this._setRemote(null); } });
  }

  _setRemote(s) {
    this.remoteStream = s;
    this.dispatchEvent(new CustomEvent('stream', { detail: s }));
  }
}

export const net = new Net();
