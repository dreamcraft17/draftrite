export const DOC_KINDS = ["guidelines", "supervisor_feedback"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_EXTRACT_CHARS = 80_000;
export const MAX_PASTE_CHARS = 40_000;

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type AcademicExtraction = {
  summary: string;
  chapterStructure: string[];
  formattingRules: string[];
  citationStyle: string;
  methodologyNotes: string[];
  supervisorCorrections: { chapter: string; instruction: string }[];
  confidence: number;
};

export type IntakePublic = {
  id: string;
  school: string;
  department: string;
  course: string;
  interest: string;
  guidelinesSkipped: boolean;
  feedbackSkipped: boolean;
  shareConsent: boolean;
  status: string;
  documents: DocumentPublic[];
};

export type DocumentPublic = {
  id: string;
  kind: DocKind;
  source: "upload" | "paste";
  fileName: string;
  mime: string;
  status: string;
  failReason: string | null;
  studentApproved: boolean;
  extraction: AcademicExtraction | null;
};
