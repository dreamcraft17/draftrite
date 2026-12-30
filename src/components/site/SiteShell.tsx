import type { ReactNode } from "react";
import Link from "next/link";
import HomeBehavior from "@/components/HomeBehavior";
import SiteNav from "@/components/site/SiteNav";

export function SiteHeader() {
  return (
    <header className="nav">
      <div className="w">
        <Link className="lg" href="/">
          <img src="/logo.webp" alt="" />
          Draftrite
        </Link>
        <SiteNav />
        <Link className="btn bo bs" href="/login">Log in</Link>
        <Link className="btn bp bs" href="/login">Get started</Link>
        <button className="mb" data-menu aria-label="Menu" aria-expanded="false">
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>
    </header>
  );
}

export function SiteCta({ title, text, action }: { title: string; text: string; action: string }) {
  return (
    <section className="lp-cta">
      <div className="w">
        <h2>{title}</h2>
        <p>{text}</p>
        <Link className="btn bv" href="/login">{action}</Link>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="ft">
      <div className="ft-bg" data-depth="0" aria-hidden="true" />
      <div className="ft-glow" data-depth="1" aria-hidden="true" />
      <div className="ft-rule" data-depth="2" aria-hidden="true" />
      <div className="w ft-in" data-depth="4">
        <div className="ft-grid">
          <div className="ft-brand">
            <Link className="lg" href="/"><img src="/logo.webp" alt="" />Draftrite</Link>
            <p className="ft-tag">Research Smarter. Graduate Better.</p>
            <p className="ft-blurb">A guided project co-pilot for final-year students in Nigeria.</p>
          </div>
          <nav className="ft-col" aria-label="Product">
            <h4>Product</h4>
            <Link href="/features">Features</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/pricing">Pricing</Link>
          </nav>
          <nav className="ft-col" aria-label="Company">
            <h4>Company</h4>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/faq">FAQ</Link>
          </nav>
          <nav className="ft-col" aria-label="Legal">
            <h4>Legal</h4>
            <Link href="/terms">Terms and Conditions</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </nav>
        </div>
        <div className="ft-bot">
          <p>© 2026 Draftrite. All rights reserved.</p>
          <p className="ft-bot-note">Built for Nigerian final-year projects.</p>
        </div>
      </div>
    </footer>
  );
}

export function PageHead({ kicker, title, lead, children }: { kicker: string; title: string; lead: string; children?: ReactNode }) {
  return (
    <section className="lp-hero lp-hero-sm">
      <div className="w">
        <span className="kick"><i></i>{kicker}</span>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        {children}
      </div>
    </section>
  );
}

export { HomeBehavior };
