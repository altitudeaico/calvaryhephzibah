// ============================================================
// Calvary Broadcast Graphics Engine · V1
// Spec: broadcast-graphics/HANDOVER.md
//
// Permanent renderer + versioned design-system registry.
//
//   CONTENT  = a cue:  { id, type, fields:{eyebrow,title,sub}, position:'left'|'right', system? }
//   THEME    = a design system package: a DECLARATIVE manifest (palette,
//              typography, layout, motion, assets). No package CSS, no code.
//
// The engine owns all markup, layout treatments and motion presets; a
// package only chooses among them and supplies values. Every manifest is
// validated before it is registered, so future AI-generated packages and
// an in-app editor can produce packages without touching this file.
//
// Used by overlay.html, graphics/output.html (program) and
// graphics/operator.js (preview + program monitors). No dependencies.
// ============================================================

import { validateIdents } from './idents.js';
import { validateText } from './textstage.js';

export const ENGINE_VERSION = '1.2.0';
export const MANIFEST_SCHEMA = 'calvary.design-system/1';
export const DEFAULT_SYSTEM = 'calvary-standard@1.0.0';
export const FRAME = { w: 1920, h: 1080 };
export const SAFE = { x: 96, y: 54 };          // 5% action-safe at 1080p

// ---- Cue types (V1) --------------------------------------------------------
export const TYPES = {
  speaker:      { label: 'Speaker',      badge: '',             ph: { title: 'Full name', sub: 'Role (optional)' } },
  song:         { label: 'Song',         badge: 'Now singing',  ph: { title: 'Song title', sub: 'Credit (optional)' } },
  performance:  { label: 'Performance',  badge: 'Performance',  ph: { title: 'Performer or item', sub: 'Detail (optional)' } },
  reading:      { label: 'Reading',      badge: 'Reading',      ph: { title: 'Luke 2:1-20', sub: 'Reader (optional)' } },
  announcement: { label: 'Announcement', badge: 'Announcement', ph: { title: 'Headline', sub: 'Detail (optional)' } },
};
export const FIELDS = ['eyebrow', 'title', 'sub'];
const LEGACY_TYPE = { name: 'speaker', sermon: 'speaker', scripture: 'reading', title: 'announcement', info: 'announcement', fullscreen: 'announcement' };
export const normType = (t) => (TYPES[t] ? t : (LEGACY_TYPE[t] || 'speaker'));

// ---- Manifest validation ---------------------------------------------------
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SEMVER = /^\d+\.\d+\.\d+$/;
const ID = /^[a-z0-9][a-z0-9-]{1,40}$/;
const FONT_HOSTS = ['fonts.googleapis.com'];
const ASSET_EXT = /\.(png|webp|jpe?g|svg|mp4|webm|wav|mp3|m4a)(\?.*)?$/i;
const FAMILY = /^[A-Za-z0-9 '\-]{1,60}$/;
const PALETTE_KEYS = ['plate', 'title', 'sub', 'subPlate', 'accent', 'accent2', 'badge', 'badgeText', 'shadow'];
const TREATMENTS = ['bar', 'slab'];
const MOTION = ['clean', 'staccato'];
const DECO_ANCHORS = ['top-start', 'top-end', 'bottom-end'];

export function validateManifest(m) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  if (!m || typeof m !== 'object') return { ok: false, errors: ['manifest is not an object'] };
  need(m.schema === MANIFEST_SCHEMA, `schema must be "${MANIFEST_SCHEMA}"`);
  need(ID.test(m.id || ''), 'id: lowercase letters, digits and hyphens');
  need(SEMVER.test(m.version || ''), 'version: semver x.y.z');
  need(typeof m.name === 'string' && m.name.trim().length > 0 && m.name.length <= 80, 'name: 1-80 characters');
  need(!m.kind || ['standard', 'event'].includes(m.kind), 'kind: standard | event');
  need(!m.status || ['provisional', 'approved', 'archived'].includes(m.status), 'status: provisional | approved | archived');
  const p = m.palette || {};
  need(m.palette && typeof m.palette === 'object', 'palette is required');
  ['plate', 'title', 'accent'].forEach(k => need(HEX.test(p[k] || ''), `palette.${k}: hex colour required`));
  Object.entries(p).forEach(([k, v]) => {
    need(PALETTE_KEYS.includes(k), `palette.${k}: unknown key`);
    need(HEX.test(v || ''), `palette.${k}: must be a hex colour`);
  });
  const t = m.typography || {};
  ['title', 'sub', 'badge'].forEach(k => {
    const f = t[k]; if (!f) { errors.push(`typography.${k} is required`); return; }
    need(FAMILY.test(f.family || ''), `typography.${k}.family: plain font family name`);
    need(f.weight == null || num(f.weight, 100, 950), `typography.${k}.weight: 100-950`);
    need(num(f.size, 12, 140), `typography.${k}.size: 12-140 px`);
    need(f.case == null || ['upper', 'none'].includes(f.case), `typography.${k}.case: upper | none`);
    need(f.tracking == null || num(f.tracking, -0.1, 0.6), `typography.${k}.tracking: -0.1 to 0.6 em`);
    need(f.italic == null || typeof f.italic === 'boolean', `typography.${k}.italic: boolean`);
  });
  (m.fonts || []).forEach((u, i) => {
    let ok = false; try { const x = new URL(u); ok = x.protocol === 'https:' && FONT_HOSTS.includes(x.host); } catch (_) {}
    need(ok, `fonts[${i}]: only https://${FONT_HOSTS.join(', ')}`);
  });
  const a = m.assets || {};
  Object.entries(a).forEach(([k, v]) => {
    need(/^[a-zA-Z][a-zA-Z0-9-]{0,30}$/.test(k), `assets.${k}: invalid key`);
    need(typeof v === 'string' && ASSET_EXT.test(v) && !/^[a-z][a-z0-9+.-]*:/i.test(v) && !v.startsWith('//'),
      `assets.${k}: relative path to an image, video or audio file in this site`);
  });
  const L = m.layout || {};
  need(TREATMENTS.includes(L.treatment), `layout.treatment: ${TREATMENTS.join(' | ')}`);
  need(L.defaultPosition == null || ['left', 'right'].includes(L.defaultPosition), 'layout.defaultPosition: left | right');
  need(L.logo == null || typeof L.logo === 'boolean', 'layout.logo: boolean');
  need(!L.logo || !!a.logo, 'layout.logo needs assets.logo');
  need(L.texture == null || !!a[L.texture], 'layout.texture must name an asset');
  need(L.skew == null || num(L.skew, -12, 12), 'layout.skew: -12 to 12 deg');
  need(L.radius == null || num(L.radius, 0, 40), 'layout.radius: 0-40 px');
  need(L.plateOpacity == null || num(L.plateOpacity, 0.3, 1), 'layout.plateOpacity: 0.3-1');
  need(L.maxWidth == null || num(L.maxWidth, 600, 1600), 'layout.maxWidth: 600-1600 px');
  need(L.bottom == null || num(L.bottom, SAFE.y, 400), `layout.bottom: ${SAFE.y}-400 px`);
  (L.deco || []).forEach((d, i) => {
    need(!!a[d.asset], `layout.deco[${i}].asset must name an asset`);
    need(DECO_ANCHORS.includes(d.anchor), `layout.deco[${i}].anchor: ${DECO_ANCHORS.join(' | ')}`);
    need(num(d.size, 16, 260), `layout.deco[${i}].size: 16-260 px`);
    need(d.rotate == null || num(d.rotate, -45, 45), `layout.deco[${i}].rotate: -45 to 45`);
  });
  const mo = m.motion || {};
  need(MOTION.includes(mo.style), `motion.style: ${MOTION.join(' | ')}`);
  need(num(mo.inMs, 100, 2000), 'motion.inMs: 100-2000');
  need(num(mo.outMs, 80, 1500), 'motion.outMs: 80-1500');
  need(mo.stagger == null || (Array.isArray(mo.stagger) && mo.stagger.length <= 12 && mo.stagger.every(x => num(x, 0, 1200))), 'motion.stagger: up to 12 delays 0-1200 ms');
  validateIdents(m).errors.forEach(e => errors.push(e));
  validateText(m).errors.forEach(e => errors.push(e));
  return { ok: errors.length === 0, errors };
}

// ---- Engine CSS (treatments + motion presets; all values come from vars) ---
const BASE_CSS = `
.bg-layer{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
.bge{position:absolute;bottom:var(--bottom,80px);max-width:var(--max-w,1200px);color:var(--c-title);pointer-events:none;box-sizing:border-box;display:flex;align-items:stretch}
.bge *{box-sizing:border-box}
.bge[data-pos="left"]{left:${SAFE.x}px;flex-direction:row}
.bge[data-pos="right"]{right:${SAFE.x}px;flex-direction:row-reverse;text-align:right}
.bge-part{position:relative}
.bge-plate{position:absolute;inset:0;z-index:0;background:var(--c-plate);opacity:var(--plate-op,1);border-radius:var(--radius,0)}
.bge-plate.tex{background:var(--c-plate) var(--tex) center/cover no-repeat}
.bge-accent{flex:none;width:8px;background:var(--c-accent);z-index:1}
.bge-logo{flex:none;align-self:center;width:84px;height:84px;object-fit:contain;margin:0 0 0 26px;z-index:1}
.bge[data-pos="right"] .bge-logo{margin:0 26px 0 0}
.bge-text{position:relative;z-index:1;padding:22px 40px 22px 28px;min-width:0;display:flex;flex-direction:column;justify-content:center}
.bge[data-pos="right"] .bge-text{padding:22px 28px 22px 40px;align-items:flex-end}
.bge-badge{align-self:flex-start;font:var(--f-badge);letter-spacing:var(--t-badge);text-transform:var(--u-badge);color:var(--c-badge);margin-bottom:8px;white-space:nowrap}
.bge[data-pos="right"] .bge-badge{align-self:flex-end}
.bge-title{font:var(--f-title);letter-spacing:var(--t-title);text-transform:var(--u-title);font-size:calc(var(--s-title) * var(--fit,1));line-height:1.08;white-space:nowrap;overflow:hidden;max-width:calc(var(--max-w,1200px) - 180px);padding:0 .06em;text-shadow:var(--title-shadow,none)}
.bge-sub{font:var(--f-sub);letter-spacing:var(--t-sub);text-transform:var(--u-sub);color:var(--c-sub);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(var(--max-w,1200px) - 180px)}
.bge-badge:empty,.bge-sub:empty{display:none!important}
.bge-deco{position:absolute;z-index:2;display:block;pointer-events:none}
/* treatment: slab (skewed textured plate, tagged badge and subtitle, hard shadow) */
.bge[data-tr="slab"] .bge-plate{transform:skewX(var(--skew,0deg));box-shadow:10px 10px 0 var(--c-accent2,transparent)}
.bge[data-tr="slab"] .bge-accent{position:absolute;bottom:0;width:120px;height:12px;z-index:2}
.bge[data-tr="slab"][data-pos="left"] .bge-accent{right:-4px}
.bge[data-tr="slab"][data-pos="right"] .bge-accent{left:-4px}
.bge[data-tr="slab"] .bge-badge{background:var(--c-badge);color:var(--c-badgeText);padding:7px 14px 6px;transform:skewX(var(--skew,0deg));box-shadow:4px 4px 0 var(--c-shadow,transparent)}
.bge[data-tr="slab"] .bge-sub{align-self:flex-start;background:var(--c-subPlate,transparent);padding:6px 12px 5px;margin-top:10px}
.bge[data-tr="slab"][data-pos="right"] .bge-sub{align-self:flex-end}
.bge[data-tr="slab"] .bge-text{padding:24px 48px 24px 40px}
.bge[data-tr="slab"][data-pos="right"] .bge-text{padding:24px 40px 24px 48px}
/* motion: clean — whole graphic fades and slides once, smoothly */
.bge[data-motion="clean"]{opacity:0;transition:opacity var(--in-ms) ease,transform var(--in-ms) cubic-bezier(.2,.8,.2,1)}
.bge[data-motion="clean"][data-pos="left"]{transform:translateX(-28px)}
.bge[data-motion="clean"][data-pos="right"]{transform:translateX(28px)}
.bge[data-motion="clean"].in{opacity:1;transform:none}
.bge[data-motion="clean"].out{opacity:0;transition-duration:var(--out-ms)}
/* motion: staccato — the container never moves; each element steps in on its
   own irregular hold-frame schedule (steps(1) between uneven keyframes) */
.bge[data-motion="staccato"] .bge-part{opacity:0}
.bge[data-motion="staccato"].in .bge-part{animation-name:var(--kf);animation-duration:var(--in-ms);animation-timing-function:steps(1,end);animation-delay:var(--delay,0ms);animation-fill-mode:both}
.bge[data-motion="staccato"].out .bge-part{animation-name:bge-st-out;animation-duration:var(--out-ms);animation-timing-function:steps(1,end);animation-delay:var(--odelay,0ms);animation-fill-mode:both}
.bge.static,.bge.static .bge-part{animation:none!important;transition:none!important;opacity:1!important}
.bge.static[data-motion="clean"]{transform:none}
@keyframes bge-st-a{0%{opacity:0;translate:calc(var(--dir)*-34px) 0}22%{opacity:1;translate:calc(var(--dir)*-19px) 3px}57%{opacity:1;translate:calc(var(--dir)*-6px) -1px}100%{opacity:1;translate:0 0}}
@keyframes bge-st-b{0%{opacity:0;translate:0 14px}38%{opacity:1;translate:calc(var(--dir)*-9px) 6px}71%{opacity:1;translate:calc(var(--dir)*3px) 1px}100%{opacity:1;translate:0 0}}
@keyframes bge-st-c{0%{opacity:0;translate:calc(var(--dir)*-14px) -8px;rotate:-2deg}29%{opacity:1;translate:calc(var(--dir)*-4px) -3px;rotate:1deg}64%{opacity:1;translate:calc(var(--dir)*2px) 0;rotate:0deg}100%{opacity:1;translate:0 0;rotate:0deg}}
@keyframes bge-st-out{0%{opacity:1;translate:0 0}41%{opacity:1;translate:calc(var(--dir)*-10px) 2px}100%{opacity:0;translate:calc(var(--dir)*-24px) 4px}}
`;

// ---- utils -------------------------------------------------------------------
const clean = (s) => (s == null ? '' : String(s)).trim();
export function slug(s) { return clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x'; }
function cmpVer(a, b) { const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; } return 0; }
function injectOnce(doc, key, make) { if (doc.querySelector(`[data-bge="${key}"]`)) return; const el = make(); el.setAttribute('data-bge', key); doc.head.appendChild(el); }
const fontShorthand = (f) => `${f.italic ? 'italic ' : ''}${f.weight || 400} ${f.size}px '${f.family}', sans-serif`;

// ---- Registry ----------------------------------------------------------------
export class Library {
  constructor({ baseUrl, doc = document } = {}) {
    this.baseUrl = new URL(baseUrl || './', doc.baseURI).href;
    this.doc = doc;
    this.systems = new Map();       // 'id@version' -> system (frozen)
    this.rejected = [];             // [{ ref, errors }]
    this.manifest = null;           // systems/index.json
    injectOnce(doc, 'base', () => { const s = doc.createElement('style'); s.textContent = BASE_CSS; return s; });
  }

  async loadBuiltIn() {
    const idxUrl = new URL('systems/index.json', this.baseUrl).href;
    const res = await fetch(idxUrl + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-cache' });
    if (!res.ok) throw new Error('design system index ' + res.status);
    const idx = await res.json();
    this.manifest = idx;
    await Promise.all((idx.systems || []).map(async (entry) => {
      const mUrl = new URL(entry.path + 'system.json', idxUrl).href;
      try {
        const r = await fetch(mUrl + '?v=' + entry.version, { cache: 'no-cache' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const m = await r.json();
        if (m.id !== entry.id || m.version !== entry.version) throw new Error('index entry does not match manifest id/version');
        this.register(m, { baseUrl: mUrl });
      } catch (e) { this.rejected.push({ ref: entry.id + '@' + entry.version, errors: [String(e.message || e)] }); }
    }));
    return this;
  }

  // Packages stored in Supabase (future in-app editor / AI-generated). Optional table.
  async loadFromDb(client) {
    if (!client) return;
    try {
      const { data, error } = await client.from('control_room_design_systems').select('id, version, manifest, status').eq('status', 'published');
      if (error || !Array.isArray(data)) return;
      data.forEach(row => this.register({ ...row.manifest, id: row.id, version: row.version }, { baseUrl: this.baseUrl }));
    } catch (_) {}
  }

  register(manifest, { baseUrl = this.baseUrl } = {}) {
    const v = validateManifest(manifest);
    const ref = (manifest && manifest.id) + '@' + (manifest && manifest.version);
    if (!v.ok) { this.rejected.push({ ref, errors: v.errors }); console.warn('[graphics] rejected design system', ref, v.errors); return null; }
    const key = manifest.id + '@' + manifest.version;
    if (this.systems.has(key)) return this.systems.get(key);
    const assets = {};
    Object.entries(manifest.assets || {}).forEach(([k, p]) => { assets[k] = new URL(p, baseUrl).href; });
    (manifest.fonts || []).forEach((href, i) => injectOnce(this.doc, key + ':font:' + i, () => {
      const l = this.doc.createElement('link'); l.rel = 'stylesheet'; l.href = href; return l;
    }));
    const sys = Object.freeze({ ...manifest, key, assets, base: baseUrl });
    this.systems.set(key, sys);
    return sys;
  }

  list() {
    return Array.from(this.systems.values())
      .map(s => ({ key: s.key, id: s.id, version: s.version, name: s.name, kind: s.kind || 'standard', status: s.status || 'approved' }))
      .sort((a, b) => a.name.localeCompare(b.name) || cmpVer(b.version, a.version));
  }

  defaultKey() { return (this.manifest && this.manifest.default) || DEFAULT_SYSTEM; }

  // Pinned resolution: exact id@version only. A missing pin falls back to the
  // default system (never silently to another version of the same theme) and
  // is reported, so the operator can see it.
  resolve(ref) {
    const want = clean(ref) || this.defaultKey();
    if (this.systems.has(want)) return { sys: this.systems.get(want), pinned: true, wanted: want };
    const fb = this.systems.get(this.defaultKey()) || this.systems.values().next().value || null;
    return { sys: fb, pinned: false, wanted: want };
  }
  get(ref) { return this.resolve(ref).sys; }

  async ready(sys, timeoutMs = 1200) {
    if (!sys || !this.doc.fonts) return;
    const ty = sys.typography;
    const faces = ['title', 'sub', 'badge'].map(k => this.doc.fonts.load(fontShorthand(ty[k])).catch(() => {}));
    await Promise.race([Promise.all(faces), new Promise(r => setTimeout(r, timeoutMs))]);
  }
}

// ---- Rendering -----------------------------------------------------------------
function applyVars(el, sys) {
  const s = el.style, p = sys.palette, ty = sys.typography, L = sys.layout, mo = sys.motion;
  const set = (k, v) => { if (v != null) s.setProperty(k, String(v)); };
  const fallback = { sub: p.title, badge: p.accent, badgeText: p.plate };
  PALETTE_KEYS.forEach(k => set('--c-' + k, p[k] || fallback[k] || null));
  ['title', 'sub', 'badge'].forEach(k => {
    const f = ty[k];
    set('--f-' + k, fontShorthand(f));
    set('--t-' + k, (f.tracking || 0) + 'em');
    set('--u-' + k, f.case === 'upper' ? 'uppercase' : 'none');
  });
  set('--s-title', ty.title.size + 'px');
  set('--title-shadow', L.treatment === 'slab' && p.shadow ? `4px 4px 0 ${p.shadow}` : 'none');
  set('--skew', (L.skew || 0) + 'deg');
  set('--radius', (L.radius || 0) + 'px');
  set('--plate-op', L.plateOpacity == null ? 1 : L.plateOpacity);
  set('--max-w', (L.maxWidth || 1200) + 'px');
  set('--bottom', (L.bottom || 80) + 'px');
  set('--in-ms', mo.inMs + 'ms');
  set('--out-ms', mo.outMs + 'ms');
}

export function buildElement(doc, cue, sys) {
  const type = normType(cue.type);
  const f = cue.fields || {};
  const pos = cue.position === 'right' || cue.position === 'left' ? cue.position : (sys.layout.defaultPosition || 'left');
  const el = doc.createElement('div');
  el.className = 'bge';
  Object.assign(el.dataset, { type, pos, ds: sys.id, dsv: sys.version, tr: sys.layout.treatment, motion: sys.motion.style, gid: cue.id || '' });
  applyVars(el, sys);
  el.style.setProperty('--dir', pos === 'right' ? '-1' : '1');

  const parts = [];
  const part = (tag, cls) => { const n = doc.createElement(tag); n.className = 'bge-part ' + cls; parts.push(n); return n; };

  const plate = part('div', 'bge-plate');
  if (sys.layout.texture && sys.assets[sys.layout.texture]) { plate.classList.add('tex'); plate.style.setProperty('--tex', `url("${sys.assets[sys.layout.texture]}")`); }
  el.appendChild(plate);
  el.appendChild(part('div', 'bge-accent'));
  if (sys.layout.logo && sys.assets.logo) { const lg = part('img', 'bge-logo'); lg.src = sys.assets.logo; lg.alt = ''; el.appendChild(lg); }
  const text = doc.createElement('div'); text.className = 'bge-text';
  // eyebrow: explicit text wins; '-' hides it; otherwise the type's default badge
  const eb = clean(f.eyebrow);
  const badge = part('div', 'bge-badge'); badge.textContent = eb === '-' ? '' : (eb || TYPES[type].badge); text.appendChild(badge);
  const title = part('div', 'bge-title'); title.textContent = clean(f.title); text.appendChild(title);
  const sub = part('div', 'bge-sub'); sub.textContent = clean(f.sub); text.appendChild(sub);
  el.appendChild(text);
  (sys.layout.deco || []).forEach(d => {
    const src = sys.assets[d.asset]; if (!src) return;
    const img = part('img', 'bge-deco'); img.src = src; img.alt = '';
    const flip = pos === 'right';
    const atStart = d.anchor === 'top-start';
    const side = atStart !== flip ? 'left' : 'right';
    img.style.width = d.size + 'px';
    img.style[side] = (-d.size * 0.3) + 'px';
    if (d.anchor.startsWith('top')) img.style.top = (-d.size * 0.58) + 'px'; else img.style.bottom = (-d.size * 0.4) + 'px';
    img.style.rotate = ((d.rotate || 0) * (flip ? -1 : 1)) + 'deg';
    el.appendChild(img);
  });

  // per-element staccato schedule: irregular delays + three keyframe shapes
  const st = sys.motion.stagger && sys.motion.stagger.length ? sys.motion.stagger : [0, 70, 20, 150, 95, 210, 40, 180];
  const kfs = ['bge-st-a', 'bge-st-c', 'bge-st-b', 'bge-st-a', 'bge-st-b', 'bge-st-c', 'bge-st-c', 'bge-st-a'];
  parts.forEach((n, i) => {
    n.style.setProperty('--delay', st[i % st.length] + 'ms');
    n.style.setProperty('--odelay', Math.round(st[(parts.length - 1 - i) % st.length] * 0.4) + 'ms');
    n.style.setProperty('--kf', kfs[i % kfs.length]);
  });
  return el;
}

export function fitTitle(el) {
  const t = el.querySelector('.bge-title'); if (!t) return;
  el.style.setProperty('--fit', '1');
  let fit = 1;
  while (fit > 0.5 && t.scrollWidth > t.clientWidth + 1) { fit = Math.round((fit - 0.04) * 100) / 100; el.style.setProperty('--fit', String(fit)); }
}

const exitMs = (el) => (parseFloat(el.style.getPropertyValue('--out-ms')) || 400) + 450;

// One on-air slot (V1: one graphic at a time).
export class Layer {
  constructor(container, library) { this.container = container; this.lib = library; this.doc = container.ownerDocument; this.current = null; this.seq = 0; }

  async show(cue, { animate = true } = {}) {
    if (!cue) return this.clear({ animate });
    const { sys } = this.lib.resolve(cue.system);
    if (!sys) { console.warn('[graphics] no design system available'); return; }
    const my = ++this.seq;
    await this.lib.ready(sys);
    if (my !== this.seq) return;
    const sig = [cue.id, normType(cue.type), cue.position || '', sys.key].join('|');
    const next = buildElement(this.doc, cue, sys);
    if (this.current && this.current.sig === sig && this.current.el.isConnected) {
      // same cue, edited text: update in place, no re-animation
      next.classList.add('in', 'static');
      this.container.replaceChild(next, this.current.el);
      fitTitle(next);
      this.current = { el: next, sig };
      return;
    }
    this._retire(animate);
    this.container.appendChild(next);
    fitTitle(next);
    this.current = { el: next, sig };
    if (!animate) { next.classList.add('in', 'static'); return; }
    void next.offsetWidth;
    requestAnimationFrame(() => next.classList.add('in'));
  }

  clear({ animate = true } = {}) { this.seq++; this._retire(animate); this.current = null; }

  _retire(animate) {
    if (!this.current) return;
    const old = this.current.el;
    this.current = null;
    if (!animate) { old.remove(); return; }
    old.classList.remove('in', 'static'); old.classList.add('out');
    setTimeout(() => old.remove(), exitMs(old));
  }
}

// ---- Live state ----------------------------------------------------------------
// control_room_live.graphics = { show, take_id, taken_at, by, production, graphic:{ id, type, fields, position, system } }
export function liveGraphic(state) {
  if (!state || typeof state !== 'object' || !state.show || !state.graphic) return null;
  return state.graphic;
}

// ---- Preload cues from the approved running order ------------------------------
const REF_RE = /\b([1-3]\s?)?[A-Z][a-z]+(\s(of\s)?[A-Z][a-z]+)?\.?\s\d{1,3}(:\s?\d{1,3}(\s?[\-–]\s?\d{1,3})?(\s?,\s?\d{1,3}(\s?[\-–]\s?\d{1,3})?)*)?/;
const bookChapter = (ref) => { const m = clean(ref).match(/^(([1-3]\s?)?[A-Za-z]+(\s(of\s)?[A-Za-z]+)?)\.?\s(\d{1,3})/); return m ? (m[1] + ' ' + m[5]).toLowerCase() : ''; };
const READING_ROLE = /read|lesson|scripture|bible/i;
const PERFORMANCE_ROLE = /perform|choir|special (item|number)|presentation|drama|poem|recital|solo|dance|nativity|sunday school|children'?s? (item|ministry)|youth (item|presentation)/i;
const ANNOUNCE_ROLE = /announce|notice/i;
const SONG_ROLE = /^(carol|hymn|song)\b/i;

export function deriveCues({ oos = [], planItems = [] } = {}) {
  const out = [], seen = new Set();
  const add = (c) => {
    if (!clean(c.fields.title)) return;
    c.id = c.type + ':' + slug(c.fields.title) + (c.fields.sub ? ':' + slug(c.fields.sub) : '');
    if (seen.has(c.id)) return; seen.add(c.id); out.push(c);
  };
  oos.forEach(row => {
    const role = clean(row.role), name = clean(row.name), notes = clean(row.notes);
    if (!role || /^item \d+$/i.test(role)) return;
    const named = !!name && !/worship team/i.test(name);
    const o = { source: 'oos', origin: row.position };
    if (/^sermon$/i.test(role)) {
      if (named) add({ ...o, type: 'speaker', fields: { eyebrow: '', title: name, sub: notes || 'Sermon' } });
      if (notes) add({ ...o, type: 'announcement', fields: { eyebrow: 'Sermon', title: notes, sub: named ? name : '' } });
      return;
    }
    if (SONG_ROLE.test(role)) {
      const title = notes || role.replace(SONG_ROLE, '').replace(/^[\s:·\-–]+/, '');
      if (title) add({ ...o, type: 'song', fields: { eyebrow: '', title, sub: '' } });
      return;
    }
    const ref = notes.match(REF_RE);
    if (READING_ROLE.test(role) && ref) {
      const eyebrow = /^(bible )?reading$/i.test(role) ? '' : role;   // e.g. "1st Lesson"
      add({ ...o, type: 'reading', fields: { eyebrow, title: ref[0].replace(/\s+/g, ' ').replace(/:\s/, ':').replace(/\s?([\-–])\s?/g, '-'), sub: named ? name : '' } });
      if (named && !/^bible reading$/i.test(role) && /welcome/i.test(role)) add({ ...o, type: 'speaker', fields: { eyebrow: '', title: name, sub: role } });
      return;
    }
    if (PERFORMANCE_ROLE.test(role)) {
      add({ ...o, type: 'performance', fields: { eyebrow: '', title: named ? name : (notes || role), sub: named ? (notes || role) : (notes ? role : '') } });
      return;
    }
    if (ANNOUNCE_ROLE.test(role)) {
      if (notes) add({ ...o, type: 'announcement', fields: { eyebrow: '', title: notes, sub: '' } });
      if (named) add({ ...o, type: 'speaker', fields: { eyebrow: '', title: name, sub: role } });
      return;
    }
    if (named) add({ ...o, type: 'speaker', fields: { eyebrow: '', title: name, sub: role } });
  });
  // set-list scripture slides already covered by a running-order reading (same book + chapter) aren't repeated
  const covered = new Set(out.filter(c => c.type === 'reading').map(c => bookChapter(c.fields.title)));
  planItems.forEach(item => {
    const title = clean(item.title); if (!title) return;
    if (item.kind === 'scripture') { if (!covered.has(bookChapter(title))) add({ type: 'reading', fields: { eyebrow: '', title, sub: '' }, source: 'setlist' }); }
    else if (item.kind === 'song' || !item.kind) add({ type: 'song', fields: { eyebrow: '', title, sub: '' }, source: 'setlist' });
  });
  return out;
}

// production = { system, overrides:{[id]:{type,fields,position,system,hidden}}, custom:[cue] }
export function applyProduction(derived, production) {
  const ov = (production && production.overrides) || {};
  const list = derived.map(c => {
    const o = ov[c.id];
    if (!o) return { ...c, fields: { ...c.fields } };
    return { ...c, type: normType(o.type || c.type), fields: { ...c.fields, ...(o.fields || {}) }, position: o.position || null, system: o.system || null, hidden: !!o.hidden, edited: true };
  });
  ((production && production.custom) || []).forEach(c => list.push({ ...c, type: normType(c.type), fields: { ...(c.fields || {}) }, source: 'custom' }));
  return list;
}

export function effectiveSystem(cue, production, lib) {
  return (cue && cue.system) || (production && production.system) || (lib ? lib.defaultKey() : DEFAULT_SYSTEM);
}
