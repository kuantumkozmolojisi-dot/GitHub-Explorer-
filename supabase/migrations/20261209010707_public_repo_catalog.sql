-- Shared catalog for public GitHub repositories discovered by the application.
-- Stores public repository metadata only. User-owned notes and archives stay in separate RLS tables.

create table if not exists public.repo_catalog (
  github_id bigint primary key check (github_id > 0),
  full_name text not null unique check (full_name ~ '^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$'),
  owner text not null,
  repo_name text not null,
  html_url text not null,
  description text,
  homepage text,
  primary_language text,
  stars bigint not null default 0 check (stars >= 0),
  forks bigint not null default 0 check (forks >= 0),
  watchers bigint not null default 0 check (watchers >= 0),
  open_issues bigint not null default 0 check (open_issues >= 0),
  topics text[] not null default '{}',
  license_spdx text,
  default_branch text,
  repo_created_at timestamptz,
  repo_updated_at timestamptz,
  pushed_at timestamptz,
  archived boolean not null default false,
  is_fork boolean not null default false,
  visibility text,
  repo_size bigint not null default 0 check (repo_size >= 0),
  languages jsonb not null default '{}'::jsonb,
  readme_original text,
  readme_turkish text,
  readme_translation_model text,
  readme_translated_at timestamptz,
  technical_profile jsonb,
  technical_updated_at timestamptz,
  search_count bigint not null default 1 check (search_count >= 1),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists repo_catalog_last_seen_idx on public.repo_catalog (last_seen_at desc);
create index if not exists repo_catalog_stars_idx on public.repo_catalog (stars desc);
create index if not exists repo_catalog_search_count_idx on public.repo_catalog (search_count desc);
create index if not exists repo_catalog_language_idx on public.repo_catalog (primary_language);
create index if not exists repo_catalog_pushed_idx on public.repo_catalog (pushed_at desc);

alter table public.repo_catalog enable row level security;
revoke all on public.repo_catalog from anon, authenticated;
grant select on public.repo_catalog to anon, authenticated;

drop policy if exists "public can read repository catalog" on public.repo_catalog;
create policy "public can read repository catalog"
  on public.repo_catalog for select to anon, authenticated using (true);

create or replace function public.catalog_upsert_repositories(p_repositories jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_item jsonb;
  v_github_id bigint;
  v_full_name text;
  v_owner text;
  v_repo_name text;
  v_html_url text;
  v_saved integer := 0;
  v_total bigint;
begin
  if jsonb_typeof(p_repositories) <> 'array'
     or jsonb_array_length(p_repositories) < 1
     or jsonb_array_length(p_repositories) > 20 then
    raise exception 'A search batch must contain between 1 and 20 repositories';
  end if;

  for v_item in select value from jsonb_array_elements(p_repositories) as items(value) loop
    if jsonb_typeof(v_item) <> 'object' then raise exception 'Invalid repository payload'; end if;
    if coalesce(v_item->>'github_id', '') !~ '^[0-9]{1,20}$' then raise exception 'Invalid GitHub repository id'; end if;

    v_github_id := (v_item->>'github_id')::bigint;
    v_full_name := coalesce(v_item->>'full_name', '');
    v_owner := split_part(v_full_name, '/', 1);
    v_repo_name := split_part(v_full_name, '/', 2);
    v_html_url := coalesce(v_item->>'html_url', '');

    if v_github_id <= 0
       or v_full_name !~ '^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$'
       or v_html_url <> 'https://github.com/' || v_full_name then
      raise exception 'Invalid public GitHub repository identity';
    end if;

    insert into public.repo_catalog (
      github_id, full_name, owner, repo_name, html_url, description, homepage,
      primary_language, stars, forks, watchers, open_issues, topics, license_spdx,
      default_branch, repo_created_at, repo_updated_at, pushed_at, archived, is_fork,
      visibility, repo_size, last_seen_at, updated_at
    ) values (
      v_github_id, v_full_name, v_owner, v_repo_name, v_html_url,
      left(coalesce(v_item->>'description', ''), 5000),
      left(coalesce(v_item->>'homepage', ''), 500),
      left(coalesce(v_item->>'primary_language', ''), 100),
      greatest(coalesce(nullif(v_item->>'stars', '')::bigint, 0), 0),
      greatest(coalesce(nullif(v_item->>'forks', '')::bigint, 0), 0),
      greatest(coalesce(nullif(v_item->>'watchers', '')::bigint, 0), 0),
      greatest(coalesce(nullif(v_item->>'open_issues', '')::bigint, 0), 0),
      array(
        select left(value, 100)
        from jsonb_array_elements_text(case when jsonb_typeof(v_item->'topics') = 'array' then v_item->'topics' else '[]'::jsonb end) as t(value)
        limit 20
      ),
      left(coalesce(v_item->>'license_spdx', ''), 100),
      left(coalesce(v_item->>'default_branch', ''), 250),
      nullif(v_item->>'repo_created_at', '')::timestamptz,
      nullif(v_item->>'repo_updated_at', '')::timestamptz,
      nullif(v_item->>'pushed_at', '')::timestamptz,
      coalesce((v_item->>'archived')::boolean, false),
      coalesce((v_item->>'is_fork')::boolean, false),
      left(coalesce(v_item->>'visibility', ''), 40),
      greatest(coalesce(nullif(v_item->>'repo_size', '')::bigint, 0), 0),
      now(), now()
    )
    on conflict (github_id) do update set
      full_name = excluded.full_name,
      owner = excluded.owner,
      repo_name = excluded.repo_name,
      html_url = excluded.html_url,
      description = excluded.description,
      homepage = excluded.homepage,
      primary_language = excluded.primary_language,
      stars = excluded.stars,
      forks = excluded.forks,
      watchers = excluded.watchers,
      open_issues = excluded.open_issues,
      topics = excluded.topics,
      license_spdx = excluded.license_spdx,
      default_branch = excluded.default_branch,
      repo_created_at = excluded.repo_created_at,
      repo_updated_at = excluded.repo_updated_at,
      pushed_at = excluded.pushed_at,
      archived = excluded.archived,
      is_fork = excluded.is_fork,
      visibility = excluded.visibility,
      repo_size = excluded.repo_size,
      search_count = public.repo_catalog.search_count + 1,
      last_seen_at = now(),
      updated_at = now();

    v_saved := v_saved + 1;
  end loop;

  select count(*) into v_total from public.repo_catalog;
  return jsonb_build_object('saved_count', v_saved, 'total_count', v_total);
end;
$$;

create or replace function public.catalog_update_repo_details(
  p_full_name text, p_languages jsonb, p_readme_original text, p_default_branch text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_full_name !~ '^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$' then raise exception 'Invalid repository name'; end if;
  if p_readme_original is not null and length(p_readme_original) > 150000 then raise exception 'README exceeds the storage limit'; end if;
  if p_languages is not null and pg_column_size(p_languages) > 100000 then raise exception 'Language breakdown exceeds the storage limit'; end if;

  update public.repo_catalog
  set languages = coalesce(p_languages, '{}'::jsonb),
      readme_original = p_readme_original,
      default_branch = coalesce(left(p_default_branch, 250), default_branch),
      updated_at = now()
  where full_name = p_full_name;
  return found;
end;
$$;

create or replace function public.catalog_update_repo_analysis(p_full_name text, p_technical_profile jsonb)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_full_name !~ '^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$' then raise exception 'Invalid repository name'; end if;
  if p_technical_profile is null or pg_column_size(p_technical_profile) > 500000 then raise exception 'Invalid or oversized technical profile'; end if;

  update public.repo_catalog
  set technical_profile = p_technical_profile,
      technical_updated_at = now(),
      updated_at = now()
  where full_name = p_full_name;
  return found;
end;
$$;

create or replace function public.catalog_update_readme_translation(
  p_full_name text, p_readme_turkish text, p_model text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_full_name !~ '^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$' then raise exception 'Invalid repository name'; end if;
  if p_readme_turkish is null or length(p_readme_turkish) < 1 or length(p_readme_turkish) > 150000 then raise exception 'Invalid or oversized translated README'; end if;

  update public.repo_catalog
  set readme_turkish = p_readme_turkish,
      readme_translation_model = left(p_model, 100),
      readme_translated_at = now(),
      updated_at = now()
  where full_name = p_full_name;
  return found;
end;
$$;

revoke all on function public.catalog_upsert_repositories(jsonb) from public;
revoke all on function public.catalog_update_repo_details(text,jsonb,text,text) from public;
revoke all on function public.catalog_update_repo_analysis(text,jsonb) from public;
revoke all on function public.catalog_update_readme_translation(text,text,text) from public;
grant execute on function public.catalog_upsert_repositories(jsonb) to anon, authenticated;
grant execute on function public.catalog_update_repo_details(text,jsonb,text,text) to anon, authenticated;
grant execute on function public.catalog_update_repo_analysis(text,jsonb) to anon, authenticated;
grant execute on function public.catalog_update_readme_translation(text,text,text) to anon, authenticated;
