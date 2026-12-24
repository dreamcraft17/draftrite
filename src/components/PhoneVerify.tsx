"use client";

import { useEffect, useRef, useState } from "react";

type Status = "idle" | "pending" | "need_phone" | "verified" | "rejected" | "expired" | "cancelled";

const ERR: Record<string, string> = {
  invalid_phone: "That phone number is not valid.",
  phone_taken: "This number is already verified on another account.",
  rate_limited: "Too many attempts. Try again in a few minutes.",
  not_configured: "Phone verification is not set up yet.",
  unauthorized: "Please log in again.",
};

function mmss(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function PhoneVerify({ initialPhone, verified }: { initialPhone: string; verified: boolean }) {
  const [phone, setPhone] = useState(initialPhone);
  const [status, setStatus] = useState<Status>(verified ? "verified" : "idle");
  const [waLink, setWaLink] = useState("");
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [expiresAt, setExpiresAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPoll = () => { if (poll.current) clearInterval(poll.current); poll.current = null; };
  useEffect(() => stopPoll, []);

  // Countdown, only while waiting for the message.
  useEffect(() => {
    if (status !== "pending") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [status]);

  const left = Math.max(0, expiresAt - now);
  useEffect(() => {
    if (status === "pending" && expiresAt && left === 0) { setStatus("expired"); stopPoll(); }
  }, [status, expiresAt, left]);

  async function start(e?: React.FormEvent) {
    e?.preventDefault();
    setError(""); setBusy(true); stopPoll();
    try {
      const res = await fetch("/api/phone-verifications", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }),
      });
      const j = await res.json();
      if (!res.ok) { setError(ERR[j.error] ?? "Could not start verification."); return; }
      setWaLink(j.waLink); setExpiresAt(new Date(j.expiresAt).getTime()); setNow(Date.now()); setStatus("pending"); setQr("");
      import("qrcode").then((q) => q.toDataURL(j.waLink, { margin: 1, width: 168 })).then(setQr).catch(() => setQr(""));
      poll.current = setInterval(async () => {
        const r = await fetch(`/api/phone-verifications/${j.id}`);
        if (!r.ok) return;
        const s = (await r.json()).status as Status;
        setStatus(s);
        if (s !== "pending") stopPoll();
      }, 3000);
    } finally { setBusy(false); }
  }

  function reset() { stopPoll(); setStatus("idle"); setError(""); }

  const showForm = status === "idle" || status === "rejected" || status === "expired" || status === "cancelled";

  return (
    <section className="card vf" aria-labelledby="vf-phone">
      <div className="vf-head">
        <h3 id="vf-phone">Phone number</h3>
        {status === "verified" && <span className="chip vf-chip-ok">Verified</span>}
      </div>

      {status === "verified" && (
        <>
          <p className="vf-value">{phone}</p>
          <button type="button" className="vf-link" onClick={reset}>Use a different number</button>
        </>
      )}

      {showForm && (
        <form onSubmit={start}>
          <p className="sm" style={{ marginBottom: 14 }}>
            Send a code from your own WhatsApp to our business number. No SMS, no fee.
          </p>
          {status === "rejected" && <div className="err" role="alert">The code was sent from a different number, or this number is already used on another account. Start again with the same number.</div>}
          {status === "expired" && <div className="err" role="alert">That code expired. Start again to get a new one.</div>}
          {status === "cancelled" && <div className="err" role="alert">Verification was cancelled. Start again.</div>}
          {error && <div className="err" role="alert">{error}</div>}
          <div className="vf-row">
            <label>
              WhatsApp number
              <input type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890"
                value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </label>
            <button className="btn bp" disabled={busy || !phone.trim()}>{busy ? "Starting..." : "Verify with WhatsApp"}</button>
          </div>
        </form>
      )}

      {status === "pending" && (
        <>
          <div className="vf-wa">
            <ol className="vf-steps">
              <li>Tap <b>Open WhatsApp</b>. On a computer, scan the QR code with your phone.</li>
              <li>Send the message as it is. Do not edit the code.</li>
              <li>Come back here. This page updates by itself.</li>
            </ol>
            {qr && <div className="vf-qr"><img src={qr} alt="QR code that opens WhatsApp with your code" width={168} height={168} /></div>}
          </div>
          <div className="vf-actions">
            <a className="btn bp" href={waLink} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
            <span className="sm" aria-live="off">Code expires in <span className="vf-time">{mmss(left)}</span></span>
            <button type="button" className="vf-link" onClick={reset}>Use a different number</button>
          </div>
          <p className="vf-note">Only send the code shown here. Never forward a code that someone else gave you.</p>
        </>
      )}

      {status === "need_phone" && (
        <>
          <div className="err" role="alert">
            We received your message, but WhatsApp did not share your number because your account uses a username.
            Contact support and we will verify it by hand.
          </div>
          <button type="button" className="vf-link" onClick={reset}>Try a different number</button>
        </>
      )}
    </section>
  );
}
