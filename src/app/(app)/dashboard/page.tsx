import { createClient } from "@/lib/supabase/server";

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id,title,status")
    .order("updated_at", { ascending: false })
    .limit(5);

  return (
    <>
      <div className="ph">
        <h1>Dashboard</h1>
      </div>

      <div className="g3">
        <div className="card stat"><b>{projects?.length ?? 0}</b><span>Projects</span></div>
        <div className="card stat"><b>0</b><span>Bab selesai</span></div>
        <div className="card stat"><b>₦7,500</b><span>Project Pass</span></div>
      </div>

      <div className="card mt2">
        <h3>Your projects</h3>
        {projects && projects.length > 0 ? (
          <ul style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
            {projects.map((p) => (
              <li key={p.id} className="row sp" style={{ padding: "10px 0", borderTop: "1px solid var(--l)" }}>
                <span>{p.title}</span>
                <span className={`chip ${p.status === "unlocked" ? "c-ok" : ""}`}>{p.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">No projects yet. The topic and proposal generator arrives in stage 2.</div>
        )}
      </div>
    </>
  );
}
