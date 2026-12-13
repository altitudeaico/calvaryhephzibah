# Control Room release guides

Permanent, versioned guides for Control Room updates. Live at
`https://calvaryhephzibah.co.uk/control-room/releases/`.

```
releases/
  index.html                      archive, newest first
  release.css                     shared styles (Calvary Standard: obsidian, bone, Calvary Red)
  release.js                      shared behaviour (contents highlighting, mobile menu, sliders, one video at a time)
  _template/index.html            starting point for a new guide
  2026-12-broadcast-graphics/     one folder per release, never renamed
    index.html
    shots/                        annotated screenshots, overlay captures, og.jpg (1200x630)
    demos/                        short MP4 demonstrations with poster JPGs
```

## Rules

- **One folder per release, named `YYYY-MM-<slug>`.** Never rename or delete one after it's published; links are shared with the team.
- **Release id** is `YYYY.MM` (add `.2` for a second release in the same month). Put it in the eyebrow, the top bar, `<meta name="release:id">` and the archive card.
- **Document only what is built.** Anything planned goes in "What's next" with the `Not built yet` tag. Anything not yet tried for real gets a one-line "Still being tested" note.
- **Genuine screenshots only.** Capture from the real Control Room. Use a test copy (simulated database) so nothing goes on the live broadcast. Never use mock-ups or AI images of the interface. Say in the caption where a capture came from.
- **Annotations** are numbered yellow circles on the image, with a matching `<ol class="legend">` underneath.
- **Plain, professional UK English** for adults with no technical background. Define each broadcast term on first use (lower third, ident, stinger, cue). No marketing language, no filler, no em dashes, nothing date-dependent such as "today".
- **Three parts:** What's new (purpose, benefits, visuals), How to use it (walkthroughs), Operational guidance (OBS, teamwork, troubleshooting, status, future).
- Keep the honest bits short: one line on anything not yet tested, and "Coming later" for anything not built.
- **Official logo** `assets/calvary-logo-roundel.png`, unchanged.
- Campaign styling is opt-in (for example `.xmas`). Don't change the shared tokens for one release.

## Adding a release

1. Copy `_template/` to `YYYY-MM-<slug>/` and fill in the sections. Delete any that don't apply.
2. Capture screenshots and demos into `shots/` and `demos/`. Keep MP4s short (H.264, `+faststart`, under about 3 MB each) with a poster JPG.
3. Add a card to the top of `index.html` and a short entry, linking to the guide, at the top of `../whats-new.html`.
4. Check at 390 px and 1440 px wide: no sideways scrolling, every image and video loads, every contents link lands on its section.

## How the 2026.12 captures were made

The screenshots and recordings were captured with Playwright against the real Control Room pages,
served locally with a simulated Supabase and loaded with the 13 Dec running order. The overlay
was captured with a transparent background over a neutral sample image. The ident demos were
recorded by stepping the ident player's clock frame by frame. The opening ident demo is the
approved campaign video, re-encoded at 1280×720.
