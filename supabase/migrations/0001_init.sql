-- DraftRite tahap 1: profil, perangkat (batas 2), proyek.
-- Author: Dozer

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  full_name text,
  school text,
  department text,
  created_at timestamptz not null default now()
);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  label text,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, device_id)
);
create index devices_user_idx on public.devices(user_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  course text,
  status text not null default 'draft' check (status in ('draft','unlocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_idx on public.projects(user_id);

-- Profil otomatis saat user baru verifikasi OTP.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone) values (new.id, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS: tiap user hanya lihat/ubah miliknya.
alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.projects enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "devices_select_own" on public.devices for select using (auth.uid() = user_id);
create policy "devices_insert_own" on public.devices for insert with check (auth.uid() = user_id);
create policy "devices_update_own" on public.devices for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "projects_select_own" on public.projects for select using (auth.uid() = user_id);
create policy "projects_insert_own" on public.projects for insert with check (auth.uid() = user_id and status = 'draft');
create policy "projects_update_own" on public.projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "projects_delete_own" on public.projects for delete using (auth.uid() = user_id);

-- Kolom status dikunci: user tidak boleh set 'unlocked' sendiri.
-- Hanya service role (webhook Paystack, tahap 4) yang boleh mengubahnya.
revoke update on public.projects from authenticated;
grant update (title, course, updated_at) on public.projects to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, school, department) on public.profiles to authenticated;
