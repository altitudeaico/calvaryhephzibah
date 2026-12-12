# Calvary Broadcast Graphics Engine · V1

Live lower-third graphics for the livestream, driven from the Control Room console and rendered in the existing OBS overlay. A permanent Control Room capability. Spec: [`broadcast-graphics/HANDOVER.md`](../../broadcast-graphics/HANDOVER.md). Status against the spec: [`broadcast-graphics/IMPLEMENTATION.md`](../../broadcast-graphics/IMPLEMENTATION.md).

## Pieces

| Piece | File | Role |
|---|---|---|
| Engine | `graphics/engine.js` | Cue types, markup, layout treatments, motion presets, manifest validator, registry, running-order preload |
| Live wiring | `graphics/live.js` | Applies `control_room_live.graphics` in the overlay and the standalone output |
| Operator | `graphics/operator.js` | **Broadcast Graphics** sheet in the console |
| Output (main) | `overlay.html` | Already contains the graphics layer. No OBS change needed. `?graphics=off` disables it. |
| Output (optional) | `graphics/output.html` | Graphics only, transparent 1920×1080. Don't load it and the overlay in one scene. |
| Registry | `graphics/systems/index.json` | Package list, default system, production presets |
| Schema | `schema/95_broadcast_graphics.sql` | `graphics` column, `control_room_productions`, `control_room_design_systems` |

Transport is the Control Room's existing one: the console writes `control_room_live` (id 1) and the overlay is subscribed through Supabase Realtime, with its 30-second re-sync as a safety net. Each Take is also sent on the realtime broadcast channel `control-room-graphics`, so graphics still reach the overlay before the schema has been run (they won't survive an overlay refresh, and a device opened later won't see them, until it has).

## Content and theme are separate

A **cue** is content: `{ id, type, fields: { eyebrow, title, sub }, position: 'left' | 'right', system? }`.

Types: `speaker`, `song`, `performance`, `reading`, `announcement`. The label above the main line defaults per type ("Now singing", "Reading", …); type `-` to hide it.

A **design system** is the theme. Production-level theme selection is pinned as `id@version`; any cue can override it with another pinned system.

Cues are preloaded from the approved running order (`control_room_plan_speakers`, or the published briefing) and the set list (`control_room_plan_items`). Themes never carry content.

## Operator workflow

1. Console → **Broadcast Graphics**. The production bar shows the service date and its theme (13 Dec 2026 opens on Christmas at Calvary 2026, others on Calvary Standard).
2. Tap a cue to preview it. **Take live** (or the row's **Take**) puts it on air. **Clear** takes it off.
3. Edit the selected cue. If it's on air the button becomes **Update on air**; nothing changes on screen until it's pressed. Choose **Left** or **Right**. Override the theme for this cue if needed.
4. **+ Speaker / Song / Performance / Reading / Announcement** makes a new cue during the service.
5. Edits save to `control_room_productions` (badge **Saved**), or to that device if the table isn't there yet (**This device only**).

## Design system packages (declarative)

```
graphics/systems/<id>/<version>/system.json     (+ any assets it references)
```

No CSS and no code in a package. The engine validates every manifest (`validateManifest`) and rejects anything outside the schema; rejected packages are listed in the operator sheet. That's what lets future AI-generated packages and an in-app editor produce themes without engine changes.

```json
{
  "schema": "calvary.design-system/1",
  "id": "easter-2027", "version": "1.0.0", "name": "Easter 2027",
  "kind": "event", "status": "provisional",
  "fonts": ["https://fonts.googleapis.com/css2?family=..."],
  "palette": { "plate": "#…", "title": "#…", "sub": "#…", "subPlate": "#…", "accent": "#…", "accent2": "#…", "badge": "#…", "badgeText": "#…", "shadow": "#…" },
  "typography": {
    "title": { "family": "Anton", "weight": 400, "size": 60, "case": "upper", "tracking": 0.01 },
    "sub":   { "family": "Inter Tight", "weight": 700, "size": 22, "case": "upper", "tracking": 0.1 },
    "badge": { "family": "Inter Tight", "weight": 900, "size": 18, "case": "upper", "tracking": 0.2 }
  },
  "layout": { "treatment": "bar | slab", "defaultPosition": "left", "logo": true, "texture": "assetKey", "skew": -6,
              "plateOpacity": 1, "maxWidth": 1200, "bottom": 80,
              "deco": [ { "asset": "assetKey", "anchor": "top-start", "size": 96, "rotate": -14 } ] },
  "motion": { "style": "clean | staccato", "inMs": 450, "outMs": 300, "stagger": [0, 90, 30, 170] },
  "assets": { "logo": "../../../../../assets/calvary-logo-roundel.png" }
}
```

- Required: `schema`, `id`, `version`, `name`, `palette.plate/title/accent`, `typography.title/sub/badge`, `layout.treatment`, `motion.style/inMs/outMs`.
- Colours must be hex. Fonts only from `fonts.googleapis.com`. Assets must be relative paths to png/webp/jpg/svg on this site. Numbers are range-checked.
- `clean` motion: the graphic fades and slides in once. `staccato`: the container never moves; each element (plate, accent, badge, title, subtitle, decoration) steps in on its own irregular hold-frame schedule.
- Versioning: never edit a published version; copy to a new version folder, bump `version`, add it to `index.json`. A pin to a missing version falls back to the default system (never to another version of the same theme) and the operator sheet says so.
- Database packages: `control_room_design_systems` rows with `status = 'published'` load alongside the built-in ones, through the same validator.
- Logo: always the official `assets/calvary-logo-roundel.png`, unchanged.

## Rollback

- Graphics only: add `&graphics=off` to the OBS Browser Source URL. Everything else keeps working.
- Full: revert the merge commit on `main`. The schema migration is additive and can stay.
