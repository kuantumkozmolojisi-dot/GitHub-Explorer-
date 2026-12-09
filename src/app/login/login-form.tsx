"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type AuthActionState } from "@/app/auth/actions";

const initialState: AuthActionState = {};

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(signInAction, initialState);

  return (
    <form className="login-form" action={action}>
      <label htmlFor="email">E-posta adresi</label>
      <input id="email" name="email" type="email" autoComplete="username" placeholder="ornek@eposta.com" required disabled={!configured} />
      <label htmlFor="password">Parola</label>
      <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Hesap parolan" required disabled={!configured} />
      {state.error ? <div className="login-error" role="alert">{state.error}</div> : null}
      <button className="primary-button login-submit" type="submit" disabled={!configured || pending}>
        {pending ? "Giriş yapılıyor…" : "Güvenli giriş yap"}<span>→</span>
      </button>
      <div className="auth-link-row">
        <Link className="auth-secondary-link" href="/forgot-password">Şifremi unuttum</Link>
      </div>
      {!configured ? <p className="login-setup-note">Supabase ve sahip hesabı ayarları eksik. Kurulum rehberini kontrol et.</p> : null}
    </form>
  );
}
