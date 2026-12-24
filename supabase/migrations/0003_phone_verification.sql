-- DraftRite: verifikasi nomor HP via WhatsApp (kirim kode ke nomor bisnis).
-- Author: Dozer
-- Semua tulis lewat service role (backend). Klien tidak punya policy sama sekali.

alter table public.profiles add column phone_verified_at timestamptz;

-- Satu nomor terverifikasi hanya boleh dimiliki satu akun.
create unique index profiles_phone_verified_uniq
  on public.profiles(phone) where phone_verified_at is not null;

create table public.phone_verifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  phone_e164    varchar(16) not null,
  code_hmac     char(64) not null unique,
  status        varchar(16) not null default 'pending'
                check (status in ('pending','need_phone','verified','rejected','expired','cancelled')),
  wa_bsuid      varchar(160),
  reject_reason varchar(40),
  ip_hash       char(64),
  expires_at    timestamptz not null,
  verified_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index phone_verifications_user_idx  on public.phone_verifications(user_id, created_at desc);
create index phone_verifications_phone_idx on public.phone_verifications(phone_e164, created_at);
create index phone_verifications_ip_idx    on public.phone_verifications(ip_hash, created_at);

create table public.wa_inbound_events (
  message_id      varchar(128) primary key, -- idempotensi
  verification_id uuid,
  outcome         varchar(40),
  received_at     timestamptz not null default now()
);

alter table public.phone_verifications enable row level security;
alter table public.wa_inbound_events   enable row level security;

-- Verifikasi sukses: profil + sesi diubah dalam satu transaksi.
create function public.complete_phone_verification(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v public.phone_verifications%rowtype;
begin
  select * into v from public.phone_verifications where id = p_id for update;
  if not found or v.status <> 'pending' or v.expires_at <= now() then
    return 'invalid';
  end if;
  begin
    insert into public.profiles (id, phone, phone_verified_at)
    values (v.user_id, v.phone_e164, now())
    on conflict (id) do update set phone = excluded.phone, phone_verified_at = excluded.phone_verified_at;
    update public.phone_verifications set status = 'verified', verified_at = now() where id = p_id;
  exception when unique_violation then
    update public.phone_verifications set status = 'rejected', reject_reason = 'phone_taken' where id = p_id;
    return 'taken';
  end;
  return 'verified';
end $$;

-- Pemilik nomor membatalkan (balas BATAL dalam 24 jam setelah verifikasi).
create function public.revoke_phone_verification(p_phone text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_user uuid;
begin
  select id, user_id into v_id, v_user from public.phone_verifications
   where phone_e164 = p_phone and status = 'verified' and verified_at > now() - interval '24 hours'
   order by verified_at desc limit 1 for update;
  if v_id is null then return false; end if;
  update public.phone_verifications set status = 'cancelled', reject_reason = 'revoked_by_owner' where id = v_id;
  update public.profiles set phone_verified_at = null where id = v_user and phone = p_phone;
  return true;
end $$;

-- Retensi 90 hari (NFR-07). Jadwalkan harian (pg_cron / Supabase scheduled function).
create function public.purge_phone_verification_data() returns void
language sql security definer set search_path = public as $$
  delete from public.phone_verifications where created_at < now() - interval '90 days';
  delete from public.wa_inbound_events   where received_at < now() - interval '90 days';
$$;

revoke all on function public.complete_phone_verification(uuid) from public, anon, authenticated;
revoke all on function public.revoke_phone_verification(text)   from public, anon, authenticated;
revoke all on function public.purge_phone_verification_data()   from public, anon, authenticated;
grant execute on function public.complete_phone_verification(uuid) to service_role;
grant execute on function public.revoke_phone_verification(text)   to service_role;
grant execute on function public.purge_phone_verification_data()   to service_role;
