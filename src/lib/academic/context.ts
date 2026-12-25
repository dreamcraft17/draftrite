import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatExtractionForPrompt, normaliseExtraction } from "./analyse";
import type { AcademicExtraction, DocKind } from "./types";

export async function loadAcademicPrompt(opts: {
  userId: string;
  school?: string | null;
  department?: string | null;
  projectId?: string | null;
  intakeId?: string | null;
}) {
  const admin = createAdminClient();
  const school = (opts.school ?? "").trim();
  const department = (opts.department ?? "").trim();
  const chunks: string[] = [];

  let query = admin
    .from("academic_documents")
    .select("kind,extraction,student_approved")
    .eq("user_id", opts.userId)
    .eq("student_approved", true)
    .eq("status", "extracted");
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  else if (opts.intakeId) query = query.eq("intake_id", opts.intakeId);

  const { data: docs } = await query;
  for (const doc of docs ?? []) {
    if (!doc.extraction) continue;
    const extraction = normaliseExtraction(doc.extraction as AcademicExtraction);
    const label = (doc.kind as DocKind) === "supervisor_feedback"
      ? "Student's approved supervisor feedback"
      : "Student's approved departmental guidelines";
    chunks.push(formatExtractionForPrompt(label, extraction));
  }

  if (school && department) {
    const { data: shared } = await admin
      .from("academic_knowledge")
      .select("kind,title,body")
      .eq("school", school)
      .eq("department", department)
      .eq("published", true)
      .order("updated_at", { ascending: false })
      .limit(8);
    for (const row of shared ?? []) {
      chunks.push(`Shared ${row.kind} knowledge for ${school}, ${department}: ${row.title}\n${String(row.body).slice(0, 1800)}`);
    }
  }

  if (!chunks.length) return "";
  return (
    "Use the following academic requirements when they apply. Prefer the student's own approved documents over shared notes. " +
    "Do not invent faculty rules that are not listed.\n\n" +
    chunks.join("\n\n").slice(0, 9000)
  );
}

export async function loadProjectAcademicSummary(supabase: SupabaseClient, userId: string, projectId: string) {
  const admin = createAdminClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id,school,department,intake_id")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!project) return null;

  const { data: docs } = await admin
    .from("academic_documents")
    .select("id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction")
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });

  const { data: shared } = project.school && project.department
    ? await admin
        .from("academic_knowledge")
        .select("id,kind,title,body,updated_at")
        .eq("school", project.school)
        .eq("department", project.department)
        .eq("published", true)
        .order("updated_at", { ascending: false })
        .limit(6)
    : { data: [] };

  let shareConsent = false;
  if (project.intake_id) {
    const { data: intake } = await admin
      .from("academic_intakes")
      .select("share_consent")
      .eq("id", project.intake_id)
      .eq("user_id", userId)
      .maybeSingle();
    shareConsent = !!intake?.share_consent;
  }

  return { project, documents: docs ?? [], shared: shared ?? [], shareConsent };
}
