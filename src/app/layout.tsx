import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Focusly — Ton espace personnel",
  description: "Planifie tes journées, tes études, ton budget et tes objectifs avec sérénité, même hors-ligne.",
  manifest: "/manifest.webmanifest",
  applicationName: "Focusly",
  appleWebApp: { capable: true, title: "Focusly", statusBarStyle: "default" },
  icons: { icon: "/icons/app-icon.png", apple: "/icons/app-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#7164dc",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
