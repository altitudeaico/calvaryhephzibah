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


## Idents and transition stingers (engine 1.1.0)

Each design system registers its own idents in its `system.json` under `idents`. The engine
core does not change when a system adds or replaces one.

| Kind | Purpose | Christmas 2026 | Calvary Standard |
|------|---------|----------------|------------------|
| opening | start of the broadcast | 10 s, approved ident (media) | 6 s, awaiting approval |
| stinger | covers a cut | 1.0 s, cut at 0.5 s, awaiting approval | 0.8 s, cut at 0.4 s, awaiting approval |
| section | carols, readings, performances, sermon; editable eyebrow and title | 2.6 s, awaiting approval | 2.4 s, awaiting approval |
| closing | end of the broadcast; editable message | 5 s, awaiting approval | 5 s, awaiting approval |

Two renderers:

- `timeline`: declarative layers (image, text, rect) with keyframes `{t,x,y,s,sx,sy,r,o,ease}`.
  `fps` quantises time and `boil` adds a deterministic jitter, which gives the stepped
  stop-motion look. Text layers can split into letters with stagger.
- `media`: a pre-rendered video (`media.asset`, optional `media.fallback`, `audio`).

Sound cues (`sound: [{asset, at, gain}]`) play only when the operator turns Sound on.

### Operating

Broadcast Graphics sheet, **Idents & transitions**: cues are preloaded from the running order.
Preview plays in the preview monitor only. Play writes `control_room_live.ident` and broadcasts
the `ident` event; the overlay plays it once and clears itself when it ends, and the console
records completion. Stop clears at once; Replay restarts. Blank also stops any ident.
An overlay that loads or refreshes mid-ident does not replay it.

The ident layer sits above lyrics, scripture and lower thirds and never changes them: when it
ends, whatever was underneath is still there.

### OBS

The Control Room has **no OBS WebSocket integration**. OBS only loads `overlay.html` as a
Browser Source, so playing an ident draws it over the current scene and does **not** switch
scenes. For a real scene change with a stinger, use OBS's native Stinger transition:

1. Scene Transitions, add Stinger.
2. Video file: `systems/<system>/<version>/idents/stinger-obs.webm` (download it; VP9 with alpha).
3. Transition point: 500 ms (Christmas 2026) or 400 ms (Calvary Standard), time based.
4. Audio monitoring as preferred (the Christmas file carries its whoosh and hit).

Re-render after changing a stinger: step the preview page clock frame by frame (`idents.html?output=1`), screenshot with transparency, and encode VP9 `yuva420p` with `alpha_mode=1`.

### Preview

`graphics/idents.html?system=<key>&ident=<id>` with Play, Stop, Loop, Sound, volume and
background choice. `&output=1` gives a bare transparent page.

## Lyrics and scripture: text treatments (engine 1.2.0)

Design systems 1.1.0 add a `text` block: named treatments for lyrics and scripture, each with
box, typography, plate, eyebrow, reference, motion and collision rules (`textstage.js`
validates them). Calvary Standard 1.1.0 carries `editorial` (default), `immersive` and `focus`.
Christmas at Calvary 2026 1.1.0 carries `christmas` (default); Immersive and Focus are borrowed
from Calvary Standard. Lower thirds and idents are unchanged from 1.0.0, whose assets the 1.1.0
manifests reference.

- **Resolution:** production theme → per-song override (`overrides['song:<slug>']`) or the
  production's lyrics/scripture setting (`overrides['text:lyric']`, `overrides['text:scripture']`)
  → theme default. A pinned theme without a text block uses the newest version of the same theme
  that has one, then the default system.
- **Console:** Broadcast Graphics → *Lyrics & scripture*: lyrics and scripture style, per-song
  style, Preview, and *Check text fit* over every slide in the plan. Every lyric or verse push
  carries `payload.text = { system, treatment }`, plus `slideIdx`, `slideCount` and `next`.
- **Renderer:** `textlive.js` (in the overlay only with `?text=engine`). Fitting keeps the
  author's line breaks, splits a long line at its most balanced point rather than shrinking below
  86% of the design size, sizes scripture to its box, and grows the Christmas band for long
  content. The plate stays on screen between slides; only the words change. A Broadcast Graphics
  lower third lifts the text by 210 px.
- **Original renderer:** unchanged by default, with a layout guard: lyrics and scripture lift
  clear of Broadcast Graphics lower thirds (anchored and free positions) and never run below the
  safe area. The scripture reference is now bone, not red on red.
- **Stage display:** `control-room/stage.html`. Current lines, next slide, position and clock;
  text size, high contrast, mirror and wake lock are saved on that screen only.
- **Lab:** `graphics/lab/lyrics.html` previews every treatment over real camera stills.

### Switching OBS to the text engine (when approved)

1. Duplicate the overlay Browser Source and add `&text=engine` to the copy's URL.
2. Keep only one of the two visible. Both draw lower thirds and idents, so never show both.
3. Rollback: hide the engine copy and show the original.
