"use client";
import { useState } from "react";

// MVP: belum terhubung ke backend, hanya menampilkan konfirmasi.
export default function ContactForm() {
  const [sent, setSent] = useState(false);
  if (sent) return <p className="card">Thanks! (demo: pesan belum benar-benar terkirim)</p>;
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
      <label>Name<input required name="name" /></label>
      <label>Email<input required type="email" name="email" /></label>
      <label>Message<textarea required name="message" /></label>
      <button className="btn bv" type="submit">Send message</button>
    </form>
  );
}
