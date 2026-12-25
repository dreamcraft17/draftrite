-- DraftRite: satu akun hanya boleh aktif di satu perangkat.
-- Author: Dozer
-- Logout melepas perangkat. Login di perangkat lain mengganti perangkat lama.

create policy "devices_delete_own" on public.devices
  for delete using (auth.uid() = user_id);

grant delete on public.devices to authenticated;

-- Akun yang sempat punya 2 perangkat: sisakan yang terakhir aktif.
delete from public.devices d
where d.id not in (
  select keep.id from (
    select distinct on (user_id) id
    from public.devices
    order by user_id, last_seen desc, created_at desc
  ) keep
);
