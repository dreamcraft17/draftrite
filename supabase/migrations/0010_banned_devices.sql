-- DraftRite: perangkat lama diblokir setelah login paksa di perangkat baru.
-- Author: Dozer
-- Ban terikat ke cookie perangkat + akun. Logout biasa tidak membuat ban.

create table public.banned_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  label text,
  banned_at timestamptz not null default now(),
  unique (user_id, device_id)
);
create index banned_devices_user_idx on public.banned_devices(user_id, banned_at desc);

alter table public.banned_devices enable row level security;

create policy "banned_devices_select_own" on public.banned_devices
  for select using (auth.uid() = user_id);

grant select on public.banned_devices to authenticated;
grant select, insert, update, delete on public.banned_devices to service_role;
