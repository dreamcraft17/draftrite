import { NextResponse } from "next/server";
import { isUuid, requireUser } from "@/lib/academic/auth";
import { mapIntake } from "@/lib/academic/map";
import { publishApprovedKnowledge } from "@/lib/academic/publish";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Unknown setup." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const share = body.share === true;

  const { data: intake, error } = await auth.admin
    .from("academic_intakes")
    .update({
      share_consent: share,
      consent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("id,school,department,course,interest,guidelines_skipped,feedback_skipped,share_consent,status")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!intake) return NextResponse.json({ error: "Setup not found." }, { status: 404 });

  if (!share) {
    const { data: docs } = await auth.admin.from("academic_documents").select("id").eq("intake_id", id).eq("user_id", auth.user.id);
    const docIds = (docs ?? []).map((d) => d.id);
    if (docIds.length) {
      const { data: contribs } = await auth.admin
        .from("knowledge_contributions")
        .select("id,knowledge_id")
        .eq("user_id", auth.user.id)
        .in("document_id", docIds);
      for (const row of contribs ?? []) {
        if (row.knowledge_id) {
          await auth.admin.from("academic_knowledge").update({ published: false, updated_at: new Date().toISOString() }).eq("id", row.knowledge_id);
        }
        await auth.admin.from("knowledge_contributions").update({ status: "withdrawn" }).eq("id", row.id);
      }
    }
  } else {
    const { data: profile } = await auth.admin.from("profiles").select("full_name").eq("id", auth.user.id).maybeSingle();
    await publishApprovedKnowledge(auth.admin, { userId: auth.user.id, intakeId: id, fullName: profile?.full_name });
  }

  const { data: docs } = await auth.admin
    .from("academic_documents")
    .select("id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction")
    .eq("intake_id", id)
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: true });
  return NextResponse.json(mapIntake(intake, docs ?? []));
}
