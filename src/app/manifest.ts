import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GitHub Explorer — Repository Research Workspace",
    short_name: "GitHub Explorer",
    description: "GitHub depolarını keşfetmek ve teknik olarak araştırmak için kişisel çalışma alanı.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0b1018",
    theme_color: "#0b1018",
    lang: "tr-TR",
    categories: ["productivity", "developer"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
