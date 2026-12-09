# GitHub Explorer implementation plan

## Phase 0 — foundation (in progress)

- [x] Define product boundary and modular architecture.
- [x] Select Next.js, TypeScript, REST + GraphQL, Supabase and delayed AI integration.
- [x] Remove mandatory login from public research paths; retain legacy protected Supabase archive API.
- [x] Add REST repository search endpoint with Zod validation.
- [x] Add GraphQL repository summary query.
- [x] Add initial Supabase RLS schema reference.
- [x] Create the remote GitHub repository and push the initial source (source repository visibility is currently public).
- [x] Provision a dedicated Supabase project for the shared public repository catalogue.
- [x] Run lint/typecheck/build in GitHub Actions and Vercel Preview.

## Phase 1 — discovery engine

- [x] Basic repository search endpoint, sorting and initial search UI.
- [x] Search filters: language, topics, stars, last push, archived/fork status.
- [x] Pagination and sorting.\n- [ ] URL-synced search state and query history.
- [x] GitHub rate-limit display.\n- [ ] Retry-after behavior and query-level caching.
- [x] Save/remove repositories in browser-local storage without an account.\n- [x] Keep legacy Supabase storage API and owner-scoped RLS isolated from the public UI.\n- [x] Persist search result batches in a shared GitHub repository catalogue.\n- [x] Add live catalogue, technical-profile and Turkish README counts.

Acceptance: search results match GitHub's API response; every query is validated; API quota and errors are visible; search page works on mobile and desktop.

## Phase 2 — repository intelligence

- [x] Bounded static analysis of manifests, framework/runtime signals, test/lint/typecheck and CI paths, Docker/Vercel signals, license and security-policy paths.

- [x] Repository profile, original README storage and language breakdown.\n- [ ] Full file tree viewer.
- [x] Technology detection from manifests and config files.
- [ ] CI, tests, linting, type safety and release checks.
- [ ] Activity: commits, releases, contributors, issues and pull requests.
- [ ] License metadata and plain-language license summary.
- [x] Initial deployment and infrastructure signals from Vercel/Docker and config files.

Acceptance: report claims link to the exact repository files or GitHub API fields used to derive them.

## Phase 3 — personal research archive

- [x] Save/remove repositories.
- [ ] Labels, notes, statuses and review reminders.\n- [x] Shared metadata catalogue with deduplication by GitHub repository ID.
- [ ] Persist search history and selected report snapshots.
- [ ] Compare up to 4 repositories.

Acceptance: RLS tests prove one account cannot read or mutate another account's rows.

## Phase 4 — AI researcher (later)

- [x] User-initiated Gemini README-to-Turkish translation using a visitor-supplied key.\n- [ ] Provider-neutral AI adapter and source-grounded research reports.
- [ ] User-initiated report generation only.
- [ ] Source excerpts and repository paths attached to each finding.
- [ ] Clear distinction between verified metadata, code-derived inference and model interpretation.
- [ ] Token/cost controls and report caching.

Acceptance: AI reports never present unsupported claims as verified facts; provider key remains server-side.

## Phase 5 — hardening and deployment

- [ ] Automated lint, typecheck, build and basic route tests.
- [ ] Supabase security advisors and manual RLS verification.
- [ ] GitHub API rate-limit and abuse testing.
- [x] Vercel Preview verification.
- [ ] Separate explicit production release decision.
