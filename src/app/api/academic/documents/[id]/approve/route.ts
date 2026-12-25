import { NextResponse } from "next/server";
import { isUuid, requireUser } from "@/lib/academic/auth";
import { mapDocument } from "@/lib/academic/map";
import { publishApprovedKnowledge } from "@/lib/academic/publish";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Unknown document." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const approved = body.approved !== false;

  const { data: doc } = await auth.admin
    .from("academic_documents")
    .select("id,intake_id,status,extraction")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  if (doc.status !== "extracted" || !doc.extraction) {
    return NextResponse.json({ error: "Analyse the document before approving it." }, { status: 400 });
  }

  const { data: saved, error } = await auth.admin
    .from("academic_documents")
    .update({
      student_approved: approved,
      approved_at: approved ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction")
    .single();
  if (error || !saved) return NextResponse.json({ error: error?.message ?? "Could not save approval." }, { status: 500 });

  if (approved) {
    const { data: profile } = await auth.admin.from("profiles").select("full_name").eq("id", auth.user.id).maybeSingle();
    await publishApprovedKnowledge(auth.admin, {
      userId: auth.user.id,
      intakeId: doc.intake_id,
      fullName: profile?.full_name,
    });
  }

  return NextResponse.json(mapDocument(saved));
}
