-- Migration 002 – run once in Supabase → SQL Editor → New query → Run.
-- 1. Stores the fee on each application when it is submitted (a "fee snapshot"),
--    so later price changes on the event do not change what a trader owes.
-- 2. Approving (with a pitch) and rejecting now happen in ONE database transaction:
--    either everything is saved or nothing is, so an application can no longer be
--    "approved" without its stall if the pitch is already taken.

-- ---------- 1. Fee snapshot ----------

alter table public.applications add column if not exists fee_amount numeric(8,2);

-- Fill in the fee for applications that were submitted before this column existed.
update public.applications a
set fee_amount = (t.value ->> 'fee')::numeric * greatest(1, coalesce(array_length(a.sessions, 1), 1))
from public.events e, jsonb_array_elements(e.stall_types) t
where a.event_id = e.id and t.value ->> 'id' = a.stall_type and a.fee_amount is null;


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

-- ---------- 2. Atomic decisions ----------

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
