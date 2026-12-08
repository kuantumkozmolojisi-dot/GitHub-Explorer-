import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAuthorizedUser() {
  const ownerEmail = process.env.GITHUB_EXPLORER_OWNER_EMAIL?.trim().toLowerCase();
  if (!isSupabaseConfigured() || !ownerEmail) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();

  if (error || !data.user || !email || email !== ownerEmail) return null;
  return data.user;
}

export async function requireOwner() {
  const user = await getAuthorizedUser();
  if (!user) redirect("/login");
  return user;
}
