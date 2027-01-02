-- Migration: song ideas, chart blueprints, and Performance Mode fields
-- Date: 2027-01-02
-- Scope: additive only. Existing rehearsal pages keep working if this
--        has not been run yet. The UI stores extra chart data in
--        rs_sections.notes and localStorage until these columns exist.
--
-- Run in the Supabase SQL editor:
--   https://supabase.com/dashboard/project/pfycvgbrsbecznkcikwt/sql/new

-- Songs: distinguish original ideas from existing titles, and keep a
-- vocal range plus a chart blueprint for synth playback.
ALTER TABLE public.rs_songs
  ADD COLUMN IF NOT EXISTS kind text DEFAULT 'song',
  ADD COLUMN IF NOT EXISTS intake_mode text,
  ADD COLUMN IF NOT EXISTS vocal_range text,
  ADD COLUMN IF NOT EXISTS chart_json jsonb;

COMMENT ON COLUMN public.rs_songs.kind IS
  'song = existing title, idea = original Calvary sketch or voice memo.';
COMMENT ON COLUMN public.rs_songs.intake_mode IS
  'stems | chart | audio | idea. How this title first entered the library.';
COMMENT ON COLUMN public.rs_songs.vocal_range IS
  'Target vocal range, e.g. A3-D5.';
COMMENT ON COLUMN public.rs_songs.chart_json IS
  'Section blueprint: [{label, bars, repeats, chords, energy}].';

-- Arrangements: playback source, vocal range, and saved mix.
ALTER TABLE public.rs_arrangements
  ADD COLUMN IF NOT EXISTS playback_mode text DEFAULT 'stems',
  ADD COLUMN IF NOT EXISTS vocal_range text,
  ADD COLUMN IF NOT EXISTS mix_json jsonb;

COMMENT ON COLUMN public.rs_arrangements.playback_mode IS
  'stems = Moises stem channels, synth = browser backing from the chart.';
COMMENT ON COLUMN public.rs_arrangements.vocal_range IS
  'Vocal range for this arrangement, shown on stage.';
COMMENT ON COLUMN public.rs_arrangements.mix_json IS
  'Saved mute, solo, and volume per instrument channel.';

-- Arrangement slots can carry chart fields even when they still point
-- at a blueprint section created during ingest.
ALTER TABLE public.rs_arrangement_sections
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS bars integer,
  ADD COLUMN IF NOT EXISTS repeats integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS chords text,
  ADD COLUMN IF NOT EXISTS energy_note text;

COMMENT ON COLUMN public.rs_arrangement_sections.label IS
  'Display label when the slot is not only a reference chop.';
COMMENT ON COLUMN public.rs_arrangement_sections.bars IS
  'Bar count for chart-based slots.';
COMMENT ON COLUMN public.rs_arrangement_sections.repeats IS
  'How many times this slot repeats in the arrangement.';
COMMENT ON COLUMN public.rs_arrangement_sections.chords IS
  'Chord map for this slot, used by the synth backing engine.';
COMMENT ON COLUMN public.rs_arrangement_sections.energy_note IS
  'Dynamic or energy direction, e.g. build, drop, half-time.';

-- References imported as charts or ideas have no stem files.
-- source_type already accepts free text, so chart / idea / audio are valid.
COMMENT ON COLUMN public.rs_references.source_type IS
  'youtube | upload | chart | idea | audio';
