"use client";

import { useState } from "react";

const ERR: Record<string, string> = {
  invalid_email: "That email address is not valid.",
  email_taken: "This email is already verified on another account.",
  rate_limited: "Too many attempts. Try again in a few minutes.",
  send_failed: "We could not send the email. Try again shortly.",
  wrong_code: "Wrong code. Check the email and try again.",
  locked: "Too many wrong codes. Request a new code.",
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

  async function request() {
    setError(""); setBusy(true);
    try {
      const { ok, json } = await post("/api/email-verifications", { email });
      if (!ok) { setError(ERR[json.error] ?? "Could not start verification."); return; }
      setId(json.id); setCode(""); setStep("code");
    } finally { setBusy(false); }
  }

  async function confirm() {
    setError(""); setBusy(true);
    try {
      const { ok, json } = await post("/api/email-verifications/confirm", { id, code });
      if (!ok) { setError(ERR[json.error] ?? "Could not verify the code."); return; }
      setStep("done");
    } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <h3>Email</h3>
      {step === "done" && (
        <p className="sm">Verified{email ? `: ${email}` : ""}. <button className="btn" onClick={() => setStep("email")}>Change email</button></p>
      )}
      {step === "email" && (
        <>
          <input type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
            value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />{" "}
          <button className="btn" disabled={busy || !email.trim()} onClick={request}>Send code</button>
        </>
      )}
      {step === "code" && (
        <>
          <p className="sm">We sent a 6-digit code to {email}. It expires in 10 minutes.</p>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-label="Verification code" />{" "}
          <button className="btn" disabled={busy || code.length !== 6} onClick={confirm}>Verify</button>{" "}
          <button className="btn" disabled={busy} onClick={request}>Resend code</button>
        </>
      )}
      {error && <p className="sm" role="alert">{error}</p>}
    </div>
  );
}
