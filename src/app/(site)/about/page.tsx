import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "About | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Company" title="About" lead={LOREM} />

    </>
  );
}
