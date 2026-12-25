import { NextResponse } from "next/server";
import { isUuid, requireUser } from "@/lib/academic/auth";
import { loadProjectAcademicSummary } from "@/lib/academic/context";
import { mapDocument } from "@/lib/academic/map";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const summary = await loadProjectAcademicSummary(auth.supabase, auth.user.id, id);
  if (!summary) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({
    intakeId: summary.project.intake_id,
    school: summary.project.school,
    department: summary.project.department,
    shareConsent: summary.shareConsent,
    documents: summary.documents.map(mapDocument),
    shared: summary.shared.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
    })),
  });
}
