"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SCHOOLS, DEPARTMENTS } from "@/lib/acad";
import type { AcademicExtraction, DocKind, DocumentPublic, IntakePublic } from "@/lib/academic/types";

type Topic = { title: string; why: string };
type Step = "profile" | "guidelines" | "review-guidelines" | "feedback" | "review-feedback" | "consent" | "topics";
type Msg = { id: string; from: "ai" | "you"; text: string };

const ACCEPT = ".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp,application/pdf,image/*";

function uid() {
  return crypto.randomUUID();
}

function ExtractionCard({ extraction }: { extraction: AcademicExtraction }) {
  return (
    <div className="ak-extract">
      <p>{extraction.summary || "I could not summarise this clearly. You can still continue."}</p>
      {extraction.chapterStructure.length > 0 && (
        <div><b>Chapter structure</b><ul>{extraction.chapterStructure.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {extraction.formattingRules.length > 0 && (
        <div><b>Formatting</b><ul>{extraction.formattingRules.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {extraction.citationStyle && <p><b>Citation:</b> {extraction.citationStyle}</p>}
      {extraction.methodologyNotes.length > 0 && (
        <div><b>Methodology notes</b><ul>{extraction.methodologyNotes.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {extraction.supervisorCorrections.length > 0 && (
        <div>
          <b>Supervisor corrections</b>
          <ul>{extraction.supervisorCorrections.map((c) => <li key={c.chapter + c.instruction}>{c.chapter}: {c.instruction}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export default function NewProject() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("profile");
  const [school, setSchool] = useState("");
  const [department, setDepartment] = useState("");
  const [course, setCourse] = useState("");
  const [interest, setInterest] = useState("");
  const [intake, setIntake] = useState<IntakePublic | null>(null);
  const [pending, setPending] = useState<DocumentPublic | null>(null);
  const [paste, setPaste] = useState("");
  const [share, setShare] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: "hello", from: "ai", text: "Let’s set up your project. First, tell me your school, department and course so the guidance matches your faculty." },
  ]);

  const kind: DocKind = step === "feedback" || step === "review-feedback" ? "supervisor_feedback" : "guidelines";
  const approvedCount = useMemo(
    () => intake?.documents.filter((d) => d.studentApproved).length ?? 0,
    [intake],
  );

  function say(from: Msg["from"], text: string) {
    setMsgs((m) => [...m, { id: uid(), from, text }]);
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/academic/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ school, department, course, interest }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Could not start setup.");
    setIntake(body);
    say("you", `${school} · ${department} · ${course}${interest ? ` · ${interest}` : ""}`);
    say("ai", "Do you have your university or departmental project guidelines, handbook or approved chapter structure? If yes, upload them directly in the chat. If you do not have them, you can continue.");
    setStep("guidelines");
  }

  async function skip(which: "guidelines" | "feedback") {
    if (!intake) return;
    setBusy(true); setError("");
    const res = await fetch(`/api/academic/intake/${intake.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(which === "guidelines" ? { guidelinesSkipped: true } : { feedbackSkipped: true }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Could not continue.");
    setIntake(body);
    say("you", which === "guidelines" ? "I don’t have the guidelines right now." : "I don’t have supervisor corrections yet.");
    if (which === "guidelines") {
      say("ai", "No problem. Have you received any supervisor corrections or instructions? If yes, upload the feedback or corrected document.");
      setStep("feedback");
    } else {
      afterFeedback(body);
    }
  }

  function afterFeedback(next: IntakePublic) {
    const approved = next.documents.some((d) => d.studentApproved);
    if (approved) {
      say("ai", "If you agree, I can add an anonymised copy of the approved notes to Draftrite’s shared academic knowledge for your school and department. Your name and contact details stay out. This is optional.");
      setStep("consent");
    } else {
      void generateTopics(next);
    }
  }

  async function analyse(doc: DocumentPublic) {
    setBusy(true); setError("");
    say("ai", "I’m reading the document and pulling out the useful academic details.");
    const res = await fetch(`/api/academic/documents/${doc.id}/analyse`, { method: "POST" });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(body.error ?? "Could not analyse that document.");
      say("ai", body.error ?? "I could not read that file. Try another file, paste the text, or continue without it.");
      return;
    }
    setPending(body);
    setIntake((cur) => cur ? { ...cur, documents: [...cur.documents.filter((d) => d.id !== body.id), body] } : cur);
    say("ai", "Here is what I extracted. Check it, then approve it if it looks right.");
    setStep(kind === "guidelines" ? "review-guidelines" : "review-feedback");
  }

  async function uploadFile(file: File) {
    if (!intake) return;
    setBusy(true); setError("");
    const form = new FormData();
    form.set("intakeId", intake.id);
    form.set("kind", kind);
    form.set("file", file);
    const res = await fetch("/api/academic/documents", { method: "POST", body: form });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Upload failed.");
    say("you", `Uploaded ${file.name}`);
    await analyse(body);
  }

  async function sendPaste() {
    if (!intake || paste.trim().length < 20) return setError("Paste a bit more of the document.");
    setBusy(true); setError("");
    const res = await fetch("/api/academic/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intakeId: intake.id, kind, text: paste }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Could not save the paste.");
    say("you", "Pasted the document text.");
    setPaste("");
    await analyse(body);
  }

  async function decide(approved: boolean) {
    if (!pending || !intake) return;
    setBusy(true); setError("");
    const res = await fetch(`/api/academic/documents/${pending.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Could not save that decision.");
    const nextDocs = intake.documents.map((d) => d.id === body.id ? body : d);
    const next = { ...intake, documents: nextDocs.some((d) => d.id === body.id) ? nextDocs : [...nextDocs, body] };
    setIntake(next);
    setPending(null);
    say("you", approved ? "That extraction looks right." : "Don’t use that extraction.");
    if (step === "review-guidelines") {
      say("ai", "Have you received any supervisor corrections or instructions? If yes, upload the feedback or corrected document.");
      setStep("feedback");
    } else {
      afterFeedback(next);
    }
  }

  async function saveConsent(nextShare: boolean) {
    if (!intake) return;
    setBusy(true); setError("");
    const res = await fetch(`/api/academic/intake/${intake.id}/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share: nextShare }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Could not save consent.");
    setIntake(body);
    setShare(nextShare);
    say("you", nextShare ? "Yes, share the anonymised notes." : "Keep my documents private.");
    await generateTopics(body);
  }

  async function generateTopics(current = intake) {
    if (!current) return;
    setBusy(true); setError("");
    say("ai", "I’ll suggest topics using your school, department and any approved academic notes.");
    const res = await fetch("/api/ai/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        school: current.school,
        department: current.department,
        course: current.course,
        interest: current.interest,
        intakeId: current.id,
      }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Something went wrong.");
    setTopics(body.topics ?? []);
    setStep("topics");
  }

  async function pick(t: Topic) {
    if (!intake) return;
    setBusy(true); setError("");
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intakeId: intake.id, title: t.title, topic: t.title }),
    });
    const body = await res.json();
    if (!res.ok || !body.id) { setBusy(false); return setError(body.error ?? "Could not create project."); }
    router.push(`/projects/${body.id}`);
  }

  return (
    <>
      <div className="ph"><h1>Start a project</h1></div>
      <div className="ak-chat card">
        <div className="ak-log" aria-live="polite">
          {msgs.map((m) => (
            <div key={m.id} className={`ak-msg ${m.from}`}>{m.text}</div>
          ))}
        </div>
        {error && <div className="err" role="alert">{error}</div>}

        {step === "profile" && (
          <form onSubmit={start}>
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
            <button className="btn bv bl" disabled={busy}>{busy ? "Working..." : "Continue"}</button>
          </form>
        )}

        {(step === "guidelines" || step === "feedback") && (
          <div className="ak-actions">
            <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void uploadFile(file);
            }} />
            <button className="btn bv" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? "Working..." : "Upload in chat"}
            </button>
            <button className="btn bo" type="button" disabled={busy} onClick={() => skip(step === "guidelines" ? "guidelines" : "feedback")}>
              I don’t have this
            </button>
            <label className="ak-paste">Or paste the text
              <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} placeholder="Paste the guideline or supervisor comments here." />
            </label>
            <button className="btn bo" type="button" disabled={busy || paste.trim().length < 20} onClick={() => void sendPaste()}>Use pasted text</button>
          </div>
        )}

        {(step === "review-guidelines" || step === "review-feedback") && pending?.extraction && (
          <div>
            <ExtractionCard extraction={pending.extraction} />
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <button className="btn bv" type="button" disabled={busy} onClick={() => void decide(true)}>Approve extraction</button>
              <button className="btn bo" type="button" disabled={busy} onClick={() => void decide(false)}>Discard and continue</button>
            </div>
          </div>
        )}

        {step === "consent" && (
          <div className="ak-actions">
            <label className="opt">
              <span>Share anonymised academic notes with students in my school and department<small>Optional. You can keep everything private and still continue. {approvedCount} approved document{approvedCount === 1 ? "" : "s"}.</small></span>
              <input className="sw" type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
            </label>
            <button className="btn bv" type="button" disabled={busy} onClick={() => void saveConsent(share)}>
              {busy ? "Saving..." : "Continue"}
            </button>
          </div>
        )}

        {step === "topics" && (
          <div>
            <h3>Pick one to start</h3>
            {topics.map((t) => (
              <button key={t.title} className="rad" style={{ width: "100%", textAlign: "left", background: "none" }}
                disabled={busy} onClick={() => void pick(t)}>
                <span><b>{t.title}</b><div className="sm">{t.why}</div></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
