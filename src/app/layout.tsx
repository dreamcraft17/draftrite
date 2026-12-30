import type { Metadata } from "next";
import "./globals.css";
import "./app.css";
import "./site.css";

export const metadata: Metadata = {
  title: "Research Smarter. Graduate Better. | Draftrite",
  description: "A guided project co-pilot for final-year students in Nigeria.",
  icons: { icon: "/logo.webp" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Figtree:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
