import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About | Draftrite",
  description:
    "Draftrite asks for your faculty guidelines and supervisor notes so final-year guidance can follow your department.",
};

const QUESTIONS = [
  {
    n: "01",
    q: "Do you have your university or departmental project guidelines, handbook or approved chapter structure?",
    a: "If yes, upload them directly in the chat. If you do not have them, you can continue.",
  },
  {
    n: "02",
    q: "Have you received any supervisor corrections or instructions?",
    a: "If yes, upload the feedback or corrected document. If not, you can continue.",
  },
];

const STEPS = [
  ["Ask in the project chat", "After you pick your school, department and course, Draftrite asks for the handbook, then for any supervisor corrections."],
  ["Read what you upload", "It extracts chapter structure, formatting, citation rules and correction tasks from the files or pasted text you approve."],
  ["Keep the originals private", "The files stay linked to your university, department and project. Other students do not see the original document."],
  ["Share only with consent", "If you opt in, an anonymised copy of the notes you approved can join the shared knowledge for your school and department. You can withdraw."],
];

const CHANGES: [string, string][] = [
  ["A topic that ignores faculty rules", "Topics that follow your department"],
  ["Chapter order guessed from a template", "Structure taken from your handbook"],
  ["Supervisor comments retyped by hand", "Corrections extracted from the marked pages"],
  ["Each student’s notes stay with that student", "Optional anonymised notes for the same school and department"],
];

export default function Page() {
  return (
    <>
      <section className="ab-hero">
        <div className="ab-wash" data-depth="0" aria-hidden="true" />
        <div className="w ab-hero-grid">
          <div className="ab-copy" data-depth="4">
            <p className="ab-eye">Company</p>
            <h1>We start with the documents your department already uses.</h1>
            <p className="lead">
              Draftrite is a guided project co-pilot for final-year students in Nigeria.
              When you create a project, it asks for your handbook and any supervisor
              corrections, then drafts with the notes you approve. If you do not have
              the files, you can continue.
            </p>
            <div className="row">
              <Link className="btn bv" href="/login">Get my topic</Link>
              <Link className="btn bo" href="/contact">Write to us</Link>
            </div>
          </div>

          <figure className="ab-sheet" data-depth="3">
            <figcaption>Asked when you start a project</figcaption>
            <div className="ab-paper">
              <p className="ab-paper-kicker">Project setup chat</p>
              {QUESTIONS.map((item) => (
                <div className="ab-ask" key={item.n}>
                  <p className="ab-ask-n">{item.n}</p>
                  <p className="ab-ask-q">{item.q}</p>
                  <p className="ab-ask-a">{item.a}</p>
                </div>
              ))}
            </div>
          </figure>
        </div>
      </section>

      <section className="sec ab-sec" id="why">
        <div className="w ab-wrap">
          <p className="ab-eye">Why we ask</p>
          <h2>A generic AI does not know your faculty rules.</h2>
          <p className="m">
            Final-year projects fail in ordinary ways: the topic ignores the department,
            the chapter order is wrong, and the supervisor returns pages covered in red
            pen. Those rules already live in the handbook and in the corrections you
            received. Draftrite asks for them instead of guessing.
          </p>
          <p className="m mt">
            The goal is an academic co-pilot that gets more useful from real student
            work: your faculty notes for your project first, and, only with consent,
            anonymised notes that later students in the same department can use.
          </p>

          <div className="ab-ledger" role="table" aria-label="Guessing faculty rules compared with using approved notes">
            <div className="ab-ledger-head" role="row">
              <span role="columnheader">Without the documents</span>
              <span role="columnheader">With notes you approve</span>
            </div>
            {CHANGES.map(([before, after]) => (
              <div className="ab-ledger-row" role="row" key={before}>
                <span role="cell">{before}</span>
                <span role="cell">{after}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec alt ab-sec" id="how">
        <div className="w ab-wrap">
          <p className="ab-eye">How collection works</p>
          <h2>Upload, approve, or skip. The project still starts.</h2>
          <ol className="ab-rules">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="ab-end">
            <p>Original files stay private. Shared academic notes need your approval and your consent. See the <Link href="/privacy">Privacy Policy</Link> for the detail.</p>
            <Link className="btn bv" href="/login">Get my topic</Link>
          </div>
        </div>
      </section>
    </>
  );
}
