import type { SupabaseClient } from "@supabase/supabase-js";
import { anonymizeText, looksLikePii } from "./anonymize";
import { extractionToBody, normaliseExtraction } from "./analyse";
import type { AcademicExtraction, DocKind } from "./types";

export async function publishApprovedKnowledge(
  admin: SupabaseClient,
  opts: { userId: string; intakeId: string; fullName?: string | null },
) {
  const { data: intake } = await admin
    .from("academic_intakes")
    .select("id,user_id,school,department,share_consent")
    .eq("id", opts.intakeId)
    .eq("user_id", opts.userId)
    .maybeSingle();
  if (!intake?.share_consent) return { published: 0 };

  const { data: docs } = await admin
    .from("academic_documents")
    .select("id,kind,extraction,student_approved,status")
    .eq("intake_id", opts.intakeId)
    .eq("user_id", opts.userId)
    .eq("student_approved", true)
    .eq("status", "extracted");

  let published = 0;
  for (const doc of docs ?? []) {
    if (!doc.extraction) continue;
    const { data: existing } = await admin
      .from("knowledge_contributions")
      .select("id,knowledge_id,status")
      .eq("document_id", doc.id)
      .maybeSingle();
    if (existing?.status === "published") continue;
    if (existing?.status === "withdrawn" && existing.knowledge_id) {
      await admin.from("academic_knowledge").update({ published: true, updated_at: new Date().toISOString() }).eq("id", existing.knowledge_id);
      await admin.from("knowledge_contributions").update({ status: "published" }).eq("id", existing.id);
      published += 1;
      continue;
    }

    const extraction = normaliseExtraction(doc.extraction as AcademicExtraction);
    const kind = doc.kind as DocKind;
    const raw = extractionToBody(kind, extraction);
    if (!raw) continue;
    const body = anonymizeText(raw, [opts.fullName ?? ""]);
    if (!body || looksLikePii(body)) continue;

    const knowledgeKind = kind === "supervisor_feedback" ? "correction_pattern" : "guidelines";
    const title =
      knowledgeKind === "guidelines"
        ? `${intake.department} project guidelines`
        : `${intake.department} supervisor correction patterns`;

    const { data: knowledge, error } = await admin
      .from("academic_knowledge")
      .insert({
        school: intake.school,
        department: intake.department,
        kind: knowledgeKind,
        title,
        body,
        source_count: 1,
        published: true,
      })
      .select("id")
      .single();
    if (error || !knowledge) continue;

    await admin.from("knowledge_contributions").insert({
      user_id: opts.userId,
      document_id: doc.id,
      knowledge_id: knowledge.id,
      school: intake.school,
      department: intake.department,
      anonymized_body: body,
      status: "published",
    });
    published += 1;
  }
  return { published };
}
