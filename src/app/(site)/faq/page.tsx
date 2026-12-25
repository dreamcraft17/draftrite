import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "FAQ | Draftrite", description: "Answers to common questions about Draftrite, payment, privacy and Red Pen Fixer." };

const FAQS: [string, string][] = [
  ["Who is Draftrite for?", "Final-year university students in Nigeria who are working on a research project."],
  ["Does Draftrite write for me?", "It drafts with you. Tell the co-pilot what you want, read its version next to yours, and approve every edit before it enters your project. Your data, sources and final sign-off stay yours."],
  ["How do I pay?", "A single Project Pass of ₦7,500, paid once. There is no subscription."],
  ["What is free?", "Creating an account, generating topic ideas and reviewing your proposal. You pay when you want to unlock the full project and export."],
  ["Do I have to upload my faculty handbook?", "No. When you start a project, Draftrite asks for your guidelines and any supervisor corrections. You can upload, paste, or continue without them."],
  ["Will other students see my files?", "No. Original files stay private. Only if you opt in do we add an anonymised extract of the notes you approved to the shared knowledge for your school and department."],
  ["Can I upload a photo of my supervisor’s corrections?", "Yes. During project setup, or later on the project page, you can upload a photo, PDF or Word file, or paste the comments. Draftrite extracts the instructions and uses the notes you approve when it drafts."],
  ["Is there a limit on AI use?", "Yes, a fair-use cap of 10 AI requests per day, so costs stay predictable. It resets every day."],
  ["How do I log in?", "You sign in with your email and a one-time code. Each account can be used on one device at a time. If you sign in on a new device without logging out first, the previous device is banned from the account."],
  ["Is my work private?", "Your project and original uploads are visible only to you. Shared academic notes appear only after you approve them and give consent. See the Privacy Policy for details."],
  ["Will it work on a weak connection?", "Draftrite is a mobile-first web app with a low-data design, built for campus networks."],
];

export default function Page() {
  return (
    <>
      <PageHead kicker="Questions" title="Questions, answered." lead="Cannot find what you need? Send us a message and we will get back to you." />
      <section className="sec">
        <div className="w" style={{ maxWidth: 760 }}>
          {FAQS.map(([q, a]) => (
            <details className="card" key={q} style={{ marginBottom: 12 }}>
              <summary><b>{q}</b></summary>
              <p className="m mt">{a}</p>
            </details>
          ))}
          <p className="mt2">Still stuck? <Link href="/contact" style={{ color: "var(--v)", fontWeight: 600 }}>Contact us</Link>.</p>
        </div>
      </section>
    </>
  );
}
