-- Habirove MealPass: public meal discovery and private customer subscription records.
-- Apply this migration to the intended Supabase project before deploying the app.
begin;

create table if not exists public.meal_offerings (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null check (char_length(btrim(provider_name)) between 2 and 100),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 600),
  service_area text not null check (char_length(btrim(service_area)) between 2 and 120),
  service_areas text[] not null default '{}',
  meal_period text not null check (meal_period in ('lunch', 'dinner', 'both')),
  dietary_type text not null default 'veg'
    check (dietary_type in ('veg', 'non_veg', 'mixed', 'vegan')),
  price_per_meal numeric(8,2) not null check (price_per_meal > 0 and price_per_meal <= 2000),
  meals_per_cycle integer not null check (meals_per_cycle between 1 and 120),
  billing_cycle text not null default 'monthly'
    check (billing_cycle in ('weekly', 'monthly')),
  included_items text[] not null default '{}',
  portion_description text not null default '' check (char_length(portion_description) <= 300),
  delivery_window text not null default '' check (char_length(delivery_window) <= 120),
  pause_cutoff_hours smallint not null default 12
    check (pause_cutoff_hours between 0 and 72),
  image_url text check (image_url is null or image_url ~ '^https://'),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists meal_offerings_active_area_idx
  on public.meal_offerings (is_active, service_area)
  where is_active is true;

alter table public.meal_offerings enable row level security;

drop policy if exists "Public can read active meal offerings" on public.meal_offerings;
create policy "Public can read active meal offerings"
  on public.meal_offerings
  for select
  to anon, authenticated
  using (is_active is true);

drop policy if exists "Habirove admins manage meal offerings" on public.meal_offerings;
create policy "Habirove admins manage meal offerings"
  on public.meal_offerings
  for all
  to authenticated
  using (
    exists (
      select 1 from public.users admin_user
      where admin_user.clerk_id = (select auth.jwt()->>'sub')
        and admin_user.is_admin is true
    )
  )
  with check (
    exists (
      select 1 from public.users admin_user
      where admin_user.clerk_id = (select auth.jwt()->>'sub')
        and admin_user.is_admin is true
    )
  );

grant select on public.meal_offerings to anon, authenticated;
grant insert, update, delete on public.meal_offerings to authenticated;

create table if not exists public.meal_subscription_requests (
  id uuid primary key default gen_random_uuid(),
  user_clerk_id text not null check (char_length(user_clerk_id) between 1 and 255),
  offering_id uuid not null references public.meal_offerings(id) on delete restrict,
  offering_title_snapshot text not null,
  provider_name_snapshot text not null,
  service_area_snapshot text not null,
  price_per_meal_snapshot numeric(8,2) not null check (price_per_meal_snapshot > 0),
  meals_per_cycle_snapshot integer not null check (meals_per_cycle_snapshot between 1 and 120),
  billing_cycle_snapshot text not null check (billing_cycle_snapshot in ('weekly', 'monthly')),
  meal_period_snapshot text not null
    check (meal_period_snapshot in ('lunch', 'dinner', 'both')),
  dietary_type_snapshot text not null
    check (dietary_type_snapshot in ('veg', 'non_veg', 'mixed', 'vegan')),
  included_items_snapshot text[] not null default '{}',
  portion_description_snapshot text not null default '',
  delivery_window_snapshot text not null default '',
  pause_cutoff_hours_snapshot smallint not null default 12
    check (pause_cutoff_hours_snapshot between 0 and 72),
  start_date date not null,
  delivery_address text not null check (char_length(btrim(delivery_address)) between 8 and 300),
  instructions text check (instructions is null or char_length(instructions) <= 500),
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'active', 'paused', 'ended', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists meal_subscription_requests_user_created_idx
  on public.meal_subscription_requests (user_clerk_id, created_at desc);

create unique index if not exists meal_subscription_one_open_request_per_plan_idx
  on public.meal_subscription_requests (user_clerk_id, offering_id)
  where status in ('requested', 'accepted', 'active');

alter table public.meal_subscription_requests enable row level security;

drop policy if exists "Customers read their meal subscription requests" on public.meal_subscription_requests;
create policy "Customers read their meal subscription requests"
  on public.meal_subscription_requests
  for select
  to authenticated
  using (user_clerk_id = (select auth.jwt()->>'sub'));

grant select on public.meal_subscription_requests to authenticated;

create table if not exists public.meal_subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null
    references public.meal_subscription_requests(id) on delete cascade,
  user_clerk_id text not null check (char_length(user_clerk_id) between 1 and 255),
  event_type text not null
    check (event_type in ('pause_requested', 'resume_requested', 'delivery_issue', 'delivery_confirmed')),
  service_date date not null,
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists meal_subscription_events_user_created_idx
  on public.meal_subscription_events (user_clerk_id, created_at desc);

create unique index if not exists meal_subscription_events_unique_pause_date_idx
  on public.meal_subscription_events (subscription_id, event_type, service_date)
  where event_type in ('pause_requested', 'resume_requested');

alter table public.meal_subscription_events enable row level security;

drop policy if exists "Customers read their own meal events" on public.meal_subscription_events;
create policy "Customers read their own meal events"
  on public.meal_subscription_events
  for select
  to authenticated
  using (user_clerk_id = (select auth.jwt()->>'sub'));

grant select on public.meal_subscription_events to authenticated;

create or replace function public.request_meal_subscription(
  p_offering_id uuid,
  p_start_date date,
  p_delivery_address text,
  p_instructions text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor text := auth.jwt()->>'sub';
  offering record;
  request_id uuid;
begin
  if coalesce(pg_catalog.length(actor), 0) = 0 then
    raise exception 'Sign in to request a meal subscription'
      using errcode = '42501';
  end if;

  if p_start_date is null
    or p_start_date < current_date
    or p_start_date > current_date + 60 then
    raise exception 'Choose a start date within the next 60 days'
      using errcode = '22023';
  end if;

  if p_delivery_address is null
    or pg_catalog.length(pg_catalog.btrim(p_delivery_address)) < 8
    or pg_catalog.length(p_delivery_address) > 300 then
    raise exception 'Enter a delivery address between 8 and 300 characters'
      using errcode = '22023';
  end if;

  if p_instructions is not null and pg_catalog.length(p_instructions) > 500 then
    raise exception 'Delivery instructions must be 500 characters or fewer'
      using errcode = '22023';
  end if;

  select
    id, provider_name, title, service_area,
    price_per_meal, meals_per_cycle, billing_cycle,
    meal_period, dietary_type, included_items, portion_description,
    delivery_window, pause_cutoff_hours
  into offering
  from public.meal_offerings
  where id = p_offering_id
    and is_active is true;

  if not found then
    raise exception 'This meal plan is no longer available'
      using errcode = 'P0002';
  end if;

  insert into public.meal_subscription_requests (
    user_clerk_id, offering_id, offering_title_snapshot,
    provider_name_snapshot, service_area_snapshot,
    price_per_meal_snapshot, meals_per_cycle_snapshot,
    billing_cycle_snapshot, meal_period_snapshot, dietary_type_snapshot,
    included_items_snapshot, portion_description_snapshot,
    delivery_window_snapshot, pause_cutoff_hours_snapshot,
    start_date, delivery_address, instructions, status
  ) values (
    actor, offering.id, offering.title,
    offering.provider_name, offering.service_area,
    offering.price_per_meal, offering.meals_per_cycle,
    offering.billing_cycle, offering.meal_period, offering.dietary_type,
    offering.included_items, offering.portion_description,
    offering.delivery_window, offering.pause_cutoff_hours,
    p_start_date, pg_catalog.btrim(p_delivery_address),
    nullif(pg_catalog.btrim(coalesce(p_instructions, '')), ''), 'requested'
  )
  returning id into request_id;

  return request_id;
end;
$$;

revoke all on function public.request_meal_subscription(uuid, date, text, text)
  from public, anon, authenticated;
grant execute on function public.request_meal_subscription(uuid, date, text, text)
  to authenticated;

create or replace function public.request_meal_subscription_event(
  p_subscription_id uuid,
  p_event_type text,
  p_service_date date,
  p_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  event_id uuid;
begin
  if coalesce(pg_catalog.length(actor), 0) = 0 then
    raise exception 'Sign in to manage your meal subscription'
      using errcode = '42501';
  end if;

  if p_event_type is null or p_event_type not in ('pause_requested', 'resume_requested', 'delivery_issue') then
    raise exception 'Unsupported meal subscription action'
      using errcode = '22023';
  end if;

  if p_service_date is null
    or p_service_date < current_date
    or p_service_date > current_date + 30 then
    raise exception 'Choose a service date within the next 30 days'
      using errcode = '22023';
  end if;

  if p_details is not null and pg_catalog.length(p_details) > 500 then
    raise exception 'Details must be 500 characters or fewer'
      using errcode = '22023';
  end if;

  select status into current_status
  from public.meal_subscription_requests
  where id = p_subscription_id
    and user_clerk_id = actor;

  if not found then
    raise exception 'Meal subscription not found'
      using errcode = 'P0002';
  end if;

  if current_status not in ('accepted', 'active') then
    raise exception 'This action is available after the provider activates your subscription'
      using errcode = '22023';
  end if;

  insert into public.meal_subscription_events (
    subscription_id, user_clerk_id, event_type, service_date, details
  ) values (
    p_subscription_id, actor, p_event_type, p_service_date,
    nullif(pg_catalog.btrim(coalesce(p_details, '')), '')
  )
  returning id into event_id;

  return event_id;
end;
$$;

revoke all on function public.request_meal_subscription_event(uuid, text, date, text)
  from public, anon, authenticated;
grant execute on function public.request_meal_subscription_event(uuid, text, date, text)
  to authenticated;

commit;
