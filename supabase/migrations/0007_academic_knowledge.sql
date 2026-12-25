-- DraftRite: Academic Knowledge Collection.
-- Author: Dozer
-- Private student uploads stay on the owner. Shared knowledge holds only
-- student-approved, consented, anonymised extracts, keyed by school + department.
-- Writes go through the service role (API routes). Clients read their own rows.

alter table public.projects
  add column if not exists intake_id uuid;

create table public.academic_intakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school text not null,
  department text not null,
  course text not null default '',
  interest text not null default '',
  guidelines_skipped boolean not null default false,
  feedback_skipped boolean not null default false,
  share_consent boolean not null default false,
  consent_at timestamptz,
  status text not null default 'open' check (status in ('open', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index academic_intakes_user_idx on public.academic_intakes (user_id, created_at desc);

create table public.academic_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  intake_id uuid not null references public.academic_intakes(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  school text not null,
  department text not null,
  kind text not null check (kind in ('guidelines', 'supervisor_feedback')),
  source text not null check (source in ('upload', 'paste')),
  file_name text not null,
  mime text not null,
  byte_size int not null default 0 check (byte_size >= 0),
  storage_path text,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'extracted', 'failed')),
  extracted_text text,
  extraction jsonb,
  fail_reason text,
  student_approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index academic_documents_user_idx on public.academic_documents (user_id, created_at desc);
create index academic_documents_intake_idx on public.academic_documents (intake_id);
create index academic_documents_project_idx on public.academic_documents (project_id);
create index academic_documents_school_idx on public.academic_documents (school, department);

create table public.academic_knowledge (
  id uuid primary key default gen_random_uuid(),
  school text not null,
  department text not null,
  kind text not null check (kind in ('guidelines', 'correction_pattern')),
  title text not null,
  body text not null,
  source_count int not null default 1 check (source_count >= 1),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index academic_knowledge_lookup_idx
  on public.academic_knowledge (school, department, published, updated_at desc);

create table public.knowledge_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.academic_documents(id) on delete cascade,
  knowledge_id uuid references public.academic_knowledge(id) on delete set null,
  school text not null,
  department text not null,
  anonymized_body text not null,
  status text not null default 'published' check (status in ('published', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (document_id)
);
create index knowledge_contributions_user_idx on public.knowledge_contributions (user_id);

alter table public.projects
  add constraint projects_intake_fk
  foreign key (intake_id) references public.academic_intakes(id) on delete set null;

alter table public.academic_intakes enable row level security;
alter table public.academic_documents enable row level security;
alter table public.academic_knowledge enable row level security;
alter table public.knowledge_contributions enable row level security;

create policy "academic_intakes_select_own" on public.academic_intakes
  for select using (auth.uid() = user_id);
create policy "academic_documents_select_own" on public.academic_documents
  for select using (auth.uid() = user_id);
create policy "academic_knowledge_select_published" on public.academic_knowledge
  for select using (published = true);
create policy "knowledge_contributions_select_own" on public.knowledge_contributions
  for select using (auth.uid() = user_id);

revoke all on public.academic_intakes from authenticated, anon;
revoke all on public.academic_documents from authenticated, anon;
revoke all on public.academic_knowledge from authenticated, anon;
revoke all on public.knowledge_contributions from authenticated, anon;

grant select on public.academic_intakes to authenticated;
grant select on public.academic_documents to authenticated;
grant select on public.academic_knowledge to authenticated;
grant select on public.knowledge_contributions to authenticated;

grant select, insert, update, delete on public.academic_intakes to service_role;
grant select, insert, update, delete on public.academic_documents to service_role;
grant select, insert, update, delete on public.academic_knowledge to service_role;
grant select, insert, update, delete on public.knowledge_contributions to service_role;
grant select, insert, update on public.projects to service_role;
grant select on public.profiles to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'academic-docs',
  'academic-docs',
  false,
  4194304,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- No storage policies for anon/authenticated: files are written and read by the service role only.
