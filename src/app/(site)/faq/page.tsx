import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "FAQ | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Questions" title="FAQ" lead={LOREM} />

    </>
  );
}
