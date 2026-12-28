const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const URL = /\bhttps?:\/\/[^\s)]+/gi;
const PHONE = /(?:\+|00)?\d[\d\s().-]{8,}\d/g;
const MATRIC = /\b(?:[A-Z]{2,}\/)?\d{2}\/[A-Z0-9]{2,}\/\d{3,}\b|\b\d{8,12}\b/gi;
// Judul boleh huruf kecil atau kapital ("supervisor:", "Supervisor:", "Dr."). Bagian nama tetap
// case-sensitive, jadi flag i tidak dipakai. "Student" berkapital wajib pakai ":" atau "-" supaya
// frasa seperti "Student Performance" tidak ikut disamarkan.
const NAME_LINE = /\b(?:(?:student|[Ss]upervisor|[Ll]ecturer|[Pp]rof(?:essor)?|[Dd]r|[Mm]rs?|[Mm]iss)\.?\s*[:\-]?\s*|[Ss]tudent\s*[:\-]\s*)[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3}/g;

export function anonymizeText(input: string, extras: string[] = []) {
  let out = input.replace(EMAIL, "[email]").replace(URL, "[link]").replace(PHONE, "[phone]").replace(MATRIC, "[id]");
  out = out.replace(NAME_LINE, "[name]");
  for (const extra of extras) {
    const name = extra.trim();
    if (name.length < 3) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), "[name]");
  }
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

export function looksLikePii(text: string) {
  return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)
    || /(?:\+|00)?\d[\d\s().-]{8,}\d/.test(text)
    || /\b(?:[A-Z]{2,}\/)?\d{2}\/[A-Z0-9]{2,}\/\d{3,}\b/i.test(text);
}
