import { NextResponse } from "next/server";
import { chatJson } from "@/lib/ai";
import { gate } from "@/lib/aiGate";
import { SECTIONS } from "@/lib/acad";
import { loadAcademicPrompt } from "@/lib/academic/context";

const GUIDE: Record<string, string> = {
  proposal: "a project proposal: background, statement of the problem, objectives, research questions, scope, and significance",
  ch1: "Chapter 1 (Introduction): background of the study, statement of the problem, objectives, research questions, hypotheses, significance, scope, definition of terms",
  ch2: "Chapter 2 (Literature Review): conceptual review, theoretical framework, empirical review, and a gap summary. Do not invent citations; use placeholders like [Author, Year] for the student to fill in",
  ch3: "Chapter 3 (Methodology): research design, population, sample size and technique, instrument, validity and reliability, data collection, method of analysis, ethics",
  ch4: "Chapter 4 (Results and Discussion): structure and headings only, with guidance on what to report. Do not fabricate data or numbers",
  ch5: "Chapter 5 (Summary, Conclusion, Recommendations): summary of findings, conclusion, recommendations, limitations, suggestions for further study",
};

// Drafts one section. Nothing is saved here: the student reviews, edits and approves it in the editor.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const key = String(body.key ?? "");
  if (!SECTIONS.some((s) => s.key === key)) return NextResponse.json({ error: "Unknown section" }, { status: 400 });
  const g = await gate();
  if ("error" in g) return g.error;
  const { data: p } = await g.supabase
    .from("projects").select("id,title,topic,school,department,course,content,intake_id").eq("id", body.projectId).single();
  if (!p) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  try {
    const academic = await loadAcademicPrompt({
      userId: g.user.id,
      school: p.school,
      department: p.department,
      projectId: p.id,
      intakeId: p.intake_id,
    });
    const out = await chatJson<{ text: string }>(
      "You are a supervisor-style writing coach for a Nigerian final-year student. Draft a starting point the student will edit and own. " +
        'Use formal academic English, Nigerian context, and clear headings. Reply as JSON: {"text": string} with plain text (no markdown symbols). ' +
        "Follow departmental chapter structure, formatting and supervisor instructions when they are provided.",
      `Write ${GUIDE[key]}.\nTopic: ${p.topic || p.title}\nSchool: ${p.school}\nDepartment: ${p.department}\nCourse: ${p.course}\n` +
        (key !== "proposal" && p.content?.proposal ? `Approved proposal:\n${String(p.content.proposal).slice(0, 2500)}\n` : "") +
        (academic ? `\n${academic}` : ""),
    );
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
