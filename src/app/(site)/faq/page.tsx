import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "FAQ | Draftrite", description: "Answers to common questions about Draftrite, payment, privacy and Red Pen Fixer." };

const FAQS: [string, string][] = [
  ["Who is Draftrite for?", "Final-year university students in Nigeria who are working on a research project."],
  ["Does Draftrite write for me?", "It drafts with you. Tell the co-pilot what you want, read its version next to yours, and approve every edit before it enters your project. Your data, sources and final sign-off stay yours."],
  ["How do I pay?", "A single Project Pass of ₦7,500, paid once. There is no subscription."],
  ["What is free?", "Creating an account, generating topic ideas and reviewing your proposal. You pay when you want to unlock the full project and export."],
  ["Can I upload a photo of my supervisor’s corrections?", "Yes. Upload a photo or PDF, or paste the comments if your supervisor sent them as text. Red Pen Fixer applies them to your finished work and shows what changed."],
  ["Is there a limit on AI use?", "Yes, a fair-use cap of 10 AI requests per day, so costs stay predictable. It resets every day."],
  ["Why do I log in with my phone number?", "You sign in with a one-time code sent to your phone, with no password to remember. Each account can be used on up to 2 devices."],
  ["Is my work private?", "Your project is visible only to you. See the Privacy Policy for details."],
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
