# HOPE 2027 · design system package 0.2.0

Provisional, awaiting sign-off. Not the default, and no production is pinned to it.
Calvary Hephzibah is the brand; HOPE 2027 is the theme for the year. The brand rules in `../0.1.0/README.md` still apply.

## Idents and transitions (Control Room, Broadcast Graphics)

| Id | Use | Length |
|---|---|---|
| opening | Start of the broadcast. Church first, then HOPE | 7 s |
| theme | Short HOPE ident, church named underneath | 3.6 s |
| section | Reading, song or sermon card, editable text | 3 s |
| stinger | Oval transition, the main one | 1 s, cut at 500 ms |
| bands | Colour bands, for praise or announcements | 1 s, cut at 500 ms |
| anchor-wipe | Large anchor, for main moments | 1 s, cut at 500 ms |
| closing | Church name and service time, HOPE small | 6 s |

`idents/stinger-obs.webm` is the oval transition for OBS (VP9 with alpha, transition point 500 ms).

## Screens (OBS Browser Source, 1920x1080)

`screens/?screen=welcome` · `screens/?screen=starting&to=21:30` (UK time) · `screens/?screen=back` · `screens/?screen=thanks`

Add `&title=` or `&sub=` to change the words. The countdown changes to "We're about to start" at zero.

## Files

Marks load from `../0.1.0/brand/`. `brand/hope-2027-emblem-large.*` is the same emblem redrawn with clean curves for large sizes.
