-- DraftRite: login dan daftar pakai email + kode OTP (dikirim lewat Resend).
-- Author: Dozer
-- Kode untuk login/daftar dibuat sebelum ada sesi, jadi user_id boleh kosong.

alter table public.email_verifications alter column user_id drop not null;
alter table public.email_verifications
  add column purpose varchar(8) not null default 'verify'
  check (purpose in ('signup','login','verify'));

-- Hitung percobaan dan kunci sesi. Sesi dan akun dibuat di aplikasi setelah 'ok'.
create function public.consume_auth_code(p_id uuid, p_ok boolean) returns text
language plpgsql security definer set search_path = public as $$
declare v public.email_verifications%rowtype;
begin
  select * into v from public.email_verifications where id = p_id for update;
  if not found or v.purpose not in ('signup','login') or v.status <> 'pending' or v.expires_at <= now() then
    return 'invalid';
  end if;
  if v.attempts >= 5 then
    update public.email_verifications set status = 'locked' where id = p_id;
    return 'locked';
  end if;
  if not p_ok then
    update public.email_verifications
       set attempts = attempts + 1,
           status = case when attempts + 1 >= 5 then 'locked' else status end
     where id = p_id;
    return case when v.attempts + 1 >= 5 then 'locked' else 'wrong' end;
  end if;
  update public.email_verifications set status = 'verified', verified_at = now() where id = p_id;
  return 'ok';
end $$;

revoke all on function public.consume_auth_code(uuid, boolean) from public, anon, authenticated;
grant execute on function public.consume_auth_code(uuid, boolean) to service_role;

-- Profil baru: salin email (huruf kecil) dan waktu konfirmasi dari auth.users.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, email, email_verified_at)
  values (new.id, new.phone, lower(new.email), new.email_confirmed_at)
  on conflict (id) do nothing;
  return new;
end $$;

-- Akun lama yang sudah punya email di auth.users.
update public.profiles p
   set email = lower(u.email), email_verified_at = u.email_confirmed_at
  from auth.users u
 where u.id = p.id and u.email is not null and p.email is null;
