import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isFlagOn } from "@/lib/phone";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isFlagOn()) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const db = createAdminClient();
  const { data } = await db
    .from("phone_verifications").select("status,expires_at").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const expired = data.status === "pending" && new Date(data.expires_at).getTime() <= Date.now();
  return NextResponse.json({ status: expired ? "expired" : data.status, expiresAt: data.expires_at });
}
