import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@/app/globals.css";
import "@/styles/portal.css";
import "@/styles/catalog.css";
import "@/styles/motion.css";
import "@/styles/saved.css";
import { SiteMotion } from "@/components/SiteMotion";

export const metadata: Metadata = {
  title: "Портал навчання персоналу",
  description: "Навчальний портал для персоналу роздрібного магазину техніки",
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" }
    ],
    shortcut: [
      { url: "/favicon.png", type: "image/png" }
    ],
    apple: [
      { url: "/apple-touch-icon.png", type: "image/png" }
    ]
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk-UA">
      <body>
        <SiteMotion />
        {children}
      </body>
    </html>
  );
}
