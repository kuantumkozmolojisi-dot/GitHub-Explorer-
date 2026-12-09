-- The private user tables below remain owner-only with RLS.
-- The public shared repository catalogue and its write-protected RPCs are managed
-- by the ordered migrations in supabase/migrations/. Do not grant anonymous access
-- to saved_repositories, research_reports, search_history, or github_api_cache.

-- GitHub Explorer data model (reference schema).
-- Apply only to the dedicated GitHub Explorer Supabase project after reviewing it.
-- No service_role key is used by the application.

create table if not exists public.saved_repositories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  repo_full_name text not null check (length(repo_full_name) between 3 and 200),
  repo_url text not null,
  description text,
  primary_language text,
  license_spdx text,
  stars integer not null default 0 check (stars >= 0),
  forks integer not null default 0 check (forks >= 0),
  labels text[] not null default '{}',
  personal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, repo_full_name)
);

create table if not exists public.research_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  repo_full_name text not null check (length(repo_full_name) between 3 and 200),
  title text not null,
  report_markdown text not null,
  source_references jsonb not null default '[]'::jsonb,
  analysis_version text not null default 'rules-v1',
  created_at timestamptz not null default now()
);

create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null check (length(query) between 2 and 256),
  result_count integer not null default 0 check (result_count >= 0),
  created_at timestamptz not null default now()
);

-- Per-user cache: RLS ensures one account cannot read another account's cached data.
create table if not exists public.github_api_cache (
  user_id uuid not null references auth.users(id) on delete cascade,
  cache_key text not null check (length(cache_key) between 1 and 512),
  payload jsonb not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, cache_key)
);

create index if not exists saved_repositories_user_created_idx
  on public.saved_repositories (user_id, created_at desc);
create index if not exists research_reports_user_created_idx
  on public.research_reports (user_id, created_at desc);
create index if not exists search_history_user_created_idx
  on public.search_history (user_id, created_at desc);
create index if not exists github_api_cache_expiry_idx
  on public.github_api_cache (expires_at);

alter table public.saved_repositories enable row level security;
alter table public.research_reports enable row level security;
alter table public.search_history enable row level security;
alter table public.github_api_cache enable row level security;

-- Explicit authenticated grants; no anonymous role access.
grant usage on schema public to authenticated;
revoke all on public.saved_repositories from anon;
grant select, insert, update, delete on public.saved_repositories to authenticated;
revoke all on public.research_reports from anon;
grant select, insert, update, delete on public.research_reports to authenticated;
revoke all on public.search_history from anon;
grant select, insert, update, delete on public.search_history to authenticated;
revoke all on public.github_api_cache from anon;
grant select, insert, update, delete on public.github_api_cache to authenticated;

drop policy if exists "owners manage saved repositories" on public.saved_repositories;
create policy "owners manage saved repositories"
  on public.saved_repositories for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "owners manage research reports" on public.research_reports;
create policy "owners manage research reports"
  on public.research_reports for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "owners manage search history" on public.search_history;
create policy "owners manage search history"
  on public.search_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "owners manage github api cache" on public.github_api_cache;
create policy "owners manage github api cache"
  on public.github_api_cache for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
