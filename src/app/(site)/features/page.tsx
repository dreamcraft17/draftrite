import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Features | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Product" title="Features" lead={LOREM} />

    </>
  );
}
