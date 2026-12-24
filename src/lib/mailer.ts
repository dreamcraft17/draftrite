import { randomInt, timingSafeEqual } from "node:crypto";
import { hmacHex } from "@/lib/phone";

export const EMAIL_CODE_TTL_MS = 10 * 60 * 1000;

export function isEmailFlagOn(): boolean {
  return process.env.EMAIL_VERIFY_ENABLED === "true";
}

export function normalizeEmail(input: string): string | null {
  const e = input.trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return null;
  return e;
}

export function generateEmailCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** HMAC terikat ke id sesi, supaya kode 6 digit yang sama tidak menghasilkan hash yang sama. */
export function emailCodeHmac(id: string, code: string): string {
  return hmacHex(`email:${id}:${code}`);
}

export function hmacEquals(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Samarkan email di log (NFR-06): a***@domain.com */
export function maskEmail(e: string): string {
  const [u, d] = e.split("@");
  return `${u.slice(0, 1)}***@${d}`;
}

async function sleep(ms: number) { await new Promise((r) => setTimeout(r, ms)); }

/** Kirim email lewat Resend REST API. Retry untuk 5xx/429/jaringan; 4xx lain tidak di-retry. */
export async function sendEmail(opts: {
  to: string; subject: string; text: string; html: string; idempotencyKey: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from = process.env.EMAIL_FROM || "DraftRite <onboarding@resend.dev>";

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": opts.idempotencyKey,
        },
        body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, text: opts.text, html: opts.html }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return true;
      console.error("resend failed", res.status);
      if (res.status !== 429 && res.status < 500) return false;
      const ra = Number(res.headers.get("retry-after"));
      await sleep(Math.min((ra > 0 ? ra : 2 ** attempt) * 1000, 4000));
    } catch {
      await sleep(2 ** attempt * 500);
    }
  }
  return false;
}

export function otpEmail(code: string) {
  const minutes = EMAIL_CODE_TTL_MS / 60000;
  const text =
    `Kode verifikasi DraftRite kamu: ${code}\n\nBerlaku ${minutes} menit. ` +
    `Jangan berikan kode ini ke siapa pun. Kalau bukan kamu yang meminta, abaikan email ini.`;
  const html =
    `<p>Kode verifikasi DraftRite kamu:</p>` +
    `<p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p>` +
    `<p>Berlaku ${minutes} menit. Jangan berikan kode ini ke siapa pun. ` +
    `Kalau bukan kamu yang meminta, abaikan email ini.</p>`;
  return { subject: "Kode verifikasi DraftRite", text, html };
}
