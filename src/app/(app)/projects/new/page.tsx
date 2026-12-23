"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SCHOOLS, DEPARTMENTS } from "@/lib/acad";

type Topic = { title: string; why: string };

export default function NewProject() {
  const router = useRouter();
  const [school, setSchool] = useState("");
  const [department, setDepartment] = useState("");
  const [course, setCourse] = useState("");
  const [interest, setInterest] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/ai/topics", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ department, course, interest }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Something went wrong.");
    setTopics(body.topics);
  }

  async function pick(t: Topic) {
    setBusy(true); setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");
    const { data, error } = await supabase.from("projects")
      .insert({ user_id: user.id, title: t.title, topic: t.title, school, department, course })
      .select("id").single();
    if (error || !data) { setBusy(false); return setError(error?.message ?? "Could not create project."); }
    router.push(`/projects/${data.id}`);
  }

  return (
    <>
      <div className="ph"><h1>Get my topic</h1></div>
      <form className="card" onSubmit={generate} style={{ maxWidth: 520 }}>
        {error && <div className="err" role="alert">{error}</div>}
        <label>School
          <select value={school} onChange={(e) => setSchool(e.target.value)} required>
            <option value="">Select school</option>
            {SCHOOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Department
          <select value={department} onChange={(e) => setDepartment(e.target.value)} required>
            <option value="">Select department</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>Course
          <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="e.g. B.Sc. Accounting" required />
        </label>
        <label>Area of interest
          <input value={interest} onChange={(e) => setInterest(e.target.value)} placeholder="e.g. mobile banking" />
        </label>
        <button className="btn bv bl" disabled={busy}>{busy ? "Working..." : "Generate topics"}</button>
      </form>
      {topics.length > 0 && (
        <div className="card mt2" style={{ maxWidth: 520 }}>
          <h3>Pick one to start</h3>
          {topics.map((t) => (
            <button key={t.title} className="rad" style={{ width: "100%", textAlign: "left", background: "none" }}
              disabled={busy} onClick={() => pick(t)}>
              <span><b>{t.title}</b><div className="sm">{t.why}</div></span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
