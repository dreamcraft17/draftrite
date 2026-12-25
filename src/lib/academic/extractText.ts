import { MAX_EXTRACT_CHARS } from "./types";
import { isImageMime } from "./files";

export type ExtractResult =
  | { ok: true; text: string; needsVision: false }
  | { ok: true; text: ""; needsVision: true; image: { mime: string; base64: string } }
  | { ok: false; reason: string };

function clip(text: string) {
  return text.replace(/\u0000/g, "").replace(/\s+\n/g, "\n").trim().slice(0, MAX_EXTRACT_CHARS);
}

async function fromPdf(buf: Buffer) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: true });
  return clip(Array.isArray(text) ? text.join("\n") : String(text ?? ""));
}

async function fromDocx(buf: Buffer) {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer: buf });
  return clip(result.value ?? "");
}

export async function extractDocumentText(buf: Buffer, mime: string): Promise<ExtractResult> {
  try {
    if (mime === "text/plain" || mime === "text/markdown") {
      const text = clip(buf.toString("utf8"));
      if (!text) return { ok: false, reason: "The text file was empty." };
      return { ok: true, text, needsVision: false };
    }
    if (mime === "application/pdf") {
      const text = await fromPdf(buf);
      if (text.length < 40) {
        return { ok: false, reason: "This PDF looks scanned or empty. Upload a photo of the pages, or paste the text." };
      }
      return { ok: true, text, needsVision: false };
    }
    if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const text = await fromDocx(buf);
      if (!text) return { ok: false, reason: "Could not read text from this Word file." };
      return { ok: true, text, needsVision: false };
    }
    if (isImageMime(mime)) {
      return { ok: true, text: "", needsVision: true, image: { mime, base64: buf.toString("base64") } };
    }
    return { ok: false, reason: "Unsupported file type." };
  } catch {
    return { ok: false, reason: "Could not read this file. Try another PDF, Word file, photo, or paste the text." };
  }
}
