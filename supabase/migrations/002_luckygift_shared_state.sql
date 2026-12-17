-- LuckyGift simple shared state (single global giveaway)
-- Run in Supabase SQL editor.

create table if not exists public.luckygift_seats (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  photo text,
  seat integer not null unique check (seat >= 0 and seat < 24),
  created_at timestamptz not null default now()
);

create table if not exists public.luckygift_state (
  id text primary key default 'main',
  draw_at timestamptz,
  result jsonb,
  updated_at timestamptz not null default now()
);

insert into public.luckygift_state (id) values ('main') on conflict (id) do nothing;

alter table public.luckygift_seats enable row level security;
alter table public.luckygift_state enable row level security;

-- Public demo policies (no auth). Tighten for production.
create policy "public read seats" on public.luckygift_seats for select using (true);
create policy "public insert seats" on public.luckygift_seats for insert with check (true);
create policy "public delete seats" on public.luckygift_seats for delete using (true);

create policy "public read state" on public.luckygift_state for select using (true);
create policy "public upsert state" on public.luckygift_state for insert with check (true);
create policy "public update state" on public.luckygift_state for update using (true);

-- Enable realtime
alter publication supabase_realtime add table public.luckygift_seats;
alter publication supabase_realtime add table public.luckygift_state;
