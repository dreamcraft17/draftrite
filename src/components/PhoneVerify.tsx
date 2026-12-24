"use client";

import { useEffect, useRef, useState } from "react";

type Status = "idle" | "pending" | "need_phone" | "verified" | "rejected" | "expired" | "cancelled";

const ERR: Record<string, string> = {
  invalid_phone: "Format nomor tidak valid.",
  phone_taken: "Nomor ini sudah terverifikasi di akun lain.",
  rate_limited: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  not_configured: "Fitur belum dikonfigurasi.",
  unauthorized: "Silakan login lagi.",
};

export default function PhoneVerify({ initialPhone, verified }: { initialPhone: string; verified: boolean }) {
  const [phone, setPhone] = useState(initialPhone);
  const [status, setStatus] = useState<Status>(verified ? "verified" : "idle");
  const [waLink, setWaLink] = useState("");
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  useEffect(() => stop, []);

  async function start() {
    setError(""); setBusy(true); stop();
    try {
      const res = await fetch("/api/phone-verifications", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }),
      });
      const j = await res.json();
      if (!res.ok) { setError(ERR[j.error] ?? "Gagal memulai verifikasi."); return; }
      setWaLink(j.waLink); setStatus("pending");
      import("qrcode").then((q) => q.toDataURL(j.waLink, { margin: 1, width: 200 })).then(setQr).catch(() => setQr(""));
      // Polling tiap 3 detik.
      timer.current = setInterval(async () => {
        const r = await fetch(`/api/phone-verifications/${j.id}`);
        if (!r.ok) return;
        const s = (await r.json()).status as Status;
        setStatus(s);
        if (s !== "pending") stop();
      }, 3000);
    } finally { setBusy(false); }
  }

  const waiting = status === "pending";
  return (
    <div className="card">
      <h3>Nomor HP</h3>
      {status === "verified" ? (
        <p className="sm">Terverifikasi{phone ? `: ${phone}` : ""}. <button className="btn" onClick={() => setStatus("idle")}>Ganti nomor</button></p>
      ) : (
        <>
          <input
            type="tel" inputMode="tel" placeholder="0812…" value={phone} disabled={waiting}
            onChange={(e) => setPhone(e.target.value)} aria-label="Nomor HP"
          />{" "}
          <button className="btn" disabled={busy || waiting || !phone.trim()} onClick={start}>Verifikasi via WhatsApp</button>
          {error && <p className="sm" role="alert">{error}</p>}
          {waiting && (
            <div style={{ marginTop: 12 }}>
              <p className="sm">WhatsApp akan terbuka dengan pesan berisi kode. Tekan kirim. Kode berlaku 5 menit.</p>
              <p><a className="btn" href={waLink} target="_blank" rel="noopener noreferrer">Buka WhatsApp</a></p>
              {qr && <p className="sm">Di desktop, pindai QR ini:<br /><img src={qr} alt="QR WhatsApp" width={200} height={200} /></p>}
              <small className="m">Jangan kirim kode yang diberikan orang lain. Menunggu pesanmu…</small>
            </div>
          )}
          {status === "need_phone" && <p className="sm">Nomormu tidak terbaca karena kamu memakai username WhatsApp. Hubungi admin untuk verifikasi manual.</p>}
          {status === "rejected" && <p className="sm" role="alert">Ditolak: kode dikirim dari nomor lain, atau nomor sudah dipakai akun lain. Coba lagi dengan nomor yang sama.</p>}
          {status === "expired" && <p className="sm" role="alert">Kode kedaluwarsa. Minta kode baru.</p>}
          {status === "cancelled" && <p className="sm">Verifikasi dibatalkan.</p>}
        </>
      )}
    </div>
  );
}
