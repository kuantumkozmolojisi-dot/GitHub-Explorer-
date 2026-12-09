# GitHub Explorer architecture

## Product boundary

GitHub Explorer is a public GitHub repository research workspace. Search, repository details, and technical repository analysis do not require an account. It inspects public repository metadata and a bounded allowlist of source/configuration files. It never executes arbitrary repository code.

## Active stack

- Next.js App Router 16.x and React 19.x
- TypeScript and Tailwind CSS 4.x
- GitHub REST API and selected GraphQL queries through Octokit
- Zod at API boundaries
- Bun package manager and the Vercel Bun Functions runtime
- Browser local storage for the device-local saved-repository archive
- Vercel for preview and production deployment

Supabase Auth and PostgreSQL are retained for a legacy protected saved-data API, but the public interface does not use that API and does not require Supabase to search or analyze repositories.

## Runtime boundaries

```text
Browser (no login)
  └─ Next.js public UI
       ├─ Public, validated route handlers
       │    ├─ GitHub REST via Octokit
       │    └─ Selected GitHub GraphQL enrichment
       └─ Browser local storage
            └─ Saved repository metadata for this browser profile

Legacy private API (not used by public UI)
  └─ Supabase SSR + authenticated owner guard + PostgreSQL RLS
       └─ Private saved records, notes, reports, and history
```

- GitHub tokens stay in server-only environment variables.
- The public routes expose public GitHub repository data, not user or Supabase records.
- All user-owned Supabase tables retain `user_id` and RLS ownership policies.
- The browser archive stores only repository metadata chosen by the user. It is not cloud-synced.
- Public API responses use short shared edge-cache lifetimes; the service worker does not cache API responses.

## REST + GraphQL responsibilities

REST is the discovery path: search repositories, read repository metadata, languages, README, branch/tree metadata, and allowlisted configuration files. GraphQL is used only for selected aggregated statistics when a server-side GitHub token is configured. It is not called for every search result.

## Implemented modules

- `lib/github`: Octokit transport, query validation, REST/GraphQL queries, static analyzer, and safe error mapping.
- `lib/research/local-archive`: browser-local saved repository storage.
- `lib/auth` and `lib/supabase`: retained for the legacy protected API, not required by public research.
- `components/discover`: search, repository details, save control, and evidence-based report.
- `app/api/github`: public, validated, read-only GitHub research routes.

## Security boundaries

1. Never accept arbitrary GraphQL documents from the browser.
2. Validate owner/repository path parameters and search query size.
3. Do not clone, install, build, or execute untrusted repository source code in the web app.
4. Do not expose `GITHUB_TOKEN`, Supabase secret keys, or service-role keys via `NEXT_PUBLIC_*` variables.
5. Supabase personal-data tables keep RLS enabled and owner policies; do not grant anonymous access.
6. Treat the static analyzer as evidence collection, not a comprehensive security certification.

## Deployment strategy

Feature work is developed in branches and verified on Vercel Preview. Production is updated only after the public routes, local archive, runtime, and build have been checked.

## Static repository analysis

The `/api/github/repositories/:owner/:repo/analysis` route reads the default-branch tree and fetches only an allowlist of known manifest/configuration files. It limits file count and size, skips files above the limit, never fetches real secret files, and never executes untrusted code. Example environment files are reduced to variable names before any derived signal is generated. Findings remain evidence-backed and may be partial.
