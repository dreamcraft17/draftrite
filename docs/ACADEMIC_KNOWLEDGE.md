# Academic Knowledge Collection

> **Author:** Dozer
> **Date:** 2026-12-25

Saat mahasiswa membuat project, Draftrite menanyakan handbook/guideline dan koreksi supervisor di chat. Unggah bersifat opsional. File asli tetap privat. Catatan yang disetujui dipakai untuk topik dan draf bab. Knowledge base bersama hanya menerima ekstrak yang sudah disetujui, dianonimkan, dan diberi consent.

## Setup

1. `npm install` (menambah `mammoth` dan `unpdf`)
2. Jalankan `supabase/migrations/0007_academic_knowledge.sql`
3. Pastikan `SUPABASE_SERVICE_ROLE_KEY` dan `OPENAI_API_KEY` ada di `.env.local`

## Alur

1. Mahasiswa isi sekolah, departemen, course
2. AI minta guideline / struktur bab — unggah, tempel, atau lewati
3. AI mengekstrak; mahasiswa menyetujui atau membuang
4. AI minta koreksi supervisor — unggah, tempel, atau lewati
5. Consent opsional untuk berbagi catatan anonim
6. Topic generator dan editor bab memakai catatan privat + knowledge bersama sekolah/departemen

## Privasi

- Bucket `academic-docs` privat; akses file hanya lewat service role
- Tabel unggahan: RLS, pemilik saja
- `academic_knowledge` tidak menyimpan `user_id`
- Consent bisa dicabut dari halaman project
