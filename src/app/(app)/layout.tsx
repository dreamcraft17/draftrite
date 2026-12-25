import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDeviceBanned, isDeviceRegistered } from "@/lib/device";
import { BottomNav, SideNav } from "@/components/app/AppNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // One account, one device. A banned device cannot keep a session.
  if (await isDeviceBanned(supabase, user.id)) {
    await supabase.auth.signOut();
    redirect("/login?reason=banned");
  }
  if (!(await isDeviceRegistered(supabase, user.id))) {
    await supabase.auth.signOut();
    redirect("/login");
  }

  const email = user.email ?? user.phone ?? "";
  const initial = (email || "?").slice(0, 1).toUpperCase();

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
        <div className="top">
          <span className="top-mail">{email}</span>
          <span className="av" title={email}>{initial}</span>
        </div>
        <div className="pg">{children}</div>
      </div>

      <BottomNav />
    </>
  );
}
