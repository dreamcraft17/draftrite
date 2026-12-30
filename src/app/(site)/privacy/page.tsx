import type { Metadata } from "next";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Privacy Policy | Draftrite", description: "How Draftrite handles your data." };

const SECTIONS: [string, string][] = [
  ["1. What we collect", "Your phone number or email (for sign-in), basic profile details such as your school and course, the content of your project, academic files you upload or paste (guidelines, handbooks, chapter structures, supervisor comments), and basic device information used to enforce the one-device limit."],
  ["2. How we use it", "To run your account, generate topics and drafts, apply corrections, track your progress, process payment, enforce fair-use limits and keep the service secure. If you approve an extraction, we use those notes to guide your own project. We collect only what we need."],
  ["3. Who can see your work", "Your project files and uploaded documents are visible only to you. Our team does not read them unless you ask for support or it is needed to investigate abuse or a security issue. If you opt in, we may publish an anonymised extract of approved academic notes for students in the same school and department. That extract does not include your name, contact details or the original file."],
  ["4. Service providers", "We use trusted providers to run Draftrite: a database and authentication provider, an AI provider to generate text from the content you submit, and a payment provider for the Project Pass. They process data only to deliver their service to us."],
  ["5. AI processing", "When you ask the co-pilot to write or fix something, or when you upload academic documents for extraction, the relevant text or photo is sent to the AI provider to produce the result. Do not submit information you do not want processed this way."],
  ["6. Retention and deletion", "We keep your data while your account is active. You can ask us to delete your account and project data through the Contact page."],
  ["7. Security", "Access to your data is limited by account-level rules in our database, and sensitive keys are kept on the server. No system is perfectly secure, so keep your phone and one-time codes private."],
  ["8. Changes and contact", "We may update this policy and will change the date above when we do. Questions or requests? Use the Contact page."],
];

export default function Page() {
  return (
    <>
      <PageHead kicker="Legal" title="Privacy Policy" lead="Last updated: 25 December 2026. Draft for the MVP, pending legal review." />
      <section className="lp-sec lp-first">
        <div className="w">
          <div className="lp-legal">
            {SECTIONS.map(([h, p]) => (
              <div key={h}><h2>{h}</h2><p>{p}</p></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
