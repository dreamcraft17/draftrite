import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEVICE_COOKIE, releaseDevice } from "@/lib/device";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    try {
      await releaseDevice(createAdminClient(), user.id);
    } catch (err) {
      const e = err as { code?: string; message?: string };
      console.error("device release failed", e.code, e.message);
    }
  }
  await supabase.auth.signOut();
  const res = NextResponse.redirect(new URL("/", req.url), { status: 303 });
  res.cookies.set(DEVICE_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
