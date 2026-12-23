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
      <section className="sec">
        <div className="w g2" style={{ alignItems: "start" }}>
          <ContactForm />
          <div className="card">
            <h3>Before you write</h3>
            <p className="m">Many answers are already in the <Link href="/faq" style={{ color: "var(--v)", fontWeight: 600 }}>FAQ</Link>.</p>
            <h3 className="mt2">Email</h3>
            <p className="m">hello@example.com</p>
            <h3 className="mt2">Helpful to include</h3>
            <p className="m">The phone number on your account (never your OTP code) and a short description of what went wrong.</p>
          </div>
        </div>
      </section>
    </>
  );
}
