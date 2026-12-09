import Link from "next/link";
import { PasswordResetRequestForm } from "@/app/forgot-password/forgot-password-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function ForgotPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const ownerEmail = process.env.GITHUB_EXPLORER_OWNER_EMAIL?.trim().toLowerCase() ?? "";
  const configured = isSupabaseConfigured() && Boolean(ownerEmail);

  return (
    <main className="login-page">
      <div className="login-background-orb orb-a" />
      <div className="login-background-orb orb-b" />
      <section className="login-card">
        <Link className="brand login-brand" href="/login">
          <span className="brand-mark">G</span>
          <span className="brand-copy"><strong>github explorer</strong><small>RESEARCH WORKSPACE</small></span>
        </Link>
        <div className="login-heading">
          <div className="eyebrow"><span className="eyebrow-line" /> ACCOUNT RECOVERY</div>
          <h1>Parolanı yenile.</h1>
          <p>Kayıtlı e-posta adresine tek kullanımlık ve süreli bir yenileme bağlantısı gönder.</p>
        </div>
        <PasswordResetRequestForm
          configured={configured}
          ownerEmail={ownerEmail}
          invalidLink={params.error === "invalid-link"}
        />
        <div className="login-security">
          <span className="security-icon">◇</span>
          <span>Yalnızca çalışma alanının kayıtlı sahibi parola yenileyebilir.</span>
        </div>
      </section>
      <div className="login-footer">GitHub Explorer <span>·</span> Secure account recovery</div>
    </main>
  );
}
