-- ──────────────────────────────────────────────────────────────────────────
-- CALVARY OS — Magic-link email mappings
-- Run in the Supabase SQL Editor for project: pfycvgbrsbecznkcikwt
-- https://supabase.com/dashboard/project/pfycvgbrsbecznkcikwt/sql/new
--
-- Maps a Calvary OS user id (from COS.users in calvary-os/shell.js) to the
-- email address that person uses for magic-link sign-in.
-- Only emails in this table (or the shell.js fallback, if this table has
-- not been created yet) can enter Calvary OS after a magic-link callback.
-- ──────────────────────────────────────────────────────────────────────────

create table if not exists public.cos_user_emails (
  user_id     integer primary key,
  email       text not null,
  updated_at  timestamptz not null default now(),
  constraint cos_user_emails_email_lowercase check (email = lower(email)),
  constraint cos_user_emails_email_format check (email ~* '^[^@]+@[^@]+\.[^@]+$')
);

create unique index if not exists cos_user_emails_email_uidx
  on public.cos_user_emails (email);

comment on table public.cos_user_emails is
  'Calvary OS magic-link allow-list: COS.users id → email.';

-- Keep updated_at current
create or replace function public.cos_user_emails_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  new.email = lower(new.email);
  return new;
end;
$$;

drop trigger if exists cos_user_emails_touch_updated_at_trigger on public.cos_user_emails;
create trigger cos_user_emails_touch_updated_at_trigger
  before insert or update on public.cos_user_emails
  for each row execute function public.cos_user_emails_touch_updated_at();

-- Private helper so admin RLS policies do not recurse on this table.
create schema if not exists private;

create or replace function private.cos_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.cos_user_emails
    where user_id in (1, 2)  -- Bolaji Olatoye, Pastor Shade Olatoye
      and email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function private.cos_is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.cos_is_admin() to authenticated;

alter table public.cos_user_emails enable row level security;

revoke all on table public.cos_user_emails from public, anon;
grant select, insert, update, delete on table public.cos_user_emails to authenticated;

drop policy if exists cos_user_emails_select_own on public.cos_user_emails;
create policy cos_user_emails_select_own
  on public.cos_user_emails
  for select
  to authenticated
  using (
    email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or (select private.cos_is_admin())
  );

drop policy if exists cos_user_emails_admin_insert on public.cos_user_emails;
create policy cos_user_emails_admin_insert
  on public.cos_user_emails
  for insert
  to authenticated
  with check ( (select private.cos_is_admin()) );

drop policy if exists cos_user_emails_admin_update on public.cos_user_emails;
create policy cos_user_emails_admin_update
  on public.cos_user_emails
  for update
  to authenticated
  using ( (select private.cos_is_admin()) )
  with check ( (select private.cos_is_admin()) );

drop policy if exists cos_user_emails_admin_delete on public.cos_user_emails;
create policy cos_user_emails_admin_delete
  on public.cos_user_emails
  for delete
  to authenticated
  using ( (select private.cos_is_admin()) );

-- Seed the operations lead so the first magic-link sign-in can succeed
-- before any other emails are added from the Admin page.
insert into public.cos_user_emails (user_id, email)
values (1, 'bolaji@calvaryhephzibah.co.uk')
on conflict (user_id) do update
  set email = excluded.email,
      updated_at = now();

-- Add the rest of the team from Admin → Users & access after signing in
-- with a magic link, or insert rows here:
-- insert into public.cos_user_emails (user_id, email) values
--   (2, 'shade@example.com')
-- on conflict (user_id) do update set email = excluded.email;
