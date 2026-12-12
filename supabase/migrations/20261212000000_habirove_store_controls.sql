-- Apply on staging first. Existing listings remain editorial unless an administrator
-- assigns a consistent non-personal publisher key to all rooms from an external source.
begin;
alter table public.properties add column if not exists publisher_key uuid;
comment on column public.properties.publisher_key is 'Random public grouping key. Never a Clerk identifier or contact detail. Reuse per external publisher.';
grant select (publisher_key) on public.properties to anon, authenticated;
grant insert (publisher_key), update (publisher_key) on public.properties to authenticated;
-- Existing admin-only write policies still apply.
create schema if not exists habirove_private;
revoke all on schema habirove_private from public,anon,authenticated;
create table habirove_private.deletion_requests (
  account_id text primary key check(length(account_id)>0),
  receipt uuid unique not null default gen_random_uuid(),
  submitted_at timestamptz not null default now()
);
create table habirove_private.listing_reports(
  receipt uuid primary key default gen_random_uuid(),
  room_id text not null, publisher_key uuid, reason text not null,
  received_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','review','resolved'))
);
alter table habirove_private.deletion_requests enable row level security;
alter table habirove_private.listing_reports enable row level security;
revoke all on all tables in schema habirove_private from public,anon,authenticated;
create function public.request_account_deletion() returns uuid
language plpgsql security definer set search_path = '' as $$
declare subject text := auth.jwt()->>'sub'; ref uuid;
begin
  if coalesce(length(subject),0)=0 then raise exception 'Sign in again'; end if;
  insert into habirove_private.deletion_requests(account_id) values(subject)
    on conflict(account_id) do nothing;
  select receipt into ref from habirove_private.deletion_requests where account_id=subject;
  return ref;
end; $$;
revoke all on function public.request_account_deletion() from public,anon,authenticated;
grant execute on function public.request_account_deletion() to authenticated;
create function public.report_housing_listing(p_room text,p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare ref uuid; publisher uuid;
begin
 if p_reason is null or p_reason not in ('fee','withdrawn','harassment','content','publisher') then raise exception 'Choose a reason'; end if;
 if p_room is null or length(p_room)>80 then raise exception 'Unknown room'; end if;
 select p.publisher_key into publisher from public.properties p
  where p.id::text=p_room and p.monthly_rent is not null and p.is_sold is false;
 if not found then raise exception 'Room is no longer public'; end if;
 -- Coalesce identical reports within one hour. This records flags, not distinct reporters.
 perform pg_advisory_xact_lock(hashtext(p_room),hashtext(p_reason));
 select receipt into ref from habirove_private.listing_reports
  where room_id=p_room and reason=p_reason and received_at>now()-interval '1 hour' and status='new'
  order by received_at desc limit 1;
 if ref is null then
  insert into habirove_private.listing_reports(room_id,publisher_key,reason) values(p_room,publisher,p_reason)
   returning receipt into ref;
 end if;
 return ref;
end; $$;
revoke all on function public.report_housing_listing(text,text) from public,anon,authenticated;
grant execute on function public.report_housing_listing(text,text) to anon,authenticated;
create index listing_reports_inbox on habirove_private.listing_reports(status,received_at);
create index listing_reports_dedupe on habirove_private.listing_reports(room_id,reason,received_at desc);
commit;
