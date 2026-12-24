import { createHmac, timingSafeEqual } from "node:crypto";

/** Cek X-Hub-Signature-256 dari raw body dengan app secret, constant-time. */
export function verifySignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WA_APP_SECRET;
  if (!secret || !header || !header.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  const given = Buffer.from(header.slice(7), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export type InboundMessage = {
  id: string;
  /** Nomor pengirim (digit saja, tanpa +). Kosong bila pengguna memakai username WhatsApp. */
  fromPhone: string | null;
  /** ID pengguna (BSUID) bila ada. */
  bsuid: string | null;
  type: string;
  text: string;
};

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

/** Ambil pesan masuk dari payload webhook Meta. */
export function parseInbound(payload: unknown): InboundMessage[] {
  const out: InboundMessage[] = [];
  for (const entry of arr(obj(payload).entry)) {
    for (const change of arr(obj(entry).changes)) {
      const value = obj(obj(change).value);
      const contact = obj(arr(value.contacts)[0]);
      for (const m of arr(value.messages)) {
        const msg = obj(m);
        const id = str(msg.id);
        if (!id) continue;
        out.push({
          id,
          fromPhone: str(msg.from)?.replace(/\D/g, "") || null,
          // Nama field BSUID mengikuti dokumentasi Meta; cek lagi saat uji nyata.
          bsuid: str(msg.from_user_id) ?? str(contact.user_id),
          type: str(msg.type) ?? "unknown",
          text: str(obj(msg.text).body) ?? "",
        });
      }
    }
  }
  return out;
}

/** Balasan teks (FR-09). Bisa dimatikan dengan WA_REPLY_ENABLED=false. */
export async function sendText(toPhoneDigits: string, body: string): Promise<void> {
  if (process.env.WA_REPLY_ENABLED === "false") return;
  const { WA_ACCESS_TOKEN, WA_PHONE_NUMBER_ID } = process.env;
  if (!WA_ACCESS_TOKEN || !WA_PHONE_NUMBER_ID) return;
  const ver = process.env.WA_GRAPH_VERSION || "v21.0";
  const res = await fetch(`https://graph.facebook.com/${ver}/${WA_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WA_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: toPhoneDigits, type: "text", text: { body } }),
  });
  if (!res.ok) console.error("wa send failed", res.status);
}
