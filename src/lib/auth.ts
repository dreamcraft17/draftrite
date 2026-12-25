import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** One Supabase auth lookup per server request. Layout and pages share this. */
export const getAuth = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});
