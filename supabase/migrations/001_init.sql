-- LuckyGift initial schema
-- Run this in Supabase SQL editor (or as a migration).

create extension if not exists pgcrypto;

-- =========================
-- PROFILES
-- =========================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- =========================
-- GIVEAWAYS
-- =========================
create table if not exists public.giveaways (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text not null default '',
  event_type text not null default 'custom' check (event_type in ('christmas','new_year','birthday','special','custom')),
  cover_image text,
  theme text not null default 'christmas' check (theme in ('christmas','new_year')),
  start_at timestamptz not null default now(),
  end_at timestamptz not null,
  max_participants integer check (max_participants is null or max_participants > 0),
  status text not null default 'active' check (status in ('draft','active','closed','drawn','archived')),
  organizer_name text not null default '',
  min_age integer check (min_age is null or min_age > 0),
  rules text,
  created_at timestamptz not null default now()
);

create index if not exists giveaways_organizer_idx on public.giveaways(organizer_id);
create index if not exists giveaways_slug_idx on public.giveaways(slug);
create index if not exists giveaways_status_idx on public.giveaways(status);

-- =========================
-- GIFTS
-- =========================
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  quantity integer not null default 1 check (quantity > 0),
  remaining_quantity integer not null default 1 check (remaining_quantity >= 0),
  estimated_value text,
  created_at timestamptz not null default now()
);

create index if not exists gifts_giveaway_idx on public.gifts(giveaway_id);

-- =========================
-- PARTICIPANTS
-- =========================
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  full_name text not null,
  phone text not null,
  phone_normalized text not null,
  email text,
  created_at timestamptz not null default now(),
  constraint participants_unique_phone_per_giveaway unique (giveaway_id, phone_normalized)
);

create index if not exists participants_giveaway_idx on public.participants(giveaway_id);

-- =========================
-- DRAWS
-- =========================
create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','completed')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  audit_data jsonb
);

create index if not exists draws_giveaway_idx on public.draws(giveaway_id);

-- =========================
-- WINNERS
-- =========================
create table if not exists public.winners (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  draw_id uuid not null references public.draws(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint winners_unique_participant_per_giveaway unique (giveaway_id, participant_id)
);

create index if not exists winners_giveaway_idx on public.winners(giveaway_id);

-- =========================
-- PROFILE AUTO-CREATE
-- =========================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================
-- HELPER: normalize phone
-- =========================
create or replace function public.normalize_phone(p_phone text)
returns text
language sql
immutable
as $$
  select regexp_replace(trim(coalesce(p_phone, '')), '[\s().-]', '', 'g');
$$;

-- =========================
-- RLS
-- =========================
alter table public.profiles enable row level security;
alter table public.giveaways enable row level security;
alter table public.gifts enable row level security;
alter table public.participants enable row level security;
alter table public.draws enable row level security;
alter table public.winners enable row level security;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- giveaways: public can read (needed for join page). Only owner can write.
drop policy if exists "giveaways_public_read" on public.giveaways;
create policy "giveaways_public_read" on public.giveaways
  for select using (true);

drop policy if exists "giveaways_owner_insert" on public.giveaways;
create policy "giveaways_owner_insert" on public.giveaways
  for insert with check (auth.uid() = organizer_id);

drop policy if exists "giveaways_owner_update" on public.giveaways;
create policy "giveaways_owner_update" on public.giveaways
  for update using (auth.uid() = organizer_id) with check (auth.uid() = organizer_id);

drop policy if exists "giveaways_owner_delete" on public.giveaways;
create policy "giveaways_owner_delete" on public.giveaways
  for delete using (auth.uid() = organizer_id);

-- gifts: public can read (shown on join page). Only owner can write.
drop policy if exists "gifts_public_read" on public.gifts;
create policy "gifts_public_read" on public.gifts
  for select using (true);

drop policy if exists "gifts_owner_insert" on public.gifts;
create policy "gifts_owner_insert" on public.gifts
  for insert with check (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

drop policy if exists "gifts_owner_update" on public.gifts;
create policy "gifts_owner_update" on public.gifts
  for update using (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()))
  with check (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

drop policy if exists "gifts_owner_delete" on public.gifts;
create policy "gifts_owner_delete" on public.gifts
  for delete using (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

-- participants: ONLY organizer can read. No public read. No direct public insert (use RPC).
drop policy if exists "participants_owner_read" on public.participants;
create policy "participants_owner_read" on public.participants
  for select using (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

drop policy if exists "participants_owner_delete" on public.participants;
create policy "participants_owner_delete" on public.participants
  for delete using (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

-- draws: organizer can read. Public no.
drop policy if exists "draws_owner_read" on public.draws;
create policy "draws_owner_read" on public.draws
  for select using (exists (select 1 from public.giveaways g where g.id = giveaway_id and g.organizer_id = auth.uid()));

-- winners: public can read winner rows (no PII in this table). Organizer can read too.
drop policy if exists "winners_public_read" on public.winners;
create policy "winners_public_read" on public.winners
  for select using (true);

-- =========================
-- SAFE PUBLIC VIEW FOR WINNERS (names only)
-- =========================
create or replace view public.winners_public as
select
  w.id,
  w.giveaway_id,
  w.gift_id,
  w.draw_id,
  w.created_at,
  p.full_name as winner_name,
  g.name as gift_name,
  g.image_url as gift_image_url
from public.winners w
join public.participants p on p.id = w.participant_id
join public.gifts g on g.id = w.gift_id;

grant select on public.winners_public to anon, authenticated;

-- =========================
-- PUBLIC COUNTS (no PII)
-- =========================
create or replace function public.get_participant_count(p_giveaway_id uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer from public.participants where giveaway_id = p_giveaway_id;
$$;

grant execute on function public.get_participant_count(uuid) to anon, authenticated;

-- =========================
-- REGISTER PARTICIPANT (server-side validation)
-- =========================
create or replace function public.register_participant(
  p_giveaway_id uuid,
  p_full_name text,
  p_phone text,
  p_email text default null
)
returns public.participants
language plpgsql
security definer
set search_path = public
as $$
declare
  v_giveaway public.giveaways%rowtype;
  v_count integer;
  v_phone_norm text;
  v_row public.participants%rowtype;
begin
  if length(trim(coalesce(p_full_name,''))) < 2 then
    raise exception 'Full name is required.';
  end if;
  if length(trim(coalesce(p_phone,''))) < 6 then
    raise exception 'A valid phone number is required.';
  end if;

  select * into v_giveaway from public.giveaways where id = p_giveaway_id for update;
  if not found then
    raise exception 'Giveaway not found.';
  end if;
  if v_giveaway.status <> 'active' then
    raise exception 'Registration is closed for this giveaway.';
  end if;
  if now() < v_giveaway.start_at then
    raise exception 'Registration has not started yet.';
  end if;
  if now() >= v_giveaway.end_at then
    -- auto close
    update public.giveaways set status = 'closed' where id = v_giveaway.id and status = 'active';
    raise exception 'Registration is closed for this giveaway.';
  end if;

  select count(*) into v_count from public.participants where giveaway_id = p_giveaway_id;
  if v_giveaway.max_participants is not null and v_count >= v_giveaway.max_participants then
    raise exception 'This giveaway is full.';
  end if;

  v_phone_norm := public.normalize_phone(p_phone);

  insert into public.participants (giveaway_id, full_name, phone, phone_normalized, email)
  values (p_giveaway_id, trim(p_full_name), trim(p_phone), v_phone_norm, nullif(trim(coalesce(p_email,'')), ''))
  returning * into v_row;

  return v_row;
exception
  when unique_violation then
    raise exception 'This phone number is already registered for this giveaway.';
end;
$$;

grant execute on function public.register_participant(uuid, text, text, text) to anon, authenticated;

-- =========================
-- PERFORM DRAW (secure, transactional, idempotent)
-- =========================
create or replace function public.perform_draw(p_giveaway_id uuid)
returns setof public.winners
language plpgsql
security definer
set search_path = public
as $$
declare
  v_giveaway public.giveaways%rowtype;
  v_draw_id uuid;
  v_row record;
  v_slots integer := 0;
  v_participants_count integer := 0;
  v_assigned integer := 0;
  v_now timestamptz := now();
begin
  -- Lock the giveaway row to serialize draws
  select * into v_giveaway from public.giveaways where id = p_giveaway_id for update;
  if not found then
    raise exception 'Giveaway not found.';
  end if;

  -- Only the organizer can run the official draw
  if auth.uid() is null or auth.uid() <> v_giveaway.organizer_id then
    raise exception 'Only the organizer can run the draw.';
  end if;

  -- Idempotent: if already drawn (or winners exist), return existing winners
  if v_giveaway.status = 'drawn' or exists (select 1 from public.winners w where w.giveaway_id = p_giveaway_id) then
    return query
      select w.* from public.winners w where w.giveaway_id = p_giveaway_id order by w.created_at asc;
    return;
  end if;

  -- Close if past end time
  if v_giveaway.status = 'active' and v_now >= v_giveaway.end_at then
    update public.giveaways set status = 'closed' where id = p_giveaway_id;
    v_giveaway.status := 'closed';
  end if;

  if v_giveaway.status not in ('closed', 'active') then
    raise exception 'Giveaway must be closed before drawing.';
  end if;

  -- If still active but not ended, do not allow
  if v_giveaway.status = 'active' and v_now < v_giveaway.end_at then
    raise exception 'Registration must be closed before drawing.';
  end if;

  select count(*) into v_participants_count from public.participants where giveaway_id = p_giveaway_id;
  if v_participants_count = 0 then
    raise exception 'No participants registered.';
  end if;

  select coalesce(sum(g.remaining_quantity), 0) into v_slots from public.gifts g where g.giveaway_id = p_giveaway_id;
  if v_slots <= 0 then
    raise exception 'No gifts available to award.';
  end if;

  -- Create draw record
  insert into public.draws (giveaway_id, status, started_at, completed_at, audit_data)
  values (
    p_giveaway_id,
    'completed',
    v_now,
    v_now,
    jsonb_build_object(
      'method', 'pgcrypto.gen_random_bytes_order',
      'participants_eligible', v_participants_count,
      'gift_slots', v_slots,
      'executed_at', v_now
    )
  )
  returning id into v_draw_id;

  -- Assign winners to gift slots using secure random ordering.
  -- We expand gifts by remaining_quantity and pair with randomly ordered participants.
  -- gen_random_bytes() comes from pgcrypto and is cryptographically secure.
  for v_row in
    with eligible_participants as (
      select p.id as participant_id, row_number() over (order by gen_random_bytes(16)) as rn
      from public.participants p
      where p.giveaway_id = p_giveaway_id
    ),
    gift_slots as (
      select g.id as gift_id, row_number() over (order by gen_random_bytes(16)) as rn
      from public.gifts g
      cross join lateral generate_series(1, greatest(g.remaining_quantity, 0)) gs(n)
      where g.giveaway_id = p_giveaway_id and g.remaining_quantity > 0
    )
    select ep.participant_id, gs.gift_id
    from eligible_participants ep
    join gift_slots gs on gs.rn = ep.rn
    order by ep.rn
  loop
    insert into public.winners (giveaway_id, participant_id, gift_id, draw_id, created_at)
    values (p_giveaway_id, v_row.participant_id, v_row.gift_id, v_draw_id, v_now)
    on conflict (giveaway_id, participant_id) do nothing;

    -- decrement gift remaining quantity (one unit per assignment)
    update public.gifts
      set remaining_quantity = greatest(remaining_quantity - 1, 0)
      where id = v_row.gift_id and giveaway_id = p_giveaway_id and remaining_quantity > 0;

    v_assigned := v_assigned + 1;
  end loop;

  -- Mark giveaway as drawn
  update public.giveaways set status = 'drawn' where id = p_giveaway_id;

  -- Update audit with final count
  update public.draws
    set audit_data = coalesce(audit_data, '{}'::jsonb) || jsonb_build_object('winners_assigned', v_assigned)
  where id = v_draw_id;

  return query
    select w.* from public.winners w where w.giveaway_id = p_giveaway_id order by w.created_at asc;
end;
$$;

grant execute on function public.perform_draw(uuid) to authenticated;

