import { NextRequest, NextResponse } from "next/server";
import { createGitHubClient, getGitHubAuthMode } from "@/lib/github/octokit";
import { getRepositoryGraphQLSummary } from "@/lib/github/graphql";
import { toGitHubErrorMessage } from "@/lib/github/errors";
import { createPublicSupabaseClient, getCatalogWriteSecret } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ owner: string; repo: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  void _request;
  const { owner, repo } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(owner) || !/^[a-zA-Z0-9._-]{1,100}$/.test(repo)) {
    return NextResponse.json({ error: "Geçersiz depo adresi." }, { status: 400 });
  }

  const octokit = createGitHubClient();
  try {
    const requests = [
      octokit.rest.repos.get({ owner, repo }),
      octokit.rest.repos.listLanguages({ owner, repo }),
      octokit.rest.repos.getReadme({ owner, repo }),
      getGitHubAuthMode() === "authenticated"
        ? getRepositoryGraphQLSummary(owner, repo)
        : Promise.resolve({ repository: null })
    ] as const;
    const [restResult, languageResult, readmeResult, graphQLResult] = await Promise.allSettled(requests);

    if (restResult.status === "rejected") throw restResult.reason;
    const repository = restResult.value.data;
    const languages = languageResult.status === "fulfilled" ? languageResult.value.data : {};
    const readmeData = readmeResult.status === "fulfilled" ? readmeResult.value.data : null;
    const readme = readmeData && "content" in readmeData && typeof readmeData.content === "string"
      ? Buffer.from(readmeData.content, "base64").toString("utf8").slice(0, 40_000)
      : null;

    let readmeTurkish: string | null = null;
    let catalogSaved = false;
    try {
      const supabase = createPublicSupabaseClient();
      const writeKey = getCatalogWriteSecret();
      const { data: existingRepo, error: lookupError } = await supabase
        .from("repo_catalog")
        .select("github_id")
        .eq("full_name", repository.full_name)
        .maybeSingle();
      if (lookupError) throw lookupError;

      if (!existingRepo) {
        const { error: upsertError } = await supabase.rpc("catalog_upsert_repositories", {
          p_write_key: writeKey,
          p_repositories: [{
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
          }]
        });
        if (upsertError) throw upsertError;
      }

      await supabase.rpc("catalog_update_repo_details", {
        p_write_key: writeKey,
        p_full_name: repository.full_name,
        p_languages: languages,
        p_readme_original: readme,
        p_default_branch: repository.default_branch
      });

      const { data: catalogRow } = await supabase
        .from("repo_catalog")
        .select("readme_turkish")
        .eq("full_name", repository.full_name)
        .maybeSingle();
      readmeTurkish = catalogRow?.readme_turkish ?? null;
      catalogSaved = true;
    } catch {
      // Public GitHub inspection remains usable if the shared catalog is temporarily unavailable.
    }

    return NextResponse.json(
      {
        repository,
        languages,
        readme,
        readmeTurkish,
        catalogSaved,
        graphQL: graphQLResult.status === "fulfilled" ? graphQLResult.value.repository : null,
        partialFailures: {
          languages: languageResult.status === "rejected",
          readme: readmeResult.status === "rejected",
          graphQL: getGitHubAuthMode() === "public" || graphQLResult.status === "rejected"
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
      { status: status === 404 ? 404 : status === 403 || status === 429 ? 429 : 502 }
    );
  }
}
