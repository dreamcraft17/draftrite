import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Pricing | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Plans" title="Pricing" lead={LOREM} />

    </>
  );
}
