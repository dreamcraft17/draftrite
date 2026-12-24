import { createAdminClient } from "@/lib/supabase/admin";
import { CODE_RE, hmacHex, maskPhone } from "@/lib/phone";
import { sendText, type InboundMessage } from "@/lib/whatsapp";

type Outcome =
  | "verified" | "rejected_other_number" | "need_phone" | "code_not_found"
  | "phone_taken" | "revoked" | "ignored" | "contact_manual";

/** Proses satu pesan masuk. Idempoten berdasarkan message_id (NFR-02). */
export async function processInbound(msg: InboundMessage): Promise<void> {
  const db = createAdminClient();

  const ins = await db.from("wa_inbound_events").insert({ message_id: msg.id });
  if (ins.error) {
    if (ins.error.code === "23505") return; // sudah pernah diproses
    throw ins.error;
  }

  try {
    const { outcome, verificationId } = await handle(msg);
    await db.from("wa_inbound_events").update({ outcome, verification_id: verificationId ?? null }).eq("message_id", msg.id);
    console.log("wa inbound", msg.id.slice(-6), outcome, msg.fromPhone ? maskPhone("+" + msg.fromPhone) : "no-phone");
  } catch (e) {
    // Lepas kunci idempotensi supaya kiriman ulang bisa diproses.
    await db.from("wa_inbound_events").delete().eq("message_id", msg.id);
    throw e;
  }
}

async function handle(msg: InboundMessage): Promise<{ outcome: Outcome; verificationId?: string }> {
  const db = createAdminClient();
  const from = msg.fromPhone ? "+" + msg.fromPhone : null;
  const text = msg.text.trim().toUpperCase();

  // Pemilik nomor membatalkan verifikasi yang bukan dia minta.
  if (text === "BATAL" && from) {
    const { data } = await db.rpc("revoke_phone_verification", { p_phone: from });
    if (data) await sendText(msg.fromPhone!, "Verifikasi nomor ini dibatalkan.");
    return { outcome: data ? "revoked" : "ignored" };
  }

  // Kontak yang dibagikan: belum ada cara terbukti memastikan itu nomor pengirim
  // (pertanyaan terbuka di SDD), jadi tidak diverifikasi otomatis. Jalur manual admin.
  if (msg.type === "contacts") return { outcome: "contact_manual" };

  const code = text.match(CODE_RE)?.[0];
  if (!code) return { outcome: "ignored" };

  const { data: v } = await db
    .from("phone_verifications")
    .select("id,phone_e164,status,expires_at")
    .eq("code_hmac", hmacHex(code))
    .maybeSingle();

  if (!v || v.status !== "pending" || new Date(v.expires_at).getTime() <= Date.now()) {
    if (msg.fromPhone) await sendText(msg.fromPhone, "Kode tidak berlaku (kedaluwarsa atau sudah dipakai). Minta kode baru di aplikasi.");
    return { outcome: "code_not_found", verificationId: v?.id };
  }

  if (!from) {
    // Username WhatsApp: nomor tidak ada di webhook.
    await db.from("phone_verifications").update({ status: "need_phone", wa_bsuid: msg.bsuid }).eq("id", v.id);
    return { outcome: "need_phone", verificationId: v.id };
  }

  if (from !== v.phone_e164) {
    await db.from("phone_verifications").update({ status: "rejected", reject_reason: "sender_mismatch" }).eq("id", v.id);
    await sendText(msg.fromPhone!, "Kode ini dibuat untuk nomor lain, jadi tidak dipakai. Jangan kirim kode yang diberikan orang lain.");
    return { outcome: "rejected_other_number", verificationId: v.id };
  }

  const { data: res, error } = await db.rpc("complete_phone_verification", { p_id: v.id });
  if (error) throw error;
  if (res === "verified") {
    await sendText(
      msg.fromPhone!,
      `Nomor ${maskPhone(from)} terverifikasi untuk akun DraftRite. Bukan kamu yang memintanya? Balas BATAL.`,
    );
    return { outcome: "verified", verificationId: v.id };
  }
  if (res === "taken") {
    await sendText(msg.fromPhone!, "Nomor ini sudah terverifikasi di akun lain.");
    return { outcome: "phone_taken", verificationId: v.id };
  }
  return { outcome: "code_not_found", verificationId: v.id };
}
