import { readFileSync } from "node:fs";
import { join } from "node:path";
import HomeBehavior from "@/components/HomeBehavior";

// Markup is the design prototype's homepage, byte for byte (src/content/home.html).
const html = readFileSync(join(process.cwd(), "src/content/home.html"), "utf8");

export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <HomeBehavior />
    </>
  );
}
