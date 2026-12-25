# DraftRite

> **Author:** Dozer
> **Date:** 2026-12-23
> **Status:** MVP internal, belum production

Project co-pilot untuk mahasiswa tingkat akhir Nigeria. Stack: Next.js 15 (App Router, TypeScript) di Vercel, Supabase (Postgres + Auth).

## Setup lokal

1. `npm install`
2. Salin `.env.example` ke `.env.local`, isi URL + anon key + service role dari Supabase.
3. Jalankan migrasi `supabase/migrations/` berurutan di SQL Editor Supabase, termasuk `0007_academic_knowledge.sql` (tabel + bucket privat `academic-docs`).
4. Supabase Dashboard > Authentication > Providers > Phone: aktifkan. Untuk MVP internal pakai **Test Phone Numbers and OTPs** (mis. `2348031234567=123456`), jadi tidak butuh penyedia SMS dulu.
5. `npm run dev`

## Tahap

- [x] 1. Scaffold, UI shell, skema + RLS, OTP + batas 2 perangkat
- [ ] 2. Topik, proposal, editor bab 1-5, batas AI harian
- [x] Academic Knowledge Collection: chat saat buat project, unggah opsional, ekstraksi, simpan privat, knowledge base bersama setelah consent
- [ ] 3. Red Pen Fixer
- [ ] 4. Bab 4 + ekspor .docx + Paystack
- [ ] 5. Referral dan wallet (ditunda)

## Catatan keamanan

- `projects.status` dan kolom profil dikunci lewat grant per kolom. `unlocked` hanya bisa diset service role.
- Batas perangkat dicek di server (`src/lib/device.ts`) saat login dan di layout aplikasi.
- Service role key hanya dipakai di route server, jangan diawali `NEXT_PUBLIC_`.
# draftrite
