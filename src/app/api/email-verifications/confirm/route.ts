import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailCodeHmac, hmacEquals, isEmailFlagOn } from "@/lib/mailer";

/** Submit the 6-digit code. Wrong codes are counted; 5 misses lock the session. */
export async function POST(req: Request) {
  if (!isEmailFlagOn()) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { id?: unknown; code?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: v } = await db
    .from("email_verifications").select("code_hmac").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!v) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const ok = hmacEquals(v.code_hmac.trim(), emailCodeHmac(id, code));
  const { data: result, error } = await db.rpc("confirm_email_verification", { p_id: id, p_ok: ok });
  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });

  if (result === "verified") return NextResponse.json({ status: "verified" });
  if (result === "taken") return NextResponse.json({ error: "email_taken" }, { status: 409 });
  if (result === "locked") return NextResponse.json({ error: "locked" }, { status: 429 });
  if (result === "wrong") return NextResponse.json({ error: "wrong_code" }, { status: 400 });
  return NextResponse.json({ error: "invalid" }, { status: 400 });
}
