import { createClient } from "@/lib/supabase/server";
import { MAX_DEVICES } from "@/lib/device";

export default async function Settings() {
  const supabase = await createClient();
  const { data: devices } = await supabase
    .from("devices")
    .select("id,label,last_seen")
    .order("last_seen", { ascending: false });

  return (
    <>
      <div className="ph"><h1>Account</h1></div>
      <div className="card">
        <h3>Devices ({devices?.length ?? 0}/{MAX_DEVICES})</h3>
        <ul style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
          {devices?.map((d) => (
            <li key={d.id} style={{ padding: "10px 0", borderTop: "1px solid var(--l)" }}>
              <span className="sm">{d.label}</span>
              <br />
              <small className="m">Terakhir aktif {new Date(d.last_seen).toLocaleString("en-NG")}</small>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
