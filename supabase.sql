-- Run once in the Supabase SQL editor.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  source text default 'landing',
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

-- Visitors can add themselves. There is deliberately no select/update/delete policy,
-- so the public anon key cannot read or change the list. You read it in the dashboard.
create policy "anyone can join" on public.waitlist for insert to anon with check (true);
