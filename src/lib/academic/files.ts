import { ALLOWED_MIME, MAX_UPLOAD_BYTES } from "./types";

const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function safeFileName(name: string) {
  const base = name.split(/[/\\]/).pop() || "document";
  return base.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80) || "document";
}

export function mimeFromName(name: string, reported?: string) {
  if (reported && ALLOWED_MIME.has(reported)) return reported;
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_MIME[ext] ?? reported ?? "";
}

export function assertUpload(file: { name: string; type: string; size: number }) {
  if (file.size <= 0) return "The file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "Files must be 4 MB or smaller.";
  const mime = mimeFromName(file.name, file.type);
  if (!ALLOWED_MIME.has(mime)) {
    return "Upload a PDF, DOCX, TXT, or a photo (JPG, PNG, WEBP).";
  }
  return null;
}

export function isImageMime(mime: string) {
  return mime === "image/jpeg" || mime === "image/png" || mime === "image/webp";
}
