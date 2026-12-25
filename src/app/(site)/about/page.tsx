import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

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
      <PageHead
        kicker="Company"
        title="Research smarter. Graduate better."
        lead="Draftrite is a guided project co-pilot for final-year students in Nigeria. It helps you draft, fix and format your project without the stress or the cost of hiring a writer."
      />
      <section className="sec">
        <div className="w" style={{ maxWidth: 820 }}>
          <h2>Why we built it</h2>
          <p className="m">The final-year project is the biggest piece of work most students will write, and the process around it is painful: topics get rejected, supervisors return pages covered in red pen, the data chapter is a struggle, and paying someone else to write it is expensive and leaves you with work you do not own.</p>
          <p className="m mt">Draftrite replaces that with a guided process that is fast, clear and ends in a document you can print.</p>
          <div className="g2 mt2">
            <div className="card"><span className="chip">The old way</span><ul style={{ margin: "12px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>{OLD.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div className="card" style={{ borderColor: "var(--v)" }}><span className="chip">The Draftrite way</span><ul style={{ margin: "12px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>{NEW.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="w">
          <h2>How we work</h2>
          <p className="lead m">Principles we build by.</p>
          <div className="g3">
            {RULES.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p className="m">{d}</p></div>)}
          </div>
          <div className="row mt2">
            <Link className="btn bv" href="/login">Get started</Link>
            <Link className="btn bo" href="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
