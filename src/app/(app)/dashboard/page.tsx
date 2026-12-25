import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SECTIONS, type SectionKey } from "@/lib/acad";

type ProjectRow = {
  id: string;
  title: string;
  status: string;
  school: string | null;
  department: string | null;
  course: string | null;
  content: Record<string, string> | null;
  updated_at: string;
};

function firstName(fullName: string | null | undefined, email: string | undefined) {
  const named = fullName?.trim().split(/\s+/)[0];
  if (named) return named;
  const local = email?.split("@")[0]?.trim();
  return local || "there";
}

function filled(content: Record<string, string> | null | undefined, key: SectionKey) {
  return Boolean(content?.[key]?.trim());
}

function progressOf(content: Record<string, string> | null | undefined) {
  const done = SECTIONS.filter((s) => filled(content, s.key)).length;
  return { done, total: SECTIONS.length, pct: Math.round((done / SECTIONS.length) * 100) };
}

function nextStep(content: Record<string, string> | null | undefined) {
  const missing = SECTIONS.find((s) => !filled(content, s.key));
  if (!missing) return { label: "Review your full draft", detail: "Every section has saved text. Open the project and check it before you submit." };
  return { label: `Continue with ${missing.label}`, detail: "Pick up where you left off. The AI can draft a starting point, then you approve the text." };
}

function statusLabel(status: string) {
  if (status === "unlocked") return "Unlocked";
  if (status === "draft") return "Draft";
  return status;
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: profile }, { data: projects }] = await Promise.all([
    user
      ? supabase.from("profiles").select("full_name,school,department").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("projects")
      .select("id,title,status,school,department,course,content,updated_at")
      .order("updated_at", { ascending: false }),
  ]);

  const rows = (projects ?? []) as ProjectRow[];
  const current = rows[0];
  const name = firstName(profile?.full_name, user?.email);
  const sectionsDone = rows.reduce((n, p) => n + progressOf(p.content).done, 0);
  const currentProgress = current ? progressOf(current.content) : null;
  const continueTo = current ? `/projects/${current.id}` : "/projects/new";
  const next = current ? nextStep(current.content) : null;

  return (
    <div className="dash">
      <header className="dash-hero">
        <div>
          <p className="dash-kicker">Final-year workspace</p>
          <h1>Welcome back, {name}.</h1>
          <p className="dash-lead">
            {current
              ? "Continue the project you last edited, or start another one when you are ready."
              : "Start with your school and course. Draftrite will help you choose a topic, then draft each chapter with you."}
          </p>
        </div>
        <div className="dash-hero-actions">
          <Link className="btn bv" href={continueTo}>{current ? "Continue project" : "Start a project"}</Link>
          {current && <Link className="btn bo" href="/projects/new">New project</Link>}
        </div>
      </header>

      <div className="dash-stats">
        <div className="card stat"><b>{rows.length}</b><span>Projects</span></div>
        <div className="card stat"><b>{sectionsDone}</b><span>Sections saved</span></div>
        <div className="card stat"><b>{currentProgress ? `${currentProgress.pct}%` : "—"}</b><span>Current project</span></div>
      </div>

      {current && currentProgress && next ? (
        <div className="dash-main">
          <section className="card dash-progress">
            <div className="row sp">
              <div>
                <p className="dash-kicker">Current project</p>
                <h2>{current.title}</h2>
                <p className="sm dash-meta">
                  {[current.school, current.department, current.course].filter(Boolean).join(" · ") || "School and course not set"}
                </p>
              </div>
              <span className={`chip ${current.status === "unlocked" ? "c-ok" : ""}`}>{statusLabel(current.status)}</span>
            </div>
            <div className="dash-meter" aria-hidden="true">
              <i style={{ width: `${currentProgress.pct}%` }} />
            </div>
            <p className="sm">{currentProgress.done} of {currentProgress.total} sections saved · Updated {formatWhen(current.updated_at)}</p>
            <ul className="dash-secs">
              {SECTIONS.map((s) => {
                const on = filled(current.content, s.key);
                return (
                  <li key={s.key}>
                    <span>{s.label}</span>
                    <span className={`chip ${on ? "c-ok" : ""}`}>{on ? "Saved" : "Not started"}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="card dash-next">
            <p className="dash-kicker">Next step</p>
            <h2>{next.label}</h2>
            <p>{next.detail}</p>
            <Link className="btn bv" href={continueTo}>Open project</Link>
          </aside>
        </div>
      ) : (
        <section className="card dash-empty">
          <h2>No project yet</h2>
          <p>Choose your school, department and course, then pick a topic. You can upload guidelines or supervisor comments during setup.</p>
          <Link className="btn bv" href="/projects/new">Start a project</Link>
        </section>
      )}

      {rows.length > 0 && (
        <section className="card dash-list">
          <div className="row sp">
            <h2>Your projects</h2>
            <Link href="/projects">View all</Link>
          </div>
          <ul>
            {rows.slice(0, 5).map((p) => {
              const prog = progressOf(p.content);
              return (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`}>
                    <b>{p.title}</b>
                    <small>{[p.department, `${prog.done}/${prog.total} sections`, formatWhen(p.updated_at)].filter(Boolean).join(" · ")}</small>
                  </Link>
                  <span className={`chip ${p.status === "unlocked" ? "c-ok" : ""}`}>{statusLabel(p.status)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
