import Link from "next/link";

export default function PriceCard({ items }: { items: string[] }) {
  return (
    <div className="pcard">
      <span className="chip">Project Pass</span>
      <div className="price">₦7,500</div>
      <p>One-time payment. Everything you need for one final-year project.</p>
      <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
      <Link className="btn bv bl" href="/login">Get started</Link>
    </div>
  );
}
