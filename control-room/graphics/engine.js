// ============================================================
// Calvary Broadcast Graphics Engine · V1
//
// One renderer, many design systems. The engine owns the STRUCTURE of each
// graphic type (the markup and the take/clear lifecycle); a design system
// owns its LOOK (tokens, CSS, fonts, decorative assets). Design systems are
// data, not code: a package is a manifest JSON + a CSS file (or the same
// two things stored as a row in control_room_design_systems). That is what
// lets future AI-generated packages and in-app creation plug straight in.
//
// Used by:
//   control-room/overlay.html          (program output inside the main overlay)
//   control-room/graphics/output.html  (standalone transparent output)
//   control-room/graphics/operator.js  (operator preview monitor)
// No dependencies.
// ============================================================

export const ENGINE_VERSION = '1.0.0';
export const DEFAULT_SYSTEM = 'calvary-standard';
export const FRAME = { w: 1920, h: 1080 };

// ---- Graphic types ------------------------------------------------------
// fields: which inputs the editor shows. wrap: title may wrap to 2 lines.
export const TYPES = {
  name:      { label: 'Name super',      fields: ['title', 'sub'],              ph: { title: 'Full name', sub: 'Role' } },
  title:     { label: 'Section title',   fields: ['eyebrow', 'title', 'sub'],   ph: { eyebrow: 'Eyebrow', title: 'Title', sub: 'Optional line' } },
  song:      { label: 'Song / carol',    fields: ['eyebrow', 'title', 'sub'],   ph: { eyebrow: 'Now singing', title: 'Song title', sub: 'Optional credit' } },
  scripture: { label: 'Scripture',       fields: ['eyebrow', 'title', 'sub'],   ph: { eyebrow: 'Bible reading', title: 'John 1:14', sub: 'Read by …' } },
  sermon:    { label: 'Sermon',          fields: ['eyebrow', 'title', 'sub'],   ph: { eyebrow: 'Sermon', title: 'Sermon title', sub: 'Preacher' }, wrap: true },
  info:      { label: 'Info card',       fields: ['eyebrow', 'title', 'lines'], ph: { eyebrow: 'Coming up', title: 'Title', lines: 'One line per row' }, wrap: true },
  fullscreen:{ label: 'Full-screen card',fields: ['eyebrow', 'title', 'sub'],   ph: { eyebrow: 'Eyebrow', title: 'Big title', sub: 'Supporting line' }, wrap: true },
};

// Base structural CSS. Positions are expressed as custom properties so a
// design system can move things without touching the engine.
const BASE_CSS = `
.bg-layer{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
.bge{position:absolute;color:#fff;box-sizing:border-box;pointer-events:none}
.bge *{box-sizing:border-box}
.bge-title,.bge-eyebrow,.bge-sub,.bge-line{margin:0}
.bge-eyebrow:empty,.bge-sub:empty,.bge-lines:empty{display:none!important}
.bge-line{white-space:nowrap}
.bge-title{display:block;white-space:nowrap;overflow:hidden;font-size:calc(var(--title-size,64px) * var(--fit,1));max-width:var(--title-max,1100px);padding:0 .08em}
.bge[data-wrap="1"] .bge-title{white-space:normal;overflow:visible}
.bge-decor{position:absolute;inset:0;pointer-events:none}
.bge-decor img{position:absolute;display:block}
.bge[data-type="name"],.bge[data-type="sermon"]{left:var(--lower-x,96px);bottom:var(--lower-y,96px)}
.bge[data-type="title"],.bge[data-type="song"],.bge[data-type="scripture"]{left:var(--upper-x,96px);top:var(--upper-y,84px)}
.bge[data-type="info"]{right:var(--info-x,96px);top:var(--info-y,84px);text-align:right}
.bge[data-type="fullscreen"]{inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.bge{opacity:0;transition:opacity var(--in-ms,450ms) ease,transform var(--in-ms,450ms) cubic-bezier(.2,.8,.2,1)}
.bge.in{opacity:1}
.bge.out{opacity:0;transition-duration:var(--out-ms,350ms)}
`;

// ---- small utils ---------------------------------------------------------
const clean = (s) => (s == null ? '' : String(s)).trim();
export function slug(s) {
  return clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
}
export function parseRef(ref) {
  const [id, version] = clean(ref).split('@');
  return { id: id || DEFAULT_SYSTEM, version: version || null };
}
function cmpVer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
function injectOnce(doc, key, make) {
  if (doc.querySelector(`[data-bge="${key}"]`)) return;
  const el = make(); el.setAttribute('data-bge', key); doc.head.appendChild(el);
}

// ---- Design system library ----------------------------------------------
export class Library {
  constructor({ baseUrl, doc = document } = {}) {
    // baseUrl = URL of the graphics/ folder (where systems/index.json lives)
    this.baseUrl = new URL(baseUrl || './', doc.baseURI).href;
    this.doc = doc;
    this.systems = new Map();     // 'id@version' -> system
    this.index = [];              // [{id, version, name, kind}]
    injectOnce(doc, 'base', () => { const s = doc.createElement('style'); s.textContent = BASE_CSS; return s; });
  }

  // Load the built-in library (systems/index.json) and every package in it.
  async loadBuiltIn() {
    const idxUrl = new URL('systems/index.json', this.baseUrl).href;
    const res = await fetch(idxUrl + '?v=' + ENGINE_VERSION, { cache: 'no-cache' });
    if (!res.ok) throw new Error('design system index ' + res.status);
    const idx = await res.json();
    this.manifest = idx;            // keeps library-level data (default, production presets)
    await Promise.all((idx.systems || []).map(async (entry) => {
      const mUrl = new URL(entry.path + 'system.json', idxUrl).href;
      try {
        const r = await fetch(mUrl + '?v=' + entry.version, { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status);
        const manifest = await r.json();
        this.register(manifest, { baseUrl: mUrl });
      } catch (e) { console.warn('[graphics] could not load', entry.id, e); }
    }));
    return this;
  }

  // Register a package. Either baseUrl (built-in: CSS file next to the
  // manifest) or cssText (DB-stored / generated package).
  register(manifest, { baseUrl = this.baseUrl, cssText = null } = {}) {
    if (!manifest || !manifest.id || !manifest.version) return null;
    const key = manifest.id + '@' + manifest.version;
    const abs = (p) => (p ? new URL(p, baseUrl).href : null);
    const assets = {};
    Object.entries(manifest.assets || {}).forEach(([k, v]) => { assets[k] = abs(v); });
    const sys = { ...manifest, key, assets, baseUrl };
    // fonts
    (manifest.fonts || []).forEach((href, i) => injectOnce(this.doc, key + ':font:' + i, () => {
      const l = this.doc.createElement('link'); l.rel = 'stylesheet'; l.href = href; return l;
    }));
    // css (scoped by the package to [data-ds="<id>"][data-dsv="<version>"])
    if (cssText != null) {
      injectOnce(this.doc, key + ':css', () => { const s = this.doc.createElement('style'); s.textContent = cssText; return s; });
    } else if (manifest.css) {
      injectOnce(this.doc, key + ':css', () => {
        const l = this.doc.createElement('link'); l.rel = 'stylesheet'; l.href = abs(manifest.css) + '?v=' + manifest.version; return l;
      });
    }
    this.systems.set(key, sys);
    if (!this.index.find(x => x.id === sys.id && x.version === sys.version)) {
      this.index.push({ id: sys.id, version: sys.version, name: sys.name, kind: sys.kind || 'standard', key });
      this.index.sort((a, b) => a.name.localeCompare(b.name) || cmpVer(b.version, a.version));
    }
    return sys;
  }

  // Optional: pull extra packages from Supabase (future in-app / AI packages).
  // Silently does nothing if the table is not there yet.
  async loadFromDb(client) {
    if (!client) return;
    try {
      const { data, error } = await client.from('control_room_design_systems')
        .select('id, version, manifest, css, status').in('status', ['published']);
      if (error || !Array.isArray(data)) return;
      data.forEach(row => this.register({ ...row.manifest, id: row.id, version: row.version }, { cssText: row.css || '' }));
    } catch (_) { /* optional */ }
  }

  list() { return this.index.slice(); }

  // 'id@version' exact → latest of id → default system.
  resolve(ref) {
    const { id, version } = parseRef(ref);
    if (version && this.systems.has(id + '@' + version)) return this.systems.get(id + '@' + version);
    const latest = (want) => {
      let best = null;
      this.systems.forEach(s => { if (s.id === want && (!best || cmpVer(s.version, best.version) > 0)) best = s; });
      return best;
    };
    return latest(id) || latest(DEFAULT_SYSTEM) || null;
  }

  // Wait (briefly) for a system's fonts so nothing goes to air in a fallback face.
  async ready(sys, timeoutMs = 1200) {
    if (!sys || !this.doc.fonts) return;
    const faces = (sys.fontFaces || []).map(f => this.doc.fonts.load(f).catch(() => {}));
    await Promise.race([Promise.all(faces), new Promise(r => setTimeout(r, timeoutMs))]);
  }
}

// ---- Rendering -----------------------------------------------------------
function normaliseLines(lines) {
  if (Array.isArray(lines)) return lines.map(clean).filter(Boolean);
  return clean(lines).split('\n').map(clean).filter(Boolean);
}

export function buildElement(doc, graphic, sys) {
  const type = TYPES[graphic.type] ? graphic.type : 'title';
  const f = graphic.fields || {};
  const tpl = (sys.templates && sys.templates[type]) || {};
  const el = doc.createElement('div');
  el.className = 'bge';
  el.dataset.type = type;
  el.dataset.ds = sys.id;
  el.dataset.dsv = sys.version;
  el.dataset.gid = graphic.id || '';
  el.dataset.wrap = (TYPES[type].wrap || tpl.wrap) ? '1' : '0';
  if (tpl.variant) el.dataset.variant = tpl.variant;
  Object.entries(sys.tokens || {}).forEach(([k, v]) => el.style.setProperty(k.startsWith('--') ? k : '--' + k, v));

  const plate = doc.createElement('div'); plate.className = 'bge-plate'; el.appendChild(plate);

  const decor = doc.createElement('div'); decor.className = 'bge-decor';
  (tpl.decor || []).forEach(d => {
    const src = sys.assets[d.asset]; if (!src) return;
    const img = doc.createElement('img'); img.src = src; img.alt = '';
    img.className = 'bge-d ' + (d.class || '');
    decor.appendChild(img);
  });
  el.appendChild(decor);

  const body = doc.createElement('div'); body.className = 'bge-body';
  const mk = (cls, text, tag = 'div') => { const n = doc.createElement(tag); n.className = cls; n.textContent = text; return n; };
  if (tpl.logo && sys.assets.logo) {
    const logo = doc.createElement('img'); logo.className = 'bge-logo'; logo.src = sys.assets.logo; logo.alt = '';
    body.appendChild(logo);
  }
  if (tpl.lockup && sys.assets[tpl.lockup]) {
    const lk = doc.createElement('img'); lk.className = 'bge-lockup'; lk.src = sys.assets[tpl.lockup]; lk.alt = '';
    body.appendChild(lk);
  }
  body.appendChild(mk('bge-eyebrow', clean(f.eyebrow)));
  const titleWrap = doc.createElement('div'); titleWrap.className = 'bge-title-wrap';
  titleWrap.appendChild(mk('bge-title', clean(f.title)));
  body.appendChild(titleWrap);
  body.appendChild(mk('bge-sub', clean(f.sub)));
  const linesEl = doc.createElement('div'); linesEl.className = 'bge-lines';
  normaliseLines(f.lines).forEach(l => linesEl.appendChild(mk('bge-line', l)));
  body.appendChild(linesEl);
  el.appendChild(body);
  return el;
}

// Shrink single-line titles until they fit their max width.
export function fitTitle(el) {
  const t = el.querySelector('.bge-title'); if (!t) return;
  el.style.setProperty('--fit', '1');
  if (el.dataset.wrap === '1') {
    // wrapping titles: cap at ~2-3 lines by height
    const maxH = parseFloat(getComputedStyle(t).fontSize) * 2.6;
    let fit = 1;
    while (fit > 0.5 && t.scrollHeight > maxH) { fit = Math.round((fit - 0.05) * 100) / 100; el.style.setProperty('--fit', String(fit)); }
    return;
  }
  let fit = 1;
  while (fit > 0.5 && t.scrollWidth > t.clientWidth + 1) { fit = Math.round((fit - 0.04) * 100) / 100; el.style.setProperty('--fit', String(fit)); }
}

// A layer = one on-air slot. Only one graphic is up at a time (V1).
export class Layer {
  constructor(container, library) {
    this.container = container;
    this.lib = library;
    this.doc = container.ownerDocument;
    this.current = null;     // { el, sig }
    this.seq = 0;
  }

  // Show a graphic. Same graphic re-taken with edited text updates in place.
  async show(graphic, { animate = true } = {}) {
    if (!graphic) return this.clear({ animate });
    const sys = this.lib.resolve(graphic.system);
    if (!sys) { console.warn('[graphics] no design system available'); return; }
    const my = ++this.seq;
    await this.lib.ready(sys);
    if (my !== this.seq) return;               // superseded by a later take/clear
    const sig = [graphic.id, graphic.type, sys.key].join('|');
    const next = buildElement(this.doc, graphic, sys);

    if (this.current && this.current.sig === sig) {
      // in-place update: swap contents, keep it on screen
      next.classList.add('in');
      next.style.transition = 'none';
      this.container.replaceChild(next, this.current.el);
      fitTitle(next);
      this.current = { el: next, sig };
      requestAnimationFrame(() => { next.style.transition = ''; });
      return;
    }
    this._retire(animate);
    this.container.appendChild(next);
    fitTitle(next);
    this.current = { el: next, sig };
    if (!animate) { next.style.transition = 'none'; next.classList.add('in'); return; }
    void next.offsetWidth;                     // commit start state
    requestAnimationFrame(() => next.classList.add('in'));
  }

  clear({ animate = true } = {}) {
    this.seq++;
    this._retire(animate);
    this.current = null;
  }

  _retire(animate) {
    if (!this.current) return;
    const old = this.current.el;
    if (!animate) { old.remove(); return; }
    old.classList.remove('in'); old.classList.add('out');
    const ms = 700;
    setTimeout(() => old.remove(), ms);
  }
}

// ---- Live state helpers -------------------------------------------------
// control_room_live.graphics = { show, graphic:{id,type,fields,system}, take_id, taken_at, by }
export function liveGraphic(state) {
  if (!state || typeof state !== 'object' || !state.show || !state.graphic) return null;
  return state.graphic;
}

// ---- Derivation: order of service + set list → preloaded graphics -------
const SCRIPTURE_RE = /\b([1-3]\s?)?[A-Z][a-z]+(\s[A-Z][a-z]+)?\.?\s\d{1,3}(:\d{1,3}([\-–]\d{1,3})?)?\b/;
const SKIP_SECTION = /^(item \d+)$/i;

export function deriveGraphics({ oos = [], planItems = [], system = null } = {}) {
  const out = [];
  const seen = new Set();
  const add = (g) => {
    if (!clean(g.fields.title)) return;
    g.id = g.id || (g.type + ':' + slug(g.fields.title) + (g.fields.sub ? ':' + slug(g.fields.sub) : ''));
    if (seen.has(g.id)) return;
    seen.add(g.id); out.push(g);
  };

  // 1. Design-system defaults (e.g. Christmas opener, service times)
  (system && Array.isArray(system.defaults) ? system.defaults : []).forEach(d => add({
    id: 'sys:' + (d.id || slug(d.fields && d.fields.title)), type: d.type, fields: { ...d.fields }, source: 'system',
  }));

  // 2. Order of service
  oos.forEach(row => {
    const role = clean(row.role), name = clean(row.name), notes = clean(row.notes);
    if (!role || SKIP_SECTION.test(role)) return;
    if (/^sermon$/i.test(role)) {
      if (notes) add({ type: 'sermon', fields: { eyebrow: 'Sermon', title: notes, sub: name }, source: 'oos', origin: row.position });
      if (name) add({ type: 'name', fields: { title: name, sub: 'Preacher' }, source: 'oos', origin: row.position });
      return;
    }
    const ref = notes.match(SCRIPTURE_RE);
    if (ref && /read|scripture|lesson|bible/i.test(role)) {
      add({ type: 'scripture', fields: { eyebrow: role, title: ref[0], sub: name ? 'Read by ' + name : '' }, source: 'oos', origin: row.position });
    }
    if (name && !/worship team/i.test(name)) {
      add({ type: 'name', fields: { title: name, sub: role }, source: 'oos', origin: row.position });
    }
    add({ type: 'title', fields: { eyebrow: '', title: role, sub: '' }, source: 'oos', origin: row.position, id: 'title:' + slug(role) });
  });

  // 3. Set list (songs / carols, scripture slides)
  const sectionLabel = { praise: 'Praise', worship: 'Worship', offering: 'Offering', carol: 'Carol', carols: 'Carol', end: 'Closing song' };
  planItems.forEach(item => {
    const title = clean(item.title);
    if (!title) return;
    if (item.kind === 'scripture') {
      add({ type: 'scripture', fields: { eyebrow: 'Scripture', title, sub: '' }, source: 'setlist' });
    } else if (item.kind === 'song' || !item.kind) {
      const eyebrow = (system && system.songEyebrow) || sectionLabel[clean(item.section).toLowerCase()] || 'Now singing';
      add({ type: 'song', fields: { eyebrow, title, sub: '' }, source: 'setlist' });
    }
  });
  return out;
}

// Merge a production's overrides + custom graphics into the derived list.
// production = { system, overrides:{[id]:{type?,fields?,system?,hidden?}}, custom:[graphic] }
export function applyProduction(derived, production) {
  const ov = (production && production.overrides) || {};
  const list = derived.map(g => {
    const o = ov[g.id];
    if (!o) return { ...g, fields: { ...g.fields } };
    return { ...g, type: o.type || g.type, fields: { ...g.fields, ...(o.fields || {}) }, system: o.system || null, hidden: !!o.hidden, edited: !!(o.fields || o.type) };
  });
  ((production && production.custom) || []).forEach(c => list.push({ ...c, fields: { ...(c.fields || {}) }, source: 'custom' }));
  return list;
}

// The system a graphic actually renders in: its own override, else the production theme.
export function effectiveSystem(graphic, production) {
  return (graphic && graphic.system) || (production && production.system) || DEFAULT_SYSTEM;
}
