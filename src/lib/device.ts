import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const DEVICE_COOKIE = "dr_device";
export const MAX_DEVICES = 2;

export type DeviceResult = "ok" | "limit";

/** Register this device for the user. Called once after OTP is verified. */
export async function registerDevice(
  supabase: SupabaseClient,
  userId: string,
  label: string,
): Promise<{ result: DeviceResult; newId?: string }> {
  const store = await cookies();
  let deviceId = store.get(DEVICE_COOKIE)?.value;
  let newId: string | undefined;
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    newId = deviceId;
  }

  const { data: rows, error } = await supabase
    .from("devices")
    .select("device_id")
    .eq("user_id", userId);
  if (error) throw error;

  const known = rows?.some((r) => r.device_id === deviceId);
  if (known) {
    await supabase
      .from("devices")
      .update({ last_seen: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("device_id", deviceId);
    return { result: "ok", newId };
  }
  if ((rows?.length ?? 0) >= MAX_DEVICES) return { result: "limit" };

  const { error: insErr } = await supabase
    .from("devices")
    .insert({ user_id: userId, device_id: deviceId, label });
  if (insErr) throw insErr;
  return { result: "ok", newId };
}

/** Check that the device in the cookie is still registered for this user. */
export async function isDeviceRegistered(supabase: SupabaseClient, userId: string) {
  const store = await cookies();
  const deviceId = store.get(DEVICE_COOKIE)?.value;
  if (!deviceId) return false;
  const { data } = await supabase
    .from("devices")
    .select("id")
    .eq("user_id", userId)
    .eq("device_id", deviceId)
    .maybeSingle();
  return !!data;
}
