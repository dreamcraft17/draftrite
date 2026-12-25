"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SECTIONS, type SectionKey } from "@/lib/acad";
import { ProjectSources } from "@/components/academic/ProjectSources";

export default function ProjectEditor() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState<Record<string, string>>({});
  const [active, setActive] = useState<SectionKey>("proposal");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.from("projects").select("title,content").eq("id", id).single().then(({ data }) => {
      if (!data) return;
      setTitle(data.title); setContent(data.content ?? {});
      setDraft((data.content ?? {})[active] ?? "");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function open(k: SectionKey) { setActive(k); setDraft(content[k] ?? ""); setMsg(""); }

  async function ai() {
    setBusy(true); setMsg("");
    const res = await fetch("/api/ai/section", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: id, key: active }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg(body.error ?? "Something went wrong.");
    setDraft(body.text); setMsg("AI draft ready. Edit it, then approve to save.");
  }

  async function approve() {
    const next = { ...content, [active]: draft };
    const { error } = await supabase.from("projects")
      .update({ content: next, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return setMsg(error.message);
    setContent(next); setMsg("Saved.");
  }

  return (
    <>
      <div className="ph"><h1>{title || "Project"}</h1></div>
      <div className="row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {SECTIONS.map((s) => (
          <button key={s.key} className={`chip ${active === s.key ? "c-ok" : ""}`} onClick={() => open(s.key)}>
            {s.label}{content[s.key] ? " ✓" : ""}
          </button>
        ))}
      </div>
      <div className="card">
        {msg && <div className="sm" style={{ marginBottom: 10 }}>{msg}</div>}
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={18} style={{ width: "100%" }}
          placeholder="Write here, or let the AI draft a starting point." />
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn bo" onClick={ai} disabled={busy}>{busy ? "Drafting..." : "Draft with AI"}</button>
          <button className="btn bv" onClick={approve} disabled={!draft.trim()}>Approve and save</button>
        </div>
      </div>
      <ProjectSources projectId={id} />
    </>
  );
}
