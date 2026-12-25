import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid, requireUser } from "@/lib/academic/auth";
import { mapIntake } from "@/lib/academic/map";

async function loadIntake(admin: SupabaseClient, userId: string, id: string) {
  const { data: intake } = await admin
    .from("academic_intakes")
    .select("id,school,department,course,interest,guidelines_skipped,feedback_skipped,share_consent,status")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!intake) return null;
  const { data: docs } = await admin
    .from("academic_documents")
    .select("id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction")
    .eq("intake_id", id)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  return mapIntake(intake, docs ?? []);
}

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Unknown setup." }, { status: 404 });
  const intake = await loadIntake(auth.admin, auth.user.id, id);
  if (!intake) return NextResponse.json({ error: "Setup not found." }, { status: 404 });
  return NextResponse.json(intake);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Unknown setup." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.guidelinesSkipped === true) patch.guidelines_skipped = true;
  if (body.feedbackSkipped === true) patch.feedback_skipped = true;
  const { data, error } = await auth.admin
    .from("academic_intakes")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .eq("status", "open")
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Setup not found." }, { status: 404 });
  const intake = await loadIntake(auth.admin, auth.user.id, id);
  return NextResponse.json(intake);
}
