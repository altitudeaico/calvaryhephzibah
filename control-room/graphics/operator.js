// ============================================================
// Broadcast Graphics — operator sheet for the Control Room console.
//
// Mounted by control-room/index.html through a small bridge (see
// mountGraphics). Injects its own sheet ("sheet-graphics") so it slots into
// the console's existing openSheet()/closeSheet() system and keeps the
// transport bar on top.
//
// Data:
//   control_room_live.graphics     — what is on air (Take / Clear write here)
//   control_room_productions       — per-service theme + overrides + custom graphics
//                                    (falls back to this device's storage if the
//                                     table is not there yet)
//   graphics/systems/index.json    — design system library + production presets
// ============================================================
import * as E from './engine.js';
import { IdentPlayer, identsOf, findIdent, deriveSectionCues } from './idents.js';
import { TextStage, resolveText, textOptions, fitLyric, loadTreatmentFonts } from './textstage.js';

const BASE = new URL('./', import.meta.url).href;
const LS_KEY = (date) => 'cr-gfx-production-' + date;

const CSS = `
#sheet-graphics{--sheet-accent:#A855F7}
.gx-wrap{max-width:980px;margin:0 auto;padding:14px 16px 28px}
.gx-sticky{position:static;background:var(--bg);padding:6px 0 10px;border-bottom:1px solid var(--border)}
.gx-prod{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.gx-prod-label{font-size:12px;color:var(--text-muted);font-weight:600}
.gx-select{flex:1;min-width:180px;padding:9px 10px;background:var(--surface);color:var(--text);border:1px solid var(--border-strong);border-radius:10px;font:inherit;font-size:14px}
.gx-store{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:100px;background:var(--surface-2);color:var(--text-muted)}
.gx-store.warn{background:color-mix(in srgb,var(--amber) 22%,var(--surface));color:var(--amber)}
.gx-mons{display:grid;grid-template-columns:2fr 1fr;gap:8px}
.gx-mon{position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid var(--border-strong);
  background:#1a1a1f;background-image:linear-gradient(45deg,#222 25%,transparent 25%),linear-gradient(-45deg,#222 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#222 75%),linear-gradient(-45deg,transparent 75%,#222 75%);
  background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}
.gx-mon.program{border-color:color-mix(in srgb,var(--red) 70%,transparent)}
.gx-mon.program.onair{box-shadow:0 0 0 2px var(--red)}
.gx-frame{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:top left}
.gx-mon-tag{position:absolute;left:6px;top:6px;z-index:30;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:3px 7px;border-radius:5px;background:rgba(0,0,0,.65);color:#fff}
.gx-mon.program .gx-mon-tag{background:var(--red)}
.gx-onair{font-size:12px;color:var(--text-muted);margin:8px 2px 0;min-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-onair b{color:#fff}
.gx-actions{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-top:8px}
.gx-take,.gx-clear{padding:14px 10px;border:none;border-radius:12px;font:inherit;font-size:16px;font-weight:800;letter-spacing:.02em;cursor:pointer;transition:transform .1s}
.gx-take{background:var(--red);color:#fff;box-shadow:0 6px 18px var(--red-glow)}
.gx-take.update{background:#A855F7}
.gx-take:disabled{opacity:.4}
.gx-clear{background:var(--surface-2);color:var(--text);border:1px solid var(--border-strong)}
.gx-clear.armed{background:#fff;color:#000}
.gx-take:active,.gx-clear:active{transform:scale(.97)}
.gx-err{display:none;margin-top:8px;padding:9px 12px;border-radius:10px;font-size:13px;background:color-mix(in srgb,var(--amber) 18%,var(--surface));color:var(--amber);border:1px solid color-mix(in srgb,var(--amber) 40%,transparent)}
.gx-err.show{display:block}
.gx-ed{margin-top:14px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
.gx-ed>summary{list-style:none;cursor:pointer;padding:12px 14px;font-weight:700;font-size:14px;display:flex;justify-content:space-between;align-items:center}
.gx-ed>summary::-webkit-details-marker{display:none}
.gx-ed>summary .gx-ed-sel{font-weight:500;color:var(--text-muted);font-size:13px;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gx-ed-body{padding:0 14px 14px}
.gx-types{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.gx-type{padding:7px 11px;border-radius:100px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text-muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.gx-type.on{background:color-mix(in srgb,#A855F7 26%,var(--surface));border-color:#A855F7;color:#fff}
.gx-field{display:block;margin-bottom:8px}
.gx-field span{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim);margin-bottom:4px}
.gx-input{width:100%;padding:10px 12px;background:var(--bg);border:1px solid var(--border-strong);border-radius:10px;color:var(--text);font:inherit;font-size:15px}
textarea.gx-input{min-height:84px;resize:vertical}
.gx-ed-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.gx-btn{padding:8px 12px;border-radius:100px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.gx-btn.danger{color:#ff8a8a}
.gx-new{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 4px}
.gx-new .gx-btn{background:color-mix(in srgb,#A855F7 16%,var(--surface));border-color:color-mix(in srgb,#A855F7 50%,transparent)}
.gx-group{margin-top:16px}
.gx-group-h{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--text-dim);margin:0 2px 6px}
.gx-row{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--border);margin-bottom:6px;cursor:pointer}
.gx-row.sel{border-color:#A855F7;background:color-mix(in srgb,#A855F7 10%,var(--surface))}
.gx-row.live{border-color:var(--red);box-shadow:inset 3px 0 0 var(--red)}
.gx-row.hidden{opacity:.45}
.gx-tag{flex:none;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 6px;border-radius:5px;background:var(--surface-2);color:var(--text-muted);min-width:64px;text-align:center}
.gx-row-txt{flex:1;min-width:0}
.gx-row-t{font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-row-s{font-size:12px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-row-sys{font-size:10px;color:#C9A2FF}
.gx-row-go{flex:none;padding:8px 12px;border:none;border-radius:100px;background:var(--red);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.gx-row.live .gx-row-go{background:#fff;color:#000}
.gx-idents{margin:14px 0 4px;padding:12px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
.gx-id-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;font-size:13px;color:var(--text-muted)}
.gx-id-top input[type=range]{width:110px}
.gx-id-status{margin-left:auto;font-weight:800;color:#fff}
.gx-id-prog{height:4px;border-radius:4px;background:var(--surface-2);overflow:hidden;margin-bottom:10px}
.gx-id-prog>div{height:100%;width:0;background:#A855F7}
.gx-id-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 10px;border-radius:12px;background:var(--bg);border:1px solid var(--border);margin-bottom:6px}
.gx-id-row.live{border-color:var(--red);box-shadow:inset 3px 0 0 var(--red)}
.gx-id-row .gx-row-txt{min-width:140px}
.gx-id-row input{flex:1 1 140px;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);font:inherit;font-size:13px}
.gx-id-btns{display:flex;gap:6px;margin-left:auto}
.gx-id-btns button{padding:8px 12px;border-radius:100px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.gx-id-btns button.play{background:var(--red);border-color:var(--red);color:#fff}
.gx-id-btns button.loop{background:#A855F7;border-color:#A855F7;color:#fff}
.gx-id-btns button.stop{background:#fff;color:#000}
.gx-appr{font-size:10px;color:#fde68a}
.gx-film{flex-basis:100%;font-size:12.5px;line-height:1.45;color:var(--text-muted)}
.gx-film.ready{color:#6ee7a0;font-weight:700}
.gx-film.warn{color:#fcd58a}
.gx-film a{color:#C9A2FF;font-weight:700}
.gx-tx-note{font-size:12.5px;color:var(--text-muted);margin:0 0 10px}
.gx-tx-note code{font-size:12px}
.gx-tx-row{display:flex;align-items:center;gap:10px;margin:8px 0;flex-wrap:wrap}
.gx-tx-row label{min-width:80px;font-size:13px;font-weight:700}
.gx-tx-row .gx-select{flex:1 1 180px}
.gx-tx-song{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;margin-bottom:6px;background:var(--bg);flex-wrap:wrap}
.gx-tx-song b{flex:1 1 140px;font-size:13.5px}
.gx-tx-song .gx-select{flex:0 1 190px}
.gx-tx-song button{padding:7px 11px;border-radius:100px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.gx-tx-warn{font-size:12.5px;padding:6px 10px;border-radius:8px;background:rgba(245,184,61,.12);color:#fcd58a;margin:4px 0}
.gx-tx-ok{font-size:12.5px;color:#6ee7a0}
.gx-empty{padding:14px;border:1px dashed var(--border-strong);border-radius:12px;color:var(--text-muted);font-size:13px;text-align:center}
/* Wide screens: monitors + Take/Clear stay pinned beside the rundown.
   Phones: everything scrolls (each rundown row has its own Take button). */
@media (min-width:860px){ .gx-layout{display:grid;grid-template-columns:1.15fr 1fr;gap:18px;align-items:start} .gx-sticky{position:sticky;top:0;z-index:5} }
`;

const SHEET_HTML = `
<div class="sheet" id="sheet-graphics" aria-hidden="true">
  <div class="sheet-head">
    <div class="sheet-grab"></div>
    <div class="sheet-title-row">
      <div>
        <span class="sheet-eyebrow">You're in</span>
        <h3 class="sheet-title">Broadcast Graphics</h3>
      </div>
      <button class="sheet-done" onclick="closeSheet()">Done ✓</button>
    </div>
  </div>
  <div class="sheet-body">
    <div class="gx-wrap">
      <div class="gx-layout">
        <div class="gx-sticky">
          <div class="gx-prod">
            <span class="gx-prod-label" id="gx-date">—</span>
            <select class="gx-select" id="gx-theme" aria-label="Production design system"></select>
            <span class="gx-store" id="gx-store">…</span>
          </div>
          <div class="gx-mons">
            <div class="gx-mon" id="gx-mon-prev"><span class="gx-mon-tag">Preview</span><div class="gx-frame"><div class="ts-layer" style="position:absolute;inset:0"></div><div class="bg-layer"></div><div class="ident-layer"></div></div></div>
            <div class="gx-mon program" id="gx-mon-prog"><span class="gx-mon-tag">On air</span><div class="gx-frame"><div class="bg-layer"></div><div class="ident-layer"></div></div></div>
          </div>
          <div class="gx-onair" id="gx-onair">Nothing on air</div>
          <div class="gx-actions">
            <button class="gx-take" id="gx-take" disabled>Take live</button>
            <button class="gx-clear" id="gx-clear">Clear</button>
          </div>
          <div class="gx-err" id="gx-err"></div>
          <div class="gx-err" id="gx-warn"></div>
        </div>
        <div>
          <div class="gx-new" id="gx-new"></div>
          <details class="gx-ed" id="gx-ed">
            <summary>Edit selected <span class="gx-ed-sel" id="gx-ed-sel">nothing selected</span></summary>
            <div class="gx-ed-body" id="gx-ed-body"></div>
          </details>
          <div id="gx-rundown"></div>
          <div class="gx-idents" id="gx-idents">
            <div class="gx-group-h">Idents &amp; transitions</div>
            <div class="gx-id-top">
              <label><input type="checkbox" id="gx-snd"> Sound</label>
              <input type="range" id="gx-vol" min="0" max="1" step="0.05" value="0.8" aria-label="Ident volume">
              <span class="gx-id-status" id="gx-id-status">Idle</span>
            </div>
            <div class="gx-id-prog"><div id="gx-id-prog"></div></div>
            <div id="gx-id-list"></div>
          </div>
          <div class="gx-idents" id="gx-text">
            <div class="gx-group-h">Lyrics &amp; scripture</div>
            <p class="gx-tx-note">Style for lyrics and scripture on the overlay. An overlay loaded with <code>?text=legacy</code> uses the original look and ignores these settings.</p>
            <div class="gx-tx-row"><label for="gx-tx-lyric">Lyrics</label><select class="gx-select" id="gx-tx-lyric"></select></div>
            <div class="gx-tx-row"><label for="gx-tx-verse">Scripture</label><select class="gx-select" id="gx-tx-verse"></select></div>
            <div id="gx-tx-songs"></div>
            <div class="gx-tx-row"><button class="gx-btn" id="gx-tx-check" type="button">Check text fit</button><span id="gx-tx-sum"></span></div>
            <div id="gx-tx-fit"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = (o) => JSON.parse(JSON.stringify(o));

export async function mountGraphics(bridge) {
  const { client } = bridge;
  const doc = document;
  const style = doc.createElement('style'); style.textContent = CSS; doc.head.appendChild(style);
  const host = doc.createElement('div'); host.innerHTML = SHEET_HTML.trim();
  const sheet = host.firstChild; doc.body.appendChild(sheet);
  const $ = (id) => doc.getElementById(id);

  const lib = new E.Library({ baseUrl: BASE });
  await lib.loadBuiltIn();
  await lib.loadFromDb(client);

  const prevLayer = new E.Layer($('gx-mon-prev').querySelector('.bg-layer'), lib);
  let prevText = null;   // text-treatment preview (lyrics & scripture)
  const progLayer = new E.Layer($('gx-mon-prog').querySelector('.bg-layer'), lib);
  const prevIdent = new IdentPlayer($('gx-mon-prev').querySelector('.ident-layer'), lib, { monitor: true });
  const progIdent = new IdentPlayer($('gx-mon-prog').querySelector('.ident-layer'), lib, { monitor: true });

  // ---- monitor scaling
  const fitMon = (mon) => { const f = mon.querySelector('.gx-frame'); f.style.transform = `scale(${mon.clientWidth / 1920})`; };
  ['gx-mon-prev', 'gx-mon-prog'].forEach(id => {
    const m = $(id); fitMon(m);
    if (window.ResizeObserver) new ResizeObserver(() => fitMon(m)).observe(m);
  });

  // ---- state
  let date = null;
  let production = null;          // { service_date, title, system, overrides, custom }
  let store = 'preset';           // 'db' | 'local' | 'preset'
  let list = [];
  let selectedId = null;
  let draft = null;
  let liveState = null;
  let saveTimer = null;
  let clearArmTimer = null;

  // realtime broadcast fallback channel (same one the overlay listens to)
  const gch = client.channel('control-room-graphics', { config: { broadcast: { self: false } } });
  // Fallback channel echoes (e.g. a second operator device while the column is missing)
  gch.on('broadcast', { event: 'state' }, ({ payload }) => applyLive(payload));
  gch.on('broadcast', { event: 'ident' }, ({ payload }) => applyIdentLive(payload));
  gch.on('broadcast', { event: 'ident-load' }, ({ payload }) => onFilmLoad(payload));
  try { gch.subscribe(); } catch (_) {}

  // ---- production persistence
  function presetFor(d) {
    const p = (lib.manifest && lib.manifest.productions && lib.manifest.productions[d]) || {};
    return { service_date: d, title: p.title || '', system: p.system || lib.defaultKey(), overrides: {}, custom: [] };
  }
  function readLocal(d) { try { const v = localStorage.getItem(LS_KEY(d)); return v ? JSON.parse(v) : null; } catch (_) { return null; } }
  function writeLocal(p) { try { localStorage.setItem(LS_KEY(p.service_date), JSON.stringify({ ...p, saved_at: new Date().toISOString() })); } catch (_) {} }

  async function loadProduction(d) {
    date = d;
    let row = null, dbOk = true;
    try {
      const { data, error } = await client.from('control_room_productions').select('*').eq('service_date', d).maybeSingle();
      if (error) dbOk = false; else row = data;
    } catch (_) { dbOk = false; }
    if (d !== date) return;                    // date changed while loading
    const local = readLocal(d);
    if (row) { production = { ...presetFor(d), ...row, overrides: row.overrides || {}, custom: row.custom || [] }; store = 'db'; }
    else if (local) { production = { ...presetFor(d), ...local }; store = dbOk ? 'local-pending' : 'local'; }
    else { production = presetFor(d); store = dbOk ? 'preset' : 'local'; }
    renderStore(dbOk);
    renderThemeSelect();
    rebuild();
    selectFirst();
  }

  function scheduleSave() {
    writeLocal(production);
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 500);
  }
  async function saveNow() {
    const p = production; if (!p) return;
    try {
      const { error } = await client.from('control_room_productions').upsert({
        service_date: p.service_date, title: p.title || null, system: p.system,
        overrides: p.overrides || {}, custom: p.custom || [],
        updated_at: new Date().toISOString(), updated_by: (bridge.user() || {}).name || null,
      }, { onConflict: 'service_date' });
      if (error) throw error;
      store = 'db'; renderStore(true);
    } catch (e) {
      console.warn('[graphics] production save to database failed, kept on this device', e);
      store = 'local'; renderStore(false);
    }
  }
  function renderStore(dbOk) {
    const el = $('gx-store');
    if (store === 'db') { el.textContent = 'Saved'; el.className = 'gx-store'; el.title = 'Saved to the Control Room database'; }
    else if (store === 'preset') { el.textContent = 'Default'; el.className = 'gx-store'; el.title = 'Not edited yet'; }
    else { el.textContent = 'This device only'; el.className = 'gx-store warn'; el.title = dbOk ? 'Not yet saved to the database' : 'Database table missing: run control-room/schema/95_broadcast_graphics.sql'; }
  }

  // ---- library / theme
  const sysLabel = (s) => `${s.name} · v${s.version}${s.status === 'provisional' ? ' · provisional' : ''}`;
  function renderThemeSelect() {
    const sel = $('gx-theme');
    const r = lib.resolve(production.system);
    let html = lib.list().map(s => `<option value="${esc(s.key)}" ${r.pinned && r.sys.key === s.key ? 'selected' : ''}>${esc(sysLabel(s))}</option>`).join('');
    if (!r.pinned) html = `<option value="${esc(r.wanted)}" selected>${esc(r.wanted)} · not available, showing ${esc(r.sys ? r.sys.name : 'default')}</option>` + html;
    sel.innerHTML = html;
    renderLibraryWarnings();
  }
  function renderLibraryWarnings() {
    const msgs = [];
    lib.rejected.forEach(x => msgs.push(`Design system ${x.ref} was rejected: ${x.errors.slice(0, 2).join('; ')}`));
    const r = production ? lib.resolve(production.system) : null;
    if (r && !r.pinned) msgs.push(`This service is pinned to ${r.wanted}, which isn't in the library. Graphics will use ${r.sys ? r.sys.name : 'the default'} until it is.`);
    const el = $('gx-warn'); el.innerHTML = msgs.map(esc).join('<br>'); el.classList.toggle('show', msgs.length > 0);
  }
  $('gx-theme').addEventListener('change', (e) => {
    production.system = e.target.value;
    scheduleSave(); rebuild();
    // theme graphics belong to a system, so the selection may no longer exist
    if (selectedId && list.find(g => g.id === selectedId)) select(selectedId); else { selectedId = null; selectFirst(); }
  });

  const keyFor = (g) => { const s = lib.get(E.effectiveSystem(g, production, lib)); return s ? s.key : null; };
  const posFor = (g) => g.position || ((lib.get(E.effectiveSystem(g, production, lib)) || {}).layout || {}).defaultPosition || 'left';

  // ---- list building
  function rebuild() {
    if (!production) return;
    const derived = E.deriveCues({ oos: bridge.oos() || [], planItems: bridge.planItems() || [] });
    list = E.applyProduction(derived, production);
    renderRundown();
    renderIdents();
    renderText();
  }

  const GROUPS = [
    ['oos', 'From the running order'], ['setlist', 'From the set list'], ['custom', 'Made live'],
  ];
  function renderRundown() {
    const liveId = liveState && liveState.show && liveState.graphic ? liveState.graphic.id : null;
    const visible = list.filter(g => !g.hidden), hidden = list.filter(g => g.hidden);
    const rowHtml = (g) => {
      const t = E.TYPES[E.normType(g.type)];
      const sub = [g.fields.sub, g.position === 'right' ? 'right' : ''].filter(Boolean).join(' · ');
      const own = g.system ? lib.get(g.system) : null;
      const isLive = liveId === g.id;
      return `<div class="gx-row ${g.id === selectedId ? 'sel' : ''} ${isLive ? 'live' : ''} ${g.hidden ? 'hidden' : ''}" data-id="${esc(g.id)}">
        <span class="gx-tag">${esc(t.label)}</span>
        <div class="gx-row-txt">
          <div class="gx-row-t">${esc(g.fields.title || '(untitled)')}</div>
          ${sub ? `<div class="gx-row-s">${esc(sub)}</div>` : ''}
          ${own ? `<div class="gx-row-sys">${esc(own.name)} override</div>` : ''}${g.edited ? '<div class="gx-row-sys">edited</div>' : ''}
        </div>
        <button class="gx-row-go" data-go="${esc(g.id)}">${isLive ? 'Clear' : 'Take'}</button>
      </div>`;
    };
    let html = '';
    GROUPS.forEach(([src, label]) => {
      const items = visible.filter(g => (g.source || 'custom') === src);
      if (!items.length) return;
      html += `<div class="gx-group"><div class="gx-group-h">${esc(label)}</div>${items.map(rowHtml).join('')}</div>`;
    });
    if (!visible.length) html += `<div class="gx-group"><div class="gx-empty">No cues yet for this date. The running order and set list feed this list automatically once they're loaded; use the buttons above to make one now.</div></div>`;
    if (hidden.length) html += `<div class="gx-group"><div class="gx-group-h">Hidden</div>${hidden.map(rowHtml).join('')}</div>`;
    $('gx-rundown').innerHTML = html;
  }

  $('gx-rundown').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) {
      e.stopPropagation();
      const id = go.dataset.go;
      if (liveState && liveState.show && liveState.graphic && liveState.graphic.id === id) { clearLive(); return; }
      select(id);
      take();
      return;
    }
    const row = e.target.closest('.gx-row');
    if (row) select(row.dataset.id);
  });

  // ---- selection + editor
  function selectFirst() {
    if (selectedId && list.find(g => g.id === selectedId)) return select(selectedId);
    const first = list.find(g => !g.hidden);
    if (first) select(first.id); else { selectedId = null; draft = null; prevLayer.clear({ animate: false }); renderEditor(); updateTakeBtn(); }
  }

  function select(id, { keepOpen = false } = {}) {
    const g = list.find(x => x.id === id);
    if (!g) return;
    selectedId = id;
    draft = clone(g);
    draft.type = E.normType(draft.type);
    renderEditor();
    renderPreview();
    renderRundown();
    updateTakeBtn();
    if (keepOpen) $('gx-ed').open = true;
  }

  function renderPreview() {
    if (prevText) prevText.clear();
    if (!draft) { prevLayer.clear({ animate: false }); return; }
    prevLayer.show({ ...draft, fields: { ...draft.fields }, position: posFor(draft), system: keyFor(draft) });
  }

  function renderEditor() {
    const body = $('gx-ed-body');
    $('gx-ed-sel').textContent = draft ? (draft.fields.title || '(untitled)') : 'nothing selected';
    if (!draft) { body.innerHTML = '<div class="gx-empty">Pick a graphic below, or make a new one.</div>'; return; }
    const t = E.TYPES[draft.type];
    const curSys = draft.system || '';
    const prodSys = lib.get(production.system);
    const pos = posFor(draft);
    body.innerHTML = `
      <div class="gx-types">${Object.entries(E.TYPES).map(([k, v]) => `<button class="gx-type ${k === draft.type ? 'on' : ''}" data-type="${k}">${esc(v.label)}</button>`).join('')}</div>
      <label class="gx-field"><span>Main line</span><input class="gx-input" data-f="title" value="${esc(draft.fields.title || '')}" placeholder="${esc(t.ph.title)}" autocomplete="off"></label>
      <label class="gx-field"><span>Second line</span><input class="gx-input" data-f="sub" value="${esc(draft.fields.sub || '')}" placeholder="${esc(t.ph.sub)}" autocomplete="off"></label>
      <label class="gx-field"><span>Label above${t.badge ? ` (blank shows "${esc(t.badge)}", - hides it)` : ' (optional)'}</span><input class="gx-input" data-f="eyebrow" value="${esc(draft.fields.eyebrow || '')}" placeholder="${esc(t.badge || 'None')}" autocomplete="off"></label>
      <div class="gx-field"><span>Position</span>
        <div class="gx-types">
          <button class="gx-type ${pos === 'left' ? 'on' : ''}" data-pos="left">Left</button>
          <button class="gx-type ${pos === 'right' ? 'on' : ''}" data-pos="right">Right</button>
        </div></div>
      <label class="gx-field"><span>Design system for this cue</span>
        <select class="gx-select" data-sys style="width:100%">
          <option value="" ${!curSys ? 'selected' : ''}>Production theme (${esc(prodSys ? prodSys.name : '—')})</option>
          ${lib.list().map(s2 => `<option value="${esc(s2.key)}" ${curSys === s2.key ? 'selected' : ''}>${esc(sysLabel(s2))}</option>`).join('')}
        </select></label>
      <div class="gx-ed-row">
        <button class="gx-btn" data-act="dup">Duplicate</button>
        <button class="gx-btn" data-act="hide">${draft.hidden ? 'Unhide' : 'Hide from list'}</button>
        ${draft.source === 'custom'
          ? '<button class="gx-btn danger" data-act="del">Delete</button>'
          : (draft.edited ? '<button class="gx-btn" data-act="reset">Reset to running order</button>' : '')}
      </div>`;
  }

  $('gx-ed-body').addEventListener('input', (e) => {
    const f = e.target.dataset.f; if (!f || !draft) return;
    draft.fields[f] = e.target.value;
    commitDraft();
    renderPreview();
    $('gx-ed-sel').textContent = draft.fields.title || '(untitled)';
  });
  $('gx-ed-body').addEventListener('change', (e) => {
    if (!('sys' in e.target.dataset) || !draft) return;
    draft.system = e.target.value || null;
    commitDraft(); renderPreview();
  });
  $('gx-ed-body').addEventListener('click', (e) => {
    const tb = e.target.closest('[data-type]');
    if (tb && draft) { draft.type = tb.dataset.type; commitDraft(); renderEditor(); renderPreview(); return; }
    const pb = e.target.closest('[data-pos]');
    if (pb && draft) { draft.position = pb.dataset.pos; commitDraft(); renderEditor(); renderPreview(); return; }
    const ab = e.target.closest('[data-act]'); if (!ab || !draft) return;
    const act = ab.dataset.act;
    if (act === 'dup') { const id = 'custom:' + uid(); production.custom.push({ id, type: draft.type, fields: fieldsOut(draft.fields), position: draft.position || null, system: draft.system || null }); scheduleSave(); rebuild(); select(id, { keepOpen: true }); }
    if (act === 'hide') { draft.hidden = !draft.hidden; commitDraft(); renderEditor(); }
    if (act === 'reset') { delete production.overrides[draft.id]; scheduleSave(); rebuild(); select(draft.id, { keepOpen: true }); }
    if (act === 'del') { production.custom = production.custom.filter(c => c.id !== draft.id); scheduleSave(); rebuild(); selectedId = null; selectFirst(); }
  });

  function fieldsOut(f) {
    return { eyebrow: String(f.eyebrow || ''), title: String(f.title || ''), sub: String(f.sub || '') };
  }

  // Persist the draft into the production (override for derived graphics, in place for custom ones).
  function commitDraft() {
    if (!draft) return;
    if (draft.source === 'custom') {
      const c = production.custom.find(x => x.id === draft.id);
      if (c) { c.type = draft.type; c.fields = fieldsOut(draft.fields); c.position = draft.position || null; c.system = draft.system || null; c.hidden = !!draft.hidden; }
    } else {
      production.overrides[draft.id] = { type: draft.type, fields: fieldsOut(draft.fields), position: draft.position || null, system: draft.system || null, hidden: !!draft.hidden };
      draft.edited = true;
    }
    scheduleSave();
    const i = list.findIndex(x => x.id === draft.id);
    if (i >= 0) list[i] = { ...list[i], type: draft.type, fields: fieldsOut(draft.fields), position: draft.position || null, system: draft.system || null, hidden: !!draft.hidden, edited: draft.source !== 'custom' };
    renderRundown();
    updateTakeBtn();
  }

  // ---- new graphics, made live
  $('gx-new').innerHTML = Object.keys(E.TYPES)
    .map(k => `<button class="gx-btn" data-new="${k}">+ ${esc(E.TYPES[k].label)}</button>`).join('');
  $('gx-new').addEventListener('click', (e) => {
    const b = e.target.closest('[data-new]'); if (!b) return;
    const id = 'custom:' + uid();
    production.custom.push({ id, type: b.dataset.new, fields: { eyebrow: '', title: '', sub: '' }, position: null, system: null });
    scheduleSave(); rebuild(); select(id, { keepOpen: true });
    const inp = $('gx-ed-body').querySelector('[data-f="title"]'); if (inp) inp.focus();
  });

  // ---- take / clear
  function isDraftLive() {
    return !!(draft && liveState && liveState.show && liveState.graphic && liveState.graphic.id === draft.id);
  }
  function updateTakeBtn() {
    const btn = $('gx-take');
    const ok = !!(draft && String(draft.fields.title || '').trim());
    btn.disabled = !ok;
    if (isDraftLive()) {
      const lg = liveState.graphic;
      const changed = JSON.stringify(fieldsOut(draft.fields)) !== JSON.stringify(fieldsOut(lg.fields || {})) || lg.type !== draft.type || lg.system !== keyFor(draft) || (lg.position || 'left') !== posFor(draft);
      btn.textContent = changed ? 'Update on air' : 'On air';
      btn.classList.toggle('update', changed);
      btn.disabled = !ok || !changed;
    } else {
      btn.textContent = 'Take live'; btn.classList.remove('update');
    }
  }

  async function pushState(state) {
    const err = $('gx-err');
    // fast path + fallback: realtime broadcast to the overlay
    try { gch.send({ type: 'broadcast', event: 'state', payload: state }); } catch (_) {}
    const { error } = await client.from('control_room_live')
      .update({ graphics: state, updated_at: new Date().toISOString(), updated_by: (bridge.user() || {}).name || null })
      .eq('id', 1);
    if (error) {
      console.error('[graphics] live write failed', error);
      const missing = /graphics/i.test(error.message || '') || error.code === 'PGRST204' || error.code === '42703';
      err.textContent = missing
        ? 'Sent over realtime only: the database is missing the graphics column. Run control-room/schema/95_broadcast_graphics.sql in Supabase so graphics survive an overlay refresh.'
        : "That didn't save to the database (" + (error.message || 'network') + '). It may still be on screen via realtime. Tap Take again to retry.';
      err.classList.add('show');
      applyLive(state);              // reflect what we sent
      return false;
    }
    err.classList.remove('show');
    return true;
  }

  async function take() {
    if (!draft || !String(draft.fields.title || '').trim()) return;
    const state = {
      show: true,
      take_id: uid(),
      taken_at: new Date().toISOString(),
      by: (bridge.user() || {}).name || null,
      production: date,
      graphic: { id: draft.id, type: draft.type, fields: fieldsOut(draft.fields), position: posFor(draft), system: keyFor(draft) },
    };
    await pushState(state);
  }

  async function clearLive() {
    disarmClear();
    await pushState({ show: false, cleared_at: new Date().toISOString(), by: (bridge.user() || {}).name || null });
  }

  function disarmClear() { if (clearArmTimer) clearTimeout(clearArmTimer); clearArmTimer = null; $('gx-clear').classList.remove('armed'); }
  $('gx-take').addEventListener('click', take);
  $('gx-clear').addEventListener('click', clearLive);

  // ---- live sync (called from the console's existing live-row handlers)
  function applyLive(state) {
    if (state === undefined) return;
    liveState = state || null;
    const g = E.liveGraphic(liveState);
    if (g) progLayer.show(g); else progLayer.clear();
    $('gx-mon-prog').classList.toggle('onair', !!g);
    const sys = g ? lib.get(g.system) : null;
    $('gx-onair').innerHTML = g
      ? `On air: <b>${esc((g.fields || {}).title)}</b>${(g.fields || {}).sub ? ' · ' + esc(g.fields.sub) : ''} · ${esc(g.position || 'left')}${sys ? ' · ' + esc(sys.name) : ''}`
      : 'Nothing on air';
    $('gx-clear').disabled = !g;
    renderRundown();
    updateTakeBtn();
  }

  // ---- idents & transitions -------------------------------------------------
  let identLive = null;          // current control_room_live.ident
  let identFirst = true;
  let identTimer = null, identRaf = 0, identStart = 0, identDur = 0, identLocalId = null;
  const prodSys = () => lib.get(production.system);
  const sectionLabel = { praise: 'Praise', worship: 'Worship', offering: 'Offering', carol: 'Carol', carols: 'Carol', end: 'Closing song', closing: 'Closing song' };
  function identCues() {
    const sys = prodSys(); if (!sys) return [];
    const out = [];
    const ord = ['opening', 'stinger', 'section', 'closing'];
    identsOf(sys).filter(d => d.kind !== 'section').sort((a, b) => ord.indexOf(a.kind) - ord.indexOf(b.kind))
      .forEach(d => out.push({ id: 'ident:' + d.id, ident: d.id, texts: {} }));
    const songs = {};
    (bridge.planItems() || []).forEach(i => { if (i.kind === 'song') songs[String(i.title || '').trim().toLowerCase()] = sectionLabel[String(i.section || '').toLowerCase()] || 'Song'; });
    deriveSectionCues(list.filter(g => !g.hidden), sys).forEach(c => {
      if (c.texts.eyebrow === 'Carol') c.texts.eyebrow = songs[String(c.texts.title).toLowerCase()] || 'Carol';
      out.splice(out.length - 1, 0, c);   // sections before the closing ident
    });
    return out.map(c => {
      const o = (production.overrides || {})[c.id];
      const def = findIdent(sys, c.ident);
      const base = Object.fromEntries(Object.entries((def && def.fields) || {}).map(([k, f]) => [k, f.default || '']));
      return { ...c, def, texts: { ...base, ...c.texts, ...((o && o.texts) || {}) } };
    }).filter(c => c.def);
  }
  // ---- films: Cue loads the video on the overlay, Play starts it ----
  // Videos (not transitions) can repeat until Stop, or until Loop is switched off.
  const canLoop = (d) => d.renderer === 'media' && d.kind !== 'stinger';
  const loopOn = new Set();
  const isLooping = (c, on) => on ? !!(identLive && identLive.loop) : loopOn.has(c.id);
  async function toggleLoop(c) {
    const on = !!(identLive && identLive.play && identLive.cue === c.id);
    const next = !isLooping(c, on);
    if (next) loopOn.add(c.id); else loopOn.delete(c.id);
    if (!on) { renderIdents(); return; }
    const state = { ...identLive, loop: next };
    applyIdentLive(state);
    await pushIdent(state);
  }
  const lenOf = (d) => (d.media && d.media.length) || d.duration;
  const isFilm = (d) => !!(d.media && d.media.length);
  const mmss = (ms) => Math.floor(ms / 60000) + ' min ' + Math.round(ms % 60000 / 1000) + ' s';
  let filmLoad = { text: 'Press Cue a few minutes before you need it.', cls: '' }, filmTimer = null;
  function setFilm(text, cls = '') {
    filmLoad = { text, cls };
    document.querySelectorAll('#gx-id-list .gx-film').forEach(n => { n.className = 'gx-film ' + cls; n.querySelector('[data-film]').textContent = text; });
  }
  async function cueFilm(c) {
    setFilm('Asking the overlay to load the film…');
    clearTimeout(filmTimer);
    filmTimer = setTimeout(() => setFilm('No answer from the overlay. Refresh it in OBS, then press Cue again.', 'warn'), 15000);
    identLocalId = null;
    const st = { play: false, stopped_at: new Date().toISOString(), by: (bridge.user() || {}).name || null, load: { system: prodSys().key, ident: c.def.id } };
    await pushIdent(st);
    applyIdentLive(st);
  }
  function onFilmLoad(p) {
    if (!p) return;
    clearTimeout(filmTimer);
    const where = p.obs ? 'in OBS' : 'on the overlay page';
    if (p.error) setFilm(p.error === 'not-found' ? 'The overlay has an older version. Refresh it in OBS, then press Cue again.' : 'The film did not load. Press Cue again, or use the backup.', 'warn');
    else if (p.progress >= 1) setFilm('Ready ' + where + '. Press Play.', 'ready');
    else {
      setFilm('Loading ' + where + ': ' + Math.round(p.progress * 100) + '%');
      filmTimer = setTimeout(() => setFilm('Loading has stalled at ' + Math.round(p.progress * 100) + '%. Press Cue again, or use the backup.', 'warn'), 45000);
    }
  }
  function renderIdents() {
    if (!production) return;
    const liveId = identLive && identLive.play ? identLive.cue : null;
    const sys = prodSys();
    const cues = identCues();
    $('gx-idents').hidden = !cues.length;
    $('gx-id-list').innerHTML = cues.map(c => {
      const d = c.def;
      const fields = Object.entries(d.fields || {}).map(([k, f]) => `<input data-cue="${esc(c.id)}" data-k="${k}" value="${esc(c.texts[k] || '')}" placeholder="${esc(f.label)}" aria-label="${esc(f.label)}">`).join('');
      const on = liveId === c.id;
      return `<div class="gx-id-row ${on ? 'live' : ''}" data-cue="${esc(c.id)}">
        <span class="gx-tag">${esc(d.kind)}</span>
        <div class="gx-row-txt"><div class="gx-row-t">${esc(d.kind === 'section' ? (c.texts.eyebrow || 'Section') : d.label)}</div>
          <div class="gx-row-s">${isFilm(d) ? mmss(lenOf(d)) : (d.duration / 1000).toFixed(1) + ' s'}${d.renderer === 'media' ? ' · video' : ''}${d.cut ? ' · cut at ' + (d.cut / 1000).toFixed(1) + ' s' : ''} <span class="gx-appr">${d.status === 'approved' ? '' : '· awaiting approval'}</span></div></div>
        ${fields}
        ${isFilm(d) ? `<div class="gx-film ${filmLoad.cls}"><span data-film>${esc(filmLoad.text)}</span>${d.media.backup ? ` Backup: <a href="${esc(d.media.backup)}" target="_blank" rel="noopener">YouTube</a>` : ''}</div>` : ''}
        <div class="gx-id-btns">${canLoop(d) ? `<button data-act="loop" class="${isLooping(c, on) ? 'loop' : ''}" aria-pressed="${isLooping(c, on)}">Loop ${isLooping(c, on) ? 'on' : 'off'}</button>` : ''}<button data-act="prev">Preview</button>${isFilm(d) && !on ? '<button data-act="cue">Cue</button>' : ''}${on ? '<button class="stop" data-act="stop">Stop</button><button data-act="play">Replay</button>' : '<button class="play" data-act="play">Play</button>'}</div>
      </div>`;
    }).join('') || '';
    void sys;
  }
  $('gx-id-list').addEventListener('input', (e) => {
    const k = e.target.dataset.k, id = e.target.dataset.cue; if (!k || !id) return;
    const o = production.overrides[id] || { texts: {} };
    o.texts = { ...(o.texts || {}), [k]: e.target.value };
    production.overrides[id] = o; scheduleSave();
  });
  $('gx-id-list').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const row = b.closest('.gx-id-row'); const c = identCues().find(x => x.id === row.dataset.cue); if (!c) return;
    if (b.dataset.act === 'prev') { prevLayer.clear({ animate: false }); prevIdent.play(c.def, prodSys(), { texts: c.texts, sound: soundState() }).then(() => renderPreview()); }
    if (b.dataset.act === 'play') playIdent(c);
    if (b.dataset.act === 'stop') stopIdent();
    if (b.dataset.act === 'cue') cueFilm(c);
    if (b.dataset.act === 'loop') toggleLoop(c);
  });
  const soundState = () => ({ on: $('gx-snd').checked, volume: +$('gx-vol').value });

  async function pushIdent(state) {
    try { gch.send({ type: 'broadcast', event: 'ident', payload: state }); } catch (_) {}
    const { error } = await client.from('control_room_live')
      .update({ ident: state, updated_at: new Date().toISOString(), updated_by: (bridge.user() || {}).name || null }).eq('id', 1);
    if (error) {
      $('gx-err').textContent = "The ident didn't save to the database (" + (error.message || 'network') + '). It may still play via realtime.';
      $('gx-err').classList.add('show'); return false;
    }
    return true;
  }
  async function playIdent(c) {
    const sys = prodSys();
    const state = { play: true, play_id: uid(), started_at: new Date().toISOString(), by: (bridge.user() || {}).name || null,
      system: sys.key, ident: c.def.id, cue: c.id, texts: c.texts, loop: canLoop(c.def) && loopOn.has(c.id), sound: isFilm(c.def) ? { ...soundState(), on: true } : soundState() };   // a film always has its sound
    identLocalId = state.play_id;
    await pushIdent(state);
    applyIdentLive(state);
  }
  async function stopIdent() {
    const st = { play: false, stopped_at: new Date().toISOString(), by: (bridge.user() || {}).name || null };
    identLocalId = null;
    await pushIdent(st);
    applyIdentLive(st);
  }
  // mirror what's on air: program monitor, progress, auto-completion
  function applyIdentLive(state) {
    if (state === undefined) return;
    const prevPlay = identLive && identLive.play ? identLive.play_id : null;
    identLive = state || null;
    clearTimeout(identTimer); cancelAnimationFrame(identRaf);
    if (!state || !state.play) {
      progIdent.stop(); $('gx-id-prog').style.width = '0'; $('gx-id-status').textContent = 'Idle';
      renderIdents(); return;
    }
    const sys = lib.get(state.system); const def = findIdent(sys, state.ident);
    if (!def) return;
    if (state.play_id !== prevPlay) {
      identDur = lenOf(def); identStart = performance.now();
      progIdent.play(def, sys, { texts: state.texts || {}, sound: { on: false }, loop: !!state.loop });
    } else progIdent.setLoop(!!state.loop);
    // where we are in the current round
    const pos = () => { const e = performance.now() - identStart, r = (def.media && def.media.loop) || [0, identDur]; return e < r[1] ? e : r[0] + (e - r[1]) % (r[1] - r[0]); };
    const looped = performance.now() - identStart > identDur;
    $('gx-id-status').textContent = (state.loop ? 'Looping: ' : 'Playing: ') + (def.kind === 'section' ? (state.texts && state.texts.eyebrow) || def.label : def.label);
    const tick = () => {
      const p = Math.min(1, (state.loop || looped ? pos() : performance.now() - identStart) / identDur);
      $('gx-id-prog').style.width = (p * 100) + '%';
      if (p < 1) identRaf = requestAnimationFrame(tick);
    };
    tick();
    if (state.loop) { renderIdents(); return; }   // repeats until Stop
    identTimer = setTimeout(async () => {
      // automatic completion: the overlay clears itself; record it so every device returns to idle
      if (identLive && identLive.play_id === state.play_id) {
        const done = { play: false, completed_at: new Date().toISOString(), play_id: state.play_id };
        if (identLocalId === state.play_id) { identLocalId = null; await pushIdent(done); }
        applyIdentLive(done);
      }
    }, Math.max(0, identDur - pos()) + (looped ? 1200 : 250));
    renderIdents();
  }


  // ---- Lyrics & scripture (text treatments) ---------------------------------
  prevText = new TextStage($('gx-mon-prev').querySelector('.ts-layer'));
  const songKey = (t) => 'song:' + E.slug(t || '');
  const txOverride = (k) => (production && production.overrides && production.overrides[k] && production.overrides[k].treatment) || '';
  function textStyle(mode, payload) {
    if (!production) return null;
    const sys = production.system || lib.defaultKey();
    let tr = mode === 'verse' ? txOverride('text:scripture') : (txOverride(songKey(payload && payload.song_title)) || txOverride('text:lyric'));
    const r = resolveText(lib, sys, tr || undefined);
    return r ? { system: r.key, treatment: r.id } : null;
  }
  function renderText() {
    if (!production) return;
    const opts = textOptions(lib, production.system || lib.defaultKey());
    const def = resolveText(lib, production.system || lib.defaultKey());
    const o = (cur, label) => `<option value="">${esc(label)}</option>` + opts.map(x => `<option value="${esc(x.id)}" ${cur === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const defName = def ? ((opts.find(x => x.id === def.id) || {}).name || def.id) : 'none';
    $('gx-tx-lyric').innerHTML = o(txOverride('text:lyric'), 'Theme default (' + defName + ')');
    $('gx-tx-verse').innerHTML = o(txOverride('text:scripture'), 'Theme default (' + defName + ')');
    const songs = (bridge.planItems() || []).filter(i => i.kind === 'song');
    $('gx-tx-songs').innerHTML = songs.length ? songs.map(i => `<div class="gx-tx-song" data-song="${esc(i.title)}"><b>${esc(i.title)}</b><select class="gx-select" data-k="${esc(songKey(i.title))}" aria-label="Style for ${esc(i.title)}">${o(txOverride(songKey(i.title)), 'As lyrics setting')}</select><button type="button" data-act="tx-prev">Preview</button></div>`).join('') : '';
  }
  async function previewText(mode, payload) {
    const st = textStyle(mode, payload); if (!st) return;
    const r = resolveText(lib, st.system, st.treatment);
    await loadTreatmentFonts(r.treatment);
    prevLayer.clear({ animate: false });
    prevText.treatment = null;
    prevText.show(mode, { ...payload, text: st }, r.treatment, { instant: true });
  }
  const setTx = (k, v) => {
    if (v) production.overrides[k] = { treatment: v }; else delete production.overrides[k];
    scheduleSave(); renderText(); $('gx-tx-fit').innerHTML = ''; $('gx-tx-sum').textContent = '';
  };
  $('gx-tx-lyric').addEventListener('change', e => setTx('text:lyric', e.target.value));
  $('gx-tx-verse').addEventListener('change', e => setTx('text:scripture', e.target.value));
  $('gx-tx-songs').addEventListener('change', e => { const k = e.target.dataset.k; if (k) setTx(k, e.target.value); });
  $('gx-tx-songs').addEventListener('click', e => {
    const b = e.target.closest('button[data-act="tx-prev"]'); if (!b) return;
    const title = b.closest('.gx-tx-song').dataset.song;
    const item = (bridge.planItems() || []).find(i => i.title === title); const sl = item && (item.slides || [])[0];
    if (sl) previewText('lyric', { song_title: title, line1: sl.line1 || '', line2: sl.line2 || '' });
  });
  // Fit check: every slide of every song and passage in today's plan.
  $('gx-tx-check').addEventListener('click', async () => {
    const items = bridge.planItems() || []; const warn = []; let n = 0;
    const probe = doc.createElement('div'); probe.style.cssText = 'position:fixed;left:-30000px;top:0;width:1920px;height:1080px;visibility:hidden';
    doc.body.appendChild(probe); const ps = new TextStage(probe);
    for (const it of items) {
      const mode = it.kind === 'scripture' ? 'verse' : 'lyric';
      for (const [j, sl] of (it.slides || []).entries()) {
        const payload = mode === 'lyric' ? { song_title: it.title, line1: sl.line1 || '', line2: sl.line2 || '' } : { reference: sl.reference || it.title, version: sl.version, verses: sl.verses || [], text: (sl.verses || []).map(v => v.text).join(' ') };
        const st = textStyle(mode, payload); if (!st) continue;
        const r = resolveText(lib, st.system, st.treatment); await loadTreatmentFonts(r.treatment);
        const g = mode === 'verse' ? r.treatment.scripture : r.treatment.lyric;
        ps.treatment = null; const info = ps.show(mode, payload, r.treatment, { instant: true }) || {}; n++;
        const floor = g.type.min + 2;
        if (info.overflow) warn.push(`${esc(it.title)}, slide ${j + 1}: does not fit. Split this slide.`);
        else if (info.px <= floor) warn.push(`${esc(it.title)}, slide ${j + 1}: at the smallest size (${info.px}px). Consider splitting.`);
        else if (info.broke) warn.push(`${esc(it.title)}, slide ${j + 1}: a long line will be split across two lines.`);
      }
    }
    probe.remove();
    $('gx-tx-sum').innerHTML = warn.length ? `${n} slides checked` : `<span class="gx-tx-ok">${n} slides checked, all fit</span>`;
    $('gx-tx-fit').innerHTML = warn.map(w => `<div class="gx-tx-warn">${w}</div>`).join('');
  });

  // ---- date / plan changes from the console
  function refresh() {
    const d = bridge.date();
    if (d !== date) { loadProduction(d); return; }
    rebuild();
    if (selectedId && !list.find(g => g.id === selectedId)) selectFirst();
  }

  $('gx-date').textContent = '';
  await loadProduction(bridge.date());
  $('gx-date').textContent = (() => { try { return new Date(bridge.date() + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (_) { return bridge.date(); } })();

  return {
    sync: applyLive,
    textStyle,
    syncIdent: (state) => {
      if (!state) return;
      const first = identFirst; identFirst = false;
      if (first && state.play) { identLive = { ...state, play: false }; renderIdents(); return; }   // stale on load: don't replay
      if (identLive && state.play && identLive.play_id === state.play_id) return;
      applyIdentLive(state);
    },
    refresh: () => { refresh(); try { $('gx-date').textContent = new Date(bridge.date() + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (_) {} },
    library: lib,
    _state: () => ({ date, production, list, selectedId, draft, liveState, store }),   // for tests
  };
}
