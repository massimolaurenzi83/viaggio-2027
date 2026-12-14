-- Fase 4: itinerario condiviso e registro delle attività con "Annulla".
-- Ogni modifica passa da una funzione che scrive anche nel registro (activity) com'era prima e com'è dopo.
-- "Annulla" ripristina il prima solo se lo stato attuale è ancora il dopo; altrimenti: "non più annullabile".

create table public.itinerary_settings (
  id int primary key default 1 check (id = 1),
  data_inizio date not null default '2027-08-15',
  ritmo text not null default 'medio' check (ritmo in ('rilassato', 'medio', 'intenso')),
  ordine text not null default 'ny-mx' check (ordine in ('ny-mx', 'mx-ny')),
  -- per paese: quando è stato generato e con quali punteggi (per l'avviso "i voti sono cambiati")
  generato jsonb not null default '{}'::jsonb
);
insert into public.itinerary_settings default values;

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  paese text not null check (paese in ('ny', 'mx')),
  giorno int not null check (giorno between 1 and 30),
  momento text not null check (momento in ('mattina', 'pomeriggio', 'sera')),
  slug text not null references public.places (slug) on delete cascade,
  ordine int not null default 0,
  motivo text not null default '',
  aggiornato_da uuid references public.participants (id) on delete set null,
  aggiornato_il timestamptz not null default now(),
  unique (paese, slug)
);

create table public.activity (
  id bigint generated always as identity primary key,
  chi uuid references public.participants (id) on delete set null,
  quando timestamptz not null default now(),
  tipo text not null,
  testo text not null,
  dati jsonb not null default '{}'::jsonb,
  annullata boolean not null default false
);

alter table public.itinerary_settings enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.activity enable row level security;
revoke all on public.itinerary_settings, public.itinerary_items, public.activity from anon, authenticated;
grant select on public.itinerary_settings, public.itinerary_items, public.activity to authenticated;
create policy "impostazioni leggibili" on public.itinerary_settings for select to authenticated using (public.current_participant_id() is not null);
create policy "itinerario leggibile" on public.itinerary_items for select to authenticated using (public.current_participant_id() is not null);
create policy "registro leggibile" on public.activity for select to authenticated using (public.current_participant_id() is not null);

-- Testi ---------------------------------------------------------------------------
create or replace function public._nome_partecipante()
returns text language sql stable security definer set search_path = public, extensions
as $$ select nome from public.participants where id = public._partecipante() $$;

create or replace function public._nome_luogo(p_slug text)
returns text language sql stable security definer set search_path = public, extensions
as $$ select coalesce((select nome from public.places where slug = p_slug), p_slug) $$;

/** "giovedì sera": giorno della settimana della data di quel giorno di viaggio, più il momento. */
create or replace function public._quando(p_paese text, p_giorno int, p_momento text)
returns text language sql stable security definer set search_path = public, extensions
as $$
  select (array['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'])[
           extract(dow from s.data_inizio
             + (case when (s.ordine = 'ny-mx') = (p_paese = 'mx') then case when p_paese = 'mx' then 4 else 10 end else 0 end)
             + p_giorno - 1)::int + 1]
         || ' ' || p_momento
  from public.itinerary_settings s where s.id = 1
$$;

create or replace function public._registra(p_tipo text, p_testo text, p_dati jsonb)
returns bigint language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.activity (chi, tipo, testo, dati) values (public._partecipante(), p_tipo, p_testo, p_dati) returning id
$$;

create or replace function public._tappe(p_paese text)
returns jsonb language sql stable security definer set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'giorno', giorno, 'momento', momento, 'ordine', ordine, 'motivo', motivo)
                            order by giorno, momento, ordine, slug), '[]'::jsonb)
  from public.itinerary_items where paese = p_paese
$$;

create or replace function public._metti_tappe(p_paese text, p_tappe jsonb)
returns void language sql volatile security definer set search_path = public, extensions
as $$
  delete from public.itinerary_items where paese = p_paese;
  insert into public.itinerary_items (paese, slug, giorno, momento, ordine, motivo, aggiornato_da)
  select p_paese, x.slug, x.giorno, x.momento, x.ordine, coalesce(x.motivo, ''), public._partecipante()
  from jsonb_to_recordset(p_tappe) as x (slug text, giorno int, momento text, ordine int, motivo text);
$$;

-- Modifiche --------------------------------------------------------------------------
create or replace function public.salva_itinerario(p_paese text, p_tappe jsonb, p_voti jsonb)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_prima jsonb := public._tappe(p_paese);
begin
  perform public._metti_tappe(p_paese, p_tappe);
  update public.itinerary_settings
  set generato = generato || jsonb_build_object(p_paese, jsonb_build_object('il', now(), 'voti', coalesce(p_voti, '{}'::jsonb)))
  where id = 1;
  perform public._registra('genera',
    public._nome_partecipante() || ' ha generato l''itinerario di ' || case p_paese when 'ny' then 'New York' else 'Messico' end,
    jsonb_build_object('paese', p_paese, 'prima', v_prima, 'dopo', public._tappe(p_paese)));
end
$$;

create or replace function public.sposta_tappa(p_id uuid, p_giorno int, p_momento text, p_ordine int)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare r public.itinerary_items%rowtype;
begin
  select * into r from public.itinerary_items where id = p_id;
  if not found then raise exception 'tappa inesistente'; end if;
  update public.itinerary_items set ordine = ordine + 1
  where paese = r.paese and giorno = p_giorno and momento = p_momento and ordine >= p_ordine and id <> p_id;
  update public.itinerary_items
  set giorno = p_giorno, momento = p_momento, ordine = p_ordine, aggiornato_da = public._partecipante(), aggiornato_il = now()
  where id = p_id;
  perform public._registra('sposta',
    public._nome_partecipante() || ' ha spostato ' || public._nome_luogo(r.slug) || ' a ' || public._quando(r.paese, p_giorno, p_momento),
    jsonb_build_object('id', p_id, 'prima', jsonb_build_object('giorno', r.giorno, 'momento', r.momento, 'ordine', r.ordine),
                       'dopo', jsonb_build_object('giorno', p_giorno, 'momento', p_momento, 'ordine', p_ordine)));
end
$$;

create or replace function public.riordina(p_paese text, p_giorno int, p_momento text, p_ids uuid[])
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_prima uuid[];
begin
  select coalesce(array_agg(id order by ordine), '{}') into v_prima from public.itinerary_items
  where paese = p_paese and giorno = p_giorno and momento = p_momento;
  update public.itinerary_items i set ordine = x.n - 1, aggiornato_da = public._partecipante(), aggiornato_il = now()
  from unnest(p_ids) with ordinality as x (id, n) where i.id = x.id;
  perform public._registra('riordina',
    public._nome_partecipante() || ' ha cambiato l''ordine di ' || public._quando(p_paese, p_giorno, p_momento),
    jsonb_build_object('paese', p_paese, 'prima', to_jsonb(v_prima), 'dopo', to_jsonb(p_ids)));
end
$$;

create or replace function public.togli_tappa(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare r public.itinerary_items%rowtype;
begin
  delete from public.itinerary_items where id = p_id returning * into r;
  if not found then raise exception 'tappa inesistente'; end if;
  perform public._registra('togli',
    public._nome_partecipante() || ' ha tolto ' || public._nome_luogo(r.slug) || ' da ' || public._quando(r.paese, r.giorno, r.momento),
    jsonb_build_object('riga', to_jsonb(r)));
end
$$;

create or replace function public.aggiungi_tappa(p_paese text, p_slug text, p_giorno int, p_momento text)
returns uuid language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.places where slug = p_slug and paese = p_paese) then raise exception 'luogo inesistente'; end if;
  if exists (select 1 from public.itinerary_items where paese = p_paese and slug = p_slug) then raise exception 'luogo già nell''itinerario'; end if;
  insert into public.itinerary_items (paese, slug, giorno, momento, ordine, motivo, aggiornato_da)
  values (p_paese, p_slug, p_giorno, p_momento,
          (select coalesce(max(ordine) + 1, 0) from public.itinerary_items where paese = p_paese and giorno = p_giorno and momento = p_momento),
          'Aggiunto da ' || public._nome_partecipante(), public._partecipante())
  returning id into v_id;
  perform public._registra('aggiungi',
    public._nome_partecipante() || ' ha aggiunto ' || public._nome_luogo(p_slug) || ' a ' || public._quando(p_paese, p_giorno, p_momento),
    jsonb_build_object('id', v_id, 'giorno', p_giorno, 'momento', p_momento));
  return v_id;
end
$$;

create or replace function public.imposta_viaggio(p_data_inizio date, p_ritmo text, p_ordine text)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare s public.itinerary_settings%rowtype;
begin
  select * into s from public.itinerary_settings where id = 1;
  update public.itinerary_settings set data_inizio = p_data_inizio, ritmo = p_ritmo, ordine = p_ordine where id = 1;
  perform public._registra('viaggio',
    public._nome_partecipante() || ' ha impostato la partenza al ' || to_char(p_data_inizio, 'DD/MM/YYYY') || ', ritmo ' || p_ritmo,
    jsonb_build_object('prima', jsonb_build_object('data_inizio', s.data_inizio, 'ritmo', s.ritmo, 'ordine', s.ordine),
                       'dopo', jsonb_build_object('data_inizio', p_data_inizio, 'ritmo', p_ritmo, 'ordine', p_ordine)));
end
$$;

-- Annulla ------------------------------------------------------------------------------
-- Gli altri tipi di attività si annullano con una funzione public._annulla_<tipo> (trattini → trattini bassi),
-- definita dalla migrazione che introduce quel tipo (es. _annulla_prenota): nessuna migrazione deve riscrivere le altre.
create or replace function public._annulla_altro(a public.activity)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare f text := '_annulla_' || replace(a.tipo, '-', '_');
begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f) then
    raise exception 'non più annullabile';
  end if;
  execute format('select public.%I($1)', f) using a;
end
$$;

create or replace function public.annulla(p_activity_id bigint)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare
  a public.activity%rowtype;
  r public.itinerary_items%rowtype;
  v_ora uuid[];
begin
  perform public._partecipante();
  select * into a from public.activity where id = p_activity_id for update;
  if not found or a.annullata or a.tipo in ('annulla') then raise exception 'non più annullabile'; end if;

  if a.tipo = 'sposta' then
    select * into r from public.itinerary_items where id = (a.dati ->> 'id')::uuid;
    if not found or r.giorno <> (a.dati -> 'dopo' ->> 'giorno')::int or r.momento <> a.dati -> 'dopo' ->> 'momento' then
      raise exception 'non più annullabile';
    end if;
    update public.itinerary_items
    set giorno = (a.dati -> 'prima' ->> 'giorno')::int, momento = a.dati -> 'prima' ->> 'momento',
        ordine = (a.dati -> 'prima' ->> 'ordine')::int, aggiornato_da = public._partecipante(), aggiornato_il = now()
    where id = r.id;

  elsif a.tipo = 'togli' then
    if exists (select 1 from public.itinerary_items where paese = a.dati -> 'riga' ->> 'paese' and slug = a.dati -> 'riga' ->> 'slug') then
      raise exception 'non più annullabile';
    end if;
    insert into public.itinerary_items (id, paese, giorno, momento, slug, ordine, motivo, aggiornato_da)
    select x.id, x.paese, x.giorno, x.momento, x.slug, x.ordine, x.motivo, public._partecipante()
    from jsonb_populate_record(null::public.itinerary_items, a.dati -> 'riga') as x;

  elsif a.tipo = 'aggiungi' then
    -- Solo se la tappa è ancora dove l'aveva messa: se un altro l'ha spostata, l'aggiunta non si annulla più.
    delete from public.itinerary_items where id = (a.dati ->> 'id')::uuid
      and giorno = coalesce((a.dati ->> 'giorno')::int, giorno) and momento = coalesce(a.dati ->> 'momento', momento);
    if not found then raise exception 'non più annullabile'; end if;

  elsif a.tipo = 'riordina' then
    select coalesce(array_agg(id order by ordine), '{}') into v_ora from public.itinerary_items
    where id = any (array(select jsonb_array_elements_text(a.dati -> 'dopo')::uuid));
    if v_ora <> array(select jsonb_array_elements_text(a.dati -> 'dopo')::uuid) then raise exception 'non più annullabile'; end if;
    update public.itinerary_items i set ordine = x.n - 1
    from jsonb_array_elements_text(a.dati -> 'prima') with ordinality as x (id, n) where i.id = x.id::uuid;

  elsif a.tipo = 'genera' then
    if public._tappe(a.dati ->> 'paese') <> a.dati -> 'dopo' then raise exception 'non più annullabile'; end if;
    perform public._metti_tappe(a.dati ->> 'paese', a.dati -> 'prima');

  elsif a.tipo = 'viaggio' then
    if not exists (select 1 from public.itinerary_settings where id = 1
        and data_inizio is not distinct from (a.dati -> 'dopo' ->> 'data_inizio')::date
        and ritmo is not distinct from a.dati -> 'dopo' ->> 'ritmo' and ordine is not distinct from a.dati -> 'dopo' ->> 'ordine') then
      raise exception 'non più annullabile';
    end if;
    update public.itinerary_settings
    set data_inizio = (a.dati -> 'prima' ->> 'data_inizio')::date, ritmo = a.dati -> 'prima' ->> 'ritmo', ordine = a.dati -> 'prima' ->> 'ordine'
    where id = 1;

  else
    perform public._annulla_altro(a);
  end if;

  update public.activity set annullata = true where id = a.id;
  perform public._registra('annulla', public._nome_partecipante() || ' ha annullato: ' || a.testo, jsonb_build_object('attivita', a.id));
end
$$;

-- Permessi -----------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public._nome_partecipante()', 'public._nome_luogo(text)', 'public._quando(text, int, text)',
    'public._registra(text, text, jsonb)', 'public._tappe(text)', 'public._metti_tappe(text, jsonb)', 'public._annulla_altro(public.activity)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.salva_itinerario(text, jsonb, jsonb)', 'public.sposta_tappa(uuid, int, text, int)',
    'public.riordina(text, int, text, uuid[])', 'public.togli_tappa(uuid)', 'public.aggiungi_tappa(text, text, int, text)',
    'public.imposta_viaggio(date, text, text)', 'public.annulla(bigint)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.itinerary_items, public.activity, public.itinerary_settings;
  end if;
end
$$;
