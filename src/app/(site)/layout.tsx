import { SiteFooter, SiteHeader, HomeBehavior } from "@/components/site/SiteShell";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <HomeBehavior />
    </>
  );
}
