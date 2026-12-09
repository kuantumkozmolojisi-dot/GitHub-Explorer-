# GitHub Explorer architecture

## Product boundary

GitHub Explorer is a public GitHub repository research workspace. Search and repository analysis do not require an account. It searches public GitHub repositories, inspects repository metadata and selected source/configuration files, and keeps a private research archive. It does not execute arbitrary repository code.

## Chosen stack

- Next.js App Router 16.x and React 19.x
- TypeScript
- Tailwind CSS 4.x (with a small local design system)
- GitHub REST API for repository search and primary resources
- GitHub GraphQL API for selected aggregated repository statistics
- Octokit as the GitHub transport/client layer
- Browser local storage for saved repositories; legacy Supabase Auth + PostgreSQL remains owner-only and optional
- Zod at API boundaries
- Vercel for preview-first deployment

## Runtime boundaries

```text
Browser
  └─ Next.js UI (server components + interactive client components)
       └─ Route Handlers (authenticated, validated)
            ├─ GitHub REST via Octokit
            ├─ GitHub GraphQL via Octokit
            └─ Supabase SSR client (cookie session + RLS)
                 └─ Postgres: saved repositories, reports, history, per-user cache
```

- GitHub tokens stay in server-only environment variables.
- Supabase publishable key is public by design; the Supabase secret/service-role key is never used in the browser or required by this app.
- All user-owned database tables use `user_id` and RLS ownership policies.
- Public research routes do not rely on an authenticated user. Legacy saved-data routes remain owner-guarded and RLS-protected.
- Route Handlers return `private, no-store` responses for user-specific data.

## REST + GraphQL responsibilities

REST is the discovery path: search repositories, read repository metadata, languages, README and other file content. GraphQL is used where a single query can efficiently aggregate counts and nested fields (watchers, issues, pull requests, language breakdown and latest commit). GraphQL is not called for every search result. It is called when the user opens an individual repository report.

## Implemented modules

- `lib/github`: Octokit transport, query validation, REST/GraphQL queries, static analyzer and safe error mapping.
- `lib/auth`: owner-only guard retained for legacy private routes.\n- `lib/research/local-archive`: device-local saved repository storage.
- `lib/supabase`: browser/server clients and environment configuration.
- `components/discover`: search experience and repository result presentation.
- `app/api/github`: authenticated API boundaries.

## Planned caching

Initial search responses use `no-store` while the integration is being verified. The schema includes a per-user `github_api_cache` table. A later implementation will add a repository/query cache with a short TTL and explicit cache-key versioning. No shared global cache will expose one user's private notes or reports to another account.

## Security rules

1. Never accept arbitrary GraphQL documents from the browser. GraphQL operations are authored and version-controlled on the server.
2. Validate owner/repository path parameters and search query limits.
3. Do not clone, install, build, or execute untrusted repository source code inside the web app.
4. Do not expose `GITHUB_TOKEN`, Supabase secret keys, or service-role keys via `NEXT_PUBLIC_*` variables.
5. All exposed Supabase tables must have RLS enabled and ownership policies.
6. Keep the production deployment closed until authentication and owner allowlisting have been tested.

## Deployment strategy

- Main branch remains protected by review and CI checks.
- Feature work is developed in branches and deployed to Vercel Preview.
- Production deployment is a separate, explicit decision.


## Static repository analysis

The `/api/github/repositories/:owner/:repo/analysis` route reads the default-branch tree and fetches only an allowlist of known manifest/configuration files, with per-file size caps. It never requests `.env` files or executes untrusted repository content. Findings are evidence-backed signals, not a security certification or code-quality score.
