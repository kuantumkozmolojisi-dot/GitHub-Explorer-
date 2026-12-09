# GitHub Explorer

A public GitHub repository discovery and technical research workspace. No account, sign-in, or registration is required to search public repositories and inspect their technical structure.

> **Current mode:** Public research. Search, repository details, and bounded static analysis are available without login. Saved repositories are kept in the current browser's local storage. They are not uploaded to Supabase or synchronized to other devices.

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4
- GitHub REST + selected GraphQL enrichment through Octokit
- Zod request validation
- Bun package manager and Vercel Bun Functions runtime
- Vercel Preview-first deployment

Supabase Auth and PostgreSQL RLS code is retained only for the legacy protected saved-data API. The public interface does not call that API and does not require Supabase configuration.

## Progressive Web App

The app is installable as a PWA on supported browsers. It provides an app manifest, Android-sized icons, and a service worker. Offline mode intentionally serves only a static offline page and versioned static assets; API responses and repository data are not cached by the service worker.

## Local setup

Requires Bun 1.4.x (recommended) or Node.js 22+ with npm 10+.

```bash
bun install
cp .env.example .env.local
bun run dev
```

For higher GitHub API limits, optionally configure `GITHUB_TOKEN` as a server-only environment variable. Do not add it to a `NEXT_PUBLIC_*` variable. Public repository discovery still works without a token, subject to GitHub's unauthenticated API limits.

The optional `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `GITHUB_EXPLORER_OWNER_EMAIL` settings are only needed for the legacy private archive API; they are not needed for the public research experience. Never use or expose a Supabase service-role/secret key.

## Features

- GitHub repository search using GitHub qualifiers such as `topic:nextjs stars:>100`, `language:typescript`, and `pushed:>2026-10-01`.
- Curated one-tap searches for Next.js, AI agents, AI projects, TypeScript, Rust, databases, and recently updated repositories.
- Repository details from GitHub REST and optional GraphQL statistics.
- Static manifest/config analysis for framework, runtime, package manager, database, testing, lint, typecheck, CI, Docker, Vercel, license, and security-policy signals.
- Save/remove repository metadata in a device-local browser archive with no login.
- Public GitHub response caching at the edge to reduce repeat API calls.

The analyzer reads an allowlist of known configuration files with file-size and file-count limits. It does not fetch real `.env` files or execute repository code. Example environment files are reduced to key names before analysis. Findings are evidence signals, not a complete code-quality or security audit. Vercel compatibility is an indicator, not a deployment guarantee.

## Commands

```bash
bun run dev
bun run typecheck
bun run lint
bun run check
bun run build
bun run start
```

The existing scripts can also be invoked with npm when using the Node.js fallback.

## Security and privacy

- Public research APIs return public GitHub metadata only and validate user-supplied query/path values.
- GitHub credentials remain server-side.
- Saved repositories in the public UI are stored in browser local storage. They remain on that browser profile and can be cleared by browser site-data controls.
- The legacy Supabase saved-data API remains owner-authenticated. Database RLS policies are unchanged; anonymous access to personal notes and records is not enabled.
- Never commit `.env.local` or secrets.
- Do not execute, install, or build arbitrary repository source code in the hosted application.

See `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, and `docs/IMPLEMENTATION_PLAN.md` for more detail.
