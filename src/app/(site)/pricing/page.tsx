import type { Metadata } from "next";
import { PageHead } from "@/components/site/SiteShell";
import PriceCard from "@/components/site/PriceCard";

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
      <section className="lp-sec lp-first">
        <div className="w lp-pair">
          <PriceCard items={INCLUDED} />
          <div className="lp-notes">
            <div>
              <h3>Start free</h3>
              <p>Create an account and generate topic ideas and a proposal before you pay anything. You only pay when you want to unlock the full project and export.</p>
            </div>
            <div>
              <h3>Fair-use limits</h3>
              <p>To keep Draftrite fast and affordable, AI requests are capped at 10 per day. The cap resets daily, so you can keep working across the days you need.</p>
            </div>
            <div>
              <h3>Compared with a writer</h3>
              <p>Hiring someone to write a project often costs ₦40,000 or more, and you still wait. The Project Pass is a fraction of that, and the work stays yours.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
