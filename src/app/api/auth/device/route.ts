import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BANNED_MESSAGE, DEVICE_COOKIE, TAKEOVER_WARNING, registerDevice } from "@/lib/device";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { takeover?: unknown } | null;
  const takeover = body?.takeover === true;
  const ua = req.headers.get("user-agent") ?? "unknown";
  let result: "ok" | "other_device" | "banned";
  let newId: string | undefined;
  try {
    ({ result, newId } = await registerDevice(createAdminClient(), user.id, ua.slice(0, 120), takeover));
  } catch (err) {
    const e = err as { code?: string; message?: string };
    console.error("device register failed", e.code, e.message);
    return NextResponse.json({ error: "server_error", message: "Could not register this device." }, { status: 500 });
  }

  if (result === "banned") {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "device_banned", message: BANNED_MESSAGE }, { status: 403 });
  }

  if (result === "other_device") {
    return NextResponse.json(
      { error: "other_device", message: TAKEOVER_WARNING },
      { status: 409 },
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
