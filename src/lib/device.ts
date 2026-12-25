import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const DEVICE_COOKIE = "dr_device";
export const MAX_DEVICES = 1;

export type DeviceResult = "ok" | "other_device" | "banned";

export const TAKEOVER_WARNING =
  "This account is already signed in on another device. If you log in here without logging out there first, the previous device will be banned from this account.";

export const BANNED_MESSAGE =
  "This device has been banned from this account. Sign in from the device that is currently allowed, or use a different account.";

async function currentDeviceId() {
  const store = await cookies();
  return store.get(DEVICE_COOKIE)?.value;
}

export async function isDeviceBanned(db: SupabaseClient, userId: string) {
  const deviceId = await currentDeviceId();
  if (!deviceId) return false;
  const { data } = await db
    .from("banned_devices")
    .select("id")
    .eq("user_id", userId)
    .eq("device_id", deviceId)
    .maybeSingle();
  return !!data;
}

/** Register this device for the user. Called once after OTP is verified. */
export async function registerDevice(
  db: SupabaseClient,
  userId: string,
  label: string,
  takeover = false,
): Promise<{ result: DeviceResult; newId?: string }> {
  const store = await cookies();
  let deviceId = store.get(DEVICE_COOKIE)?.value;
  let newId: string | undefined;
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    newId = deviceId;
  }

  if (await isDeviceBanned(db, userId)) return { result: "banned" };

  const { data: rows, error } = await db
    .from("devices")
    .select("device_id,label")
    .eq("user_id", userId);
  if (error) throw error;

  const known = rows?.some((r) => r.device_id === deviceId);
  if (known) {
    await db
      .from("devices")
      .update({ last_seen: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("device_id", deviceId);
    return { result: "ok", newId };
  }

  if ((rows?.length ?? 0) >= MAX_DEVICES && !takeover) {
    return { result: "other_device" };
  }

  if ((rows?.length ?? 0) > 0) {
    const bans = rows!.map((r) => ({
      user_id: userId,
      device_id: r.device_id,
      label: r.label,
    }));
    const { error: banErr } = await db.from("banned_devices").upsert(bans, { onConflict: "user_id,device_id" });
    if (banErr) throw banErr;
    const { error: delErr } = await db.from("devices").delete().eq("user_id", userId);
    if (delErr) throw delErr;
  }

  const { error: insErr } = await db
    .from("devices")
    .insert({ user_id: userId, device_id: deviceId, label });
  if (insErr) throw insErr;
  return { result: "ok", newId };
}

/** Drop this browser's device row so another device can sign in cleanly. */
export async function releaseDevice(db: SupabaseClient, userId: string) {
  const deviceId = await currentDeviceId();
  if (!deviceId) return;
  const { error } = await db.from("devices").delete().eq("user_id", userId).eq("device_id", deviceId);
  if (error) throw error;
}

/** Check that the device in the cookie is still registered for this user. */
export async function isDeviceRegistered(supabase: SupabaseClient, userId: string) {
  const deviceId = await currentDeviceId();
  if (!deviceId) return false;
  const { data } = await supabase
    .from("devices")
    .select("id")
    .eq("user_id", userId)
    .eq("device_id", deviceId)
    .maybeSingle();
  return !!data;
}

/** Ban and registration checks in parallel. Used on every app navigation. */
export async function getDeviceAccess(db: SupabaseClient, userId: string) {
  const deviceId = await currentDeviceId();
  if (!deviceId) return "unregistered" as const;
  const [{ data: banned }, { data: registered }] = await Promise.all([
    db.from("banned_devices").select("id").eq("user_id", userId).eq("device_id", deviceId).maybeSingle(),
    db.from("devices").select("id").eq("user_id", userId).eq("device_id", deviceId).maybeSingle(),
  ]);
  if (banned) return "banned" as const;
  if (!registered) return "unregistered" as const;
  return "ok" as const;
}
