# GitHub Explorer

GitHub Explorer is a no-login GitHub research workspace. Search public repositories, keep the results in a shared catalogue, inspect technical signals inside the app, and generate a Turkish version of a repository README.

## What it does

- **Structured GitHub search:** combines query text with language, minimum stars, last-push date, topic, fork and archived filters. Supports sorting and pagination up to GitHub's first 1,000 search results.
- **Shared repository catalogue:** each search page is saved automatically to Supabase. A repo is deduplicated by GitHub repository ID; repeated searches refresh its public metadata and increment its discovery count.
- **Live counts:** dashboard and catalogue show the number of discovered repos, saved technical profiles and translated READMEs. The catalogue refreshes on a short interval.
- **In-app repository profile:** shows stars, forks, watchers, issues, license, topics, default branch, dates, language breakdown and GraphQL summary when available.
- **Evidence-based technical profile:** checks a bounded allowlist of manifests/config files for runtime, framework, package manager, databases, testing, lint, typecheck, CI, Docker, Vercel and security signals.
- **README reader:** stores the original README in the catalogue and offers an optional Turkish translation. Translations are saved centrally so subsequent visitors can read the same translation.
- **Device archive:** the separate “Cihaz Arşivi” feature saves personal picks only in the current browser. It is distinct from the shared catalogue.

No GitHub account, email, password or sign-up is needed to use public discovery. The shared catalogue contains public GitHub repository metadata only; it does not store private GitHub content or personal notes.

## Technology

- Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4
- Bun 1.4.x package manager and Vercel Bun Functions runtime
- GitHub REST API and selected GraphQL data through Octokit
- Supabase PostgreSQL + RLS for the public repository catalogue and the separate legacy private data model
- Zod request validation
- Vercel for Preview and Production deployments

## Local setup

Requires Bun 1.4.x (recommended) or Node.js 22+ with npm 10+.

```bash
bun install
cp .env.example .env.local
bun run dev
```

### Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dedicated GitHub Explorer Supabase project URL. Required for the shared catalogue. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key. Required for public catalogue reads. |
| `REPO_CATALOG_WRITE_SECRET` | **Server-only sensitive value.** Used by server routes to call protected catalogue write functions. Never prefix with `NEXT_PUBLIC_` and never commit it. |
| `GITHUB_TOKEN` | Optional server-only GitHub token for higher REST limits and GraphQL enrichment. |
| `GITHUB_EXPLORER_OWNER_EMAIL` | Optional; retained only for the legacy owner-authenticated API. |

For a fresh Supabase project, apply the migrations in `supabase/migrations` in timestamp order. Generate a random 64-character hex value and configure that exact value as the Vercel Sensitive environment variable `REPO_CATALOG_WRITE_SECRET`. Then set the matching SHA-256 digest in Supabase with `update private.catalog_api_key_hash set secret_hash = extensions.digest('SAME_64_CHARACTER_VALUE','sha256'), updated_at = now() where key_name = 'repo_catalog_writer';`. Replace the placeholder with the same value configured in Vercel. Never put the raw value in source control, a browser variable, or a README.

The public catalogue reads only public repository metadata. Personal records from the legacy private tables remain behind the owner guard and RLS; no anonymous grants are added to those tables.

## Turkish README translation

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Open **Ayarlar** in GitHub Explorer and save the key in that browser.
3. On a repository detail page, choose **README · Türkçe** and select **Türkçeye çevir**.

The key is stored in that browser's local storage and is sent only to the app's server translation endpoint when translation is requested. Anyone with access to that browser profile may access the key; use key restrictions and quotas in Google AI Studio. The generated translation is stored in the shared catalogue, not the key. The translator preserves Markdown structure and code blocks and aims to translate explanatory prose accurately; review important legal or security instructions against the original README.

## Commands

```bash
bun run dev
bun run typecheck
bun run lint
bun run check
bun run build
bun run start
```

The same scripts can be invoked with npm for the Node.js fallback.

## Security and research limits

- Public GitHub APIs expose public repository metadata only; incoming search values and repository paths are validated.
- Catalogue table reads are public. Direct anonymous table inserts/updates are denied; catalogue writes go through server-secret-protected RPC functions.
- User-owned Supabase tables keep RLS and owner policies. The public interface does not read or modify those private records.
- GitHub tokens and the catalogue writer secret stay server-side.
- The static analyzer fetches an allowlist of known config files with file-size and file-count limits. It never executes repository code or retrieves actual secret files.
- Findings are evidence-backed signals, not a comprehensive security certification, code-quality grade, or deployment guarantee.
- GitHub API rate limits still apply. A server-side token improves quota, but does not remove rate limits.
- Browser-local saved repositories do not synchronize across devices; the shared catalogue is separate.

See `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, and `docs/IMPLEMENTATION_PLAN.md`.
