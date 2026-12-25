import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About | Draftrite", description: "Draftrite is a guided project co-pilot for Nigerian final-year students." };

const OLD = ["Rejected topics", "Messy red-pen notes", "Statistics panic", "₦40,000+ writer fees"];
const NEW = ["Fast supervisor approval", "Instant fixes", "Auto-built tables", "Print-ready .docx"];
const RULES = [
  ["One student, one device", "Email sign-in with a one-device limit keeps accounts personal."],
  ["Free hook, paid export", "Try the topic and proposal first. Pay once per project."],
  ["You approve every edit", "A co-pilot, not copy-and-paste."],
  ["Fair-use AI caps", "Predictable costs, so we can keep the price low."],
  ["Minimal data", "We collect only what we need to run your project."],
];

export default function Page() {
  return (
    <>
      <section className="ab-hero">
        <div className="ab-wash" data-depth="0" aria-hidden="true" />
        <div className="w ab-hero-grid">
          <div className="ab-copy" data-depth="4">
            <p className="ab-eye">Company</p>
            <h1>Research smarter. Graduate better.</h1>
            <p className="lead">Draftrite is a guided project co-pilot for final-year students in Nigeria. It helps you draft, fix and format your project without the stress or the cost of hiring a writer.</p>
            <div className="row">
              <Link className="btn bv" href="/login">Get my topic</Link>
              <Link className="btn bo" href="/contact">Write to us</Link>
            </div>
          </div>

          <figure className="ab-sheet" data-depth="3">
            <figcaption>The notes students actually arrive with</figcaption>
            <div className="ab-paper">
              <p className="ab-paper-kicker">Supervisor margin</p>
              {OLD.map((note) => (
                <p className="hand" key={note}>{note}</p>
              ))}
            </div>
          </figure>
        </div>
      </section>

      <section className="sec ab-sec" id="why">
        <div className="w ab-wrap">
          <p className="ab-eye">Why we built it</p>
          <h2>The project should stay yours.</h2>
          <p className="m">The final-year project is the biggest piece of work most students will write, and the process around it is painful: topics get rejected, supervisors return pages covered in red pen, the data chapter is a struggle, and paying someone else to write it is expensive and leaves you with work you do not own.</p>
          <p className="m mt">Draftrite replaces that with a guided process that is fast, clear and ends in a document you can print.</p>

          <div className="ab-ledger" role="table" aria-label="The old way compared with Draftrite">
            <div className="ab-ledger-head" role="row">
              <span role="columnheader">The old way</span>
              <span role="columnheader">The Draftrite way</span>
            </div>
            {OLD.map((item, i) => (
              <div className="ab-ledger-row" role="row" key={item}>
                <span role="cell">{item}</span>
                <span role="cell">{NEW[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec alt ab-sec" id="how">
        <div className="w ab-wrap">
          <p className="ab-eye">How we work</p>
          <h2>Principles we build by.</h2>
          <ol className="ab-rules">
            {RULES.map(([t, d], i) => (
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
            <p>Try the topic and proposal first. Pay once when you want the full project.</p>
            <Link className="btn bv" href="/login">Get my topic</Link>
          </div>
        </div>
      </section>
    </>
  );
}
