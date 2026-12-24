import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hmacHex } from "@/lib/phone";
import {
  EMAIL_CODE_TTL_MS, emailCodeHmac, generateEmailCode, normalizeEmail, otpEmail, sendEmail,
} from "@/lib/mailer";

const EMAIL_LIMIT = 3; // per email per 15 minutes
const IP_LIMIT = 10; // per IP per hour

/**
 * Ask for a login or sign-up code. No session needed.
 * The answer never says whether the email already has an account.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: unknown; mode?: unknown } | null;
  const email = typeof body?.email === "string" ? normalizeEmail(body.email) : null;
  const mode = body?.mode === "signup" ? "signup" : "login";
  if (!email) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const db = createAdminClient();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = hmacHex("ip:" + ip);
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const [byEmail, byIp] = await Promise.all([
    db.from("email_verifications").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since(15 * 60_000)),
    db.from("email_verifications").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since(60 * 60_000)),
  ]);
  if (byEmail.error || byIp.error) {
    console.error("email auth: rate limit query failed", (byEmail.error ?? byIp.error)?.code, (byEmail.error ?? byIp.error)?.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
  if ((byEmail.count ?? 0) >= EMAIL_LIMIT || (byIp.count ?? 0) >= IP_LIMIT) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const { data: existing } = await db.from("profiles").select("id").eq("email", email).limit(1).maybeSingle();
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + EMAIL_CODE_TTL_MS).toISOString();

  // Log in with an unknown email: answer the same way, send nothing.
  if (!existing && mode === "login") return NextResponse.json({ id, expiresAt }, { status: 201 });

  // Sign up with an email that already has an account becomes a log in.
  const purpose = existing ? "login" : "signup";
  await db.from("email_verifications").update({ status: "cancelled" })
    .eq("email", email).eq("status", "pending").in("purpose", ["signup", "login"]);

  const code = generateEmailCode();
  const { error } = await db.from("email_verifications").insert({
    id, user_id: null, email, purpose, code_hmac: emailCodeHmac(id, code), ip_hash: ipHash, expires_at: expiresAt,
  });
  if (error) {
    console.error("email auth: insert failed", error.code, error.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  const sent = await sendEmail({ to: email, ...otpEmail(code), idempotencyKey: `email-auth-${id}` });
  if (!sent) {
    await db.from("email_verifications").update({ status: "cancelled" }).eq("id", id);
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ id, expiresAt }, { status: 201 });
}
