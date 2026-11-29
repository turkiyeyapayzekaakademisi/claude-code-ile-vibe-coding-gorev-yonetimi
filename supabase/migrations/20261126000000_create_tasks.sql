-- Stage 3: tasks table (no user_id yet; added in Stage 4c).
-- Run once in the Supabase Dashboard → SQL Editor.

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  description text null check (description is null or char_length(description) <= 1000),
  priority    text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  completed   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Keep updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- Row Level Security is ON from the start.
-- TEMPORARY (Stage 3 only): there is no login yet, so the anon role gets full
-- access. Anyone holding the anon key can read/write this table directly —
-- acceptable only because Stage 3 holds training data, never real data.
-- Stage 4c drops these four policies and replaces them with
-- user_id = auth.uid() policies.
alter table public.tasks enable row level security;

grant select, insert, update, delete on public.tasks to anon;

create policy stage3_anon_select on public.tasks for select to anon using (true);
create policy stage3_anon_insert on public.tasks for insert to anon with check (true);
create policy stage3_anon_update on public.tasks for update to anon using (true) with check (true);
create policy stage3_anon_delete on public.tasks for delete to anon using (true);
