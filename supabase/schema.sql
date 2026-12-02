-- Market & event platform – database schema
-- Run this once in Supabase → SQL Editor → New query → Run.
-- The design is generic: each row in "events" is one market or event, so the same site
-- can run the Paisley Christmas Market, an Easter fair, a craft fair, etc.

-- ---------- Tables ----------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  role        text not null default 'trader' check (role in ('trader', 'admin')),
  created_at  timestamptz not null default now()
);

create table if not exists public.categories (
  id    serial primary key,
  name  text not null unique
);

-- One row per market / event. sessions, stall_types and layout make it reusable.
create table if not exists public.events (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name                  text not null,
  tagline               text,
  description           text,
  location              text not null,
  lat                   double precision,
  lon                   double precision,
  starts_on             date not null,
  ends_on               date not null,
  opening_hours         text,
  application_deadline  date,
  -- [{ "id": "2026-12-04", "label": "Fri 4 – Sun 6 December" }, ...]
  sessions              jsonb not null default '[]',
  -- [{ "id": "small", "label": "Small table (2 m)", "fee": 60 }, ...]
  stall_types           jsonb not null default '[]',
  -- floor plan grid: { "rows": ["A","B","C"], "cols": 8 }
  layout                jsonb not null default '{"rows":["A","B","C"],"cols":8}',
  payment_link          text,
  is_published          boolean not null default true,
  created_at            timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table if not exists public.applications (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references public.events (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  business_name   text not null check (char_length(business_name) between 2 and 80),
  category_id     int  not null references public.categories (id),
  description     text not null check (char_length(description) between 20 and 600),
  contact_email   text not null,
  phone           text,
  website         text,
  stall_type      text not null,
  needs_power     boolean not null default false,
  sessions        text[] not null default '{}',
  status          text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  payment_status  text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'waived')),
  fee_amount      numeric(8,2),          -- fee calculated by the server when the application is submitted
  admin_note      text,
  consent_at      timestamptz not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.stalls (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references public.events (id) on delete cascade,
  application_id  uuid unique references public.applications (id) on delete cascade,
  name            text not null,
  category_id     int  not null references public.categories (id),
  description     text not null,
  pitch_code      text,
  is_published    boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (event_id, pitch_code)
);

-- Programme of the event (organiser input): music, Santa's grotto, lights switch-on...
create table if not exists public.schedule_items (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events (id) on delete cascade,
  starts_at    timestamptz not null,
  title        text not null,
  description  text,
  place        text,
  created_at   timestamptz not null default now()
);

-- Messages from the organisers to traders of an event.
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  title       text not null,
  body        text not null,
  created_at  timestamptz not null default now()
);

-- ---------- Seed data ----------

insert into public.categories (name) values
  ('Food & Drink'),
  ('Crafts & Gifts'),
  ('Decorations'),
  ('Clothing & Accessories'),
  ('Entertainment')
on conflict (name) do nothing;

insert into public.events
  (slug, name, tagline, description, location, lat, lon, starts_on, ends_on, opening_hours,
   application_deadline, sessions, stall_types, layout)
values
  ('paisley-christmas-2026',
   'Paisley Christmas Market',
   'Mulled wine, handmade gifts and festive lights by Paisley Abbey',
   'Wooden chalets around Paisley Abbey, local makers, hot food and live music over three weekends in December. Free to visit.',
   'Abbey Close, Paisley PA1 1JF', 55.8452, -4.4236,
   '2026-12-04', '2026-12-20',
   'Fri 16:00–21:00 · Sat 11:00–21:00 · Sun 11:00–18:00',
   '2026-12-17',
   '[{"id":"wk1","label":"Fri 4 – Sun 6 December"},{"id":"wk2","label":"Fri 11 – Sun 13 December"},{"id":"wk3","label":"Fri 18 – Sun 20 December"}]',
   '[{"id":"small","label":"Small table (2 m)","fee":60},{"id":"standard","label":"Standard chalet (3 m)","fee":120},{"id":"large","label":"Large chalet (4.5 m)","fee":180}]',
   '{"rows":["A","B","C"],"cols":8}'),
  ('paisley-easter-2027',
   'Paisley Easter Fair',
   'Spring crafts, food and family fun in the town centre',
   'A one-weekend spring fair using the same booking system as the Christmas market.',
   'County Square, Paisley PA1 1BN', 55.8466, -4.4236,
   '2027-03-27', '2027-03-28',
   'Sat–Sun 10:00–17:00',
   '2027-03-01',
   '[{"id":"sat","label":"Saturday 27 March"},{"id":"sun","label":"Sunday 28 March"}]',
   '[{"id":"pitch","label":"Market pitch (3 m)","fee":40},{"id":"gazebo","label":"Gazebo (3 m × 3 m)","fee":70}]',
   '{"rows":["A","B"],"cols":6}')
on conflict (slug) do nothing;

insert into public.schedule_items (event_id, starts_at, title, description, place)
select e.id, v.starts_at::timestamptz, v.title, v.description, v.place
from public.events e,
  (values
    ('2026-12-04 17:00+00', 'Christmas lights switch-on', 'The market opens with a countdown and carol singers.', 'Abbey Close stage'),
    ('2026-12-05 12:00+00', 'Santa''s grotto opens', 'Free visits for children, every Saturday and Sunday 12:00–16:00.', 'Next to pitch C1'),
    ('2026-12-12 18:00+00', 'Live music: Paisley Brass Band', 'Christmas classics on the main stage.', 'Abbey Close stage'),
    ('2026-12-19 15:00+00', 'Gingerbread decorating workshop', 'Booking on the day at the information chalet.', 'Information chalet')
  ) as v(starts_at, title, description, place)
where e.slug = 'paisley-christmas-2026'
  and not exists (select 1 from public.schedule_items s where s.event_id = e.id);

-- ---------- Create a profile for every new user ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Helpers ----------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- GDPR right to erasure: a user deletes their own account (profile, applications cascade).
create or replace function public.delete_my_account()
returns void
language sql
security definer set search_path = public
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- Row Level Security ----------

alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.events         enable row level security;
alter table public.applications   enable row level security;
alter table public.stalls         enable row level security;
alter table public.schedule_items enable row level security;
alter table public.announcements  enable row level security;

-- profiles
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- categories
drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read" on public.categories for select using (true);

-- events
drop policy if exists "events: public reads published" on public.events;
create policy "events: public reads published" on public.events
  for select using (is_published or public.is_admin());
drop policy if exists "events: admin writes" on public.events;
create policy "events: admin writes" on public.events
  for all using (public.is_admin()) with check (public.is_admin());

-- applications
drop policy if exists "applications: read own or admin" on public.applications;
create policy "applications: read own or admin" on public.applications
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "applications: trader inserts own" on public.applications;
create policy "applications: trader inserts own" on public.applications
  for insert with check (user_id = auth.uid() and status = 'pending' and payment_status = 'unpaid');
drop policy if exists "applications: admin updates" on public.applications;
create policy "applications: admin updates" on public.applications
  for update using (public.is_admin());
drop policy if exists "applications: delete own pending or admin" on public.applications;
create policy "applications: delete own pending or admin" on public.applications
  for delete using ((user_id = auth.uid() and status = 'pending') or public.is_admin());

-- stalls
drop policy if exists "stalls: public reads published" on public.stalls;
create policy "stalls: public reads published" on public.stalls
  for select using (is_published or public.is_admin());
drop policy if exists "stalls: admin writes" on public.stalls;
create policy "stalls: admin writes" on public.stalls
  for all using (public.is_admin()) with check (public.is_admin());

-- schedule
drop policy if exists "schedule: public read" on public.schedule_items;
create policy "schedule: public read" on public.schedule_items for select using (true);
drop policy if exists "schedule: admin writes" on public.schedule_items;
create policy "schedule: admin writes" on public.schedule_items
  for all using (public.is_admin()) with check (public.is_admin());

-- announcements: traders with an application for that event, and admins
drop policy if exists "announcements: traders of event or admin" on public.announcements;
create policy "announcements: traders of event or admin" on public.announcements
  for select using (
    public.is_admin()
    or exists (select 1 from public.applications a where a.event_id = announcements.event_id and a.user_id = auth.uid())
  );
drop policy if exists "announcements: admin writes" on public.announcements;
create policy "announcements: admin writes" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Grants ----------
-- New Supabase projects do not expose tables to the Data API automatically.
-- These grants let the website use the tables; Row Level Security above still decides which rows.

grant usage on schema public to anon, authenticated;

grant select on public.categories, public.events, public.stalls, public.schedule_items
  to anon, authenticated;

grant select on public.profiles to authenticated;
grant select, insert, update, delete on
  public.applications, public.announcements, public.stalls,
  public.schedule_items, public.events
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- Stripe webhook (server only, secret key): read an application and mark its fee as paid.
grant usage on schema public to service_role;
grant select, update on public.applications to service_role;

-- ---------- Fee snapshot ----------

-- The fee is always calculated by the database from the event's prices, never taken from the browser.
create or replace function public.set_application_fee()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  select (t.value ->> 'fee')::numeric * greatest(1, coalesce(array_length(new.sessions, 1), 1))
  into new.fee_amount
  from public.events e, jsonb_array_elements(e.stall_types) t
  where e.id = new.event_id and t.value ->> 'id' = new.stall_type;
  return new;
end;
$$;

drop trigger if exists applications_set_fee on public.applications;
create trigger applications_set_fee
  before insert on public.applications
  for each row execute function public.set_application_fee();

-- ---------- Atomic decisions (approve with pitch / reject) ----------

create or replace function public.approve_application(p_id uuid, p_note text, p_pitch text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  app public.applications;
  ev  public.events;
begin
  if not public.is_admin() then
    raise exception 'Only organisers can approve applications.';
  end if;

  select * into app from public.applications where id = p_id for update;
  if not found then raise exception 'Application not found.'; end if;
  select * into ev from public.events where id = app.event_id;

  -- The pitch must exist on this event's site plan, e.g. A1 … C8.
  if p_pitch is not null and not (
       upper(left(p_pitch, 1)) in (select jsonb_array_elements_text(ev.layout -> 'rows'))
       and substring(p_pitch from 2) ~ '^[0-9]+$'
       and substring(p_pitch from 2)::int between 1 and coalesce((ev.layout ->> 'cols')::int, 8)
     ) then
    raise exception 'Pitch % is not on the site plan for this event.', p_pitch;
  end if;

  -- The pitch must be free (another stall at the same event may not use it).
  if p_pitch is not null and exists (
       select 1 from public.stalls s
       where s.event_id = app.event_id and s.pitch_code = p_pitch
         and s.application_id is distinct from app.id) then
    raise exception 'Pitch % is already taken. Choose another pitch.', p_pitch;
  end if;

  update public.applications
  set status = 'approved', admin_note = p_note, updated_at = now()
  where id = p_id;

  insert into public.stalls (event_id, application_id, name, category_id, description, pitch_code, is_published)
  values (app.event_id, app.id, app.business_name, app.category_id, app.description, p_pitch, true)
  on conflict (application_id) do update
    set pitch_code = excluded.pitch_code, name = excluded.name,
        category_id = excluded.category_id, description = excluded.description, is_published = true;
end;
$$;

create or replace function public.reject_application(p_id uuid, p_note text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only organisers can reject applications.';
  end if;
  update public.applications
  set status = 'rejected', admin_note = p_note, updated_at = now()
  where id = p_id;
  if not found then raise exception 'Application not found.'; end if;
  delete from public.stalls where application_id = p_id;
end;
$$;

revoke all on function public.approve_application(uuid, text, text) from public, anon;
revoke all on function public.reject_application(uuid, text) from public, anon;
grant execute on function public.approve_application(uuid, text, text) to authenticated;
grant execute on function public.reject_application(uuid, text) to authenticated;

-- ---------- Make yourself an admin (run after signing up on the site) ----------
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'YOUR-EMAIL');
