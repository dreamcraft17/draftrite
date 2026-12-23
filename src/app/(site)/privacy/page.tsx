import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Privacy Policy | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Legal" title="Privacy Policy" lead={LOREM} />

    </>
  );
}
