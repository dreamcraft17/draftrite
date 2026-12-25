import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDeviceAccess } from "@/lib/device";
import { BottomNav, SideNav } from "@/components/app/AppNav";
import { AppLoading } from "@/components/app/AppLoading";

async function AppSession({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getAuth();
  if (!user) redirect("/login");

  // One account, one device. A banned device cannot keep a session.
  const access = await getDeviceAccess(supabase, user.id);
  if (access === "banned") {
    await supabase.auth.signOut();
    redirect("/login?reason=banned");
  }
  if (access !== "ok") {
    await supabase.auth.signOut();
    redirect("/login");
  }

  const email = user.email ?? user.phone ?? "";
  const initial = (email || "?").slice(0, 1).toUpperCase();

  return (
    <>
      <div className="top">
        <span className="top-mail">{email}</span>
        <span className="av" title={email}>{initial}</span>
      </div>
      <div className="pg">{children}</div>
    </>
  );
}

function AppSessionFallback() {
  return (
    <>
      <div className="top">
        <span className="top-mail">Loading account</span>
      </div>
      <div className="pg">
        <AppLoading label="Loading account" />
      </div>
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <aside className="sb">
        <Link href="/dashboard" className="lg"><img src="/logo.webp" alt="" />Draftrite</Link>
        <SideNav />
        <div className="grow" />
        <form action="/api/auth/signout" method="post">
          <button type="submit">Log out</button>
        </form>
      </aside>

      <div className="ct">
        <Suspense fallback={<AppSessionFallback />}>
          <AppSession>{children}</AppSession>
        </Suspense>
      </div>

      <BottomNav />
    </>
  );
}
