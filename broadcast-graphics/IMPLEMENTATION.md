# Broadcast Graphics Engine V1 · implementation status

Against [`HANDOVER.md`](HANDOVER.md). Code: `control-room/graphics/`. Guide: `control-room/graphics/README.md`.
Status as of 12 Dec 2026. "Tested" means an automated browser test running the real console and overlay against a simulated Supabase. Nothing here has yet been run against the live database or in OBS.

## Built and tested

| Requirement | Where |
|---|---|
| Permanent renderer, versioned registry | `engine.js` (`Library`, `Layer`), `systems/index.json` |
| Production-level theme selection, pinned `id@version` | Production bar in the Broadcast Graphics sheet; `control_room_productions.system` |
| Cue-level overrides (text, type, position, theme) | Editor in the sheet; `control_room_productions.overrides` |
| Calvary Standard default, bone/obsidian, provisional | `systems/calvary-standard/1.0.0/system.json` |
| Christmas at Calvary 2026 palette (cream #fff4df, yellow #ffdf00, purple #301052, pink #f50086, orange #ff7518, cyan #00d4e8) | `systems/christmas-2026/1.0.0/system.json` |
| Official `assets/calvary-logo-roundel.png`, unchanged | Referenced in place by Calvary Standard |
| Reuse existing transport and OBS integration | `control_room_live.graphics` on the existing Realtime path; rendered inside `overlay.html` |
| Preview, Take live, Clear | Sheet monitors and buttons |
| Preload cues from the running order | `deriveCues()` from `control_room_plan_speakers` (or the briefing) and `control_room_plan_items` |
| Manual entry | "+ Speaker / Song / Performance / Reading / Announcement" |
| Speaker, song, performance, reading, announcement types | `TYPES` in `engine.js` |
| Left / right position | Per cue; default from the theme |
| Transparent 1920×1080 output | `overlay.html` and `graphics/output.html` |
| Content separate from theme | Cues hold content only; packages hold no content |
| Manifests: id, version, name, palette, motion, assets; validated; declarative | `validateManifest()`; packages are JSON only, no CSS or code |
| Future AI packages / in-app editor without engine rewrite | `control_room_design_systems` table, loaded through the same validator |
| Christmas motion: independent elements, stepped, irregular, no whole-image bounce | `staccato` preset |
| Standard motion: clean | `clean` preset |
| Existing service functionality preserved | Engine loads as an isolated import in the console and overlay |
| No example names published | Placeholders only ("Full name", "Song title") |

Test cases passed: long names (auto-fit, stays in safe area), empty subtitles (collapse), safe areas (96 px / 54 px), transparency (empty pixels alpha 0), reconnect (missed update caught by the 30 s re-sync), multiple devices (Take on one, Clear on another, both monitors follow), overlay refresh restores from the database, cue theme override, pinned version missing, invalid manifest rejected, rollback switch (`?graphics=off`), lyrics regression, phone layout. 36/36 with the schema applied. Without it, 34/35 pass: a device opened after a Take can't see what's on air (expected; nothing is stored).

## Not yet verified

- The live Supabase project (schema 95 must be run by hand; Claude's database access is refused).
- OBS itself: Browser Source rendering, cache refresh, font loading on the stream machine.
- Real tablets and phones on church wifi.

## Pending, by design

- Final textured lower thirds and logo integration for Christmas. The Christmas system is marked `provisional`. It uses the campaign plate texture and crown from `christmas/assets/` and no logo.
- The original prototype, original binary artwork and the approved silent V3 ident were not in this branch and have not been located in the repo. Campaign assets used are the ones already in `christmas/assets/`.
- Extensions: full-screen graphics, lyrics, scripture, stingers, sound, visual editor.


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

## Release guide and verification status (13 Dec 2026)

Team-facing guide: `control-room/releases/2026-12-broadcast-graphics/` (live at
`/control-room/releases/2026-12-broadcast-graphics/`). It carries the current verified / tested /
not-yet-live list, which supersedes the "Not yet verified" list above for the live database
(schemas 95 and 105 are applied, and the live console was checked in Chrome on 12 Dec).
Still not verified: idents and sound inside OBS, the OBS native stinger file in OBS, and idents
across real devices on church wifi.

## Lyrics and scripture (engine 1.2.0, branch lyrics-engine)

Implemented per the architecture review: layout guard in the original overlay; text treatments in
design systems 1.1.0; `textstage.js` and `textlive.js`; overlay opt-in `?text=engine` with fallback to
the original renderer; console *Lyrics & scripture* panel with per-song overrides, preview and fit
check; payload `text`, `slideIdx`, `slideCount`, `next`; live stage display `stage.html`.
Tested in the test copy: 16/16 text tests, graphics 41/41, idents 19/19, Sunday pack 42/42; fit sweep
of 20 to 60 character lines and 100 to 700 character verses through every treatment: no overflow,
nothing outside the frame. Not verified in OBS or on a TV.
