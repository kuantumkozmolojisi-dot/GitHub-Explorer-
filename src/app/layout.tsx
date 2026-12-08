import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PwaRegister } from "@/components/app/pwa-register";

export const metadata: Metadata = {
  title: { default: "GitHub Explorer — Repository Research Workspace", template: "%s · GitHub Explorer" },
  description: "GitHub depolarını keşfetmek ve teknik olarak araştırmak için kişisel çalışma alanı.",
  applicationName: "GitHub Explorer",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }]
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "GitHub Explorer" }
};

export const viewport: Viewport = {
  themeColor: "#0b1018",
  colorScheme: "dark"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="tr"><body>{children}<PwaRegister /></body></html>;
}
