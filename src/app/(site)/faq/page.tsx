import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "FAQ | Draftrite", description: "Answers to common questions about Draftrite, payment, privacy and Red Pen Fixer." };

const GROUPS: { id: string; label: string; items: [string, string][] }[] = [
  {
    id: "product",
    label: "Product",
    items: [
      ["Who is Draftrite for?", "Final-year university students in Nigeria who are working on a research project."],
      ["Does Draftrite write for me?", "It drafts with you. Tell the co-pilot what you want, read its version next to yours, and approve every edit before it enters your project. Your data, sources and final sign-off stay yours."],
      ["Do I have to upload my faculty handbook?", "No. When you start a project, Draftrite asks for your guidelines and any supervisor corrections. You can upload, paste, or continue without them."],
      ["Can I upload a photo of my supervisor’s corrections?", "Yes. During project setup, or later on the project page, you can upload a photo, PDF or Word file, or paste the comments. Draftrite extracts the instructions and uses the notes you approve when it drafts."],
      ["Is there a limit on AI use?", "Yes, a fair-use cap of 10 AI requests per day, so costs stay predictable. It resets every day."],
      ["Will it work on a weak connection?", "Draftrite is a mobile-first web app with a low-data design, built for campus networks."],
    ],
  },
  {
    id: "account",
    label: "Account and privacy",
    items: [
      ["How do I log in?", "You sign in with your email and a one-time code. Each account can be used on one device at a time. If you sign in on a new device without logging out first, the previous device is banned from the account."],
      ["Will other students see my files?", "No. Original files stay private. Only if you opt in do we add an anonymised extract of the notes you approved to the shared knowledge for your school and department."],
      ["Is my work private?", "Your project and original uploads are visible only to you. Shared academic notes appear only after you approve them and give consent. See the Privacy Policy for details."],
    ],
  },
  {
    id: "payment",
    label: "Payment",
    items: [
      ["How do I pay?", "A single Project Pass of ₦7,500, paid once. There is no subscription."],
      ["What is free?", "Creating an account, generating topic ideas and reviewing your proposal. You pay when you want to unlock the full project and export."],
    ],
  },
];

export default function Page() {
  let n = 0;
  return (
    <>
      <section className="faq-hero">
        <div className="faq-bg" data-depth="0" aria-hidden="true" />
        <div className="faq-glow" data-depth="1" aria-hidden="true" />
        <div className="faq-mark" data-depth="2" aria-hidden="true">?</div>
        <div className="w faq-hero-in" data-depth="4">
          <span className="kick"><i></i>Questions</span>
          <h1>Questions, answered.</h1>
          <p className="lead">Cannot find what you need? Send us a message and we will get back to you.</p>
          <nav className="faq-jump" aria-label="FAQ topics">
            {GROUPS.map((g) => (
              <a key={g.id} href={`#${g.id}`}>{g.label}</a>
            ))}
          </nav>
        </div>
      </section>

      <section className="sec faq-sec">
        <div className="w faq-wrap">
          {GROUPS.map((g) => (
            <div className="faq-group" id={g.id} key={g.id}>
              <h2>{g.label}</h2>
              {g.items.map(([q, a]) => {
                n += 1;
                const num = String(n).padStart(2, "0");
                return (
                  <details className="faq-item" key={q}>
                    <summary>
                      <span className="faq-n">{num}</span>
                      <span>{q}</span>
                    </summary>
                    <p>{a}</p>
                  </details>
                );
              })}
            </div>
          ))}

          <div className="faq-end">
            <div>
              <h2>Still stuck?</h2>
              <p>Send the question and we will get back to you.</p>
            </div>
            <Link className="btn bv" href="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
