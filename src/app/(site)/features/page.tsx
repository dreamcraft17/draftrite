import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Features | Draftrite",
  description:
    "During project creation, Draftrite asks for faculty guidelines and supervisor corrections, then uses the notes you approve.",
};

const CONTENTS = [
  ["01", "Ask in the chat", "#ask"],
  ["02", "Read and store", "#store"],
  ["03", "Shared knowledge", "#share"],
  ["04", "What this improves", "#benefits"],
];

const QUESTIONS = [
  {
    n: "01",
    q: "Do you have your university or departmental project guidelines, handbook or approved chapter structure?",
    a: "If yes, upload them directly in the chat.",
  },
  {
    n: "02",
    q: "Have you received any supervisor corrections or instructions?",
    a: "If yes, upload the feedback or corrected document.",
  },
];

const STORE = [
  ["Analyse the upload", "Draftrite reads the handbook, chapter structure, or supervisor feedback and extracts the academic details that matter for your project."],
  ["Keep it with your project", "The approved notes are stored securely and linked to your university, department and project."],
  ["Continue if you have nothing to upload", "If you do not have the guidelines or corrections yet, you can still start the project."],
];

const BENEFITS = [
  ["More accurate guidance", "Topic ideas and chapter drafts can follow the rules in your own faculty documents, not a generic template."],
  ["Department requirements", "Chapter order, formatting and citation notes from your handbook stay attached to the project."],
  ["Supervisor corrections", "Feedback you upload becomes instructions the co-pilot can use when it helps you fix the work."],
  ["A growing knowledge base", "Approved, anonymised notes, shared only with consent, help later students in the same school and department."],
];

export default function Page() {
  return (
    <>
      <section className="fe-hero">
        <div className="fe-wash" data-depth="0" aria-hidden="true" />
        <div className="w fe-hero-grid">
          <div className="fe-copy" data-depth="4">
            <p className="fe-eye">Product</p>
            <h1>Academic Knowledge Collection</h1>
            <p className="lead">
              When you create a project, Draftrite asks for the academic documents you
              already have. Upload them in the chat, or continue without them. The goal
              is an academic AI that improves through real student work.
            </p>
            <div className="row">
              <Link className="btn bv" href="/login">Get my topic</Link>
              <Link className="btn bo" href="/how-it-works">See how it works</Link>
            </div>
          </div>

          <nav className="fe-toc" data-depth="3" aria-label="Features on this page">
            <p className="fe-toc-kicker">Contents</p>
            <ol>
              {CONTENTS.map(([n, label, href]) => (
                <li key={href}>
                  <a href={href}>
                    <span>{n}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </section>

      <section className="sec fe-sec" id="ask">
        <div className="w fe-wrap">
          <p className="fe-eye">01 · Ask in the chat</p>
          <h2>Two questions, asked while the project is being created.</h2>
          <p className="m">
            Draftrite does not wait for you to hunt through settings. During project
            creation it asks for the handbook first, then for any supervisor corrections.
          </p>
          <ol className="fe-asks">
            {QUESTIONS.map((item) => (
              <li key={item.n}>
                <span>{item.n}</span>
                <div>
                  <p>{item.q}</p>
                  <small>{item.a}</small>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec alt fe-sec" id="store">
        <div className="w fe-wrap">
          <p className="fe-eye">02 · Read and store</p>
          <h2>Extract the useful notes. Keep the originals private.</h2>
          <ol className="fe-tools">
            {STORE.map(([t, d], i) => (
              <li key={t}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec fe-sec" id="share">
        <div className="w fe-wrap">
          <p className="fe-eye">03 · Shared knowledge</p>
          <h2>Only approved, anonymised notes, and only with consent.</h2>
          <p className="m">
            After you approve an extract, Draftrite can ask whether an anonymised copy
            may join the shared academic knowledge for your school and department. Your
            name, contact details and the original file stay out. Sharing is optional.
            You can keep everything private and still use Draftrite.
          </p>
        </div>
      </section>

      <section className="sec alt fe-sec" id="benefits">
        <div className="w fe-wrap">
          <p className="fe-eye">04 · What this improves</p>
          <h2>Guidance that follows your department, and a record that can grow.</h2>
          <ol className="fe-tools">
            {BENEFITS.map(([t, d], i) => (
              <li key={t}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="fe-end">
            <p>Start with your school and course. Upload what you have, or continue without the files.</p>
            <Link className="btn bv" href="/login">Get my topic</Link>
          </div>
        </div>
      </section>
    </>
  );
}
