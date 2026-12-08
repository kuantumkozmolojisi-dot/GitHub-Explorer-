import Link from "next/link";
import { LoginForm } from "@/app/login/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const configured = isSupabaseConfigured() && Boolean(process.env.GITHUB_EXPLORER_OWNER_EMAIL);

  return (
    <main className="login-page">
      <div className="login-background-orb orb-a" /><div className="login-background-orb orb-b" />
      <section className="login-card">
        <Link className="brand login-brand" href="/login"><span className="brand-mark">G</span><span className="brand-copy"><strong>github explorer</strong><small>RESEARCH WORKSPACE</small></span></Link>
        <div className="login-heading"><div className="eyebrow"><span className="eyebrow-line" /> PRIVATE WORKSPACE</div><h1>Tekrar hoş geldin.</h1><p>Kişisel GitHub araştırma alanına güvenli şekilde giriş yap.</p></div>
        <LoginForm configured={configured} />
        <div className="login-security"><span className="security-icon">◇</span><span>Tek hesap · Erişim kontrolü · Kaynak odaklı araştırma</span></div>
      </section>
      <div className="login-footer">GitHub Explorer <span>·</span> Personal workspace · owner-only access</div>
    </main>
  );
}
