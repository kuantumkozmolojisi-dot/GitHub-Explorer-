"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function UpdatePasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 12) {
      setError("Yeni parola en az 12 karakter olmalı.");
      return;
    }
    if (password !== confirmation) {
      setError("Parola ve parola tekrarı eşleşmiyor.");
      return;
    }

    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        setError("Parola güncellenemedi. Bağlantı süresi dolmuş olabilir; yeniden bağlantı iste.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("İşlem tamamlanamadı. Bağlantını kontrol edip yeniden dene.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label htmlFor="new-password">Yeni parola</label>
      <input
        id="new-password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="En az 12 karakter"
        required
        disabled={pending}
      />
      <label htmlFor="confirm-password">Yeni parola tekrar</label>
      <input
        id="confirm-password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        placeholder="Yeni parolanı tekrar yaz"
        required
        disabled={pending}
      />
      {error ? <div className="login-error" role="alert">{error}</div> : null}
      <button className="primary-button login-submit" type="submit" disabled={pending}>
        {pending ? "Parola güncelleniyor…" : "Yeni parolayı kaydet"}<span>→</span>
      </button>
      <p className="auth-helper">Parolan güncellendiğinde GitHub Explorer'a girişin açık kalacak.</p>
    </form>
  );
}
