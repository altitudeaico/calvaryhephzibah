-- 105_broadcast_idents.sql · applied 13 Dec 2026 via the Supabase connector.
-- On-air ident / transition stinger state for the Broadcast Graphics Engine (graphics/idents.js).
-- { play, play_id, started_at, by, system, ident, texts:{eyebrow,title,sub}, sound:{on,volume} }
alter table control_room_live add column if not exists ident jsonb not null default '{"play":false}'::jsonb;
grant select, insert, update on control_room_live to anon;
notify pgrst, 'reload schema';
