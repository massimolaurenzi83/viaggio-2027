-- Fase 1: partecipanti e accesso con codice personale (link su WhatsApp).
-- Ogni dispositivo entra con una sessione anonima di Supabase; redeem_invite la collega a un partecipante.
-- I codici non sono mai qui: in tabella c'è solo il loro hash sha256, scritto dallo script scripts/genera-inviti.mjs.

create extension if not exists pgcrypto with schema extensions;

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  colore text not null,
  is_admin boolean not null default false,
  invite_hash text unique,
  created_at timestamptz not null default now()
);

create table public.participant_devices (
  user_id uuid primary key references auth.users (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.invite_attempts (
  user_id uuid not null,
  ok boolean not null,
  at timestamptz not null default now()
);
create index invite_attempts_user_at on public.invite_attempts (user_id, at);

insert into public.participants (nome, colore, is_admin) values
  ('Ciccio',   '#FF4FA0', true),
  ('Caterina', '#FFB13B', false),
  ('Biagio',   '#28E0C8', false),
  ('Vanessa',  '#8A5CFF', false),
  ('Aurora',   '#FF7A3D', false);

-- Regole di accesso ----------------------------------------------------------
alter table public.participants enable row level security;
alter table public.participant_devices enable row level security;
alter table public.invite_attempts enable row level security;

revoke all on public.participants, public.participant_devices, public.invite_attempts from anon, authenticated;
grant select (id, nome, colore, is_admin, created_at) on public.participants to authenticated;

-- Funzioni -------------------------------------------------------------------
create or replace function public.current_participant_id()
returns uuid
language sql stable security definer
set search_path = public, extensions
as $$
  select participant_id from public.participant_devices where user_id = auth.uid()
$$;

create policy "i partecipanti si vedono tra loro"
  on public.participants for select to authenticated
  using (public.current_participant_id() is not null);

create or replace function public.chi_sono()
returns table (id uuid, nome text, colore text, is_admin boolean)
language sql stable security definer
set search_path = public, extensions
as $$
  select p.id, p.nome, p.colore, p.is_admin
  from public.participants p
  where p.id = public.current_participant_id()
$$;

create or replace function public.redeem_invite(codice text)
returns table (id uuid, nome text, colore text, is_admin boolean)
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_norm text;
  v_p public.participants%rowtype;
begin
  if v_uid is null then
    raise exception 'non autenticato';
  end if;

  if (select count(*) from public.invite_attempts a
      where a.user_id = v_uid and not a.ok and a.at > now() - interval '1 hour') >= 10 then
    raise exception 'troppi tentativi';
  end if;

  v_norm := upper(regexp_replace(coalesce(codice, ''), '[^A-Za-z0-9]', '', 'g'));

  select * into v_p from public.participants p
  where p.invite_hash = encode(digest(v_norm, 'sha256'), 'hex');

  if not found then
    insert into public.invite_attempts (user_id, ok) values (v_uid, false);
    return;
  end if;

  insert into public.participant_devices (user_id, participant_id) values (v_uid, v_p.id)
  on conflict (user_id) do update set participant_id = excluded.participant_id;
  insert into public.invite_attempts (user_id, ok) values (v_uid, true);

  return query select v_p.id, v_p.nome, v_p.colore, v_p.is_admin;
end
$$;

create or replace function public.revoca_dispositivi(p_participant uuid)
returns void
language sql volatile security definer
set search_path = public, extensions
as $$
  delete from public.participant_devices where participant_id = p_participant
$$;

create or replace function public.ping()
returns text
language sql stable
as $$ select 'ok'::text $$;

revoke execute on function public.current_participant_id() from public, anon;
grant execute on function public.current_participant_id() to authenticated;
revoke execute on function public.chi_sono() from public, anon;
revoke execute on function public.redeem_invite(text) from public, anon;
revoke execute on function public.revoca_dispositivi(uuid) from public, anon, authenticated;
revoke execute on function public.ping() from public;

grant execute on function public.chi_sono() to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.revoca_dispositivi(uuid) to service_role;
grant execute on function public.ping() to anon, authenticated;
