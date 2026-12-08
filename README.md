# GitHub Explorer

A personal GitHub repository discovery and technical research workspace. Search public GitHub projects, inspect their technical structure, and keep an evidence-backed research archive.

> **Status:** Foundation v0.2. This source includes the Next.js application shell, owner-gated Supabase Auth, GitHub REST search, GraphQL enrichment, a bounded static repository analyzer, and save/remove API routes. Dedicated Supabase provisioning and full CI/build verification remain pending.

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

Requires Node.js 22+ and npm 10+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure these environment variables in `.env.local`:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dedicated Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `GITHUB_EXPLORER_OWNER_EMAIL` | Only account allowed into this personal workspace |
| `GITHUB_TOKEN` | Optional server-only GitHub token for higher API limits and GraphQL |

Create the owner account manually in Supabase Auth, disable public sign-ups, configure local/Preview callback URLs, and review/apply `supabase/schema.sql` only to a dedicated GitHub Explorer project. Never use or expose a Supabase service-role/secret key.

## Features in the foundation

- GitHub repository search using standard GitHub qualifiers such as `topic:nextjs stars:>100` and `language:typescript pushed:>2026-10-01`.
- Repository details from REST and selected GraphQL statistics.
- Static manifest/config analysis for framework, runtime, package manager, database, testing, lint, typecheck, CI, Docker, Vercel, license and security-policy signals.
- Personal saved-repository archive with owner-scoped database access.

The analyzer reads an allowlist of configuration files with file-size limits. It does not fetch `.env` files or execute repository code. Findings are evidence signals, not a complete code-quality or security audit. Vercel compatibility is an indicator, not a deployment guarantee.

## Commands

```bash
npm run dev
npm run typecheck
npm run lint
npm run check
npm run build
npm run start
```

## Security and deployment

The source repository is currently public; the running application is owner-email allowlisted and has no public sign-up UI. GitHub credentials stay server-side. Exposed Supabase tables use RLS ownership policies. Never commit `.env.local` or secrets. Connect Vercel only after the first source commit, validate Preview first, and make Production deployment a separate explicit decision.

See `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, and `docs/IMPLEMENTATION_PLAN.md` for implementation details.
