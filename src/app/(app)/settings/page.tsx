import { createClient } from "@/lib/supabase/server";
import { MAX_DEVICES } from "@/lib/device";
import PhoneVerify from "@/components/PhoneVerify";
import { isFlagOn } from "@/lib/phone";
import EmailVerify from "@/components/EmailVerify";
import { isEmailFlagOn } from "@/lib/mailer";

export default async function Settings() {
  const supabase = await createClient();
  const { data: devices } = await supabase
    .from("devices")
    .select("id,label,last_seen")
    .order("last_seen", { ascending: false });
  const { data: banned } = await supabase
    .from("banned_devices")
    .select("id,label,banned_at")
    .order("banned_at", { ascending: false });

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("phone,phone_verified_at,email,email_verified_at").eq("id", user.id).maybeSingle()
    : { data: null };

  return (
    <>
      <div className="ph"><h1>Account</h1></div>
      {isEmailFlagOn() && (
        <EmailVerify initialEmail={profile?.email ?? ""} verified={!!profile?.email_verified_at} />
      )}
      {isFlagOn() && (
        <PhoneVerify initialPhone={profile?.phone ?? ""} verified={!!profile?.phone_verified_at} />
      )}
      <div className="card">
        <h3>Device ({devices?.length ?? 0}/{MAX_DEVICES})</h3>
        <p className="sm">This account can be used on one device at a time. Log out before you sign in somewhere else. A device that is replaced without logout is banned.</p>
        <ul style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
          {devices?.map((d) => (
            <li key={d.id} style={{ padding: "10px 0", borderTop: "1px solid var(--l)" }}>
              <span className="sm">{d.label}</span>
              <br />
              <small className="m">Last active {new Date(d.last_seen).toLocaleString("en-NG")}</small>
            </li>
          ))}
        </ul>
      </div>
      {banned && banned.length > 0 && (
        <div className="card mt2">
          <h3>Banned devices</h3>
          <p className="sm">These devices cannot sign in to this account.</p>
          <ul style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
            {banned.map((d) => (
              <li key={d.id} style={{ padding: "10px 0", borderTop: "1px solid var(--l)" }}>
                <span className="sm">{d.label || "Unknown device"}</span>
                <br />
                <small className="m">Banned {new Date(d.banned_at).toLocaleString("en-NG")}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
