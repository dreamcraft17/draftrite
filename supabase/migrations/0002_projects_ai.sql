-- Stage 2: project fields, chapter content, and daily AI fair-use cap.
alter table public.projects
  add column school text,
  add column department text,
  add column topic text,
  add column content jsonb not null default '{}'::jsonb;

-- Users may edit these; status stays locked (see 0001).
grant update (school, department, topic, content) on public.projects to authenticated;

create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create policy "ai_usage_select_own" on public.ai_usage for select using (auth.uid() = user_id);
-- No insert/update policy: only the function below writes.

-- Atomically count one AI call; returns false when the daily cap is reached.
create or replace function public.bump_ai_usage(cap int default 10)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.ai_usage (user_id, day, count) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set count = ai_usage.count + 1
  where ai_usage.count < cap
  returning count into n;
  return n is not null;
end $$;
revoke all on function public.bump_ai_usage(int) from public;
grant execute on function public.bump_ai_usage(int) to authenticated;
