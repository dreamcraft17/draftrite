# DraftRite

> **Author:** Dozer
> **Date:** 2026-12-25
> **Status:** Internal MVP, not production-ready

Project co-pilot for final-year students in Nigeria. Stack: Next.js 15 (App Router, TypeScript) on Vercel, Supabase (Postgres + Auth).

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env.local`. Fill in the Supabase URL, anon key, and service role key. Email login also needs `RESEND_API_KEY`, `EMAIL_FROM`, and `PHONE_CODE_HMAC_KEY`. AI drafts need `OPENAI_API_KEY`; `OPENAI_MODEL` is optional.
3. Run `supabase/migrations/` in order in the Supabase SQL Editor, through `0010_banned_devices.sql`. `0007_academic_knowledge.sql` adds the academic tables and the private `academic-docs` bucket.
4. Students sign in with an email one-time code. Set `EMAIL_VERIFY_ENABLED=true` only if you also want the optional email check on the Account page.
5. `npm run dev`

Other scripts: `npm run typecheck`, `npm run build`, `npm start`.

## Stages

- [x] 1. Scaffold, UI shell, schema + RLS, email OTP + one-device limit
- [x] 2. Topics, proposal, chapter 1-5 editor, daily AI cap (10 requests)
- [x] Academic Knowledge Collection: chat during project setup, optional upload, extraction, private save, shared knowledge base after consent
- [ ] 3. Red Pen Fixer
- [ ] 4. Chapter 4 data tools, `.docx` export, and Paystack
- [ ] 5. Referral and wallet (deferred)

Chapter 4 can already be drafted in the editor. The remaining Chapter 4 work is the data tools, export, and payment.

## Security notes

- `projects.status` and locked profile columns are restricted with column grants. `unlocked` can only be set by the service role.
- The one-device limit is checked on the server (`src/lib/device.ts`) at login and in the app layout. A forced login on another device bans the previous device.
- The service role key is used only in server routes. Never prefix it with `NEXT_PUBLIC_`.
