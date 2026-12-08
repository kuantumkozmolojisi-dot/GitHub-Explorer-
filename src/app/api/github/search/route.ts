import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedUser } from "@/lib/auth/guard";
import { createGitHubClient } from "@/lib/github/octokit";
import { toGitHubErrorMessage } from "@/lib/github/errors";
import { repositorySearchSchema } from "@/lib/github/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getAuthorizedUser();
  if (!user) {
    return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  }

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

    return NextResponse.json(
      {
        totalCount: result.data.total_count,
        incompleteResults: result.data.incomplete_results,
        repositories: result.data.items,
        pagination: { page, perPage },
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
