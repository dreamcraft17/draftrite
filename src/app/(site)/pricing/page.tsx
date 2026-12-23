import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Pricing | Draftrite", description: "One project, one payment. The Project Pass is ₦7,500, paid once." };

const INCLUDED = [
  "AI help writing the proposal and all five chapters",
  "Red Pen Fixer for supervisor corrections",
  "Research library and references",
  "Chapter 4 tables and data write-up",
  "Progress tracking",
  "Word (.docx) export",
];

export default function Page() {
  return (
    <>
      <PageHead
        kicker="Pricing"
        title="One project. One payment."
        lead="No subscription to remember. Pay once and use every tool until you submit."
      />
      <section className="sec">
        <div className="w g2" style={{ alignItems: "start" }}>
          <div className="card" style={{ borderColor: "var(--v)" }}>
            <span className="chip">Project Pass</span>
            <p style={{ fontSize: "2.6rem", margin: "12px 0 4px", fontFamily: "var(--hf)" }}>₦7,500</p>
            <p className="m">One-time payment. Everything you need for one final-year project.</p>
            <ul style={{ margin: "18px 0 22px", paddingLeft: 18, lineHeight: 1.9 }}>
              {INCLUDED.map((i) => <li key={i}>{i}</li>)}
            </ul>
            <Link className="btn bv" href="/login">Get started</Link>
          </div>
          <div className="card">
            <h3>Start free</h3>
            <p className="m">Create an account and generate topic ideas and a proposal before you pay anything. You only pay when you want to unlock the full project and export.</p>
            <h3 className="mt2">Fair-use limits</h3>
            <p className="m">To keep Draftrite fast and affordable, AI requests are capped at 10 per day. The cap resets daily, so you can keep working across the days you need.</p>
            <h3 className="mt2">Compared with a writer</h3>
            <p className="m">Hiring someone to write a project often costs ₦40,000 or more, and you still wait. The Project Pass is a fraction of that, and the work stays yours.</p>
          </div>
        </div>
      </section>
    </>
  );
}
