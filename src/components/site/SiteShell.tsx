import Link from "next/link";
import HomeBehavior from "@/components/HomeBehavior";

export const NAV = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="nav">
      <div className="w">
        <Link className="lg" href="/">
          <img src="/logo.webp" alt="" />
          Draftrite
        </Link>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current === n.href ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link className="btn bo bs" href="/login">Log in</Link>
        <Link className="btn bp bs" href="/login">Get started</Link>
        <button className="mb" data-menu aria-label="Menu">
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <>
      <section className="cta">
        <div className="w">
          <h2>Your research journey starts here.</h2>
          <p>Take the next step towards completing your project with confidence.</p>
          <Link className="btn bv" href="/login">Get started</Link>
        </div>
      </section>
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
    </>
  );
}

export function PageHead({ kicker, title, lead }: { kicker: string; title: string; lead: string }) {
  return (
    <section className="w" style={{ padding: "64px 20px 24px" }}>
      <span className="kick"><i></i>{kicker}</span>
      <h1 style={{ marginTop: 16 }}>{title}</h1>
      <p className="lead" style={{ marginTop: 14, maxWidth: 620 }}>{lead}</p>
    </section>
  );
}

export { HomeBehavior };
