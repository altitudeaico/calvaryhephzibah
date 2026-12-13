# Lyrics and scripture: architecture review (phase 0)

Status: for review and creative approval. Nothing here is loaded by `overlay.html` or the console.

- Review page with assessment, target architecture, gap analysis, previews, plan, testing and rollback:
  published as a Claude artifact ("Lyrics and scripture: architecture review").
- Prototype renderer: `control-room/graphics/textstage.js`
- Lab: `control-room/graphics/lab/lyrics.html` (treatments in `lab/treatments.json`, real content in `lab/content.json`,
  genuine camera stills in `lab/stills/`).

Key findings from the current renderer with the live display settings (lyrics free-positioned at 53% x 84%, 125%):
lines over roughly 36 characters wrap; when both lines wrap the block runs off the bottom of the frame; the new
Broadcast Graphics lower thirds do not reserve space, so lyrics and lower thirds overlap; the scripture reference is red
on a red plate.

Proposed phases: 1 collision and clipping fix in the current overlay; 2 manifest v2 and text stage with parity tests;
3 parallel OBS source behind `?text=engine`; 4 console preview, overrides and a live stage display; 5 make default,
keep `?text=legacy`.
