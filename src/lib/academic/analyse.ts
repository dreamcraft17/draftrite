import { chatJson, chatVisionJson } from "@/lib/ai";
import type { AcademicExtraction, DocKind } from "./types";

const SYSTEM =
  "You extract academic project requirements for a Nigerian final-year student. " +
  "Use only what the document actually says. Do not invent faculty rules. " +
  "If a field is absent, use an empty string or empty array. " +
  'Reply as JSON: {"summary":string,"chapterStructure":string[],"formattingRules":string[],' +
  '"citationStyle":string,"methodologyNotes":string[],"supervisorCorrections":[{"chapter":string,"instruction":string}],' +
  '"confidence":number}. confidence is 0 to 1. Keep lists short and concrete. ' +
  "Strip personal names, emails, phone numbers and matric numbers from every field.";

function asList(value: unknown) {
  return Array.isArray(value) ? value.map((x) => String(x).trim()).filter(Boolean).slice(0, 20) : [];
}

export function normaliseExtraction(raw: Partial<AcademicExtraction> | null | undefined): AcademicExtraction {
  const corrections = Array.isArray(raw?.supervisorCorrections)
    ? raw!.supervisorCorrections
        .map((c) => ({
          chapter: String(c?.chapter ?? "").trim() || "General",
          instruction: String(c?.instruction ?? "").trim(),
        }))
        .filter((c) => c.instruction)
        .slice(0, 30)
    : [];
  const confidence = Number(raw?.confidence);
  return {
    summary: String(raw?.summary ?? "").trim().slice(0, 2000),
    chapterStructure: asList(raw?.chapterStructure),
    formattingRules: asList(raw?.formattingRules),
    citationStyle: String(raw?.citationStyle ?? "").trim().slice(0, 200),
    methodologyNotes: asList(raw?.methodologyNotes),
    supervisorCorrections: corrections,
    confidence: Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0.5,
  };
}

function userPrompt(kind: DocKind, school: string, department: string, text: string) {
  const focus =
    kind === "guidelines"
      ? "This is a university or departmental guideline, handbook, or approved chapter structure. Extract structure, formatting, citation and methodology rules."
      : "This is supervisor feedback or a corrected project document. Extract each correction as a chapter-tagged instruction. Also capture any structural rules the supervisor stated.";
  return `${focus}\nSchool: ${school}\nDepartment: ${department}\n\nDocument:\n${text.slice(0, 24000)}`;
}

export async function analyseAcademicText(
  kind: DocKind,
  school: string,
  department: string,
  text: string,
) {
  const raw = await chatJson<Partial<AcademicExtraction>>(SYSTEM, userPrompt(kind, school, department, text));
  return normaliseExtraction(raw);
}

export async function analyseAcademicImage(
  kind: DocKind,
  school: string,
  department: string,
  image: { mime: string; base64: string },
) {
  const raw = await chatVisionJson<Partial<AcademicExtraction>>(
    SYSTEM + " Read the photo carefully, including handwriting if it is legible.",
    userPrompt(kind, school, department, "[The document is in the attached photo.]"),
    image,
  );
  return normaliseExtraction(raw);
}

export function extractionToBody(kind: DocKind, extraction: AcademicExtraction) {
  const lines = [
    extraction.summary,
    extraction.chapterStructure.length ? `Chapter structure:\n- ${extraction.chapterStructure.join("\n- ")}` : "",
    extraction.formattingRules.length ? `Formatting:\n- ${extraction.formattingRules.join("\n- ")}` : "",
    extraction.citationStyle ? `Citation style: ${extraction.citationStyle}` : "",
    extraction.methodologyNotes.length ? `Methodology notes:\n- ${extraction.methodologyNotes.join("\n- ")}` : "",
    kind === "supervisor_feedback" && extraction.supervisorCorrections.length
      ? `Correction patterns:\n- ${extraction.supervisorCorrections.map((c) => `${c.chapter}: ${c.instruction}`).join("\n- ")}`
      : "",
  ];
  return lines.filter(Boolean).join("\n\n").trim();
}

export function formatExtractionForPrompt(label: string, extraction: AcademicExtraction) {
  return `${label}\n${extractionToBody(label.toLowerCase().includes("feedback") ? "supervisor_feedback" : "guidelines", extraction)}`;
}
