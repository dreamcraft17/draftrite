import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hmacHex } from "@/lib/phone";
import {
  EMAIL_CODE_TTL_MS, emailCodeHmac, generateEmailCode, isEmailFlagOn,
  normalizeEmail, otpEmail, sendEmail,
} from "@/lib/mailer";

const EMAIL_LIMIT = 3; // per email per 15 minutes
const IP_LIMIT = 10; // per IP per hour

/** Request a verification code for an email address (login required). */
export async function POST(req: Request) {
  if (!isEmailFlagOn()) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? normalizeEmail(body.email) : null;
  if (!email) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const db = createAdminClient();

  // The email is already verified on another account.
  const { data: taken } = await db
    .from("profiles").select("id").ilike("email", email).not("email_verified_at", "is", null).neq("id", user.id).limit(1);
  if (taken?.length) return NextResponse.json({ error: "email_taken" }, { status: 409 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = hmacHex("ip:" + ip);
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const [byEmail, byIp] = await Promise.all([
    db.from("email_verifications").select("id", { count: "exact", head: true }).ilike("email", email).gte("created_at", since(15 * 60_000)),
    db.from("email_verifications").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since(60 * 60_000)),
  ]);
  if ((byEmail.count ?? 0) >= EMAIL_LIMIT || (byIp.count ?? 0) >= IP_LIMIT) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // A new code cancels any older pending one.
  await db.from("email_verifications").update({ status: "cancelled" }).eq("user_id", user.id).eq("status", "pending");

  const id = randomUUID();
  const code = generateEmailCode();
  const expiresAt = new Date(Date.now() + EMAIL_CODE_TTL_MS).toISOString();
  const { error } = await db.from("email_verifications").insert({
    id, user_id: user.id, email, code_hmac: emailCodeHmac(id, code), ip_hash: ipHash, expires_at: expiresAt,
  });
  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });

  const mail = otpEmail(code);
  const sent = await sendEmail({ to: email, ...mail, idempotencyKey: `email-otp-${id}` });
  if (!sent) {
    await db.from("email_verifications").update({ status: "cancelled" }).eq("id", id);
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ id, expiresAt }, { status: 201 });
}
