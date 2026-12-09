# GitHub Explorer

A public GitHub repository discovery and technical research workspace. No account or login is required to search public GitHub projects or inspect their technical structure. Repositories saved from the interface are stored locally in the current browser.

> **Status:** Public research workspace. GitHub search, repository details, and bounded static analysis are available without sign-in. The browser archive uses local storage and stays on the current device. The legacy Supabase saved-repository API remains owner-authenticated and is not used by the public interface.

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4
- GitHub REST + GraphQL through Octokit
- Supabase Auth + PostgreSQL with RLS
- Zod request validation
- Vercel Preview-first deployment

## Progressive Web App

The app is installable as a PWA on supported browsers. It provides an app manifest, Android-sized icons, and a service worker. Offline mode intentionally serves only a static offline page and versioned static assets; authenticated pages, API responses, and user data are never cached.

## Local setup

Requires Bun 1.4.5 (recommended) or Node.js 22+ with npm 10+.

```bash
bun install
cp .env.example .env.local
bun run dev
```

The project keeps its existing npm-compatible scripts. For local fallback, `npm install` and `npm run dev` remain available. Bun is pinned through the `packageManager` field; Vercel Preview builds use the Bun runtime through `vercel.json`.

For authenticated GitHub API quota, optionally configure `GITHUB_TOKEN` in the server environment. Supabase variables are not required for public search or analysis. The legacy private archive API still requires its existing Supabase configuration.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dedicated Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `GITHUB_EXPLORER_OWNER_EMAIL` | Only account allowed into this personal workspace |
| `GITHUB_TOKEN` | Optional server-only GitHub token for higher API limits and GraphQL |

No Supabase account is needed to use the public research features. Keep any existing Supabase project and RLS schema private; never use or expose a Supabase service-role/secret key.

## Features in the foundation

- GitHub repository search using standard GitHub qualifiers such as `topic:nextjs stars:>100` and `language:typescript pushed:>2026-10-01`.
- Repository details from REST and selected GraphQL statistics.
- Static manifest/config analysis for framework, runtime, package manager, database, testing, lint, typecheck, CI, Docker, Vercel, license and security-policy signals.
- Device-local saved-repository archive that works without an account.

The analyzer reads an allowlist of configuration files with file-size limits. It does not fetch `.env` files or execute repository code. Findings are evidence signals, not a complete code-quality or security audit. Vercel compatibility is an indicator, not a deployment guarantee.

## Commands

```bash
bun run dev
bun run typecheck
bun run lint
bun run check
bun run build
bun run start
```

The same scripts can still be invoked with npm for local compatibility.

## Security and deployment

The source repository and research interface are public. No login, registration, or account cookie is required for repository search and analysis. Saved repository names and metadata are stored in the browser's local storage. GitHub credentials stay server-side. Exposed Supabase tables use RLS ownership policies. Never commit `.env.local` or secrets. Validate changes in Vercel Preview before releasing to Production. Supabase remains optional for the public research flow.

See `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, and `docs/IMPLEMENTATION_PLAN.md` for implementation details.
