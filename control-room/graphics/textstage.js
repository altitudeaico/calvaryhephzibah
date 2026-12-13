// Calvary Broadcast Graphics · text stage
// Renders lyric and scripture slides from a design-system "text treatment".
// Treatments live in each system.json under `text` (systems 1.1.0+). The overlay
// uses this only with ?text=engine; otherwise its original renderer runs.
//
// Treatment shape (proposed manifest block, see lab/treatments.json):
// {
//   id, name,
//   lyric:     { zone, align, box:{x,y,w,h}, type:{family,weight,size,min,lineHeight,tracking,case,color},
//                eyebrow:{show,family,weight,size,color,case,tracking}, plate:{...}, effects:{shadow,stroke}, maxLinesPerSourceLine },
//   scripture: { ...same, ref:{...}, vnum:{color,scale} },
//   motion:    { swapOut, swapIn, enter, exit, style:'fade'|'step' },
//   avoid:     { lowerThird: 'lift' | 'none' }
// }
// Frame (shared by every treatment): safe areas and the lower-third reservation.

export const FRAME = { w: 1920, h: 1080, safe: { x: 96, y: 54 }, lowerThird: { reserve: 210 } };

const css = (el, o) => { for (const k in o) el.style[k] = o[k]; return el; };
const div = (cls, parent) => { const d = document.createElement('div'); if (cls) d.className = cls; if (parent) parent.appendChild(d); return d; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function textCase(s, c) { return c === 'upper' ? String(s).toUpperCase() : String(s); }

// ---- measurement -----------------------------------------------------------
let ruler;
function measure(text, font, tracking) {
  if (!ruler) { ruler = document.createElement('canvas').getContext('2d'); }
  ruler.font = font;
  const m = ruler.measureText(text);
  return m.width + Math.max(0, text.length - 1) * tracking;
}
const fontStr = (t, px) => `${t.weight || 400} ${px}px ${t.family}`;

// Split one source line into two balanced lines at the word boundary nearest the middle.
function balance(line) {
  const words = line.split(/\s+/); if (words.length < 3) return [line];
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const d = Math.abs(a.length - b.length);
    if (!best || d < best.d) best = { d, a, b };
  }
  return [best.a, best.b];
}

// Fit lyric lines: keep the author's line breaks, shrink to fit the box width,
// and only break a source line (balanced) if it would otherwise fall below `min`.
export function fitLyric(lines, t, boxW, boxH, maxPerSource = 2) {
  const src = lines.filter(l => l && l.trim()).map(l => textCase(l.trim(), t.case));
  const tryLayout = (rendered) => {
    let px = t.size;
    const widest = () => Math.max(...rendered.map(r => measure(r, fontStr(t, px), (t.tracking || 0) * px)));
    while (px > t.min && widest() > boxW) px -= 1;
    while (px > t.min && rendered.length * px * (t.lineHeight || 1.2) > boxH) px -= 1;
    return { px, rendered, overflow: widest() > boxW + 1 };
  };
  let out = tryLayout(src);
  // If keeping the author's breaks forces the text well below its design size,
  // try a balanced split of the long lines and keep whichever layout is larger.
  if (out.px < t.size * 0.86 || out.overflow) {
    const target = Math.round(t.size * 0.86);
    const broken = src.flatMap(l => (measure(l, fontStr(t, target), (t.tracking || 0) * target) > boxW && maxPerSource > 1) ? balance(l) : [l]);
    const alt = tryLayout(broken);
    if (alt.px > out.px || out.overflow) out = { ...alt, broke: true };
  }
  return out;
}

// Fit scripture: binary search the largest size whose wrapped height fits the box.
export function fitScripture(el, t, boxH) {
  let lo = t.min, hi = t.size, best = lo;
  for (let i = 0; i < 9; i++) {
    const mid = Math.round((lo + hi) / 2);
    el.style.fontSize = mid + 'px';
    if (el.scrollHeight <= boxH) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  el.style.fontSize = best + 'px';
  return { px: best, overflow: el.scrollHeight > boxH + 2 };
}

// ---- plates ----------------------------------------------------------------
function plateCss(p, assetBase) {
  if (!p || p.kind === 'none') return { display: 'none' };
  const o = { position: 'absolute', pointerEvents: 'none' };
  if (p.kind === 'gradient') {
    Object.assign(o, { left: 0, right: 0, bottom: 0, height: p.height + 'px', background: `linear-gradient(to top, ${p.from} 0%, ${p.mid || p.from} ${p.midStop || 45}%, rgba(0,0,0,0) 100%)` });
  } else if (p.kind === 'band') {
    Object.assign(o, { left: (p.x ?? 0) + 'px', width: (p.w ?? 1920) + 'px', bottom: (p.bottom ?? 0) + 'px', height: p.height + 'px', background: p.color, borderRadius: (p.radius || 0) + 'px' });
    if (p.texture) Object.assign(o, { backgroundImage: `linear-gradient(${p.tint || 'rgba(0,0,0,0)'},${p.tint || 'rgba(0,0,0,0)'}), url(${assetBase}${p.texture})`, backgroundSize: 'cover', backgroundPosition: p.texturePos || 'center' });
    if (p.skew) o.transform = `skewY(${p.skew}deg)`;
    if (p.shadow) o.boxShadow = p.shadow;
  } else if (p.kind === 'vignette') {
    Object.assign(o, { left: 0, right: 0, bottom: 0, height: p.height + 'px', background: `radial-gradient(120% 100% at 50% 100%, ${p.from} 0%, ${p.mid} 45%, rgba(0,0,0,0) 80%)` });
  } else if (p.kind === 'dim') {
    Object.assign(o, { inset: 0, background: p.color, backdropFilter: p.blur ? `blur(${p.blur}px)` : '' });
  }
  return o;
}

// ---- stage -----------------------------------------------------------------
export class TextStage {
  constructor(root, { assetBase = '' } = {}) {
    this.root = css(root, { position: 'absolute', inset: 0, overflow: 'hidden' });
    this.assetBase = assetBase;
    this.plate = div('ts-plate', root);
    this.deco = div('ts-deco', root);
    this.box = css(div('ts-box', root), { position: 'absolute' });
    this.current = null; this.kind = null; this.treatment = null; this.lt = false;
  }
  setLowerThird(on) { this.lt = !!on; if (this.last) this.show(this.last.kind, this.last.payload, this.last.treatment, { instant: true }); }
  clear() {
    const m = this.treatment ? this.treatment.motion : { exit: 250 };
    this.root.style.transition = `opacity ${m.exit}ms`; this.root.style.opacity = 0;
    this.last = null; this.kind = null;
  }
  // Returns fit info for the operator (size used, whether a line was broken, overflow)
  show(kind, payload, tr, { instant = false } = {}) {
    const spec = kind === 'verse' ? tr.scripture : tr.lyric;
    const sameLook = this.treatment === tr && this.kind === kind && this.root.style.opacity === '1';
    this.last = { kind, payload, treatment: tr };
    this.treatment = tr; this.kind = kind;
    const m = tr.motion;
    // Collision: lift the text box (and plate) above a lower third when one is on air.
    const lift = this.lt && tr.avoid && tr.avoid.lowerThird === 'lift' ? FRAME.lowerThird.reserve : 0;
    const b = spec.box;
    const fitH = spec.grow && spec.grow.maxH ? Math.max(b.h, spec.grow.maxH) : b.h;   // a growing plate may take more lines
    this.plate.removeAttribute('style');
    css(this.plate, plateCss(spec.plate, this.assetBase));
    if (spec.plate && spec.plate.kind !== 'dim' && spec.plate.kind !== 'none') this.plate.style.bottom = (parseFloat(this.plate.style.bottom || 0) + lift) + 'px';
    this.deco.innerHTML = (spec.deco || []).map(d => `<img src="${this.assetBase}${d.src}" style="position:absolute;left:${d.x}px;top:${d.y - lift}px;width:${d.w}px;transform:rotate(${d.r || 0}deg);opacity:${d.o ?? 1}">`).join('');
    css(this.box, { left: b.x + 'px', top: (b.y - lift) + 'px', width: b.w + 'px', height: b.h + 'px', display: 'flex', flexDirection: 'column', justifyContent: spec.valign || 'flex-end', alignItems: spec.align === 'left' ? 'flex-start' : 'center', textAlign: spec.align || 'center' });

    const build = () => {
      const t = spec.type, fx = spec.effects || {};
      const shadow = fx.shadow || 'none';
      let html = '', info = {};
      const eb = spec.eyebrow;
      const ebText = kind === 'verse' ? '' : (payload.song_title || '');
      if (eb && eb.show && ebText) {
        html += `<div class="ts-eb" style="font:${eb.weight} ${eb.size}px ${eb.family};letter-spacing:${(eb.tracking || 0)}em;color:${eb.color};text-transform:${eb.case === 'upper' ? 'uppercase' : 'none'};margin-bottom:${eb.gap ?? 14}px;${eb.bg ? `background:${eb.bg};padding:6px 12px;transform:rotate(${eb.rotate || 0}deg);` : ''}${eb.rule ? `border-left:4px solid ${eb.rule};padding-left:14px;` : ''}">${esc(textCase(ebText, eb.case))}</div>`;
      }
      if (kind === 'lyric') {
        const f = fitLyric([payload.line1, payload.line2], t, b.w, fitH - (eb && eb.show ? eb.size + 20 : 0), spec.maxLinesPerSourceLine || 2);
        info = { px: f.px, broke: !!f.broke, overflow: f.overflow };
        html += f.rendered.map(l => `<div class="ts-line" style="font:${t.weight} ${f.px}px/${t.lineHeight} ${t.family};letter-spacing:${t.tracking || 0}em;color:${t.color};text-shadow:${shadow};${fx.stroke ? `-webkit-text-stroke:${fx.stroke};paint-order:stroke fill;` : ''}white-space:nowrap">${esc(l)}</div>`).join('');
        this.box.innerHTML = html;
      } else {
        const vn = spec.vnum || {};
        const verses = (payload.verses && payload.verses.length) ? payload.verses : [{ n: '', text: payload.text || '' }];
        const body = verses.map(v => `${v.n !== '' ? `<sup style="font-size:${vn.scale || 0.5}em;color:${vn.color};font-weight:700;margin-right:.3em;vertical-align:.5em;font-family:${t.family}">${esc(v.n)}</sup>` : ''}${esc(v.text)}`).join(' ');
        const ref = spec.ref; const refText = [payload.reference, payload.version].filter(Boolean).join(' · ');
        const refHtml = `<div class="ts-ref" style="font:${ref.weight} ${ref.size}px ${ref.family};letter-spacing:${ref.tracking || 0}em;color:${ref.color};text-transform:${ref.case === 'upper' ? 'uppercase' : 'none'};${ref.position === 'top' ? `margin-bottom:${ref.gap ?? 16}px` : `margin-top:${ref.gap ?? 16}px`};text-shadow:${shadow}">${esc(refText)}</div>`;
        this.box.innerHTML = (ref.position === 'top' ? refHtml : '') + `<div class="ts-body" style="font-family:${t.family};font-weight:${t.weight};line-height:${t.lineHeight};letter-spacing:${t.tracking || 0}em;color:${t.color};text-shadow:${shadow};${fx.stroke ? `-webkit-text-stroke:${fx.stroke};paint-order:stroke fill;` : ''}${t.style ? `font-style:${t.style};` : ''}max-width:${b.w}px"></div>` + (ref.position !== 'top' ? refHtml : '');
        const bodyEl = this.box.querySelector('.ts-body'); bodyEl.innerHTML = body;
        const refH = this.box.querySelector('.ts-ref').offsetHeight + (ref.gap ?? 16);
        // fit inside the box height minus the reference line
        const holder = bodyEl; holder.style.maxHeight = 'none';
        const f = fitScripture(holder, t, fitH - refH);
        info = { px: f.px, overflow: f.overflow };
      }
      // Grow the box (and its plate and decoration) upwards when the content needs it.
      if (spec.grow) {
        const need = [...this.box.children].reduce((h, c) => h + c.offsetHeight + (parseFloat(getComputedStyle(c).marginTop) || 0) + (parseFloat(getComputedStyle(c).marginBottom) || 0), 0) + (spec.grow.pad || 0);
        const extra = Math.max(0, Math.min(fitH, need) - b.h);
        this.box.style.height = (b.h + extra) + 'px';
        this.box.style.top = (b.y - lift - extra) + 'px';
        if (spec.plate && spec.plate.height) this.plate.style.height = (spec.plate.height + extra) + 'px';
        this.deco.querySelectorAll('img').forEach((im, i) => { const d = spec.deco[i]; if (d) im.style.top = (d.y - lift - extra) + 'px'; });
      }
      return info;
    };

    // Swap: the plate stays put; only the text changes.
    const dur = instant ? 0 : (sameLook ? m.swapIn : m.enter);
    let info;
    if (sameLook && !instant) {
      this.box.style.transition = `opacity ${m.swapOut}ms ${m.style === 'step' ? 'steps(2,end)' : 'ease'}`;
      this.box.style.opacity = 0;
      clearTimeout(this._t);
      this._t = setTimeout(() => {
        info = build();
        this.box.style.transition = `opacity ${m.swapIn}ms ${m.style === 'step' ? 'steps(3,end)' : 'ease'}`;
        this.box.style.opacity = 1;
      }, m.swapOut);
      return { pending: true };
    }
    info = build();
    this.box.style.transition = 'none'; this.box.style.opacity = 1;
    this.root.style.transition = `opacity ${dur}ms ease`;
    this.root.style.opacity = 1;
    return info;
  }
}

// ---- manifest support ------------------------------------------------------
const TEXT_ID = /^[a-z][a-z0-9-]{0,30}$/;
const isNum = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
const isRel = (v) => typeof v === 'string' && /\.(png|webp|jpe?g|svg)$/i.test(v) && !/^[a-z][a-z0-9+.-]*:/i.test(v) && !v.startsWith('//');
export function validateText(m) {
  const errors = []; const need = (c, msg) => { if (!c) errors.push(msg); };
  const T = m && m.text; if (T == null) return { ok: true, errors };
  need(typeof T === 'object', 'text: object');
  const trs = T.treatments || {};
  need(Object.keys(trs).length > 0, 'text.treatments: at least one');
  need(!T.default || !!trs[T.default], 'text.default must name a treatment');
  Object.entries(trs).forEach(([id, t]) => {
    const p = `text.treatments.${id}`;
    need(TEXT_ID.test(id), `${p}: invalid id`);
    need(t.motion && isNum(t.motion.enter, 0, 3000) && isNum(t.motion.swapOut, 0, 1500) && isNum(t.motion.swapIn, 0, 1500) && isNum(t.motion.exit, 0, 3000), `${p}.motion: enter, exit, swapOut, swapIn in ms`);
    ['lyric', 'scripture'].forEach(k => {
      const g = t[k]; if (!g) { errors.push(`${p}.${k} is required`); return; }
      const b = g.box || {};
      need(isNum(b.x, 0, 1920) && isNum(b.y, 0, 1080) && isNum(b.w, 200, 1920) && isNum(b.h, 60, 1080) && b.x + b.w <= 1920 && b.y + b.h <= 1080, `${p}.${k}.box: inside 1920x1080`);
      const ty = g.type || {};
      need(typeof ty.family === 'string' && ty.family.length < 60, `${p}.${k}.type.family`);
      need(isNum(ty.size, 20, 160) && isNum(ty.min, 16, 160) && ty.min <= ty.size, `${p}.${k}.type.size/min: 16-160, min <= size`);
      need(g.plate == null || ['none', 'gradient', 'band', 'vignette', 'dim'].includes(g.plate.kind), `${p}.${k}.plate.kind`);
      need(!g.plate || g.plate.texture == null || isRel(g.plate.texture), `${p}.${k}.plate.texture: relative image path`);
      (g.deco || []).forEach((d, i) => need(isRel(d.src), `${p}.${k}.deco[${i}].src: relative image path`));
      if (k === 'scripture') need(!!g.ref, `${p}.scripture.ref is required`);
    });
  });
  return { ok: errors.length === 0, errors };
}

// Make asset paths absolute against the system's folder.
function absolutise(t, base) {
  const c = JSON.parse(JSON.stringify(t));
  ['lyric', 'scripture'].forEach(k => {
    const g = c[k]; if (!g) return;
    if (g.plate && g.plate.texture) g.plate.texture = new URL(g.plate.texture, base).href;
    (g.deco || []).forEach(d => { d.src = new URL(d.src, base).href; });
  });
  return c;
}

// Resolve the treatment for a production system and an optional treatment id.
// Order: the pinned system's own text block; else the newest version of the same
// theme that has one; else the default system's. A treatment id the theme lacks
// is looked up in the default system (Immersive and Focus live in Calvary Standard).
export function resolveText(lib, systemKey, treatmentId) {
  const sys = lib.get(systemKey);
  const all = lib.list().map(x => lib.systems.get(x.key));
  const withText = (s) => s && s.text && s.text.treatments ? s : null;
  let src = withText(sys) || all.filter(s => s.id === (sys && sys.id) && withText(s)).sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))[0] || withText(lib.get(lib.defaultKey()));
  if (!src) return null;
  let id = treatmentId && src.text.treatments[treatmentId] ? treatmentId : null;
  if (treatmentId && !id) {
    const def = withText(lib.get(lib.defaultKey()));
    if (def && def.text.treatments[treatmentId]) { src = def; id = treatmentId; }
  }
  id = id || src.text.default || Object.keys(src.text.treatments)[0];
  const t = absolutise(src.text.treatments[id], src.base || lib.baseUrl);
  return { key: src.key, id, treatment: t, frame: src.text.frame || {} };
}

// Treatments available for a production system (for operator menus).
export function textOptions(lib, systemKey) {
  const r = resolveText(lib, systemKey);
  if (!r) return [];
  const src = lib.systems.get(r.key); const def = lib.get(lib.defaultKey());
  const out = Object.entries(src.text.treatments).map(([id, t]) => ({ id, name: t.name || id }));
  if (def && def.text && def !== src) Object.entries(def.text.treatments).forEach(([id, t]) => { if (!out.find(o => o.id === id)) out.push({ id, name: t.name || id }); });
  return out;
}

// Load the faces a treatment uses before measuring text (canvas metrics need them).
export async function loadTreatmentFonts(t, doc = document, timeoutMs = 1500) {
  if (!doc.fonts) return;
  const faces = [];
  ['lyric', 'scripture'].forEach(k => {
    const g = t && t[k]; if (!g) return;
    [g.type, g.eyebrow, g.ref].forEach(f => { if (f && f.family) faces.push(`${f.style === 'italic' ? 'italic ' : ''}${f.weight || 400} 40px ${f.family}`); });
  });
  await Promise.race([Promise.all(faces.map(f => doc.fonts.load(f).catch(() => {}))), new Promise(r => setTimeout(r, timeoutMs))]);
}
