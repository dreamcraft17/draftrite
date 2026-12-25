import { NextResponse } from "next/server";
import { requireUser } from "@/lib/academic/auth";
import { DEPARTMENTS, SCHOOLS } from "@/lib/acad";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  const school = String(body.school ?? "").trim();
  const department = String(body.department ?? "").trim();
  const course = String(body.course ?? "").trim();
  const interest = String(body.interest ?? "").trim();
  if (!school || !SCHOOLS.includes(school)) return NextResponse.json({ error: "Choose your school." }, { status: 400 });
  if (!department || !DEPARTMENTS.includes(department)) {
    return NextResponse.json({ error: "Choose your department." }, { status: 400 });
  }
  if (!course) return NextResponse.json({ error: "Enter your course." }, { status: 400 });

  const { data, error } = await auth.admin
    .from("academic_intakes")
    .insert({
      user_id: auth.user.id,
      school,
      department,
      course,
      interest,
    })
    .select("id,school,department,course,interest,guidelines_skipped,feedback_skipped,share_consent,status")
    .single();
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Could not start project setup." }, { status: 500 });
  return NextResponse.json({
    id: data.id,
    school: data.school,
    department: data.department,
    course: data.course,
    interest: data.interest,
    guidelinesSkipped: data.guidelines_skipped,
    feedbackSkipped: data.feedback_skipped,
    shareConsent: data.share_consent,
    status: data.status,
    documents: [],
  });
}
