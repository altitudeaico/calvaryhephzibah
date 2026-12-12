-- ============================================================
-- 95_broadcast_graphics.sql
-- Calvary Broadcast Graphics Engine V1 — permanent capability.
--
-- Safe to run more than once (add/create IF NOT EXISTS, insert ON CONFLICT DO NOTHING).
-- No deletes. Run in the Supabase SQL editor for project pfycvgbrsbecznkcikwt.
--
-- 1. control_room_live.graphics       on-air broadcast graphic (Take / Clear)
-- 2. control_room_productions         per-service theme (pinned id@version), cue overrides, cues made live
-- 3. control_room_design_systems      home for future in-app / AI-generated design system packages
--                                     (built-in systems ship as files in control-room/graphics/systems/)
-- 4. Christmas Carol Service production (13 Dec 2026) set to the Christmas at Calvary 2026 system
-- ============================================================

-- 1. live state
alter table control_room_live
  add column if not exists graphics jsonb not null default '{"show":false}'::jsonb;

-- 2. productions
create table if not exists control_room_productions (
  service_date date primary key,
  title        text,
  system       text not null default 'calvary-standard@1.0.0',   -- design system ref: id@version
  overrides    jsonb not null default '{}'::jsonb,               -- { cueId: { type, fields, position, system, hidden } }
  custom       jsonb not null default '[]'::jsonb,               -- [ { id, type, fields, position, system, hidden } ]
  updated_at   timestamptz not null default now(),
  updated_by   text
);

-- 3. design system packages, versioned. Declarative manifest only (no CSS, no code);
--    the engine validates every manifest before use (graphics/engine.js validateManifest).
create table if not exists control_room_design_systems (
  id          text not null,                 -- e.g. 'easter-2027'
  version     text not null,                 -- semver, e.g. '1.0.0'
  name        text not null,
  kind        text not null default 'standard' check (kind in ('standard','event')),
  manifest    jsonb not null,                -- same shape as graphics/systems/<id>/<version>/system.json
  status      text not null default 'draft' check (status in ('draft','published','archived')),
  source      text,                          -- 'manual' | 'ai' | 'import'
  created_at  timestamptz not null default now(),
  created_by  text,
  primary key (id, version)
);

-- access (matches the rest of the Control Room: anon key, RLS off on operational tables)
alter table control_room_productions    disable row level security;
alter table control_room_design_systems disable row level security;
grant select, insert, update on control_room_live           to anon;
grant select, insert, update on control_room_productions    to anon;
grant select, insert, update on control_room_design_systems to anon;

-- 4. Carol Service production
insert into control_room_productions (service_date, title, system, updated_by)
values ('2026-12-13', 'Christmas Carol Service', 'christmas-2026@1.0.0', 'schema 95')
on conflict (service_date) do nothing;

notify pgrst, 'reload schema';

-- check
select (select count(*) from information_schema.columns
         where table_name = 'control_room_live' and column_name = 'graphics') as live_graphics_column,
       (select system from control_room_productions where service_date = '2026-12-13') as carol_service_system;
