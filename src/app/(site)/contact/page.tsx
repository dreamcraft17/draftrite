import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/SiteShell";
import ContactForm from "@/components/site/ContactForm";

export const metadata: Metadata = { title: "Contact | Draftrite", description: "Get in touch with the Draftrite team." };

export default function Page() {
  return (
    <>
      <PageHead
        kicker="Get in touch"
        title="Contact us"
        lead="Questions about your account, a payment, or how Red Pen Fixer works? Send a message and we will reply as soon as we can."
      />
      <section className="lp-sec lp-first">
        <div className="w lp-pair">
          <ContactForm />
          <div className="lp-notes">
            <div>
              <h3>Before you write</h3>
              <p>Many answers are already in the <Link href="/faq" className="lp-link">FAQ</Link>.</p>
            </div>
            <div>
              <h3>Email</h3>
              <p>hello@example.com</p>
            </div>
            <div>
              <h3>Helpful to include</h3>
              <p>The phone number on your account (never your OTP code) and a short description of what went wrong.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
