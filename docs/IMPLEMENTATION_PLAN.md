# GitHub Explorer implementation plan

## Phase 0 — foundation

- [x] Define product boundary and modular architecture.
- [x] Select Next.js, TypeScript, GitHub REST + GraphQL, Supabase and deferred AI integration.
- [x] Remove mandatory login from public research paths; retain the legacy protected Supabase API.
- [x] Add validated GitHub search and repository API routes.
- [x] Create the remote GitHub repository and source CI workflow.
- [x] Provision a dedicated Supabase project for the shared public repository catalogue.
- [x] Configure the catalogue writer secret in Vercel and its SHA-256 digest in a private Supabase table.
- [x] Add repeatable Supabase migrations for the catalogue and write-security boundary.

## Phase 1 — discovery engine

- [x] Structured search filters for language, stars, topics, last push, forks and archived status.
- [x] Sorting and pagination (20 results per page; GitHub's first 1,000 results).
- [x] Display GitHub rate-limit data and catalogue write outcome.
- [x] Persist each result page to the shared repository catalogue with deduplication by GitHub repository ID.
- [x] Increment discovery count when a repository is found again, but not when opening its detail page.
- [x] Show live catalogue totals and catalogue filters.
- [ ] URL-synced search state and persistent search-query history.
- [ ] More detailed Retry-After handling and abuse/rate-limit monitoring.

## Phase 2 — repository intelligence

- [x] Repository profile: stars, forks, watchers, issues, topics, license, dates and default branch.
- [x] Store original README and language metadata in the shared catalogue.
- [x] Evidence-based static analysis of manifests and a bounded allowlist of configuration files.
- [x] Persist technical profiles and display the global technical-profile count.
- [x] Add device-independent Turkish README storage and a global translated-README count.
- [ ] Full file-tree viewer and richer source-file browsing.
- [ ] CI/test/release results and repository activity timelines.
- [ ] Plain-language license analysis and multi-repository comparisons.

## Phase 3 — personal archive

- [x] Save/remove repositories in browser-local storage without login.
- [x] Keep legacy Supabase user records and RLS policies isolated from the public catalogue.
- [x] Separate device-local archive from the shared repository catalogue.
- [ ] Personal labels, notes, statuses and review reminders.
- [ ] Optional account-based sync, only with explicit consent and owner-scoped RLS.

## Phase 4 — AI features

- [x] User-initiated Gemini README-to-Turkish translation using a visitor-supplied key.
- [ ] Provider-neutral AI research adapter.
- [ ] Source-grounded AI research reports with repository path citations.
- [ ] Token/cost controls, request quotas and cached AI reports.

## Phase 5 — verification and release

- [x] GitHub Actions for dependency install, dependency audit, TypeScript, lint and production build.
- [x] Vercel Preview build for the feature branch.
- [x] Supabase checks for catalogue RLS, direct-write privileges and protected RPC validation.
- [ ] End-to-end browser verification of search → catalogue → detail → technical profile → README translation.
- [ ] Release to Production after the latest branch checks are green.
