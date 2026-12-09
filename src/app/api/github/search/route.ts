import { NextRequest, NextResponse } from "next/server";
import { createGitHubClient } from "@/lib/github/octokit";
import { toGitHubErrorMessage } from "@/lib/github/errors";
import { repositorySearchSchema } from "@/lib/github/schemas";
import { createPublicSupabaseClient, getCatalogWriteSecret } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = repositorySearchSchema.safeParse({
    q: params.get("q"),
    sort: params.get("sort") ?? undefined,
    order: params.get("order") ?? undefined,
    page: params.get("page") ?? undefined,
    perPage: params.get("perPage") ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz arama parametresi." },
      { status: 400 }
    );
  }

  const { q, sort, order, page, perPage } = parsed.data;
  const octokit = createGitHubClient();

  try {
    const result = await octokit.rest.search.repos({
      q,
      ...(sort !== "best-match" ? { sort } : {}),
      order,
      page,
      per_page: perPage
    });

    const repositories = result.data.items;
    let catalogSavedCount = 0;
    let catalogTotalCount: number | null = null;
    let catalogWarning: string | null = null;

    if (repositories.length > 0) {
      try {
        const supabase = createPublicSupabaseClient();
        const writeKey = getCatalogWriteSecret();
        const catalogRows = repositories.map((repository) => ({
          github_id: String(repository.id),
          full_name: repository.full_name,
          html_url: repository.html_url,
          description: repository.description,
          homepage: repository.homepage,
          primary_language: repository.language,
          stars: repository.stargazers_count,
          forks: repository.forks_count,
          watchers: repository.watchers_count,
          open_issues: repository.open_issues_count,
          topics: repository.topics ?? [],
          license_spdx: repository.license?.spdx_id ?? null,
          default_branch: repository.default_branch,
          repo_created_at: repository.created_at,
          repo_updated_at: repository.updated_at,
          pushed_at: repository.pushed_at,
          archived: repository.archived,
          is_fork: repository.fork,
          visibility: repository.visibility,
          repo_size: repository.size
        }));

        let latestCount: number | null = null;
        for (let offset = 0; offset < catalogRows.length; offset += 20) {
          const batch = catalogRows.slice(offset, offset + 20);
          const { data: saved, error: saveError } = await supabase.rpc("catalog_upsert_repositories", {
            p_write_key: writeKey,
            p_repositories: batch
          });
          if (saveError) throw saveError;
          const response = saved as { saved_count?: number; total_count?: number } | null;
          catalogSavedCount += response?.saved_count ?? batch.length;
          latestCount = response?.total_count ?? latestCount;
        }
        catalogTotalCount = latestCount;
      } catch {
        catalogWarning = "Arama sonuçları getirildi ancak ortak kataloğa kaydedilemedi. Biraz sonra yeniden deneyebilirsin.";
      }
    }

    return NextResponse.json(
      {
        totalCount: result.data.total_count,
        incompleteResults: result.data.incomplete_results,
        repositories,
        pagination: { page, perPage },
        catalog: {
          savedCount: catalogSavedCount,
          totalCount: catalogTotalCount,
          warning: catalogWarning
        },
        rateLimit: {
          limit: Number(result.headers["x-ratelimit-limit"] ?? 0),
          remaining: Number(result.headers["x-ratelimit-remaining"] ?? 0),
          resetAt: Number(result.headers["x-ratelimit-reset"] ?? 0)
        }
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error
      ? Number(error.status)
      : undefined;
    return NextResponse.json(
      { error: toGitHubErrorMessage(status) },
      { status: status === 404 ? 404 : status === 422 ? 422 : status === 403 || status === 429 ? 429 : 502 }
    );
  }
}
