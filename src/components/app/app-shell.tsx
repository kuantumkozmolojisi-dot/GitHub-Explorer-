"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const navigation = [
  { href: "/dashboard", label: "Genel Bakış", icon: "◫" },
  { href: "/discover", label: "Depo Keşfet", icon: "⌕" },
  { href: "/library", label: "Repo Kataloğu", icon: "▦" },
  { href: "/saved", label: "Cihaz Arşivi", icon: "▣" },
  { href: "/settings", label: "Ayarlar", icon: "⚙" }
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard" aria-label="GitHub Explorer ana sayfa">
          <span className="brand-mark">G</span>
          <span className="brand-copy">
            <strong>github explorer</strong>
            <small>REPOSITORY RESEARCH</small>
          </span>
        </Link>

        <div className="sidebar-section-label">ARAŞTIRMA</div>
        <nav className="side-nav" aria-label="Ana menü">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link className={`nav-link${active ? " active" : ""}`} href={item.href} key={item.href}>
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
                {active ? <span className="nav-active-dot" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="status-dot" />
            <div>
              <strong>Açık araştırma alanı</strong>
              <small>Giriş gerektirmez</small>
            </div>
          </div>
          <div className="profile-row">
            <div className="avatar">GH</div>
            <div className="profile-copy">
              <strong>GitHub Explorer</strong>
              <small>Herkese açık keşif</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>GitHub Explorer</span><span className="breadcrumb-slash">/</span><strong>{navigation.find((item) => pathname.startsWith(item.href))?.label ?? "Araştırma"}</strong></div>
          <div className="topbar-right">
            <span className="private-label"><span className="status-dot" /> PUBLIC RESEARCH</span>
            <span className="topbar-avatar">GH</span>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>GitHub Explorer <span className="muted-separator">·</span> Açık GitHub araştırması</span>
          <span>Kaynak odaklı teknik inceleme</span>
        </footer>
      </div>
    </div>
  );
}
