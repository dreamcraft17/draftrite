-- DraftRite: verifikasi email dengan kode OTP 6 digit (dikirim lewat Resend).
-- Author: Dozer
-- Semua tulis lewat service role. Klien tidak punya policy.

alter table public.profiles add column email text;
alter table public.profiles add column email_verified_at timestamptz;

-- Satu email terverifikasi hanya boleh dimiliki satu akun.
create unique index profiles_email_verified_uniq
  on public.profiles(lower(email)) where email_verified_at is not null;

create table public.email_verifications (
  id          uuid primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       varchar(254) not null,
  code_hmac   char(64) not null,
  status      varchar(16) not null default 'pending'
              check (status in ('pending','verified','locked','cancelled')),
  attempts    int not null default 0,
  ip_hash     char(64),
  expires_at  timestamptz not null,
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);
create index email_verifications_user_idx  on public.email_verifications(user_id, created_at desc);
create index email_verifications_email_idx on public.email_verifications(lower(email), created_at);
create index email_verifications_ip_idx    on public.email_verifications(ip_hash, created_at);

alter table public.email_verifications enable row level security;

-- Hasil cek kode (dibandingkan di aplikasi, constant-time) diteruskan sebagai p_ok.
-- Salah 5 kali: sesi terkunci. Benar: profil dan sesi berubah dalam satu transaksi.
create function public.confirm_email_verification(p_id uuid, p_ok boolean) returns text
language plpgsql security definer set search_path = public as $$
declare v public.email_verifications%rowtype;
begin
  select * into v from public.email_verifications where id = p_id for update;
  if not found or v.status <> 'pending' or v.expires_at <= now() then return 'invalid'; end if;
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
  begin
    insert into public.profiles (id, email, email_verified_at)
    values (v.user_id, v.email, now())
    on conflict (id) do update set email = excluded.email, email_verified_at = excluded.email_verified_at;
    update public.email_verifications set status = 'verified', verified_at = now() where id = p_id;
  exception when unique_violation then
    update public.email_verifications set status = 'cancelled' where id = p_id;
    return 'taken';
  end;
  return 'verified';
end $$;

-- Retensi 90 hari. Jadwalkan harian bersama purge_phone_verification_data().
create function public.purge_email_verification_data() returns void
language sql security definer set search_path = public as $$
  delete from public.email_verifications where created_at < now() - interval '90 days';
$$;

revoke all on function public.confirm_email_verification(uuid, boolean) from public, anon, authenticated;
revoke all on function public.purge_email_verification_data()           from public, anon, authenticated;
grant execute on function public.confirm_email_verification(uuid, boolean) to service_role;
grant execute on function public.purge_email_verification_data()           to service_role;
