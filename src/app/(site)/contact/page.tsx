import type { Metadata } from "next";
import { PageHead, LOREM } from "@/components/site/SiteShell";
import ContactForm from "@/components/site/ContactForm";

export const metadata: Metadata = { title: "Contact | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Get in touch" title="Contact" lead={LOREM} />
      <section className="sec"><div className="w g2">
        <ContactForm />
        <div className="card"><h3>Lorem ipsum</h3><p className="m">{LOREM}</p><p className="m mt">hello@example.com</p></div>
      </div></section>
    </>
  );
}
