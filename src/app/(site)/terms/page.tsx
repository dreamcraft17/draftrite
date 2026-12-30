import type { Metadata } from "next";
import { PageHead } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Terms and Conditions | Draftrite", description: "The terms for using Draftrite." };

const SECTIONS: [string, string][] = [
  ["1. About Draftrite", "Draftrite is a guided project co-pilot for final-year students. It helps you generate topics, draft chapters, apply supervisor corrections and export your work. By creating an account or using the service you agree to these terms."],
  ["2. Your account", "You sign in with your email and a one-time code. Keep your email secure. An account is for one student and may be used on one device at a time. If you sign in on another device without logging out first, the previous device is banned from the account. We may restrict accounts that are shared or used to bypass these limits."],
  ["3. Your work and your responsibility", "Your project belongs to you. Draftrite drafts with you, but you read, edit and approve everything, and you are responsible for the final submission. Follow your institution’s rules on academic integrity and on the use of AI tools. AI output can contain mistakes, so check facts, calculations and citations yourself. You may upload departmental guidelines or supervisor comments; sharing anonymised notes with other students is optional and needs your consent."],
  ["4. Payment", "The Project Pass costs ₦7,500, paid once per project and covering the tools described on the Pricing page. Prices may change for future purchases. Refunds are handled case by case; contact us if something went wrong."],
  ["5. Fair use", "To keep costs predictable, AI requests are limited to 10 per day. You agree not to abuse the service, attempt to access other users’ data, or use automated tools to overload it."],
  ["6. Availability", "We work to keep Draftrite available, but we do not guarantee uninterrupted service. Features may change as the product develops."],
  ["7. Liability", "Draftrite is provided as is. To the extent allowed by law, we are not liable for indirect losses, including outcomes of your assessment or any decision by your institution."],
  ["8. Changes and contact", "We may update these terms and will change the date above when we do. Questions? Use the Contact page."],
];

export default function Page() {
  return (
    <>
      <PageHead kicker="Legal" title="Terms and Conditions" lead="Last updated: 24 December 2026. Draft for the MVP, pending legal review." />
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
