"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthActionState = { error?: string; success?: string };

export async function signInAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  void _previousState;
  if (!isSupabaseConfigured()) {
    return { error: "Supabase henüz yapılandırılmadı. Kurulum adımlarını README dosyasında bulabilirsin." };
  }

  const ownerEmail = process.env.GITHUB_EXPLORER_OWNER_EMAIL?.trim().toLowerCase();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!ownerEmail) return { error: "GITHUB_EXPLORER_OWNER_EMAIL ayarı eksik." };
  if (!email || !password) return { error: "E-posta ve parola gerekli." };
  if (email !== ownerEmail) return { error: "Bu kişisel çalışma alanına bu hesapla giriş izni yok." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Giriş başarısız. E-posta ve parolanı kontrol et." };

  redirect("/dashboard");
}

export async function requestPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  void _previousState;

  if (!isSupabaseConfigured()) {
    return { error: "Kimlik doğrulama servisi henüz yapılandırılmadı." };
  }

  const ownerEmail = process.env.GITHUB_EXPLORER_OWNER_EMAIL?.trim().toLowerCase();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!ownerEmail) return { error: "Çalışma alanı sahibi tanımlanmamış." };
  if (!email || email !== ownerEmail) {
    return { error: "Bu kişisel çalışma alanı için kayıtlı sahibi kullanmalısın." };
  }

  const appUrlValue = process.env.GITHUB_EXPLORER_APP_URL?.trim();
  if (!appUrlValue) return { error: "Parola yenileme adresi sunucu ayarlarında eksik." };

  let redirectTo: string;
  try {
    const appUrl = new URL(appUrlValue);
    if (appUrl.protocol !== "https:") {
      return { error: "Parola yenileme adresi güvenli HTTPS olmalı." };
    }
    redirectTo = new URL("/auth/callback", appUrl).toString();
  } catch {
    return { error: "Parola yenileme adresi geçersiz." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

  if (error) {
    return {
      error: "E-posta gönderilemedi. Supabase Auth içindeki Redirect URLs listesinde GitHub Explorer adresinin izinli olduğunu kontrol et."
    };
  }

  return {
    success: "Parola yenileme bağlantısı istendiyse kayıtlı e-posta adresine gönderildi. Gelen kutunu ve spam klasörünü kontrol et."
  };
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
