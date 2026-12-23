import type { Metadata } from "next";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Privacy Policy | Draftrite", description: "How Draftrite handles your data." };

const SECTIONS: [string, string][] = [
  ["1. What we collect", "Your phone number (for sign-in), basic profile details such as your school and course, the content of your project and anything you upload, such as photos or PDFs of supervisor comments, and basic device information used to enforce the 2-device limit."],
  ["2. How we use it", "To run your account, generate topics and drafts, apply corrections, track your progress, process payment, enforce fair-use limits and keep the service secure. We collect only what we need."],
  ["3. Who can see your work", "Your project is visible only to you. Our team does not read it unless you ask for support or it is needed to investigate abuse or a security issue."],
  ["4. Service providers", "We use trusted providers to run Draftrite: a database and authentication provider, an AI provider to generate text from the content you submit, and a payment provider for the Project Pass. They process data only to deliver their service to us."],
  ["5. AI processing", "When you ask the co-pilot to write or fix something, the relevant text from your project is sent to the AI provider to produce the result. Do not submit information you do not want processed this way."],
  ["6. Retention and deletion", "We keep your data while your account is active. You can ask us to delete your account and project data through the Contact page."],
  ["7. Security", "Access to your data is limited by account-level rules in our database, and sensitive keys are kept on the server. No system is perfectly secure, so keep your phone and one-time codes private."],
  ["8. Changes and contact", "We may update this policy and will change the date above when we do. Questions or requests? Use the Contact page."],
];

export default function Page() {
  return (
    <>
      <PageHead kicker="Legal" title="Privacy Policy" lead="Last updated: 24 December 2026. Draft for the MVP, pending legal review." />
      <section className="sec">
        <div className="w" style={{ maxWidth: 760 }}>
          {SECTIONS.map(([h, p]) => (
            <div key={h} className="mt2"><h2>{h}</h2><p className="m">{p}</p></div>
          ))}
        </div>
      </section>
    </>
  );
}
