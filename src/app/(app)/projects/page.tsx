import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Projects() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects").select("id,title,status,department").order("updated_at", { ascending: false });
  return (
    <>
      <div className="ph row sp">
        <h1>Projects</h1>
        <Link className="btn bv" href="/projects/new">New project</Link>
      </div>
      <div className="card">
        {projects && projects.length > 0 ? (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {projects.map((p) => (
              <li key={p.id} className="row sp" style={{ padding: "10px 0", borderTop: "1px solid var(--l)" }}>
                <Link href={`/projects/${p.id}`}><b>{p.title}</b><div className="sm">{p.department}</div></Link>
                <span className={`chip ${p.status === "unlocked" ? "c-ok" : ""}`}>{p.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">No projects yet. Start with a free topic.</div>
        )}
      </div>
    </>
  );
}
