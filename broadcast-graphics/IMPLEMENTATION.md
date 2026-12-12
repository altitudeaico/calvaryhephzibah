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
