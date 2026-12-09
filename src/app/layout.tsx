import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PwaRegister } from "@/components/app/pwa-register";

export const metadata: Metadata = {
  title: { default: "GitHub Explorer — Repository Research Workspace", template: "%s · GitHub Explorer" },
  description: "GitHub depolarını giriş yapmadan keşfetmek, teknik olarak incelemek ve bu cihazda arşivlemek için açık araştırma platformu.",
  applicationName: "GitHub Explorer",
  robots: { index: true, follow: true },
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
