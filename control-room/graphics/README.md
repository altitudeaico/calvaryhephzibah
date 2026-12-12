# Calvary Broadcast Graphics Engine · V1

Broadcast graphics (name supers, section titles, song and scripture titles, sermon titles, info cards, full-screen cards) for the livestream, driven from the Control Room console and rendered in the existing OBS overlay.

This is a permanent Control Room capability. Christmas at Calvary 2026 is the first special-event design system; Calvary Standard is the default.

## How it fits the Control Room

| Piece | File | Role |
|---|---|---|
| Engine | `graphics/engine.js` | Graphic types, markup, Take/Clear lifecycle, design system library, derivation from the order of service |
| Live wiring | `graphics/live.js` | Shared by the overlay and the standalone output; applies `control_room_live.graphics` |
| Operator | `graphics/operator.js` | The **Broadcast Graphics** sheet in the console (Preview, On air, Take live, Clear, editor, rundown) |
| Output (main) | `overlay.html` | Already includes the graphics layer. **No OBS change needed.** |
| Output (optional) | `graphics/output.html` | Graphics only, transparent 1920×1080, for a separate OBS source. Don't use both in one scene. |
| Library | `graphics/systems/index.json` | Lists design system packages and production presets |
| Schema | `schema/95_broadcast_graphics.sql` | `graphics` column, `control_room_productions`, `control_room_design_systems` |

Sync reuses the existing path: the console writes `control_room_live` (id 1), the overlay is subscribed via Supabase Realtime. The new column is `graphics`:

```json
{ "show": true, "take_id": "…", "taken_at": "…", "by": "Calvary Operator", "production": "2026-12-13",
  "graphic": { "id": "sys:carol-opener", "type": "fullscreen", "system": "christmas-2026@1.0.0",
               "fields": { "eyebrow": "", "title": "Carol Service", "sub": "Sunday 13 December" } } }
```

Every Take is also sent on the realtime broadcast channel `control-room-graphics`, so graphics still reach the overlay if the column hasn't been added yet (they just won't survive an overlay refresh until it has).

Both engine imports are isolated dynamic imports: if the graphics code fails to load, lyrics, verses, lower thirds, giving and backdrops are unaffected. `overlay.html?graphics=off` switches the layer off entirely.

## Operator workflow

1. Console → **Broadcast Graphics**.
2. The production bar shows the service date and its design system (theme). 13 Dec 2026 opens on **Christmas at Calvary 2026**; every other date on **Calvary Standard**. Change it from the dropdown.
3. The rundown is preloaded:
   - **Theme graphics**: the design system's own set (for Christmas: Carol Service opener, welcome, Christmas dates card, Merry Christmas).
   - **From the order of service**: name supers for every named person, a section title for every item, scripture references, the sermon title and preacher.
   - **From the set list**: song titles and scripture slides.
4. Tap a row to preview it. **Take live** puts it on air; each row also has its own **Take** button. **Clear** takes it off.
5. Edit any graphic in **Edit selected**. If it's on air, the button changes to **Update on air**, and the text changes in place without re-animating. Nothing changes on air until you press it.
6. Per-graphic override: pick a different design system for one graphic (e.g. a Calvary Standard name super during the Christmas service).
7. **+ Name super / Section title / …** makes a new graphic live in seconds. It's kept with that service.
8. Edits, hides, overrides and new graphics save to `control_room_productions` (badge: Saved). If the table isn't there, they stay on that device (badge: This device only).

## Design system packages

A design system is data, not code: a manifest + a scoped stylesheet. That is the contract future AI-generated packages and the in-app creator will produce.

```
graphics/systems/<id>/<version>/system.json
graphics/systems/<id>/<version>/system.css
```

`system.json`:

```json
{
  "schema": "calvary.design-system/1",
  "id": "easter-2027", "version": "1.0.0", "name": "Easter 2027", "kind": "event",
  "fonts": ["https://fonts.googleapis.com/css2?family=…"],
  "fontFaces": ["64px Anton"],
  "css": "system.css",
  "tokens": { "--accent": "#…", "--in-ms": "480ms", "--out-ms": "320ms" },
  "assets": { "logo": "../../../../../assets/calvary-logo-roundel.png", "texture": "plate.webp" },
  "templates": {
    "name":       { "logo": true, "decor": [ { "asset": "texture", "class": "x-tex" } ] },
    "fullscreen": { "logo": true, "lockup": "lockupAssetKey" }
  },
  "defaults": [ { "id": "opener", "type": "fullscreen", "fields": { "title": "Easter Sunday" } } ]
}
```

Rules for `system.css`:
- Scope every rule to `.bge[data-ds="<id>"][data-dsv="<version>"]` so versions can live side by side.
- Style the engine's fixed markup: `.bge` › `.bge-plate`, `.bge-decor img.bge-d.<class>`, `.bge-body` › `.bge-logo`, `.bge-lockup`, `.bge-eyebrow`, `.bge-title-wrap .bge-title`, `.bge-sub`, `.bge-lines .bge-line`.
- Types: `name`, `sermon` (lower left), `title`, `song`, `scripture` (upper left), `info` (upper right), `fullscreen`.
- Entry/exit: style the hidden state on `.bge` and the shown state on `.bge.in`. The engine adds `.in` / `.out`.
- Move a whole type with `--lower-x/--lower-y`, `--upper-x/--upper-y`, `--info-x/--info-y`. Title size with `--title-size`, width with `--title-max` (titles auto-shrink to fit).
- Work at 1080p pixel scale, keep 96px safe margins, always use the official logo `assets/calvary-logo-roundel.png`.

Versioning: never edit a published version in place; copy it to a new version folder, bump `version`, add it to `index.json`. Graphics reference `id@version`; an unknown version falls back to the latest of that id, then to Calvary Standard.

Database packages: rows in `control_room_design_systems` (`manifest` jsonb + `css` text, `status = 'published'`) are loaded alongside the built-in ones by both the console and the overlay. This is the landing place for in-app creation and AI generation.

Production presets: `index.json` → `productions` maps a service date to a default theme, used until a `control_room_productions` row exists.

## Christmas at Calvary 2026 · 1.0.0

Built from the approved V2 kit in `christmas/assets/` (plate, heading lockup, crown, underline brush, stripes, dots), referenced in place. `star-clean.png` is the kit star with the stray lettering at its base removed; nothing else is altered. The kit's lettering is artwork; live text is set in Anton and Inter Tight.
