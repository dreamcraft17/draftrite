import { createHmac, randomInt } from "node:crypto";

export const CODE_TTL_MS = 5 * 60 * 1000;
export const CODE_RE = /VERIFY-[A-Z2-9]{8}/;
// Tanpa 0/1/I/O supaya tidak salah baca.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** FR-01: normalkan ke E.164. 0812… / 62812… / +62812… -> +62812…; null bila tidak valid. */
export function normalizePhone(input: string): string | null {
  const raw = input.trim().replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(raw)) return null;
  let digits = raw.replace(/^\+/, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (!raw.startsWith("+") && digits.startsWith("8")) digits = "62" + digits;
  if (digits.startsWith("62") && !/^628\d{7,11}$/.test(digits)) return null;
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  return "+" + digits;
}

/** Kode acak sekali pakai dari generator kriptografis (FR-03). */
export function generateCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `VERIFY-${s}`;
}

function key(): string {
  const k = process.env.PHONE_CODE_HMAC_KEY;
  if (!k) throw new Error("PHONE_CODE_HMAC_KEY belum diisi");
  return k;
}

export function hmacHex(value: string): string {
  return createHmac("sha256", key()).update(value).digest("hex");
}

/** NFR-06: nomor disamarkan di log dan balasan. */
export function maskPhone(e164: string): string {
  return e164.length <= 6 ? "***" : e164.slice(0, 3) + "*".repeat(e164.length - 6) + e164.slice(-3);
}

export function isFlagOn(): boolean {
  return process.env.PHONE_VERIFY_ENABLED === "true";
}
