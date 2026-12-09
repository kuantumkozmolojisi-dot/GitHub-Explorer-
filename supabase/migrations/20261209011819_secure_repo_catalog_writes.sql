-- Protect the public repository catalogue write RPCs with a server-only secret.
-- This migration creates the private key-part table. The following migration
-- replaces raw parts with a one-way SHA-256 digest.
-- Configure the same random 64-character key in Vercel's Sensitive environment
-- variable REPO_CATALOG_WRITE_SECRET. Never expose it to browser code.

create schema if not exists private;
create table if not exists private.catalog_api_key_parts (
  key_name text primary key,
  part_a text not null default '',
  part_b text not null default '',
  part_c text not null default '',
  part_d text not null default '',
  updated_at timestamptz not null default now()
);
alter table private.catalog_api_key_parts enable row level security;
revoke all on private.catalog_api_key_parts from public,anon,authenticated;
revoke usage on schema private from anon,authenticated;
insert into private.catalog_api_key_parts(key_name) values ('repo_catalog_writer')
on conflict (key_name) do nothing;

create or replace function private.assert_repo_catalog_write_key(p_write_key text)
returns void language plpgsql security definer
set search_path = pg_catalog,private,extensions
as $$
declare v_expected bytea;
begin
  select extensions.digest(concat(part_a,part_b,part_c,part_d),'sha256')
  into v_expected
  from private.catalog_api_key_parts
  where key_name='repo_catalog_writer';
  if p_write_key is null or v_expected is null
     or extensions.digest(p_write_key,'sha256')<>v_expected then
    raise exception 'Unauthorized repository catalog write' using errcode='42501';
  end if;
end;
$$;
revoke all on function private.assert_repo_catalog_write_key(text) from public,anon,authenticated;

revoke all on function public.catalog_upsert_repositories(jsonb) from public,anon,authenticated;
revoke all on function public.catalog_update_repo_details(text,jsonb,text,text) from public,anon,authenticated;
revoke all on function public.catalog_update_repo_analysis(text,jsonb) from public,anon,authenticated;
revoke all on function public.catalog_update_readme_translation(text,text,text) from public,anon,authenticated;

create or replace function public.catalog_upsert_repositories(p_write_key text,p_repositories jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog,public,private
as $$
begin
 perform private.assert_repo_catalog_write_key(p_write_key);
 return public.catalog_upsert_repositories(p_repositories);
end;
$$;
create or replace function public.catalog_update_repo_details(p_write_key text,p_full_name text,p_languages jsonb,p_readme_original text,p_default_branch text)
returns boolean language plpgsql security definer
set search_path = pg_catalog,public,private
as $$
begin
 perform private.assert_repo_catalog_write_key(p_write_key);
 return public.catalog_update_repo_details(p_full_name,p_languages,p_readme_original,p_default_branch);
end;
$$;
create or replace function public.catalog_update_repo_analysis(p_write_key text,p_full_name text,p_technical_profile jsonb)
returns boolean language plpgsql security definer
set search_path = pg_catalog,public,private
as $$
begin
 perform private.assert_repo_catalog_write_key(p_write_key);
 return public.catalog_update_repo_analysis(p_full_name,p_technical_profile);
end;
$$;
create or replace function public.catalog_update_readme_translation(p_write_key text,p_full_name text,p_readme_turkish text,p_model text)
returns boolean language plpgsql security definer
set search_path = pg_catalog,public,private
as $$
begin
 perform private.assert_repo_catalog_write_key(p_write_key);
 return public.catalog_update_readme_translation(p_full_name,p_readme_turkish,p_model);
end;
$$;

revoke all on function public.catalog_upsert_repositories(text,jsonb) from public;
revoke all on function public.catalog_update_repo_details(text,text,jsonb,text,text) from public;
revoke all on function public.catalog_update_repo_analysis(text,text,jsonb) from public;
revoke all on function public.catalog_update_readme_translation(text,text,text,text) from public;
grant execute on function public.catalog_upsert_repositories(text,jsonb) to anon,authenticated;
grant execute on function public.catalog_update_repo_details(text,text,jsonb,text,text) to anon,authenticated;
grant execute on function public.catalog_update_repo_analysis(text,text,jsonb) to anon,authenticated;
grant execute on function public.catalog_update_readme_translation(text,text,text,text) to anon,authenticated;
