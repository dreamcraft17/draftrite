import { NextResponse } from "next/server";
import { isUuid, requireUser } from "@/lib/academic/auth";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  const intakeId = String(body.intakeId ?? "");
  const title = String(body.title ?? "").trim();
  const topic = String(body.topic ?? title).trim();
  if (!isUuid(intakeId) || !title) return NextResponse.json({ error: "Pick a topic to start." }, { status: 400 });

  const { data: intake } = await auth.admin
    .from("academic_intakes")
    .select("id,school,department,course,status")
    .eq("id", intakeId)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!intake) return NextResponse.json({ error: "Setup not found." }, { status: 404 });

  const { data: project, error } = await auth.admin
    .from("projects")
    .insert({
      user_id: auth.user.id,
      title,
      topic,
      school: intake.school,
      department: intake.department,
      course: intake.course,
      intake_id: intake.id,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !project) return NextResponse.json({ error: error?.message ?? "Could not create project." }, { status: 500 });

  await auth.admin
    .from("academic_documents")
    .update({ project_id: project.id })
    .eq("intake_id", intake.id)
    .eq("user_id", auth.user.id);
  await auth.admin
    .from("academic_intakes")
    .update({ status: "completed", updated_at: new Date().toISOString() })
    .eq("id", intake.id)
    .eq("user_id", auth.user.id);

  return NextResponse.json({ id: project.id });
}
