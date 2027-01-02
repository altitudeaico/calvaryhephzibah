# Calvary OS: Rehearsal Studio

Worship team workflow for ingesting songs and ideas, building arrangements, rehearsing, and running Sunday Performance Mode.

## What's here

| File | Purpose |
|------|---------|
| `index.html` | Rehearsal Studio landing page: sets, arrangements, song library |
| `ingest.html` | Fast intake for song ideas, chord charts, and single audio clips |
| `reference.html` | Manual reference importer (reference MP3 + 7 stems + sections) |
| `arrangement.html` | Arrangement builder for stem songs and chart songs |
| `practice.html` | Musician practice view with stems or synth backing |
| `performance.html` | Stage-ready Performance Mode for iPad or laptop |
| `song.html` | Song hub |
| `set.html` / `set-view.html` | Set builder and team view |
| `lib/chart.js` | Chart parsing, key transposition, bar timing |
| `lib/backing-engine.js` | Browser synth backing for chart and idea songs |
| `lib/performance-engine.js` | Looping, queued section jumps, click, cues, split L/R |
| `lib/studio-store.js` | Schema-aware save and load helpers |
| `rehearsal-schema.sql` | Original Supabase schema |
| `migrations/` | Additive SQL migrations |

## Sunday workflow

1. **Ingest.** Open Rehearsal Studio and tap **Ingest song or idea**. Paste a chart, add key, BPM, time signature, and vocal range. A voice memo is optional. Full Moises stem import stays on **Import stems**.
2. **Arrange.** Open the new arrangement, order sections, add repeats and energy notes, then save.
3. **Hear the band.** Chart songs play a browser backing: keys, pad, bass, and light drums. Stem songs keep the 7-stem mixer and stage presets.
4. **Change key.** Use the key chips. Synth parts transpose immediately. Stem songs use the existing SoundTouch variant pipeline.
5. **Performance Mode.** Open Stage from practice, the arrangement builder, or the set view. Tap a pad to queue the next section on the bar. Tap Loop to hold the current section. Use Split L/R when click and cues should go to in-ears and backing to the room.
6. **Sunday Pack.** Export a stereo mix or a split L/R WAV for offline backup.

## Chart paste format

```
Intro | 4 | C G Am F | soft
Verse 1 | 8 | C G Am F | steady
Chorus | 8 | F C G Am | lift
Bridge | 8 | Am F C G | build
```

You can also paste:

```
[Verse 1]
C G Am F
[Chorus]
F C G Am
```

## Setup

### 1. Original schema

If this is a new project, run `rehearsal-schema.sql` in the Supabase SQL editor for project `pfycvgbrsbecznkcikwt`, then run any later files in `migrations/` in date order.

### 2. Song ideas and Performance Mode migration

Run `migrations/2027-01-02-song-ideas-performance.sql`.

This adds optional columns on `rs_songs`, `rs_arrangements`, and `rs_arrangement_sections`. The pages still work if the migration has not been run: chart data is stored in song lyrics, section notes, and the browser.

### 3. Storage bucket

Bucket name: `rehearsal-studio`. Public for v1. Used by stem import, voice memos, and pitch variants.

## Access

Admin and lead users can ingest, arrange, and export. Team members with worship access can rehearse and open Performance Mode.

## Existing stem path

The Moises workflow is unchanged:

1. Separate 7 stems in Moises
2. Upload them on `reference.html`
3. Chop sections, build the arrangement, practise, then open Stage

*Updated: January 2027*
