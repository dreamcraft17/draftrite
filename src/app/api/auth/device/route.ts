import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_COOKIE, registerDevice } from "@/lib/device";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const ua = req.headers.get("user-agent") ?? "unknown";
  const { result, newId } = await registerDevice(supabase, user.id, ua.slice(0, 120));

  if (result === "limit") {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: "device_limit", message: "This account is already used on 2 devices." },
      { status: 403 },
    );
  }

  const res = NextResponse.json({ ok: true });
  if (newId) {
    res.cookies.set(DEVICE_COOKIE, newId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
