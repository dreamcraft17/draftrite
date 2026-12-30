export default function FaqItem({ q, a, num }: { q: string; a: string; num?: string }) {
  return (
    <details className={`faq-item${num ? " faq-n-on" : ""}`}>
      <summary>
        {num && <span className="faq-n">{num}</span>}
        <span>{q}</span>
      </summary>
      <p>{a}</p>
    </details>
  );
}
