"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

// Nigerian numbers: accept 0803..., 803... or +234803..., normalised to E.164.
function toE164(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, "");
  if (/^\+234\d{10}$/.test(d)) return d;
  if (/^234\d{10}$/.test(d)) return "+" + d;
  if (/^0\d{10}$/.test(d)) return "+234" + d.slice(1);
  if (/^\d{10}$/.test(d)) return "+234" + d;
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const e164 = toE164(phone);
    if (!e164) return setError("Invalid number. Example: 0803 123 4567");
    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({ phone: e164 });
    setBusy(false);
    if (error) return setError(error.message);
    setPhone(e164);
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ phone, token: code.trim(), type: "sms" });
    if (error) {
      setBusy(false);
      return setError("Wrong or expired code.");
    }
    const res = await fetch("/api/auth/device", { method: "POST" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      await supabase.auth.signOut();
      setBusy(false);
      return setError(body.message ?? "Could not register this device.");
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="au">
      <aside>
        <Link href="/" className="lg"><img src="/logo.webp" alt="" />Draftrite</Link>
        <div>
          <h2>Your final-year project, written with you.</h2>
          <p className="mt">Sign in with your phone number. No password.</p>
        </div>
        <p className="sm">Internal MVP build</p>
      </aside>
      <main>
        {step === "phone" ? (
          <form onSubmit={sendCode}>
            <h3>Log in or sign up</h3>
            <p className="sm" style={{ margin: "4px 0 18px" }}>We will text you a 6-digit code.</p>
            {error && <div className="err" role="alert">{error}</div>}
            <label>
              Phone number
              <input
                type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567"
                value={phone} onChange={(e) => setPhone(e.target.value)} required
              />
            </label>
            <button className="btn bp bl" disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <h3>Enter your code</h3>
            <p className="sm" style={{ margin: "4px 0 18px" }}>Sent to {phone}.</p>
            {error && <div className="err" role="alert">{error}</div>}
            <label>
              6-digit code
              <input
                inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}"
                value={code} onChange={(e) => setCode(e.target.value)} required autoFocus
              />
            </label>
            <button className="btn bp bl" disabled={busy}>{busy ? "Checking..." : "Log in"}</button>
            <button type="button" className="btn bo bl mt" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>
              Change number
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
