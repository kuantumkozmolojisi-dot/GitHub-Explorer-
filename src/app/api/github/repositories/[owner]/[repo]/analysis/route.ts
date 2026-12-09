import { NextRequest, NextResponse } from "next/server";
import { createGitHubClient } from "@/lib/github/octokit";
import { buildRepositoryAnalysis } from "@/lib/github/analysis";
import { toGitHubErrorMessage } from "@/lib/github/errors";
import { createPublicSupabaseClient, getCatalogWriteSecret } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

const ALLOWED_FILES = [
  "package.json", "pyproject.toml", "requirements.txt", "Pipfile", "go.mod", "Cargo.toml",
  "Dockerfile", "docker-compose.yml", "docker-compose.yaml", "vercel.json",
  "next.config.js", "next.config.mjs", "next.config.ts", "vite.config.js", "vite.config.ts",
  "astro.config.js", "astro.config.mjs", "astro.config.ts", "SECURITY.md",
  ".github/dependabot.yml", ".env.example", ".env.sample", ".env.template"
] as const;
const MAX_FILE_BYTES = 150_000;
const MAX_FILES_TO_FETCH = 14;

type RouteContext = { params: Promise<{ owner: string; repo: string }> };
type TreeEntry = { path?: string; type?: string; size?: number };
type InspectedFile = { path: string; content: string; size: number };

function decodeBase64(value: string) {
  return Buffer.from(value.replace(/\s/g, ""), "base64").toString("utf8");
}

export async function GET(_request: NextRequest, context: RouteContext) {
  void _request;
  const { owner, repo } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(owner) || !/^[a-zA-Z0-9._-]{1,100}$/.test(repo)) {
    return NextResponse.json({ error: "Geçersiz depo adresi." }, { status: 400 });
  }

  const octokit = createGitHubClient();
  try {
    const repositoryResponse = await octokit.rest.repos.get({ owner, repo });
    const defaultBranch = repositoryResponse.data.default_branch;
    const branchResponse = await octokit.rest.repos.getBranch({ owner, repo, branch: defaultBranch });
    const commitResponse = await octokit.rest.git.getCommit({ owner, repo, commit_sha: branchResponse.data.commit.sha });
    const treeResponse = await octokit.rest.git.getTree({
      owner, repo, tree_sha: commitResponse.data.tree.sha, recursive: "1"
    });
    const tree = treeResponse.data.tree as TreeEntry[];
    const filesInTree = new Map(tree.filter((entry) => entry.type === "blob" && entry.path).map((entry) => [entry.path as string, entry]));
    const requestedPaths = ALLOWED_FILES.filter((path) => filesInTree.has(path)).slice(0, MAX_FILES_TO_FETCH);
    const inspectedFiles: InspectedFile[] = [];
    const skippedLargeFiles: string[] = [];

    for (const path of requestedPaths) {
      const entry = filesInTree.get(path);
      if (entry?.size && entry.size > MAX_FILE_BYTES) { skippedLargeFiles.push(path); continue; }
      try {
        const contentResponse = await octokit.rest.repos.getContent({ owner, repo, path, ref: defaultBranch });
        const item = contentResponse.data;
        if (Array.isArray(item) || !("content" in item) || item.type !== "file" || typeof item.content !== "string") continue;
        const content = decodeBase64(item.content);
        if (path.startsWith(".env.")) {
          // Only key names from example files are retained; example values are never returned.
          const keys = content.split(/\r?\n/).map((line) => line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1]).filter(Boolean);
          inspectedFiles.push({ path, content: keys.map((key) => `${key}=<redacted>`).join("\n"), size: item.size });
        } else {
          inspectedFiles.push({ path, content, size: item.size });
        }
      } catch {
        // Missing, binary, or inaccessible configuration files are non-fatal; the report remains explicit about its scope.
      }
    }

    const analysis = buildRepositoryAnalysis({
      defaultBranch,
      treeTruncated: treeResponse.data.truncated,
      tree,
      files: inspectedFiles,
      licenseSpdx: repositoryResponse.data.license?.spdx_id ?? null
    });
    analysis.skippedLargeFiles = [...new Set([...analysis.skippedLargeFiles, ...skippedLargeFiles])];
    if (analysis.skippedLargeFiles.length) analysis.completeness = "partial";

    let catalogSaved = false;
    try {
      const supabase = createPublicSupabaseClient();
      const writeKey = getCatalogWriteSecret();
      const { error: saveError } = await supabase.rpc("catalog_update_repo_analysis", {
        p_write_key: writeKey,
        p_full_name: `${owner}/${repo}`,
        p_technical_profile: analysis
      });
      if (saveError) throw saveError;
      catalogSaved = true;
    } catch {
      // Technical analysis remains available even when catalog persistence is temporarily unavailable.
    }

    return NextResponse.json(
      { ...analysis, catalogSaved },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : undefined;
    return NextResponse.json(
      { error: toGitHubErrorMessage(status) },
      { status: status === 404 ? 404 : status === 403 || status === 429 ? 429 : 502 }
    );
  }
}
