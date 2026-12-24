"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

const ERRORS: Record<string, string> = {
  invalid_email: "That email address does not look right.",
  rate_limited: "Too many codes requested. Try again in a few minutes.",
  send_failed: "We could not send the email. Try again in a moment.",
  wrong_code: "Wrong code. Check the email and try again.",
  locked: "Too many wrong codes. Request a new one.",
  invalid: "This code has expired. Request a new one.",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [vid, setVid] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function switchMode(m: Mode) {
    setMode(m);
    setError("");
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/auth/email/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, mode }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(ERRORS[body.error] ?? "Something went wrong. Try again.");
    setVid(body.id);
    setCode("");
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/auth/email/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: vid, code: code.trim() }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(ERRORS[body.error] ?? "Something went wrong. Try again.");
    }
    const dev = await fetch("/api/auth/device", { method: "POST" });
    if (!dev.ok) {
      const d = await dev.json().catch(() => ({}));
      await createClient().auth.signOut();
      setBusy(false);
      return setError(d.message ?? "Could not register this device.");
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
          <p className="mt">Sign in with your email. No password to remember.</p>
        </div>
        <p className="sm">Internal MVP build</p>
      </aside>
      <main>
        {step === "email" ? (
          <form onSubmit={sendCode}>
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }} role="group" aria-label="Log in or sign up">
              <button type="button" className={`btn ${mode === "login" ? "bp" : "bo"}`} aria-pressed={mode === "login"} onClick={() => switchMode("login")}>Log in</button>
              <button type="button" className={`btn ${mode === "signup" ? "bp" : "bo"}`} aria-pressed={mode === "signup"} onClick={() => switchMode("signup")}>Sign up</button>
            </div>
            <h3>{mode === "login" ? "Welcome back" : "Create your account"}</h3>
            <p className="sm" style={{ margin: "4px 0 18px" }}>
              {mode === "login"
                ? "We email you a 6-digit code. If the address has an account, it arrives within a minute."
                : "We email a 6-digit code to confirm your address before your account is created."}
            </p>
            {error && <div className="err" role="alert">{error}</div>}
            <label>
              Email
              <input
                type="email" inputMode="email" autoComplete="email" placeholder="you@school.edu"
                value={email} onChange={(e) => setEmail(e.target.value)} required
              />
            </label>
            <button className="btn bp bl" disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <h3>Enter your code</h3>
            <p className="sm" style={{ margin: "4px 0 18px" }}>
              Sent to {email}. It expires in 10 minutes.{mode === "login" && " No email? This address may not have an account yet. Try Sign up."}
            </p>
            {error && <div className="err" role="alert">{error}</div>}
            <label>
              6-digit code
              <input
                inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}"
                value={code} onChange={(e) => setCode(e.target.value)} required autoFocus
              />
            </label>
            <button className="btn bp bl" disabled={busy}>{busy ? "Checking..." : mode === "login" ? "Log in" : "Create account"}</button>
            <button type="button" className="btn bo bl mt" onClick={() => { setStep("email"); setCode(""); setError(""); }}>
              Change email
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
