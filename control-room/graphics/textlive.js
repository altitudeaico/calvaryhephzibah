// Calvary Broadcast Graphics · live text stage for the overlay (?text=engine).
// Renders lyric and verse payloads with the treatment the console names in
// payload.text = { system: 'id@version', treatment: 'id' }. Without it, the
// default system's default treatment is used.
import { Library } from './engine.js';
import { TextStage, resolveText, loadTreatmentFonts } from './textstage.js';

export async function attachTextEngine({ container, baseUrl = './graphics/' }) {
  const lib = new Library({ baseUrl });
  await lib.loadBuiltIn();
  const stage = new TextStage(container);
  let seq = 0, lt = false;
  return {
    lib,
    async show(mode, payload) {
      const my = ++seq;
      const want = (payload && payload.text) || {};
      const r = resolveText(lib, want.system || lib.defaultKey(), want.treatment);
      if (!r) return null;
      await loadTreatmentFonts(r.treatment);
      if (my !== seq) return null;
      // keep the same object for the same style so slide changes swap words only
      const key = r.key + '|' + r.id;
      if (!this._tr || this._trKey !== key) { this._tr = r.treatment; this._trKey = key; }
      stage.lt = lt;
      return stage.show(mode === 'verse' ? 'verse' : 'lyric', payload || {}, this._tr);
    },
    clear() { seq++; stage.clear(); },
    setLowerThird(on) { lt = !!on; stage.setLowerThird(lt); },
  };
}
