import { NextResponse } from "next/server";
import { chatJson } from "@/lib/ai";
import { gate } from "@/lib/aiGate";
import { isUuid } from "@/lib/academic/auth";
import { loadAcademicPrompt } from "@/lib/academic/context";

// Free topic generator: login required, counts against the daily AI cap.
export async function POST(req: Request) {
  const g = await gate();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => ({}));
  const department = String(body.department ?? "");
  const course = String(body.course ?? "");
  const interest = String(body.interest ?? "");
  const school = String(body.school ?? "");
  const intakeId = String(body.intakeId ?? "");
  if (!department) return NextResponse.json({ error: "department is required" }, { status: 400 });
  try {
    const academic = await loadAcademicPrompt({
      userId: g.user.id,
      school,
      department,
      intakeId: isUuid(intakeId) ? intakeId : null,
    });
    const out = await chatJson<{ topics: { title: string; why: string }[] }>(
      "You help Nigerian final-year university students pick researchable project topics. " +
        'Reply as JSON: {"topics":[{"title":string,"why":string}]} with exactly 5 topics. ' +
        "Each topic must be specific, feasible with a student survey or secondary data in Nigeria, and phrased as a formal project title. 'why' is one short sentence. " +
        "If departmental rules are provided, keep every topic inside those rules.",
      `School: ${school}\nDepartment: ${department}\nCourse: ${course}\nInterest: ${interest}` +
        (academic ? `\n\n${academic}` : ""),
    );
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
