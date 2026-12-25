import type { AcademicExtraction, DocumentPublic, IntakePublic } from "./types";
import { normaliseExtraction } from "./analyse";

type IntakeRow = {
  id: string;
  school: string;
  department: string;
  course: string;
  interest: string;
  guidelines_skipped: boolean;
  feedback_skipped: boolean;
  share_consent: boolean;
  status: string;
};

type DocRow = {
  id: string;
  kind: DocumentPublic["kind"];
  source: DocumentPublic["source"];
  file_name: string;
  mime: string;
  status: string;
  fail_reason: string | null;
  student_approved: boolean;
  extraction: AcademicExtraction | Record<string, unknown> | null;
};

export function mapDocument(row: DocRow): DocumentPublic {
  return {
    id: row.id,
    kind: row.kind,
    source: row.source,
    fileName: row.file_name,
    mime: row.mime,
    status: row.status,
    failReason: row.fail_reason,
    studentApproved: row.student_approved,
    extraction: row.extraction ? normaliseExtraction(row.extraction as AcademicExtraction) : null,
  };
}

export function mapIntake(row: IntakeRow, docs: DocRow[]): IntakePublic {
  return {
    id: row.id,
    school: row.school,
    department: row.department,
    course: row.course,
    interest: row.interest,
    guidelinesSkipped: row.guidelines_skipped,
    feedbackSkipped: row.feedback_skipped,
    shareConsent: row.share_consent,
    status: row.status,
    documents: docs.map(mapDocument),
  };
}
