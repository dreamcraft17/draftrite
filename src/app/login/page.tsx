"use client";

import { useEffect, useState } from "react";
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
  const [step, setStep] = useState<"email" | "code" | "takeover">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [vid, setVid] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reason") === "banned") {
      setError("This device has been banned from this account. Sign in from the device that is currently allowed, or use a different account.");
    }
  }, []);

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
    await registerThisDevice(false);
  }

  async function registerThisDevice(takeover: boolean) {
    setBusy(true);
    const dev = await fetch("/api/auth/device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ takeover }),
    });
    const d = await dev.json().catch(() => ({}));
    if (dev.status === 409 && d.error === "other_device") {
      setBusy(false);
      setWarning(d.message ?? "This account is already signed in on another device. If you log in here without logging out there first, the previous device will be banned from this account.");
      setStep("takeover");
      return;
    }
    if (!dev.ok) {
      await createClient().auth.signOut();
      setBusy(false);
      setStep("email");
      return setError(d.message ?? "Could not register this device.");
    }
    router.replace("/dashboard");
    router.refresh();
  }

  async function cancelTakeover() {
    setBusy(true);
    await createClient().auth.signOut();
    setBusy(false);
    setWarning("");
    setCode("");
    setStep("email");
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
            <p className="sm" style={{ margin: "-8px 0 18px" }}>
              One account, one device. Log out on the other device before you sign in here.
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
        ) : step === "code" ? (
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
        ) : (
          <div>
            <h3>Another device is signed in</h3>
            <div className="err" role="alert" style={{ marginTop: 14 }}>{warning}</div>
            <p className="sm" style={{ margin: "0 0 18px" }}>
              Continue only if you meant to switch devices. The previous device will be banned and cannot sign in to this account again.
            </p>
            <button className="btn bp bl" disabled={busy} onClick={() => void registerThisDevice(true)}>
              {busy ? "Signing in..." : "Log in here and ban the other device"}
            </button>
            <button type="button" className="btn bo bl mt" disabled={busy} onClick={() => void cancelTakeover()}>
              Cancel
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
