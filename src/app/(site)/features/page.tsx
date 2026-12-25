import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Features | Draftrite", description: "Everything between topic and submission: AI writer, Red Pen Fixer, library, progress tracking and Word export." };

const FEATURES = [
  { t: "Topic Generator", d: "Pick your school, department and course from the lists and get topic ideas that fit your field. Choose one or type your own, then review the proposal built from it." },
  { t: "Academic Knowledge Collection", d: "During project setup, Draftrite asks for your faculty guidelines and any supervisor corrections. Upload or paste them in the chat, or continue without them. Approved notes guide your drafts. With consent, anonymised extracts help students in the same department." },
  { t: "AI Project Writer", d: "The AI drafts your proposal and all five chapters from your topic. Tell it what to focus on, how formal to be and how long to write, then read, rewrite and approve every section." },
  { t: "Red Pen Fixer", d: "Give it your finished work and your supervisor’s comments, from a photo, a file or a pasted WhatsApp message. It turns them into tasks, applies the corrections and shows what changed.", hl: true },
  { t: "Chapter 4 data and tables", d: "Turn your results into clear tables and write-ups, with the formula named and the working shown so your examiner can reproduce it." },
  { t: "Research Library", d: "Keep your sources and references in one place, tagged to the chapter that uses them and formatted in APA 7." },
  { t: "Progress Tracking", d: "See every chapter’s progress, pending corrections and deadlines at a glance, so you know whether you are on track." },
  { t: "Word Export", d: "When every chapter is ready, export a clean, print-ready .docx in the format Nigerian universities expect." },
];

const PRINCIPLES = [
  ["You guide it", "Set the focus, tone and length before the AI writes anything."],
  ["You approve everything", "Nothing enters your project until you have read and accepted it."],
  ["Your work is private", "Your project is visible only to you."],
];

export default function Page() {
  return (
    <>
      <PageHead
        kicker="Product"
        title="Everything between topic and submission"
        lead="Draftrite is a guided co-pilot for final-year projects. It drafts with you, fixes what your supervisor flags, and gets the document ready to print."
      />
      <section className="sec">
        <div className="w">
          <div className="g3">
            {FEATURES.map((f) => (
              <div className="card" key={f.t} style={f.hl ? { borderColor: "var(--v)" } : undefined}>
                <h3>{f.t}</h3>
                <p className="m">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="w">
          <h2>The AI helps. The project stays yours.</h2>
          <p className="lead m">Draftrite is a co-pilot, not copy-and-paste. Your data, your sources and your final sign-off stay with you.</p>
          <div className="g3">
            {PRINCIPLES.map(([t, d]) => (
              <div className="card" key={t}><h3>{t}</h3><p className="m">{d}</p></div>
            ))}
          </div>
          <div className="row mt2">
            <Link className="btn bv" href="/login">Get my topic</Link>
            <Link className="btn bo" href="/how-it-works">See how it works</Link>
          </div>
        </div>
      </section>
    </>
  );
}
