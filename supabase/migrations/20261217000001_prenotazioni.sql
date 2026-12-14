-- Fase 5: prenotazioni (voli, hotel, auto, escursioni, biglietti) con allegati privati.
-- Si modificano solo tramite funzioni che scrivono nel registro (activity); aggiunte, modifiche e rimozioni si annullano.

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('volo', 'hotel', 'auto', 'escursione', 'biglietto')),
  titolo text not null,
  dati jsonb not null default '{}'::jsonb,
  data date not null,
  fuso text,
  slug text references public.places (slug) on delete set null,
  allegato text,
  creato_da uuid references public.participants (id) on delete set null,
  aggiornato_il timestamptz not null default now()
);

alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;
create policy "prenotazioni leggibili" on public.bookings for select to authenticated using (public.current_participant_id() is not null);

create or replace function public.salva_prenotazione(
  p_id uuid, p_tipo text, p_titolo text, p_dati jsonb, p_data date, p_fuso text, p_slug text, p_allegato text
) returns uuid language plpgsql volatile security definer set search_path = public, extensions
as $$
declare
  v_prima public.bookings%rowtype;
  v_dopo public.bookings%rowtype;
begin
  perform public._partecipante();
  if p_slug is not null and not exists (select 1 from public.places where slug = p_slug) then raise exception 'luogo inesistente'; end if;
  if p_id is null then
    insert into public.bookings (tipo, titolo, dati, data, fuso, slug, allegato, creato_da)
    values (p_tipo, p_titolo, p_dati, p_data, p_fuso, p_slug, p_allegato, public._partecipante())
    returning * into v_dopo;
    perform public._registra('prenota', public._nome_partecipante() || ' ha aggiunto ' || p_titolo,
      jsonb_build_object('id', v_dopo.id, 'prima', null, 'dopo', to_jsonb(v_dopo)));
  else
    select * into v_prima from public.bookings where id = p_id for update;
    if not found then raise exception 'prenotazione inesistente'; end if;
    update public.bookings
    set tipo = p_tipo, titolo = p_titolo, dati = p_dati, data = p_data, fuso = p_fuso, slug = p_slug, allegato = p_allegato, aggiornato_il = now()
    where id = p_id returning * into v_dopo;
    perform public._registra('prenota', public._nome_partecipante() || ' ha modificato ' || p_titolo,
      jsonb_build_object('id', p_id, 'prima', to_jsonb(v_prima), 'dopo', to_jsonb(v_dopo)));
  end if;
  return v_dopo.id;
end
$$;

create or replace function public.togli_prenotazione(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare r public.bookings%rowtype;
begin
  perform public._partecipante();
  delete from public.bookings where id = p_id returning * into r;
  if not found then raise exception 'prenotazione inesistente'; end if;
  perform public._registra('prenota-togli', public._nome_partecipante() || ' ha tolto ' || r.titolo, jsonb_build_object('riga', to_jsonb(r)));
end
$$;

-- Annulla per le prenotazioni (chiamate da _annulla_altro): si annulla solo se la prenotazione è ancora com'era subito dopo la modifica.
create or replace function public._annulla_prenota(a public.activity)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare r public.bookings%rowtype;
begin
    select * into r from public.bookings where id = (a.dati ->> 'id')::uuid;
    if not found or r.aggiornato_il <> (a.dati -> 'dopo' ->> 'aggiornato_il')::timestamptz then raise exception 'non più annullabile'; end if;
    if a.dati -> 'prima' = 'null'::jsonb then
      delete from public.bookings where id = r.id;
    else
      update public.bookings b
      set tipo = x.tipo, titolo = x.titolo, dati = x.dati, data = x.data, fuso = x.fuso, slug = x.slug, allegato = x.allegato, aggiornato_il = now()
      from jsonb_populate_record(null::public.bookings, a.dati -> 'prima') x where b.id = r.id;
    end if;
end
$$;

create or replace function public._annulla_prenota_togli(a public.activity)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  if exists (select 1 from public.bookings where id = (a.dati -> 'riga' ->> 'id')::uuid) then raise exception 'non più annullabile'; end if;
  insert into public.bookings select * from jsonb_populate_record(null::public.bookings, a.dati -> 'riga');
end
$$;

do $$
declare f text;
begin
  execute 'revoke execute on function public._annulla_prenota(public.activity) from public, anon, authenticated';
  execute 'revoke execute on function public._annulla_prenota_togli(public.activity) from public, anon, authenticated';
  foreach f in array array[
    'public.salva_prenotazione(uuid, text, text, jsonb, date, text, text, text)', 'public.togli_prenotazione(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

-- Allegati (PDF o immagini) nel bucket privato "allegati": li legge e li carica solo chi è collegato a un partecipante.
-- Solo su Supabase (nei test PGlite lo schema storage non esiste).
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('allegati', 'allegati', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'])
    on conflict (id) do nothing;
    execute $p$create policy "allegati: lettura partecipanti" on storage.objects for select to authenticated
      using (bucket_id = 'allegati' and public.current_participant_id() is not null)$p$;
    execute $p$create policy "allegati: caricamento partecipanti" on storage.objects for insert to authenticated
      with check (bucket_id = 'allegati' and public.current_participant_id() is not null)$p$;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.bookings;
  end if;
end
$$;
