# GitHub Explorer implementation plan

## Phase 0 — foundation (in progress)

- [x] Define product boundary and modular architecture.
- [x] Select Next.js, TypeScript, REST + GraphQL, Supabase and delayed AI integration.
- [x] Remove mandatory login from public research paths; retain legacy protected Supabase archive API.
- [x] Add REST repository search endpoint with Zod validation.
- [x] Add GraphQL repository summary query.
- [x] Add initial Supabase RLS schema reference.
- [x] Create the remote GitHub repository and push the initial source (source repository visibility is currently public).
- [ ] Provision a dedicated Supabase project and configure owner Auth account.
- [ ] Install dependencies and run lint/typecheck/build in a network-enabled workspace.

## Phase 1 — discovery engine

- [x] Basic repository search endpoint, sorting and initial search UI.
- [ ] Search filters: language, topics, stars, forks, last push, license, archived/fork status.
- [ ] Pagination, sorting, URL-synced search state and query history.
- [ ] Rate-limit display, retry-after behavior and per-user caching.
- [x] Save/remove repositories in browser-local storage without an account.\n- [x] Keep legacy Supabase storage API and owner-scoped RLS isolated from the public UI.

Acceptance: search results match GitHub's API response; every query is validated; API quota and errors are visible; search page works on mobile and desktop.

## Phase 2 — repository intelligence

- [x] Bounded static analysis of manifests, framework/runtime signals, test/lint/typecheck and CI paths, Docker/Vercel signals, license and security-policy paths.

- [ ] Repository profile, README parsing and file tree viewer.
- [ ] Technology detection from manifests and config files.
- [ ] CI, tests, linting, type safety and release checks.
- [ ] Activity: commits, releases, contributors, issues and pull requests.
- [ ] License metadata and plain-language license summary.
- [ ] Deployment analysis: Vercel/Docker/local, databases, environment variables and persistent services.

Acceptance: report claims link to the exact repository files or GitHub API fields used to derive them.

## Phase 3 — personal research archive

- [x] Save/remove repositories.
- [ ] Labels, notes, statuses and review reminders.
- [ ] Persist search history and selected report snapshots.
- [ ] Compare up to 4 repositories.

Acceptance: RLS tests prove one account cannot read or mutate another account's rows.

## Phase 4 — AI researcher (later)

- [ ] Provider-neutral server-side AI adapter.
- [ ] User-initiated report generation only.
- [ ] Source excerpts and repository paths attached to each finding.
- [ ] Clear distinction between verified metadata, code-derived inference and model interpretation.
- [ ] Token/cost controls and report caching.

Acceptance: AI reports never present unsupported claims as verified facts; provider key remains server-side.

## Phase 5 — hardening and deployment

- [ ] Automated lint, typecheck, build and basic route tests.
- [ ] Supabase security advisors and manual RLS verification.
- [ ] GitHub API rate-limit and abuse testing.
- [ ] Vercel Preview verification.
- [ ] Separate explicit production release decision.
