import { NextResponse } from "next/server";
import { chatJson } from "@/lib/ai";
import { gate } from "@/lib/aiGate";

// Free topic generator: login required, counts against the daily AI cap.
export async function POST(req: Request) {
  const g = await gate();
  if ("error" in g) return g.error;
  const { department = "", course = "", interest = "" } = await req.json().catch(() => ({}));
  if (!department) return NextResponse.json({ error: "department is required" }, { status: 400 });
  try {
    const out = await chatJson<{ topics: { title: string; why: string }[] }>(
      "You help Nigerian final-year university students pick researchable project topics. " +
        'Reply as JSON: {"topics":[{"title":string,"why":string}]} with exactly 5 topics. ' +
        "Each topic must be specific, feasible with a student survey or secondary data in Nigeria, and phrased as a formal project title. 'why' is one short sentence.",
      `Department: ${department}\nCourse: ${course}\nInterest: ${interest}`
    );
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
