import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CODE_TTL_MS, generateCode, hmacHex, isFlagOn, normalizePhone } from "@/lib/phone";

const PHONE_LIMIT = 3; // per nomor per 15 menit (NFR-05)
const IP_LIMIT = 10; // per IP per jam

export async function POST(req: Request) {
  if (!isFlagOn()) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { phone?: unknown } | null;
  const phone = typeof body?.phone === "string" ? normalizePhone(body.phone) : null;
  if (!phone) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

  const business = process.env.WA_BUSINESS_NUMBER?.replace(/\D/g, "");
  if (!business) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const db = createAdminClient();

  // FR-02: nomor sudah terverifikasi di akun lain.
  const { data: taken } = await db
    .from("profiles").select("id").eq("phone", phone).not("phone_verified_at", "is", null).neq("id", user.id).limit(1);
  if (taken?.length) return NextResponse.json({ error: "phone_taken" }, { status: 409 });

  // Rate limit.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = hmacHex("ip:" + ip);
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const [byPhone, byIp] = await Promise.all([
    db.from("phone_verifications").select("id", { count: "exact", head: true }).eq("phone_e164", phone).gte("created_at", since(15 * 60_000)),
    db.from("phone_verifications").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since(60 * 60_000)),
  ]);
  if ((byPhone.count ?? 0) >= PHONE_LIMIT || (byIp.count ?? 0) >= IP_LIMIT) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // FR-04: kode lama dibatalkan.
  await db.from("phone_verifications").update({ status: "cancelled" })
    .eq("user_id", user.id).in("status", ["pending", "need_phone"]);

  const expiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();
  for (let attempt = 0; attempt < 2; attempt++) {
    const code = generateCode();
    const { data, error } = await db
      .from("phone_verifications")
      .insert({ user_id: user.id, phone_e164: phone, code_hmac: hmacHex(code), ip_hash: ipHash, expires_at: expiresAt })
      .select("id").single();
    if (!error && data) {
      const waLink = `https://wa.me/${business}?text=${encodeURIComponent(code)}`;
      return NextResponse.json({ id: data.id, waLink, expiresAt }, { status: 201 });
    }
    if (error?.code !== "23505") break; // tabrakan kode: coba sekali lagi
  }
  return NextResponse.json({ error: "server_error" }, { status: 500 });
}
