import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDeviceRegistered } from "@/lib/device";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/settings", label: "Account" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // The 2-device limit is checked on the server, not only at login.
  if (!(await isDeviceRegistered(supabase, user.id))) {
    await supabase.auth.signOut();
    redirect("/login");
  }

  const initial = (user.email ?? user.phone ?? "?").slice(0, 1).toUpperCase();

  return (
    <>
      <aside className="sb">
        <Link href="/dashboard" className="lg"><img src="/logo.webp" alt="" />Draftrite</Link>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>{n.label}</Link>
        ))}
        <div className="grow" />
        <form action="/api/auth/signout" method="post">
          <button type="submit">Log out</button>
        </form>
      </aside>

      <div className="ct">
        <div className="top"><span className="av" title={user.email ?? user.phone ?? ""}>{initial}</span></div>
        <div className="pg">{children}</div>
      </div>

      <nav className="bt" aria-label="Menu utama">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>{n.label}</Link>
        ))}
      </nav>
    </>
  );
}
