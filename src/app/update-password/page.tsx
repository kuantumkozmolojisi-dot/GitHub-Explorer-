import Link from "next/link";
import { redirect } from "next/navigation";
import { UpdatePasswordForm } from "@/app/update-password/update-password-form";
import { getAuthorizedUser } from "@/lib/auth/guard";

export default async function UpdatePasswordPage() {
  const user = await getAuthorizedUser();
  if (!user) redirect("/forgot-password?error=invalid-link");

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
          <div className="eyebrow"><span className="eyebrow-line" /> SECURE PASSWORD UPDATE</div>
          <h1>Yeni parolanı belirle.</h1>
          <p>{user.email ?? "Hesabın"} için yeni ve güçlü bir parola oluştur.</p>
        </div>
        <UpdatePasswordForm email={user.email ?? ""} />
        <div className="login-security">
          <span className="security-icon">◇</span>
          <span>Parola yalnızca Supabase Auth üzerinden güncellenir.</span>
        </div>
      </section>
      <div className="login-footer">GitHub Explorer <span>·</span> Secure account recovery</div>
    </main>
  );
}
