-- Viaggio 2027: impronta. Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA.
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da 20261223000001_impronta.sql

begin;
-- Accesso con impronta (passkey): se qualcuno cancella i dati del browser, rientra con l'impronta o il Face ID
-- invece del codice. Le passkey stanno nel gestore password del telefono (Google o iCloud), che la pulizia non tocca.
-- La verifica la fa la funzione del server "impronta" (service_role): qui solo tabelle e funzioni che usa lei.

create table public.passkeys (
  id text primary key,                     -- id della credenziale (base64url)
  partecipante uuid not null references public.participants (id) on delete cascade,
  chiave text not null,                    -- chiave pubblica COSE (base64url)
  contatore bigint not null default 0,
  trasporti text[],
  creata_il timestamptz not null default now(),
  usata_il timestamptz
);

create table public.passkey_sfide (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sfida text not null,
  scade timestamptz not null
);

alter table public.passkeys enable row level security;
alter table public.passkey_sfide enable row level security;
revoke all on public.passkeys, public.passkey_sfide from anon, authenticated;

/** Il partecipante collegato a quell'utente (dispositivo), se c'è. */
create or replace function public.pk_chi(p_uid uuid)
returns table (id uuid, nome text)
language sql stable security definer set search_path = public, extensions
as $$
  select p.id, p.nome from public.participant_devices d join public.participants p on p.id = d.participant_id where d.user_id = p_uid
$$;

create or replace function public.pk_sfida(p_uid uuid, p_sfida text)
returns void language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.passkey_sfide (user_id, sfida, scade) values (p_uid, p_sfida, now() + interval '5 minutes')
  on conflict (user_id) do update set sfida = excluded.sfida, scade = excluded.scade
$$;

/** La sfida si consuma: una volta sola, e solo entro 5 minuti. */
create or replace function public.pk_prendi_sfida(p_uid uuid)
returns text language plpgsql volatile security definer set search_path = public, extensions
as $$
declare s public.passkey_sfide%rowtype;
begin
  delete from public.passkey_sfide where user_id = p_uid returning * into s;
  if not found or s.scade < now() then return null; end if;
  return s.sfida;
end
$$;

create or replace function public.pk_credenziali(p_partecipante uuid)
returns table (id text, trasporti text[])
language sql stable security definer set search_path = public, extensions
as $$ select k.id, k.trasporti from public.passkeys k where k.partecipante = p_partecipante order by k.creata_il $$;

create or replace function public.pk_salva(p_id text, p_partecipante uuid, p_chiave text, p_contatore bigint, p_trasporti text[])
returns void language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.passkeys (id, partecipante, chiave, contatore, trasporti) values (p_id, p_partecipante, p_chiave, p_contatore, p_trasporti)
  on conflict (id) do nothing
$$;

create or replace function public.pk_trova(p_id text)
returns table (partecipante uuid, chiave text, contatore bigint, trasporti text[])
language sql stable security definer set search_path = public, extensions
as $$ select k.partecipante, k.chiave, k.contatore, k.trasporti from public.passkeys k where k.id = p_id $$;

/** Impronta verificata: aggiorna il contatore e collega questo dispositivo alla persona della passkey. */
create or replace function public.pk_accedi(p_id text, p_uid uuid, p_contatore bigint)
returns table (id uuid, nome text)
language plpgsql volatile security definer set search_path = public, extensions
as $$
declare chi uuid;
begin
  update public.passkeys k set contatore = greatest(k.contatore, p_contatore), usata_il = now() where k.id = p_id returning k.partecipante into chi;
  if chi is null then raise exception 'credenziale sconosciuta'; end if;
  insert into public.participant_devices (user_id, participant_id) values (p_uid, chi)
  on conflict (user_id) do update set participant_id = excluded.participant_id;
  return query select p.id, p.nome from public.participants p where p.id = chi;
end
$$;

/** Per l'app: la persona ha già attivato l'impronta (su almeno un telefono)? */
create or replace function public.ho_impronta()
returns boolean language sql stable security definer set search_path = public, extensions
as $$ select exists (select 1 from public.passkeys where partecipante = public._partecipante()) $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.pk_chi(uuid)', 'public.pk_sfida(uuid, text)', 'public.pk_prendi_sfida(uuid)', 'public.pk_credenziali(uuid)',
    'public.pk_salva(text, uuid, text, bigint, text[])', 'public.pk_trova(text)', 'public.pk_accedi(text, uuid, bigint)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  revoke execute on function public.ho_impronta() from public, anon;
  grant execute on function public.ho_impronta() to authenticated;
end
$$;

commit;
