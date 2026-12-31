// ============================================================
// Calvary Broadcast Graphics Engine · Idents & transitions
//
// A design system declares its own animations in its manifest under
// "idents". Each ident is DATA, played by this generic player:
//
//   renderer "timeline": layers (image / text / rect) with keyframes,
//                        sampled at a low frame rate with a deterministic
//                        "boil" so motion reads as stepped stop-motion
//                        (or at 60 fps with no boil for clean systems).
//                        Text can split into letters that animate one by one.
//   renderer "media":    a pre-rendered video (MP4, or WebM with alpha).
//                        A film (longer than 30 s) sets media.length in ms; it can be
//                        loaded ahead (preload) and ends when the video ends.
//
// Kinds: opening, closing, stinger, section (section takes editable text).
// New themes add new animations by adding data; this file does not change.
// ============================================================

export const IDENT_KINDS = ['opening', 'section', 'stinger', 'closing'];
const LAYER_TYPES = ['image', 'text', 'rect'];
const KEY_PROPS = ['x', 'y', 's', 'sx', 'sy', 'r', 'o'];
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const clean = (s) => (s == null ? '' : String(s));
const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;

// ---- validation (called for every package that declares idents) -----------
export function validateIdents(m) {
  const errors = [];
  const need = (c, msg) => { if (!c) errors.push(msg); };
  const idents = m.idents;
  if (idents == null) return { ok: true, errors };
  need(Array.isArray(idents) && idents.length <= 24, 'idents: array of up to 24');
  const assets = m.assets || {};
  const ids = new Set();
  (Array.isArray(idents) ? idents : []).forEach((d, i) => {
    const p = `idents[${i}]`;
    need(/^[a-z0-9][a-z0-9-]{1,40}$/.test(d.id || ''), `${p}.id`);
    need(!ids.has(d.id), `${p}.id duplicate`); ids.add(d.id);
    need(IDENT_KINDS.includes(d.kind), `${p}.kind: ${IDENT_KINDS.join(' | ')}`);
    need(typeof d.label === 'string' && d.label.length <= 60, `${p}.label`);
    need(num(d.duration, 200, 30000), `${p}.duration: 200-30000 ms`);
    need(d.status == null || ['approved', 'provisional'].includes(d.status), `${p}.status`);
    need(d.cut == null || num(d.cut, 0, d.duration), `${p}.cut: within duration`);
    if (d.renderer === 'media') {
      need(d.media && assets[d.media.asset], `${p}.media.asset must name an asset`);
      need(!d.media || d.media.fallback == null || assets[d.media.fallback], `${p}.media.fallback must name an asset`);
      need(!d.media || d.media.poster == null || assets[d.media.poster], `${p}.media.poster must name an asset`);
      need(!d.media || d.media.loop == null || (Array.isArray(d.media.loop) && d.media.loop.length === 2 && d.media.loop[0] < d.media.loop[1]), `${p}.media.loop: [from, to] in ms`);
      need(!d.media || d.media.length == null || num(d.media.length, 1000, 1800000), `${p}.media.length: up to 30 minutes`);
    } else {
      need(d.renderer === 'timeline', `${p}.renderer: timeline | media`);
      need(num(d.fps, 4, 60), `${p}.fps: 4-60`);
      need(d.boil == null || num(d.boil, 0, 12), `${p}.boil: 0-12 px`);
      need(d.background == null || HEX.test(d.background) || assets[d.background], `${p}.background: hex or asset`);
      need(Array.isArray(d.layers) && d.layers.length <= 80, `${p}.layers: up to 80`);
      (d.layers || []).forEach((L, j) => {
        const q = `${p}.layers[${j}]`;
        need(LAYER_TYPES.includes(L.type), `${q}.type`);
        if (L.type === 'image') need(!!assets[L.asset], `${q}.asset must name an asset`);
        if (L.type === 'text') need(typeof L.text === 'string' && L.text.length <= 120, `${q}.text`);
        if (L.fill) need(HEX.test(L.fill) || assets[L.fill], `${q}.fill: hex or asset`);
        ['x', 'y', 'w', 'h'].forEach(k => need(L[k] == null || num(L[k], -4000, 6000), `${q}.${k}`));
        need(Array.isArray(L.keys) && L.keys.length >= 1 && L.keys.length <= 24, `${q}.keys: 1-24`);
        (L.keys || []).forEach((k, n) => {
          need(num(k.t, 0, d.duration), `${q}.keys[${n}].t within duration`);
          Object.keys(k).forEach(prop => need(prop === 't' || prop === 'ease' || KEY_PROPS.includes(prop), `${q}.keys[${n}].${prop}: unknown`));
        });
      });
    }
    (d.sound || []).forEach((s, j) => need(assets[s.asset] && num(s.at, 0, d.duration), `${p}.sound[${j}]`));
    Object.entries(d.fields || {}).forEach(([k, f]) => need(['eyebrow', 'title', 'sub'].includes(k) && typeof f.label === 'string', `${p}.fields.${k}`));
  });
  return { ok: errors.length === 0, errors };
}

// ---- helpers ---------------------------------------------------------------
function hash(n) { let x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
const EASE = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  hold: (t) => (t < 1 ? 0 : 1),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const DEF = { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1 };

function sample(keys, t) {
  const out = {};
  KEY_PROPS.forEach(p => {
    const ks = keys.filter(k => k[p] != null);
    if (!ks.length) { out[p] = DEF[p]; return; }
    if (t <= ks[0].t) { out[p] = ks[0][p]; return; }
    for (let i = 1; i < ks.length; i++) {
      if (t <= ks[i].t) {
        const a = ks[i - 1], b = ks[i];
        const u = (t - a.t) / Math.max(1, b.t - a.t);
        out[p] = a[p] + (b[p] - a[p]) * (EASE[b.ease] || EASE.out)(u);
        return;
      }
    }
    out[p] = ks[ks.length - 1][p];
  });
  return out;
}

function fill(texts, s) { return clean(s).replace(/\{(eyebrow|title|sub)\}/g, (_, k) => clean(texts[k])); }

// ---- player ---------------------------------------------------------------
// One ident at a time on a container (a 1920x1080 frame). play() resolves on completion.
export class IdentPlayer {
  // monitor: true = operator monitors and embedded previews; films show their poster there
  constructor(container, library, { monitor = false } = {}) {
    this.monitor = monitor;
    this.loaded = new Map();       // asset url -> blob url, for films loaded ahead
    this.container = container;
    this.lib = library;
    this.doc = container.ownerDocument;
    this.cur = null;
    this.sound = { on: false, volume: 0.8 };
    injectCss(this.doc);
  }

  // Load a film completely before it's needed, so playing it doesn't depend on the network.
  async preload(def, sys, onProgress = () => {}) {
    if (this.monitor || !def || !def.media) return false;
    const url = sys.assets[def.media.asset];
    if (this.loaded.has(url)) { onProgress(1); return true; }
    if (this.loading === url) return false;
    this.loading = url;
    try {
      const r = await fetch(url);
      if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
      const total = +r.headers.get('content-length') || 0, parts = [], rd = r.body.getReader();
      let got = 0, last = 0;
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        parts.push(value); got += value.length;
        const p = total ? Math.min(0.99, got / total) : 0;
        if (p - last >= 0.05) { last = p; onProgress(p); }
      }
      this.loaded.set(url, URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
      onProgress(1);
      return true;
    } finally { this.loading = null; }
  }

  // Turn repeating on or off while it plays. Off: this round plays to its end, then clears.
  setLoop(on) { if (this.cur) this.cur.loop = !!on; }

  stop() {
    if (!this.cur) return;
    const c = this.cur; this.cur = null;
    cancelAnimationFrame(c.raf); clearTimeout(c.timer);
    c.audios.forEach(a => { try { a.pause(); } catch (_) {} });
    if (c.video) { try { c.video.pause(); } catch (_) {} }
    c.el.remove();
    c.resolve && c.resolve('stopped');
  }

  // def = ident definition, sys = its design system, texts = {eyebrow,title,sub}
  play(def, sys, { texts = {}, sound = this.sound, onProgress, loop = false } = {}) {
    this.stop();
    const doc = this.doc;
    const el = doc.createElement('div');
    el.className = 'bgi';
    el.dataset.ident = def.id; el.dataset.ds = sys.id; el.dataset.kind = def.kind;
    const asset = (k) => sys.assets[k];
    const vars = Object.assign({}, def.fields ? Object.fromEntries(Object.entries(def.fields).map(([k, f]) => [k, f.default || ''])) : {}, texts);
    const audios = (def.sound || []).map(s => {
      const a = new Audio(asset(s.asset)); a.preload = 'auto';
      a.volume = Math.max(0, Math.min(1, (s.gain == null ? 1 : s.gain) * (sound.volume == null ? 0.8 : sound.volume)));
      a.muted = !sound.on; return { a, at: s.at, done: false };
    });
    const cur = { el, def, raf: 0, timer: 0, audios: audios.map(x => x.a), video: null, resolve: null, loop: !!loop, looped: false };
    const done = new Promise(res => { cur.resolve = res; });

    if (def.renderer === 'media' && this.monitor && def.media.length && def.media.poster) {
      const im = doc.createElement('img'); im.className = 'bgi-video'; im.src = asset(def.media.poster); im.alt = '';
      el.appendChild(im); this.container.appendChild(el); this.cur = cur;
      cur.timer = setTimeout(() => { if (cur.loop) return; if (this.cur === cur) this.stop(); cur.resolve('completed'); }, def.media.length);
      return done;
    }

    if (def.renderer === 'media') {
      const film = def.media.length || 0, range = def.media.loop;
      const v = doc.createElement('video');
      v.className = 'bgi-video'; v.src = this.loaded.get(asset(def.media.asset)) || asset(def.media.asset);
      if (def.media.fallback) v.addEventListener('error', () => { if (v.src !== asset(def.media.fallback)) { v.src = asset(def.media.fallback); v.play().catch(() => {}); } }, { once: true });
      v.playsInline = true; v.autoplay = true; v.muted = !sound.on || def.media.audio === false;
      v.volume = sound.volume == null ? 0.8 : sound.volume;
      el.appendChild(v); cur.video = v;
      this.container.appendChild(el); this.cur = cur;
      const t0 = performance.now();
      const tick = () => {
        if (this.cur !== cur) return;
        if (cur.loop) {   // repeat between the loop points, so the picture never drops out between rounds
          cur.looped = true;
          if (range && v.currentTime * 1000 >= range[1]) v.currentTime = range[0] / 1000;
        }
        onProgress && onProgress(Math.min(1, film ? v.currentTime * 1000 / film : (performance.now() - t0) / def.duration));
        cur.raf = requestAnimationFrame(tick);
      };
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      cur.raf = requestAnimationFrame(tick);
      const finish = () => { if (this.cur === cur) this.stop(); cur.resolve('completed'); };
      // a film runs to its real end, even if it had to wait for the network; the timer is only a safety net
      v.addEventListener('ended', () => {
        if (cur.loop) { v.currentTime = range ? range[0] / 1000 : 0; v.play().catch(() => {}); return; }
        if (film || cur.looped) finish();
      });
      cur.timer = setTimeout(() => { if (!cur.loop && !cur.looped) finish(); }, film ? film + 120000 : def.duration);
      return done;
    }

    // timeline
    if (def.background) {
      if (HEX.test(def.background)) el.style.background = def.background;
      else { el.style.background = `#000 url("${asset(def.background)}") center/cover no-repeat`; }
    }
    const nodes = [];
    def.layers.forEach((L, li) => {
      const base = { x: L.x || 0, y: L.y || 0 };
      const mk = (tag) => { const n = doc.createElement(tag); n.className = 'bgi-l'; n.style.left = base.x + 'px'; n.style.top = base.y + 'px'; if (L.w) n.style.width = L.w + 'px'; if (L.h) n.style.height = L.h + 'px'; if (L.origin) n.style.transformOrigin = L.origin; if (L.z != null) n.style.zIndex = L.z; return n; };
      if (L.type === 'rect') {
        const n = mk('div');
        if (L.fill && !HEX.test(L.fill)) n.style.background = `url("${asset(L.fill)}") center/${L.fillSize || 'cover'} no-repeat`;
        else n.style.background = L.fill || '#000';
        if (L.clip) n.style.clipPath = L.clip;
        el.appendChild(n); nodes.push({ n, L, li, off: 0, alt: 1 });
      } else if (L.type === 'image') {
        const n = mk('img'); n.src = asset(L.asset); n.alt = ''; n.draggable = false;
        el.appendChild(n); nodes.push({ n, L, li, off: 0, alt: 1 });
      } else if (L.type === 'text') {
        const ty = (sys.typography && sys.typography[L.font || 'title']) || { family: 'Anton', weight: 400 };
        const txt = fill(vars, L.text);
        const box = mk('div'); box.className = 'bgi-l bgi-text';
        box.style.font = `${ty.italic ? 'italic ' : ''}${L.weight || ty.weight || 400} ${L.size || 96}px '${ty.family}', sans-serif`;
        box.style.letterSpacing = (L.tracking != null ? L.tracking : (ty.tracking || 0)) + 'em';
        box.style.textTransform = (L.case || ty.case) === 'upper' ? 'uppercase' : 'none';
        box.style.color = L.color || '#fff';
        if (L.shadow) box.style.textShadow = L.shadow;
        // the visible tag is the box itself or, when centred across a width, an inner span,
        // so a background never stretches to the full layer width
        let tag = box;
        if (L.align === 'center') {
          box.style.width = (L.w || 1920) + 'px'; box.style.textAlign = 'center';
          tag = doc.createElement('span'); tag.style.display = 'inline-block'; box.appendChild(tag);
        }
        if (L.bg) { tag.style.background = L.bg; tag.style.padding = L.pad || '6px 16px'; }
        if (L.maxWidth) box.style.maxWidth = L.maxWidth + 'px';
        el.appendChild(box);
        if (L.split === 'letters') {
          [...txt].forEach((ch, ci) => {
            const s = doc.createElement('span'); s.className = 'bgi-ch'; s.textContent = ch === ' ' ? ' ' : ch;
            tag.appendChild(s);
            const st = L.stagger || 50;
            nodes.push({ n: s, L, li: li * 100 + ci, off: ci * st + Math.round(hash(li * 31 + ci) * st * 0.6), alt: (L.alternate && ci % 2) ? -1 : 1 });
          });
          // a split text's tag background follows the layer's own opacity keys
          if (L.bg) nodes.push({ n: box, L: { keys: L.keys.filter(k => k.o != null).map(k => ({ t: k.t, o: k.o, ease: k.ease })) }, li: li + 5000, off: 0, alt: 1 });
        } else {
          tag.textContent = txt;
          nodes.push({ n: box, L, li, off: 0, alt: 1 });
        }
        if (L.fit && L.maxWidth) cur.fit = (cur.fit || []).concat([[box, L]]);
      }
    });
    this.container.appendChild(el);
    this.cur = cur;
    // shrink fitted text to its max width
    (cur.fit || []).forEach(([box, L]) => {
      let size = L.size || 96;
      while (size > 24 && box.scrollWidth > L.maxWidth) { size -= 4; box.style.fontSize = size + 'px'; }
    });

    const step = 1000 / def.fps;
    const boil = def.boil || 0;
    let lastStep = -1;
    const t0 = performance.now();
    const render = (t) => {
      const sIdx = Math.floor(t / step);
      if (sIdx === lastStep) return;
      lastStep = sIdx;
      const tq = sIdx * step;
      nodes.forEach(({ n, L, li, off, alt }) => {
        if (!L.keys.length) return;
        const v = sample(L.keys, Math.max(0, tq - off));
        const moving = L.keys.length > 1 && tq - off >= L.keys[0].t && tq - off <= L.keys[L.keys.length - 1].t;
        const b = boil && (moving || L.boilAlways) ? boil : 0;
        const jx = b ? (hash(li * 7 + sIdx * 1.31) - 0.5) * 2 * b : 0;
        const jy = b ? (hash(li * 13 + sIdx * 2.17) - 0.5) * 2 * b : 0;
        const jr = b ? (hash(li * 3 + sIdx * 0.71) - 0.5) * b * 0.4 : 0;
        n.style.transform = `translate(${v.x + jx}px, ${v.y * alt + jy}px) rotate(${(v.r * alt) + jr + (L.rotate || 0)}deg) scale(${v.s * v.sx}, ${v.s * v.sy})`;
        n.style.opacity = v.o;
      });
    };
    render(0);
    const tick = () => {
      if (this.cur !== cur) return;
      const t = performance.now() - t0;
      audios.forEach(x => { if (!x.done && t >= x.at) { x.done = true; x.a.currentTime = 0; x.a.play().catch(() => {}); } });
      render(Math.min(t, def.duration));
      onProgress && onProgress(Math.min(1, t / def.duration));
      if (t >= def.duration) { this.stop(); cur.resolve('completed'); return; }
      cur.raf = requestAnimationFrame(tick);
    };
    cur.raf = requestAnimationFrame(tick);
    return done;
  }
}

function injectCss(doc) {
  if (doc.querySelector('style[data-bge="idents"]')) return;
  const s = doc.createElement('style'); s.setAttribute('data-bge', 'idents');
  s.textContent = `
.ident-layer{position:absolute;inset:0;pointer-events:none;z-index:40;overflow:hidden}
.bgi{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.bgi-l{position:absolute;display:block;will-change:transform,opacity;transform-origin:center}
.bgi-text{white-space:nowrap;line-height:1}
.bgi-ch{display:inline-block;will-change:transform,opacity}
.bgi-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
`;
  doc.head.appendChild(s);
}

// ---- helpers used by operator + output ---------------------------------------
export function identsOf(sys) { return (sys && Array.isArray(sys.idents)) ? sys.idents : []; }
export function findIdent(sys, id) { return identsOf(sys).find(d => d.id === id) || null; }

// control_room_live.ident = { play, play_id, started_at, by, system, ident, texts, sound:{on,volume} }
export function identState(state) { return state && state.play && state.ident ? state : null; }

// Section ident cues from the running order (carols, readings, performances, sermon).
export function deriveSectionCues(cues, sys) {
  const section = identsOf(sys).find(d => d.kind === 'section');
  if (!section) return [];
  const out = [], seen = new Set();
  const add = (eyebrow, title) => {
    const id = 'sect:' + (eyebrow + '-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
    if (seen.has(id)) return; seen.add(id);
    out.push({ id, ident: section.id, texts: { eyebrow, title } });
  };
  cues.forEach(c => {
    const f = c.fields || {};
    if (c.type === 'song') add(section.songLabel || 'Carol', f.title);
    else if (c.type === 'reading') add(f.eyebrow || 'Reading', f.title);
    else if (c.type === 'performance') add('Presentation', f.title);
    else if (c.type === 'announcement' && /sermon/i.test(f.eyebrow || '')) add('Sermon', f.title);
  });
  return out;
}
