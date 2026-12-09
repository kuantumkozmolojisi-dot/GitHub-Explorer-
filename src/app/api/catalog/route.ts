import { NextRequest, NextResponse } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

const PAGE_SIZE_MAX = 50;
const SORTS = new Set(["last_seen_at", "stars", "search_count", "pushed_at", "repo_updated_at"]);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Math.min(1000, Number(params.get("page") ?? 1) || 1));
  const limit = Math.max(1, Math.min(PAGE_SIZE_MAX, Number(params.get("limit") ?? 20) || 20));
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const language = (params.get("language") ?? "").trim().slice(0, 80);
  const sortParam = params.get("sort") ?? "last_seen_at";
  const sort = SORTS.has(sortParam) ? sortParam : "last_seen_at";
  const direction = params.get("direction") === "asc";

  try {
    const supabase = createPublicSupabaseClient();
    let requestQuery = supabase
      .from("repo_catalog")
      .select(
        "github_id,full_name,owner,repo_name,html_url,description,homepage,primary_language,stars,forks,watchers,open_issues,topics,license_spdx,default_branch,repo_created_at,repo_updated_at,pushed_at,archived,is_fork,visibility,repo_size,readme_translated_at,technical_updated_at,search_count,first_seen_at,last_seen_at",
        { count: "exact" }
      );

    if (query) requestQuery = requestQuery.ilike("full_name", `%${query.replace(/[%_]/g, "")}%`);
    if (language) requestQuery = requestQuery.eq("primary_language", language);

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data, error, count } = await requestQuery
      .order(sort, { ascending: direction, nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    const [technicalResult, translationResult, latestResult] = await Promise.all([
      supabase.from("repo_catalog").select("github_id", { count: "exact", head: true }).not("technical_updated_at", "is", null),
      supabase.from("repo_catalog").select("github_id", { count: "exact", head: true }).not("readme_translated_at", "is", null),
      supabase.from("repo_catalog").select("last_seen_at").order("last_seen_at", { ascending: false }).limit(1).maybeSingle()
    ]);

    return NextResponse.json(
      {
        repositories: data ?? [],
        totalCount: count ?? 0,
        technicalCount: technicalResult.count ?? 0,
        translatedReadmeCount: translationResult.count ?? 0,
        page,
        perPage: limit,
        lastUpdatedAt: latestResult.data?.last_seen_at ?? null
      },
      { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Ortak repo kataloğuna şu anda ulaşılamıyor." },
      { status: 503 }
    );
  }
}
