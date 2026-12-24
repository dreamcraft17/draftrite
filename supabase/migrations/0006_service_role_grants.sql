-- DraftRite: beri service_role hak tabel untuk fitur verifikasi dan login email.
-- Author: Dozer
-- Project Supabase baru tidak lagi memberi hak otomatis ke tabel yang dibuat lewat SQL,
-- jadi createAdminClient() (service role) ditolak: "permission denied for table".
-- Hanya tabel yang dipakai route server. Klien (anon/authenticated) tidak diberi apa-apa.

grant select, insert, update, delete on public.email_verifications to service_role;
grant select, insert, update, delete on public.phone_verifications to service_role;
grant select, insert, update, delete on public.wa_inbound_events   to service_role;
grant select, insert, update          on public.profiles           to service_role;
