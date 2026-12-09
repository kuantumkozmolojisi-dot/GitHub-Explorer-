import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export function createPublicSupabaseClient() {
  const { url, publishableKey } = getSupabasePublicConfig();
  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    },
    global: {
      headers: { "X-Client-Info": "github-explorer-public-catalog" }
    }
  });
}

export function getCatalogWriteSecret() {
  const secret = process.env.REPO_CATALOG_WRITE_SECRET;
  if (!secret) throw new Error("REPO_CATALOG_WRITE_SECRET is not configured on the server.");
  return secret;
}
