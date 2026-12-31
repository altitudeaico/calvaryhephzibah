# HOPE 2027 · design system package 0.3.0 (the paper look)

An option, not the default. Calvary Hephzibah leads; HOPE is the theme for the year. Leadership approval of the full identity is pending.

## Rule one
Characters play between moments: openings, transitions, title cards and waiting screens. Never over lyrics, scripture, prayer, ministry or someone speaking. Name captions, lyrics and scripture are the same as 0.2.0.

## In the Control Room (Broadcast Graphics, Idents & transitions)
| Id | Use | Length |
|---|---|---|
| opening | Start of the broadcast, has music (turn Sound on) | 9.4 s |
| section | Title card: reading or sermon, editable | 4.2 s |
| section-praise | Title card: praise, testimony, editable | 4.2 s |
| river | Main transition | 1.8 s, cut at 900 ms |
| praise | Into praise or celebration | 1.8 s, cut at 900 ms |
| anchor | Into the sermon or the word for the year | 1.8 s, cut at 900 ms |
| eagle | Quick changes, announcements | 1.6 s, cut at 800 ms |
| stinger, anchor-wipe | Plain ones without characters | 1 s, cut at 500 ms |
| closing | End of the broadcast, editable line | 8 s |

The .webm files in idents/ also work as OBS stinger transitions (VP9 with alpha), with the cut times above.

## Screens (OBS Browser Source, 1920x1080)
screens/?screen= welcome · starting&to=21:30 · thanksgiving · midnight · newyear · back · thanks
Add &title= or &sub= to change the words (| for a new line). midnight counts to 00:00 UK time and turns into newyear by itself.

## Rebuild the transitions
idents/make.html?i=river has seek(seconds) for frame-by-frame export. stage.js is the shared engine, cast.js the characters.
