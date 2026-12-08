import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedUser } from "@/lib/auth/guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const saveSchema = z.object({
  repo_full_name: z.string().trim().regex(/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/),
  repo_url: z.string().url().refine((value) => new URL(value).hostname === "github.com"),
  description: z.string().max(1000).nullable().optional(),
  primary_language: z.string().max(80).nullable().optional(),
  license_spdx: z.string().max(80).nullable().optional(),
  stars: z.number().int().min(0).max(2_000_000).default(0),
  forks: z.number().int().min(0).max(2_000_000).default(0)
});

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("saved_repositories").select("id,repo_full_name,repo_url,description,primary_language,license_spdx,stars,forks,labels,personal_notes,created_at,updated_at").order("created_at", { ascending: false }).limit(250);
  if (error) return NextResponse.json({ error: "Kaydedilen depolar alınamadı. Veritabanı şemasını kontrol et." }, { status: 503 });
  return NextResponse.json({ repositories: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getAuthorizedUser();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Geçersiz JSON gövdesi." }, { status: 400 }); }
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Depo bilgileri geçersiz.", issues: parsed.error.issues.map((issue) => issue.message) }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("saved_repositories").upsert({ ...parsed.data, user_id: user.id }, { onConflict: "user_id,repo_full_name" }).select("id,repo_full_name,repo_url,description,primary_language,license_spdx,stars,forks,labels,personal_notes,created_at,updated_at").single();
  if (error) return NextResponse.json({ error: "Depo kaydedilemedi. Supabase şema ve RLS kurulumunu kontrol et." }, { status: 503 });
  return NextResponse.json({ repository: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthorizedUser();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  const repoFullName = request.nextUrl.searchParams.get("repo")?.trim() ?? "";
  if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(repoFullName)) return NextResponse.json({ error: "Geçersiz depo adı." }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("saved_repositories").delete().eq("user_id", user.id).eq("repo_full_name", repoFullName);
  if (error) return NextResponse.json({ error: "Depo arşivden kaldırılamadı." }, { status: 503 });
  return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
}
