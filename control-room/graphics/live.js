// ============================================================
// Broadcast graphics — live output wiring (shared by overlay.html and
// graphics/output.html). Reuses the Control Room's existing sync path:
// the control_room_live row (column `graphics`) via Supabase Realtime.
// A realtime broadcast channel is also heard, as a fallback for the case
// where the `graphics` column has not been added yet.
// ============================================================
import { Library, Layer, liveGraphic } from './engine.js';
import { IdentPlayer, findIdent } from './idents.js';

export async function attachLiveGraphics({ client, container, identContainer, baseUrl }) {
  const lib = new Library({ baseUrl });
  try { await lib.loadBuiltIn(); } catch (e) { console.error('[graphics] library failed to load', e); }
  await lib.loadFromDb(client);
  const layer = new Layer(container, lib);
  let lastTake = null;   // take_id / cleared_at signature, so repeated row updates don't re-animate

  function apply(state) {
    if (state === undefined) return;          // column not present: leave whatever is up
    const g = liveGraphic(state);
    const sig = g ? 'take:' + (state.take_id || '') : 'clear:' + ((state && state.cleared_at) || '');
    if (sig === lastTake) return;
    lastTake = sig;
    if (g) layer.show(g); else layer.clear();
  }

  // ---- idents & transitions (control_room_live.ident) ----
  let framed = false; try { framed = window.self !== window.top; } catch (_) { framed = true; }
  const idents = identContainer ? new IdentPlayer(identContainer, lib, { monitor: framed }) : null;
  let ch = null;
  // The operator pressed Cue: load the film here and report back how far it's got.
  function loadAhead(l) {
    if (framed) return;
    const sys = lib.get(l.system), def = findIdent(sys, l.ident);
    const say = (p, error) => { try { ch && ch.send({ type: 'broadcast', event: 'ident-load', payload: { ident: l.ident, progress: p, error: error || null, obs: !!window.obsstudio } }); } catch (_) {} };
    if (!def) { say(0, 'not-found'); return; }
    say(0);
    idents.preload(def, sys, say).catch(e => { console.warn('[idents] load failed', e); say(0, 'failed'); });
  }
  let lastIdent = null, firstIdent = true;
  function applyIdent(state) {
    if (state === undefined || !idents) return;
    const sig = state && state.play ? 'play:' + state.play_id : 'stop:' + ((state && (state.stopped_at || state.completed_at)) || '');
    const initial = firstIdent; firstIdent = false;
    if (sig === lastIdent) { if (state && state.play) idents.setLoop(!!state.loop); return; }
    lastIdent = sig;
    if (!state || !state.play) { if (!(state && state.completed_at && !state.stopped_at)) idents.stop(); if (state && state.load) loadAhead(state.load); return; }
    // Never start an ident just because the overlay was (re)loaded: only live plays run.
    if (initial) return;
    const sys = lib.get(state.system);
    const def = findIdent(sys, state.ident);
    if (!def) { console.warn('[idents] not found', state.system, state.ident); return; }
    idents.play(def, sys, { texts: state.texts || {}, sound: state.sound || { on: false, volume: 0.8 }, loop: !!state.loop });
  }

  // Fallback channel (operator broadcasts the same state object here).
  try {
    ch = client.channel('control-room-graphics');
    ch
      .on('broadcast', { event: 'state' }, ({ payload }) => apply(payload))
      .on('broadcast', { event: 'ident' }, ({ payload }) => applyIdent(payload))
      .subscribe();
  } catch (_) { /* optional */ }

  return { apply, applyIdent, library: lib, layer, idents };
}
