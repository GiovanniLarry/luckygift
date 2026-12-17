-- LuckyGift shared state (public giveaway, no auth required)
-- Run this in Supabase SQL editor.

create table if not exists public.lg_seats (
  seat int primary key,
  name text not null,
  photo text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.lg_draw (
  id int primary key default 1 check (id = 1),
  draw_at timestamptz,
  winner_seat int,
  winner_name text,
  gift_number int,
  drawn_at timestamptz
);

insert into public.lg_draw (id) values (1) on conflict (id) do nothing;

alter table public.lg_seats enable row level security;
alter table public.lg_draw enable row level security;

-- Public (anon) access for this simple giveaway app
drop policy if exists "lg_seats_read" on public.lg_seats;
create policy "lg_seats_read" on public.lg_seats for select using (true);
drop policy if exists "lg_seats_insert" on public.lg_seats;
create policy "lg_seats_insert" on public.lg_seats for insert with check (true);
drop policy if exists "lg_seats_update" on public.lg_seats;
create policy "lg_seats_update" on public.lg_seats for update using (true);
drop policy if exists "lg_seats_delete" on public.lg_seats;
create policy "lg_seats_delete" on public.lg_seats for delete using (true);

drop policy if exists "lg_draw_read" on public.lg_draw;
create policy "lg_draw_read" on public.lg_draw for select using (true);
drop policy if exists "lg_draw_insert" on public.lg_draw;
create policy "lg_draw_insert" on public.lg_draw for insert with check (true);
drop policy if exists "lg_draw_update" on public.lg_draw;
create policy "lg_draw_update" on public.lg_draw for update using (true);
