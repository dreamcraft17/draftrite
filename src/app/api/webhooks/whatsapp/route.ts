import { after, NextResponse } from "next/server";
import { parseInbound, verifySignature } from "@/lib/whatsapp";
import { processInbound } from "@/lib/verifyWorker";
import { isFlagOn } from "@/lib/phone";

// Langkah verifikasi webhook dari Meta.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = process.env.WA_VERIFY_TOKEN;
  if (token && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === token) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

export async function POST(req: Request) {
  const raw = await req.text(); // tanda tangan dihitung dari raw body
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }
  if (!isFlagOn()) return NextResponse.json({ ok: true });

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ ok: true }); }

  const messages = parseInbound(payload);
  // NFR-01: balas 200 cepat, proses setelahnya.
  after(async () => {
    for (const m of messages) {
      try { await processInbound(m); } catch (e) { console.error("wa process failed", e); }
    }
  });
  return NextResponse.json({ ok: true });
}
