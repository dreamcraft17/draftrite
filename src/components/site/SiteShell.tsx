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
      <footer>
        <div className="w">
          <div className="g4">
            <div>
              <Link className="lg" href="/"><img src="/logo.webp" alt="" />Draftrite</Link>
              <p className="mt"><b style={{ color: "#fff" }}>Research Smarter. Graduate Better.</b></p>
            </div>
            <div>
              <h4>Product</h4>
              <Link href="/features">Features</Link>
              <Link href="/how-it-works">How it works</Link>
              <Link href="/pricing">Pricing</Link>
            </div>
            <div>
              <h4>Company</h4>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/faq">FAQ</Link>
            </div>
            <div>
              <h4>Legal</h4>
              <Link href="/terms">Terms and Conditions</Link>
              <Link href="/privacy">Privacy Policy</Link>
            </div>
          </div>
          <p className="sm">© 2026 Draftrite. All rights reserved.</p>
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

export const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
export const LOREM_LONG =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";

export { HomeBehavior };
