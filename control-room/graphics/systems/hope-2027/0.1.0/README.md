# HOPE 2027 · design system package 0.1.0

The single source for the HOPE 2027 identity across the Control Room, social content, thumbnails, reels, carousels and announcements. Pastor Shade's word for 2027 is hope. The Word of GOD is the main character; this identity supports it.

Status: **provisional**. The master marks are a candidate built from the selected concept (reference 01) and need Bolaji's sign-off before they become production assets. Leadership approval of the full identity is still pending. This package is registered in `systems/index.json` but is not the default and no production is pinned to it.

## What is in here

| Path | What it is |
|---|---|
| `system.json` | Control Room package (schema `calvary.design-system/1`): palette, type, lower-third bar with the emblem, idents (opening, section, anchor wipe, closing), text treatments for lyrics and scripture. Validates with `validateManifest`. |
| `brand/*.svg` | Master marks: wordmark light, reverse, mono Obsidian, mono Bone; HOPE without the year (light, reverse); emblem (colour, mono Obsidian, mono Bone); letters-only layers used by the reveal motion. |
| `brand/*.png` | Raster exports of the marks the Control Room loads. |
| `brand/hope-2027.tokens.json` | Machine-readable tokens (colour, type, layout, formats, motion) and the master file list. |
| `reference/` | Reference 01 and the side-by-side check of the master against it. |
| `DESIGN-SYSTEM-v0.1-handover.md` | The handover this package implements (ChatGPT, 21 Dec 2026). The rules live there. |

## How the master marks were made

- H and E: exact rectangles from edges measured on reference 01.
- The O: a true ellipse fitted to the reference oval.
- The anchor: traced from the left half of the reference and mirrored, so it is symmetrical.
- P and 2027: traced from the reference.

No new shapes were drawn. The comparison board in `reference/` shows the master over the reference.

## Rules carried into the package

- Colours: Obsidian #0B0B0E, Calvary Red #D0441C, Bone #F4EFE6 (core); Deep Red #A83216 for small accent text on light; Paper #FFFDF8 for long reading.
- Type: Inter Tight 800 and 900 for headlines (sentence case), 500 to 700 for supporting text. Anton only for short emphatic reel lines. Instrument Serif Italic only as an occasional supporting line.
- Lyrics never carry the emblem. Scripture slides may.
- Small text is never set in Calvary Red on dark or light; Bone, Obsidian or Deep Red instead.
- Divine names in capitals (GOD, JESUS, LORD, HIM, HIS, HE); scripture quoted in the named version, checked.
- Only verified spoken words go in a quote with a preacher's name.

## Changing it

Never overwrite a version. Copy to `hope-2027/0.2.0/`, change it, add a changelog line, register it in `systems/index.json`.
