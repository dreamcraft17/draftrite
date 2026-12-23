import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "How it works | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Process" title="How it works" lead={LOREM} />

    </>
  );
}
