import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireUser, isUuid } from "@/lib/academic/auth";
import { assertUpload, mimeFromName, safeFileName } from "@/lib/academic/files";
import { mapDocument } from "@/lib/academic/map";
import { DOC_KINDS, MAX_PASTE_CHARS, type DocKind } from "@/lib/academic/types";

const DOC_SELECT = "id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction";

async function resolveIntake(admin: SupabaseClient, userId: string, intakeId: string, projectId: string) {
  if (intakeId && isUuid(intakeId)) {
    const { data } = await admin
      .from("academic_intakes")
      .select("id,school,department,status")
      .eq("id", intakeId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) return null;
    const { data: project } = await admin
      .from("projects")
      .select("id")
      .eq("intake_id", data.id)
      .eq("user_id", userId)
      .maybeSingle();
    return { ...data, projectId: project?.id ?? null };
  }
  if (!projectId || !isUuid(projectId)) return null;
  const { data: project } = await admin
    .from("projects")
    .select("id,school,department,course,intake_id")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!project) return null;
  if (project.intake_id) {
    return { id: project.intake_id as string, school: project.school as string, department: project.department as string, status: "completed", projectId: project.id };
  }
  const { data: created } = await admin
    .from("academic_intakes")
    .insert({
      user_id: userId,
      school: project.school || "Other",
      department: project.department || "Other",
      course: project.course || "",
      status: "completed",
    })
    .select("id,school,department,status")
    .single();
  if (!created) return null;
  await admin.from("projects").update({ intake_id: created.id }).eq("id", project.id).eq("user_id", userId);
  return { ...created, projectId: project.id };
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    const intakeId = String(body.intakeId ?? "");
    const projectId = String(body.projectId ?? "");
    const kind = String(body.kind ?? "") as DocKind;
    const text = String(body.text ?? "").trim();
    if (!DOC_KINDS.includes(kind)) {
      return NextResponse.json({ error: "Missing document details." }, { status: 400 });
    }
    if (text.length < 20) return NextResponse.json({ error: "Paste a bit more of the document." }, { status: 400 });
    if (text.length > MAX_PASTE_CHARS) return NextResponse.json({ error: "That paste is too long." }, { status: 400 });
    const intake = await resolveIntake(auth.admin, auth.user.id, intakeId, projectId);
    if (!intake) return NextResponse.json({ error: "Setup not found." }, { status: 404 });

    const { data, error } = await auth.admin
      .from("academic_documents")
      .insert({
        user_id: auth.user.id,
        intake_id: intake.id,
        project_id: intake.projectId,
        school: intake.school,
        department: intake.department,
        kind,
        source: "paste",
        file_name: kind === "guidelines" ? "pasted-guidelines.txt" : "pasted-feedback.txt",
        mime: "text/plain",
        byte_size: Buffer.byteLength(text, "utf8"),
        status: "uploaded",
        extracted_text: text,
      })
      .select(DOC_SELECT)
      .single();
    if (error || !data) return NextResponse.json({ error: error?.message ?? "Could not save the paste." }, { status: 500 });
    return NextResponse.json(mapDocument(data));
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Upload a file." }, { status: 400 });
  const intakeId = String(form.get("intakeId") ?? "");
  const projectId = String(form.get("projectId") ?? "");
  const kind = String(form.get("kind") ?? "") as DocKind;
  const file = form.get("file");
  if (!DOC_KINDS.includes(kind) || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing document details." }, { status: 400 });
  }
  const problem = assertUpload(file);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const intake = await resolveIntake(auth.admin, auth.user.id, intakeId, projectId);
  if (!intake) return NextResponse.json({ error: "Setup not found." }, { status: 404 });

  const mime = mimeFromName(file.name, file.type);
  const fileName = safeFileName(file.name);
  const bytes = Buffer.from(await file.arrayBuffer());
  const docId = crypto.randomUUID();
  const storagePath = `${auth.user.id}/${intake.id}/${docId}-${fileName}`;

  const { error: upErr } = await auth.admin.storage.from("academic-docs").upload(storagePath, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (upErr) return NextResponse.json({ error: "Could not store the file securely." }, { status: 500 });

  const { data, error } = await auth.admin
    .from("academic_documents")
    .insert({
      id: docId,
      user_id: auth.user.id,
      intake_id: intake.id,
      project_id: intake.projectId,
      school: intake.school,
      department: intake.department,
      kind,
      source: "upload",
      file_name: fileName,
      mime,
      byte_size: bytes.length,
      storage_path: storagePath,
      status: "uploaded",
    })
    .select(DOC_SELECT)
    .single();
  if (error || !data) {
    await auth.admin.storage.from("academic-docs").remove([storagePath]);
    return NextResponse.json({ error: error?.message ?? "Could not save the document." }, { status: 500 });
  }
  return NextResponse.json(mapDocument(data));
}
