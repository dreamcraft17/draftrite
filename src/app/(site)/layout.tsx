import { SiteCta, SiteFooter, SiteHeader, HomeBehavior } from "@/components/site/SiteShell";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteCta
        title="Your research journey starts here."
        text="Take the next step towards completing your project with confidence."
        action="Get started"
      />
      <SiteFooter />
      <HomeBehavior />
    </>
  );
}
