# GitHub Explorer architecture

## Product boundary

GitHub Explorer is a no-login public GitHub research workspace. Search results are accumulated in a shared repository catalogue. Visitors can inspect public repository metadata and bounded technical signals inside the app without visiting GitHub. The app does not execute arbitrary repository code.

## Active stack

- Next.js App Router 16.x, React 19.x, TypeScript and Tailwind CSS 4.x
- Bun 1.4.x package manager and Vercel Bun Functions runtime
- GitHub REST API and selected GraphQL queries through Octokit
- Supabase PostgreSQL for a public metadata catalogue and the separate legacy owner-private data model
- Zod request validation
- Browser local storage for the device-local personal archive
- Gemini Developer API through a user-provided key for optional README translation

## Runtime boundaries

```text
Browser (no sign-in)
  └─ Next.js UI
       ├─ GitHub search/detail/analysis routes
       │    ├─ GitHub REST via Octokit
       │    ├─ selected GitHub GraphQL enrichment
       │    └─ Supabase catalogue write RPC
       │         └─ server-only REPO_CATALOG_WRITE_SECRET
       ├─ Supabase catalogue read API
       │    └─ public repository metadata, technical profiles, README translations
       └─ Browser local storage
            └─ device-local personal archive + optional Gemini API key

Legacy private API (not used by public UI)
  └─ Supabase SSR + owner guard + RLS
       └─ private records, notes, reports and history
```

## Shared repository catalogue

`public.repo_catalog` is keyed by GitHub repository ID. Search responses are saved in batches of at most 20 rows. Repeated search hits upsert the current public metadata and increment `search_count`; opening a detail page does not increment the search count. The row stores stars, forks, watchers, issue count, topics, license, dates, languages, original README, Turkish README, and the evidence-based technical profile.

The catalogue is globally readable because it contains only public repository data. RLS is enabled and anonymous direct insert/update privileges are revoked. All catalogue mutations call `SECURITY DEFINER` RPC wrappers that validate a server-only writer secret stored as a sensitive Vercel environment variable and compared against a SHA-256 digest in the non-exposed `private.catalog_api_key_hash` table. Never pass that secret to client-side code.

## Request responsibilities

- `/api/github/search`: validates GitHub query syntax, fetches a search page, stores the result batch in the shared catalogue, and returns the GitHub rate-limit and catalogue totals.
- `/api/github/repositories/:owner/:repo`: fetches live repository details, languages and README; stores the metadata; returns an existing Turkish README when available.
- `/api/github/repositories/:owner/:repo/analysis`: inspects a bounded allowlist of config files and stores the static technical profile.
- `/api/github/repositories/:owner/:repo/translate`: sends a user-initiated README translation request to Gemini using the API key provided by the visitor, then persists the translated Markdown. The key is not stored in Supabase or in the shared catalogue.
- `/api/catalog`: provides paginated, searchable, language-filtered catalogue reads and global counts.

## Security boundaries

1. Never accept arbitrary GraphQL documents from the browser.
2. Validate owner/repository path parameters, search values, and page limits.
3. Do not clone, install, build, or execute untrusted repository source code in the web app.
4. Do not expose `GITHUB_TOKEN`, `REPO_CATALOG_WRITE_SECRET`, or Supabase secret/service-role keys through `NEXT_PUBLIC_*`.
5. The catalogue is public metadata only. Personal user tables retain RLS owner policies; no public access is granted to them.
6. Render README content as text/Markdown through a safe renderer; never use `dangerouslySetInnerHTML`.
7. Technical findings are evidence signals, not a full security audit.

## Deployment strategy

Feature work is developed in a branch and verified on Vercel Preview. Production is updated only after GitHub Actions and the preview build have passed, and the main branch contains the intended release.

## Static repository analysis

The analysis route reads the default branch tree and fetches only an allowlist of known manifest/configuration files. It limits file count and file size, never fetches real secret files, and never executes untrusted code. Example environment files are reduced to variable names before deriving signals. Reports clearly state when a file tree or file set is incomplete.
