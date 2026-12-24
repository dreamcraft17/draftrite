"use client";

import { useState } from "react";

const ERR: Record<string, string> = {
  invalid_email: "That email address is not valid.",
  email_taken: "This email is already verified on another account.",
  rate_limited: "Too many attempts. Try again in a few minutes.",
  send_failed: "We could not send the email. Try again shortly.",
  wrong_code: "Wrong code. Check the email and try again.",
  locked: "Too many wrong codes. Request a new one.",
  invalid: "This code has expired. Request a new one.",
  invalid_input: "Enter the 6-digit code.",
  unauthorized: "Please log in again.",
};

export default function EmailVerify({ initialEmail, verified }: { initialEmail: string; verified: boolean }) {
  const [email, setEmail] = useState(initialEmail);
  const [step, setStep] = useState<"email" | "code" | "done">(verified ? "done" : "email");
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(url: string, payload: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return { ok: res.ok, json: await res.json().catch(() => ({})) };
  }

  async function request(e?: React.FormEvent) {
    e?.preventDefault();
    setError(""); setBusy(true);
    try {
      const { ok, json } = await post("/api/email-verifications", { email });
      if (!ok) { setError(ERR[json.error] ?? "Could not send the code."); return; }
      setId(json.id); setCode(""); setStep("code");
    } finally { setBusy(false); }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const { ok, json } = await post("/api/email-verifications/confirm", { id, code });
      if (!ok) { setError(ERR[json.error] ?? "Could not check the code."); return; }
      setStep("done");
    } finally { setBusy(false); }
  }

  return (
    <section className="card vf" aria-labelledby="vf-email">
      <div className="vf-head">
        <h3 id="vf-email">Email</h3>
        {step === "done" && <span className="chip vf-chip-ok">Verified</span>}
      </div>

      {step === "done" && (
        <>
          <p className="vf-value">{email}</p>
          <button type="button" className="vf-link" onClick={() => { setStep("email"); setError(""); }}>Use a different email</button>
        </>
      )}

      {step === "email" && (
        <form onSubmit={request}>
          <p className="sm" style={{ marginBottom: 14 }}>We will email you a 6-digit code to confirm the address is yours.</p>
          {error && <div className="err" role="alert">{error}</div>}
          <div className="vf-row">
            <label>
              Email address
              <input type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button className="btn bp" disabled={busy || !email.trim()}>{busy ? "Sending..." : "Send code"}</button>
          </div>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={confirm}>
          <p className="sm" style={{ marginBottom: 14 }}>
            Code sent to <b>{email}</b>. It expires in 10 minutes. Check spam if you do not see it.
          </p>
          {error && <div className="err" role="alert">{error}</div>}
          <label>
            6-digit code
            <input className="vf-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}"
              placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required autoFocus />
          </label>
          <div className="vf-actions">
            <button className="btn bp" disabled={busy || code.length !== 6}>{busy ? "Checking..." : "Verify email"}</button>
            <button type="button" className="vf-link" disabled={busy} onClick={() => request()}>Send a new code</button>
            <button type="button" className="vf-link" onClick={() => { setStep("email"); setError(""); }}>Change email</button>
          </div>
        </form>
      )}
    </section>
  );
}
