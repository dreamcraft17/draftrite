"use client";
import { useEffect, useRef, useState } from "react";
import type { AcademicExtraction, DocKind, DocumentPublic } from "@/lib/academic/types";

type Shared = { id: string; kind: string; title: string; body: string };
type Summary = {
  intakeId: string | null;
  school: string | null;
  department: string | null;
  shareConsent: boolean;
  documents: DocumentPublic[];
  shared: Shared[];
};

const ACCEPT = ".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp,application/pdf,image/*";

function brief(extraction: AcademicExtraction | null) {
  if (!extraction) return "";
  return extraction.summary || extraction.chapterStructure[0] || extraction.supervisorCorrections[0]?.instruction || "";
}

export function ProjectSources({ projectId }: { projectId: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<DocKind>("guidelines");
  const [data, setData] = useState<Summary | null>(null);
  const [pending, setPending] = useState<DocumentPublic | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch(`/api/academic/project/${projectId}`);
    const body = await res.json();
    if (res.ok) setData(body);
  }

  useEffect(() => { void load(); }, [projectId]);

  async function upload(file: File) {
    setBusy(true); setMsg(""); setPending(null);
    try {
      const form = new FormData();
      form.set("projectId", projectId);
      form.set("kind", kind);
      form.set("file", file);
      const up = await fetch("/api/academic/documents", { method: "POST", body: form });
      const saved = await up.json();
      if (!up.ok) throw new Error(saved.error ?? "Upload failed.");
      const res = await fetch(`/api/academic/documents/${saved.id}/analyse`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Analysis failed.");
      setPending(body);
      setMsg("Check the extraction, then approve it if it looks right.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function decide(approved: boolean) {
    if (!pending) return;
    setBusy(true); setMsg("");
    const res = await fetch(`/api/academic/documents/${pending.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg(body.error ?? "Could not save that decision.");
    setPending(null);
    await load();
    setMsg(approved ? "Approved notes will guide this project." : "Extraction discarded.");
  }

  async function toggleShare(share: boolean) {
    if (!data?.intakeId) return;
    setBusy(true); setMsg("");
    const res = await fetch(`/api/academic/intake/${data.intakeId}/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg(body.error ?? "Could not update sharing.");
    await load();
    setMsg(share ? "Anonymised notes can now help students in your department." : "Sharing is off. Your files stay private.");
  }

  return (
    <div className="card mt2">
      <h3>Academic sources</h3>
      <p className="sm">Guidelines and supervisor notes stay private unless you approve sharing an anonymised copy.</p>
      {msg && <div className="sm" style={{ margin: "8px 0" }}>{msg}</div>}
      {data?.documents?.length ? (
        <ul className="ak-src">
          {data.documents.map((d) => (
            <li key={d.id}>
              <b>{d.kind === "guidelines" ? "Guidelines" : "Supervisor feedback"}</b>
              <div className="sm">{d.fileName} · {d.studentApproved ? "approved" : d.status}</div>
              {brief(d.extraction) && <div className="sm">{brief(d.extraction)}</div>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="sm">No departmental files on this project yet. You can add them now.</p>
      )}
      {pending?.extraction && (
        <div className="ak-extract mt">
          <p>{pending.extraction.summary}</p>
          {pending.extraction.chapterStructure.length > 0 && <p className="sm">{pending.extraction.chapterStructure.join(" · ")}</p>}
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <button className="btn bv" type="button" disabled={busy} onClick={() => void decide(true)}>Approve extraction</button>
            <button className="btn bo" type="button" disabled={busy} onClick={() => void decide(false)}>Discard</button>
          </div>
        </div>
      )}
      {!!data?.shared?.length && (
        <div className="mt">
          <b>Shared notes for {data.department}</b>
          <ul className="ak-src">
            {data.shared.map((s) => <li key={s.id}><div className="sm">{s.title}</div><div className="sm">{s.body.slice(0, 220)}</div></li>)}
          </ul>
        </div>
      )}
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        <select value={kind} onChange={(e) => setKind(e.target.value as DocKind)} aria-label="Document type">
          <option value="guidelines">Guidelines or handbook</option>
          <option value="supervisor_feedback">Supervisor corrections</option>
        </select>
        <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }} />
        <button className="btn bo" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? "Working..." : "Add document"}
        </button>
      </div>
      {data?.intakeId && (
        <label className="opt" style={{ marginTop: 12 }}>
          <span>Share anonymised notes with my department<small>Optional. Withdraw anytime.</small></span>
          <input className="sw" type="checkbox" checked={!!data.shareConsent} disabled={busy} onChange={(e) => void toggleShare(e.target.checked)} />
        </label>
      )}
    </div>
  );
}
