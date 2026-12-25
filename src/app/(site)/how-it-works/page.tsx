import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "How it works | Draftrite", description: "From a blank page to a corrected project in four steps." };

const STEPS = [
  ["Choose your school and course", "Pick them from the dropdown lists when you start a project. Draftrite then asks for your faculty guidelines and any supervisor corrections. Upload them in the chat, or continue without them."],
  ["Get your topic and proposal", "Generate topic ideas using your department and any approved academic notes, choose one, then review the proposal. This part is free, so you can see what you are getting."],
  ["Let the AI write with you", "Give it guidance and it drafts each chapter. You read it, edit it and approve it. Nothing is added to your project without your say-so."],
  ["Fix corrections with Red Pen", "Add your finished work and your supervisor’s comments. Red Pen Fixer applies them and shows the before and after side by side."],
];

const RED_PEN = [
  ["Snap or paste", "Upload a photo or PDF of the marked-up pages, or paste comments your supervisor sent on WhatsApp."],
  ["Tasks extracted", "The AI reads the comments and lists each correction, tagged to its chapter."],
  ["Side-by-side rewrite", "See your original next to the fix. Accept, edit or reject each one."],
  ["Export clean", "Download a clean .docx with the approved changes applied."],
];

export default function Page() {
  return (
    <>
      <PageHead
        kicker="Process"
        title="From a blank page to a corrected project"
        lead="Four steps. You stay in charge of every one."
      />
      <section className="sec">
        <div className="w">
          <div className="g4">
            {STEPS.map(([t, d], i) => (
              <div className="card" key={t}>
                <span className="chip">Step {i + 1}</span>
                <h3 className="mt">{t}</h3>
                <p className="m">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="w">
          <h2>How supervisor feedback becomes fixes</h2>
          <p className="lead m">Example: a margin note that says “Weak. Expand and cite.” becomes an expanded, cited paragraph that you approve.</p>
          <div className="g4">
            {RED_PEN.map(([t, d], i) => (
              <div className="card" key={t}><span className="chip">{i + 1}</span><h3 className="mt">{t}</h3><p className="m">{d}</p></div>
            ))}
          </div>
          <div className="row mt2">
            <Link className="btn bv" href="/login">Get my topic</Link>
            <Link className="btn bo" href="/pricing">See pricing</Link>
          </div>
        </div>
      </section>
    </>
  );
}
