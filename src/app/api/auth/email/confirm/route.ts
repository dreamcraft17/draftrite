import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailCodeHmac, hmacEquals } from "@/lib/mailer";

/** Check the code, create the account on sign-up, and start a session. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: unknown; code?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: v } = await db
    .from("email_verifications").select("code_hmac,email,purpose").eq("id", id).in("purpose", ["signup", "login"]).maybeSingle();
  if (!v) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const ok = hmacEquals(v.code_hmac.trim(), emailCodeHmac(id, code));
  const { data: result, error } = await db.rpc("consume_auth_code", { p_id: id, p_ok: ok });
  if (error) {
    console.error("email auth: consume_auth_code failed", error.code, error.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
  if (result === "locked") return NextResponse.json({ error: "locked" }, { status: 429 });
  if (result === "wrong") return NextResponse.json({ error: "wrong_code" }, { status: 400 });
  if (result !== "ok") return NextResponse.json({ error: "invalid" }, { status: 400 });

  const email: string = v.email;
  if (v.purpose === "signup") {
    const { error: cErr } = await db.auth.admin.createUser({ email, email_confirm: true });
    // Another request may have created it first; that is fine, we just log in.
    if (cErr && (cErr as { code?: string }).code !== "email_exists") {
      console.error("email auth: createUser failed", (cErr as { code?: string }).code, cErr.message);
      return NextResponse.json({ error: "server_error" }, { status: 500 });
    }
  } else {
    // Older accounts may hold the email only on the profile: copy it to auth first.
    const { data: p } = await db.from("profiles").select("id").eq("email", email).limit(1).maybeSingle();
    if (p) await db.auth.admin.updateUserById(p.id, { email, email_confirm: true });
  }

  const { data: link, error: lErr } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (lErr || !tokenHash) {
    console.error("email auth: generateLink failed", lErr?.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  const supabase = await createClient();
  const { error: vErr } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  if (vErr) {
    console.error("email auth: verifyOtp failed", vErr.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  return NextResponse.json({ status: "ok" });
}
