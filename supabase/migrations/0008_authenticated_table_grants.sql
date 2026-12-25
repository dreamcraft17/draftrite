-- DraftRite: beri role authenticated hak tabel yang dipakai klien setelah login.
-- Author: Dozer
-- Project ini tidak memberi GRANT otomatis. Tanpa hak SELECT, login gagal di
-- /api/auth/device dengan "permission denied for table devices".
-- RLS tetap membatasi baris. Jangan GRANT ALL: status proyek dan kolom profil
-- yang dikunci harus tetap diubah hanya lewat kolom yang sudah diizinkan.

grant select, insert, update on public.devices to authenticated;
grant select, insert, update, delete on public.devices to service_role;

grant select on public.profiles to authenticated;
grant update (full_name, school, department) on public.profiles to authenticated;

grant select, insert, delete on public.projects to authenticated;
grant update (title, course, updated_at, school, department, topic, content) on public.projects to authenticated;

grant select on public.ai_usage to authenticated;
grant select, insert, update, delete on public.ai_usage to service_role;
