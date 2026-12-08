import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GitHub Explorer — Repository Research Workspace", template: "%s · GitHub Explorer" },
  description: "GitHub depolarını keşfetmek ve teknik olarak araştırmak için kişisel çalışma alanı.",
  applicationName: "GitHub Explorer",
  robots: { index: false, follow: false }
};

export const viewport: Viewport = {
  themeColor: "#0b1018",
  colorScheme: "dark"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>;
}
