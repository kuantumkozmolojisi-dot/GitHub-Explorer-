import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedUser } from "@/lib/auth/guard";
import { createGitHubClient, getGitHubAuthMode } from "@/lib/github/octokit";
import { getRepositoryGraphQLSummary } from "@/lib/github/graphql";
import { toGitHubErrorMessage } from "@/lib/github/errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ owner: string; repo: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  void _request;
  const user = await getAuthorizedUser();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });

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
    const readmeData = readmeResult.status === "fulfilled" ? readmeResult.value.data : null;
    const readme = readmeData && "content" in readmeData && typeof readmeData.content === "string"
      ? Buffer.from(readmeData.content, "base64").toString("utf8").slice(0, 40_000)
      : null;

    return NextResponse.json(
      {
        repository,
        languages: languageResult.status === "fulfilled" ? languageResult.value.data : {},
        readme,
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
