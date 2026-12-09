"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, type AuthActionState } from "@/app/auth/actions";

const initialState: AuthActionState = {};

export function PasswordResetRequestForm({
  configured,
  ownerEmail,
  invalidLink
}: {
  configured: boolean;
  ownerEmail: string;
  invalidLink: boolean;
}) {
  const [state, action, pending] = useActionState(requestPasswordResetAction, initialState);

  return (
    <form className="login-form" action={action}>
      {invalidLink ? (
        <div className="login-error" role="alert">
          Bağlantı geçersiz veya süresi dolmuş. Yeni bir parola yenileme bağlantısı iste.
        </div>
      ) : null}
      <label htmlFor="reset-email">Kayıtlı e-posta adresi</label>
      <input
        id="reset-email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={ownerEmail}
        required
        disabled={!configured || pending}
      />
      {state.error ? <div className="login-error" role="alert">{state.error}</div> : null}
      {state.success ? <div className="auth-success" role="status">{state.success}</div> : null}
      <button className="primary-button login-submit" type="submit" disabled={!configured || pending}>
        {pending ? "Bağlantı isteniyor…" : "Parola yenileme bağlantısı gönder"}<span>→</span>
      </button>
      {!configured ? <p className="login-setup-note">Supabase veya sahip hesabı ayarları eksik.</p> : null}
      <div className="auth-link-row">
        <Link className="auth-secondary-link" href="/login">Giriş ekranına dön</Link>
      </div>
    </form>
  );
}
