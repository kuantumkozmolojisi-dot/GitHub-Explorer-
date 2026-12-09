-- Convert the original private split-key storage into a one-way SHA-256 digest.
-- Fresh installations already create catalog_api_key_hash in the security migration;
-- existing installations with catalog_api_key_parts are migrated without losing the
-- currently configured Vercel writer credential.

create table if not exists private.catalog_api_key_hash (
  key_name text primary key,
  secret_hash bytea not null,
  updated_at timestamptz not null default now()
);
alter table private.catalog_api_key_hash enable row level security;
revoke all on private.catalog_api_key_hash from public, anon, authenticated;
revoke usage on schema private from anon, authenticated;

do $$
begin
  if to_regclass('private.catalog_api_key_parts') is not null then
    execute $m$
      insert into private.catalog_api_key_hash (key_name, secret_hash)
      select key_name, extensions.digest(concat(part_a,part_b,part_c,part_d),'sha256')
      from private.catalog_api_key_parts
      on conflict (key_name) do update
      set secret_hash = excluded.secret_hash, updated_at = now()
    $m$;
    execute 'drop table private.catalog_api_key_parts';
  end if;
end;
$$;

create or replace function private.assert_repo_catalog_write_key(p_write_key text)
returns void language plpgsql security definer
set search_path = pg_catalog, private, extensions
as $$
declare v_expected bytea;
begin
  select secret_hash into v_expected
  from private.catalog_api_key_hash
  where key_name='repo_catalog_writer';

  if p_write_key is null or v_expected is null
     or extensions.digest(p_write_key,'sha256') <> v_expected then
    raise exception 'Unauthorized repository catalog write' using errcode='42501';
  end if;
end;
$$;
revoke all on function private.assert_repo_catalog_write_key(text) from public, anon, authenticated;
