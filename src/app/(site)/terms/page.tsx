import type { Metadata } from "next";
import { PageHead, LOREM, LOREM_LONG } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Terms and Conditions | Draftrite" };

export default function Page() {
  return (
    <>
      <PageHead kicker="Legal" title="Terms and Conditions" lead={LOREM} />

    </>
  );
}
