import { NextResponse } from "next/server";
import { gate } from "@/lib/aiGate";
import { isUuid, requireUser } from "@/lib/academic/auth";
import { analyseAcademicImage, analyseAcademicText } from "@/lib/academic/analyse";
import { extractDocumentText } from "@/lib/academic/extractText";
import { mapDocument } from "@/lib/academic/map";
import type { DocKind } from "@/lib/academic/types";

const DOC_SELECT = "id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction,storage_path,extracted_text,school,department,user_id";

export async function POST(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Unknown document." }, { status: 404 });

  const { data: doc } = await auth.admin
    .from("academic_documents")
    .select(DOC_SELECT)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  if (doc.status === "extracted" && doc.extraction) {
    return NextResponse.json(mapDocument(doc));
  }

  try {
    let extractedText = doc.extracted_text ?? "";
    let image: { mime: string; base64: string } | null = null;

    if (!extractedText) {
      if (!doc.storage_path) throw new Error("The stored file is missing.");
      const { data: blob, error } = await auth.admin.storage.from("academic-docs").download(doc.storage_path);
      if (error || !blob) throw new Error("Could not read the stored file.");
      const buf = Buffer.from(await blob.arrayBuffer());
      const extracted = await extractDocumentText(buf, doc.mime);
      if (!extracted.ok) {
        await auth.admin.from("academic_documents").update({ status: "failed", fail_reason: extracted.reason }).eq("id", id);
        return NextResponse.json({ error: extracted.reason }, { status: 422 });
      }
      if (extracted.needsVision) image = extracted.image;
      else extractedText = extracted.text;
    }

    const g = await gate();
    if ("error" in g) return g.error;

    const extraction = image
      ? await analyseAcademicImage(doc.kind as DocKind, doc.school, doc.department, image)
      : await analyseAcademicText(doc.kind as DocKind, doc.school, doc.department, extractedText);
    if (image) extractedText = extraction.summary;

    const { data: saved, error: saveErr } = await auth.admin
      .from("academic_documents")
      .update({
        status: "extracted",
        extracted_text: extractedText.slice(0, 80_000),
        extraction,
        fail_reason: null,
        student_approved: false,
        approved_at: null,
      })
      .eq("id", id)
      .select("id,kind,source,file_name,mime,status,fail_reason,student_approved,extraction")
      .single();
    if (saveErr || !saved) return NextResponse.json({ error: saveErr?.message ?? "Could not save the analysis." }, { status: 500 });
    return NextResponse.json(mapDocument(saved));
  } catch (e) {
    const reason = (e as Error).message || "Analysis failed.";
    await auth.admin.from("academic_documents").update({ status: "failed", fail_reason: reason }).eq("id", id);
    return NextResponse.json({ error: reason }, { status: 502 });
  }
}
