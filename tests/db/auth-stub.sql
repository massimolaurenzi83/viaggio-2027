-- Riproduce, per i test in PGlite, ciò che Supabase fornisce già: schema auth, auth.uid(), ruoli e privilegi predefiniti.
create schema if not exists auth;
create schema if not exists extensions;
create table auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid
  language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- Come su Supabase: i ruoli API hanno tutti i privilegi sulle nuove tabelle e funzioni; li limita la RLS.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
