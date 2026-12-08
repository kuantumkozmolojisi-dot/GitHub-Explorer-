"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/auth/actions";

const navigation = [
  { href: "/dashboard", label: "Genel Bakış", icon: "◫" },
  { href: "/discover", label: "Depo Keşfet", icon: "⌕" },
  { href: "/saved", label: "Kaydedilenler", icon: "▣" }
];

export function AppShell({ children, email }: { children: ReactNode; email: string }) {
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

        <div className="sidebar-section-label">ÇALIŞMA ALANI</div>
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
              <strong>Kişisel alan</strong>
              <small>Yalnızca yetkili hesap</small>
            </div>
          </div>
          <div className="profile-row">
            <div className="avatar">{email.slice(0, 1).toUpperCase() || "R"}</div>
            <div className="profile-copy">
              <strong>{email}</strong>
              <small>Workspace owner</small>
            </div>
            <form action={signOutAction}>
              <button className="icon-button" type="submit" title="Oturumu kapat" aria-label="Oturumu kapat">↗</button>
            </form>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>GitHub Explorer</span><span className="breadcrumb-slash">/</span><strong>{navigation.find((item) => pathname.startsWith(item.href))?.label ?? "Workspace"}</strong></div>
          <div className="topbar-right">
            <span className="private-label"><span className="status-dot" /> OWNER-ONLY WORKSPACE</span>
            <span className="topbar-avatar">{email.slice(0, 1).toUpperCase() || "R"}</span>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>GitHub Explorer <span className="muted-separator">·</span> Personal GitHub research</span>
          <span>Built for careful discovery</span>
        </footer>
      </div>
    </div>
  );
}
