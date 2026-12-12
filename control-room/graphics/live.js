// ============================================================
// Broadcast graphics — live output wiring (shared by overlay.html and
// graphics/output.html). Reuses the Control Room's existing sync path:
// the control_room_live row (column `graphics`) via Supabase Realtime.
// A realtime broadcast channel is also heard, as a fallback for the case
// where the `graphics` column has not been added yet.
// ============================================================
import { Library, Layer, liveGraphic } from './engine.js';

export async function attachLiveGraphics({ client, container, baseUrl }) {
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

  // Fallback channel (operator broadcasts the same state object here).
  try {
    client.channel('control-room-graphics')
      .on('broadcast', { event: 'state' }, ({ payload }) => apply(payload))
      .subscribe();
  } catch (_) { /* optional */ }

  return { apply, library: lib, layer };
}
