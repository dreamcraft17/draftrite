import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const DAILY_AI_CAP = 10;

/** Requires a logged-in user and counts one AI call against the daily cap. */
export async function gate() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Please log in." }, { status: 401 }) } as const;
  const { data: ok, error } = await supabase.rpc("bump_ai_usage", { cap: DAILY_AI_CAP });
  if (error) return { error: NextResponse.json({ error: error.message }, { status: 500 }) } as const;
  if (!ok) {
    return { error: NextResponse.json({ error: `Daily AI limit reached (${DAILY_AI_CAP}/day). Try again tomorrow.` }, { status: 429 }) } as const;
  }
  return { supabase, user } as const;
}
