-- Stage 4c: per-user ownership of tasks (user_id) + RLS for authenticated users.
-- Run in the Supabase Dashboard → SQL Editor, after 20261126000000_create_tasks.sql.
--
-- Safety rules of this migration:
--   * Runs in ONE transaction: any failure rolls everything back.
--   * NEVER deletes or auto-assigns existing rows. If any task has no owner
--     (user_id IS NULL — e.g. the Stage 3 seed/training tasks), it stops with
--     an explanatory error and changes nothing. Resolve those rows by hand
--     (delete them, or assign them to a real user), then re-run.
--   * RLS stays enabled; the anon role loses all access to tasks.

begin;

-- 1. Add the column as nullable first so existing rows can be inspected.
--    Ownership defaults to the caller's id; the FK removes a user's tasks
--    when the user account is deleted.
alter table public.tasks
  add column if not exists user_id uuid
    default auth.uid()
    references auth.users (id) on delete cascade;

-- 2. Stop (and roll back) if any row has no owner. No data is changed.
do $$
declare
  orphan_count bigint;
begin
  select count(*) into orphan_count from public.tasks where user_id is null;
  if orphan_count > 0 then
    raise exception
      'public.tasks has % row(s) with user_id IS NULL; migration aborted, nothing was changed.', orphan_count
      using hint = 'These are ownerless (e.g. Stage 3 seed) tasks. Delete them or assign them to a real user manually, then run this migration again.';
  end if;
end;
$$;

-- 3. Every task must have an owner from now on.
alter table public.tasks alter column user_id set not null;

-- 4. Index for "my tasks, filtered by status, newest first" (PLAN.md §6).
create index if not exists tasks_user_completed_created_idx
  on public.tasks (user_id, completed, created_at desc);

-- 5. Remove the temporary Stage 3 anon access entirely.
drop policy if exists stage3_anon_select on public.tasks;
drop policy if exists stage3_anon_insert on public.tasks;
drop policy if exists stage3_anon_update on public.tasks;
drop policy if exists stage3_anon_delete on public.tasks;
revoke all on public.tasks from anon;

-- 6. RLS stays on; authenticated users can only see and change their own rows.
--    `with check` also blocks inserting or re-assigning a row to another user.
--    `(select auth.uid())` is evaluated once per statement (Supabase guidance).
alter table public.tasks enable row level security;

grant select, insert, update, delete on public.tasks to authenticated;

create policy tasks_select_own on public.tasks
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy tasks_insert_own on public.tasks
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy tasks_update_own on public.tasks
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy tasks_delete_own on public.tasks
  for delete to authenticated
  using (user_id = (select auth.uid()));

commit;
