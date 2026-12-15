-- Viaggio 2027: pronti. Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA.
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da 20261222000001_pronti.sql

begin;
-- Pronti a partire: la lista di controllo di ognuno (documenti, cose di gruppo, valigia) e i promemoria push.
-- I testi delle voci stanno nell'app (src/contenuti/partenza.ts); qui solo le spunte. Le voci "gruppo-…" valgono per tutti.
-- Le voci proprie della valigia sono private: agli altri arrivano solo i conteggi per l'anello.
-- Promemoria (tipo "partenza", preferenza "partenza") alle 18 italiane: passaporto il 31/1, ESTA il 15/3,
-- Messico e assicurazione il 15/6, valigia una settimana prima. Dal 31/1 ogni altra notifica ricorda il passaporto
-- a chi non l'ha spuntato.

alter table public.push_queue drop constraint push_queue_tipo_check;
alter table public.push_queue add constraint push_queue_tipo_check
  check (tipo in ('gruppo', 'fuso', 'parola', 'promemoria', 'voto', 'consiglio', 'partenza'));

create table public.pronti (
  partecipante uuid not null references public.participants (id) on delete cascade,
  voce text not null check (voce ~ '^[a-z0-9-]{1,40}$'),
  fatta_il timestamptz not null default now(),
  primary key (partecipante, voce)
);

create table public.pronti_mie (
  id bigserial primary key,
  partecipante uuid not null references public.participants (id) on delete cascade,
  testo text not null check (length(btrim(testo)) between 1 and 80),
  fatta boolean not null default false,
  creata_il timestamptz not null default now()
);

alter table public.pronti enable row level security;
alter table public.pronti_mie enable row level security;
revoke all on public.pronti, public.pronti_mie from anon, authenticated;

create or replace function public._vuole(p_partecipante uuid, p_tipo text)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select coalesce((p.preferenze ->> (case p_tipo when 'parola' then 'parole' when 'promemoria' then 'promemoria' when 'voto' then 'promemoria'
    when 'consiglio' then 'consigli' when 'partenza' then 'partenza' else 'notifiche' end))::boolean, true)
  from public.participants p where p.id = p_partecipante
$$;

-- Spunte ------------------------------------------------------------------------------------------
create or replace function public.segna_pronto(p_voce text, p_fatta boolean)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare io uuid := public._partecipante();
begin
  if io is null then raise exception 'Non sei nel viaggio'; end if;
  if p_voce !~ '^[a-z0-9-]{1,40}$' then raise exception 'Voce non valida'; end if;
  if p_fatta then
    insert into public.pronti (partecipante, voce) values (io, p_voce) on conflict do nothing;
  elsif p_voce like 'gruppo-%' then
    delete from public.pronti where voce = p_voce;
  else
    delete from public.pronti where partecipante = io and voce = p_voce;
  end if;
end
$$;

create or replace function public.aggiungi_mia(p_testo text)
returns bigint language plpgsql volatile security definer set search_path = public, extensions
as $$
declare io uuid := public._partecipante(); nuovo bigint;
begin
  if io is null then raise exception 'Non sei nel viaggio'; end if;
  if (select count(*) from public.pronti_mie where partecipante = io) >= 50 then raise exception 'Massimo 50 voci'; end if;
  insert into public.pronti_mie (partecipante, testo) values (io, btrim(p_testo)) returning id into nuovo;
  return nuovo;
end
$$;

create or replace function public.segna_mia(p_id bigint, p_fatta boolean)
returns void language sql volatile security definer set search_path = public, extensions
as $$ update public.pronti_mie set fatta = p_fatta where id = p_id and partecipante = public._partecipante() $$;

create or replace function public.togli_mia(p_id bigint)
returns void language sql volatile security definer set search_path = public, extensions
as $$ delete from public.pronti_mie where id = p_id and partecipante = public._partecipante() $$;

/** Tutto quello che serve alla pagina: le mie spunte, quelle di gruppo, le mie voci e i conteggi di tutti. */
create or replace function public.pronti()
returns jsonb language sql stable security definer set search_path = public, extensions
as $$
  select jsonb_build_object(
    'mie_voci', coalesce((select jsonb_agg(voce order by voce) from public.pronti
                          where partecipante = public._partecipante() and voce not like 'gruppo-%'), '[]'::jsonb),
    'gruppo', coalesce((select jsonb_agg(jsonb_build_object('voce', g.voce, 'chi', g.nome) order by g.voce)
                        from (select distinct on (r.voce) r.voce, p.nome from public.pronti r join public.participants p on p.id = r.partecipante
                              where r.voce like 'gruppo-%' order by r.voce, r.fatta_il) g), '[]'::jsonb),
    'mie', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'testo', m.testo, 'fatta', m.fatta) order by m.id)
                     from public.pronti_mie m where m.partecipante = public._partecipante()), '[]'::jsonb),
    'persone', (select jsonb_agg(jsonb_build_object(
                  'id', p.id, 'nome', p.nome, 'avatar', p.avatar, 'colore', p.colore,
                  'voci', (select count(*) from public.pronti r where r.partecipante = p.id and r.voce not like 'gruppo-%'),
                  'mie', (select count(*) from public.pronti_mie m where m.partecipante = p.id),
                  'mie_fatte', (select count(*) from public.pronti_mie m where m.partecipante = p.id and m.fatta)) order by p.nome)
                from public.participants p)
  )
  where public._partecipante() is not null
$$;

-- Promemoria ----------------------------------------------------------------------------------------
create or replace function public._ha_spuntato(p_partecipante uuid, p_voce text)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select exists (select 1 from public.pronti where voce = p_voce and (partecipante = p_partecipante or p_voce like 'gruppo-%'))
$$;

/** Da chiamare ogni ora con la data italiana: nei giorni giusti mette in coda i promemoria delle 18. Rilanciarla non crea doppioni. */
create or replace function public.prepara_partenza(p_oggi date)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare partenza date; p record; ore timestamptz := (p_oggi + time '18:00') at time zone 'Europe/Rome';
begin
  select data_inizio into partenza from public.itinerary_settings where id = 1;
  if partenza is null or p_oggi >= partenza then return; end if;
  for p in select id from public.participants loop
    if p_oggi = date '2027-01-31' and not public._ha_spuntato(p.id, 'passaporto') then
      perform public._accoda(p.id, 'partenza', '🛂 Controlla il passaporto',
        'Deve essere elettronico e scadere dopo il 20 febbraio 2028. Se non va bene, rinnovalo adesso: servono mesi.', '/pronti', ore,
        'part-passaporto-' || p.id);
    end if;
    if p_oggi = date '2027-03-15' and not public._ha_spuntato(p.id, 'esta') then
      perform public._accoda(p.id, 'partenza', '🇺🇸 Avete fatto l''ESTA?',
        'Serve per entrare negli Stati Uniti: 40 dollari, solo sul sito ufficiale. Nell''app trovi il link giusto.', '/pronti', ore,
        'part-esta-' || p.id);
    end if;
    if p_oggi = date '2027-06-15' then
      if not public._ha_spuntato(p.id, 'messico') then
        perform public._accoda(p.id, 'partenza', '🇲🇽 Pronti per il Messico?',
          'Controlla cosa serve per entrare: passaporto, volo di ritorno, alloggi e modulo d''ingresso.', '/pronti', ore,
          'part-messico-' || p.id);
      end if;
      if not public._ha_spuntato(p.id, 'gruppo-assicurazione') then
        perform public._accoda(p.id, 'partenza', '🏥 Assicurazione sanitaria',
          'Negli Stati Uniti un pronto soccorso costa migliaia di dollari: fatela per tutti prima di partire.', '/pronti', ore + interval '1 minute',
          'part-assicurazione-' || p.id);
      end if;
    end if;
    if p_oggi = partenza - 7 then
      perform public._accoda(p.id, 'partenza', '🧳 Fra una settimana si parte!',
        'È ora di preparare la valigia: nell''app c''è la tua lista, con le cose per New York e per il Messico.', '/pronti', ore,
        'part-valigia-' || p.id);
    end if;
  end loop;
end
$$;

/** Come prima, ma dal 31 gennaio 2027 alle 18 ogni altra notifica ricorda il passaporto a chi non l'ha spuntato. */
create or replace function public.da_inviare(p_ora timestamptz)
returns table (id bigint, partecipante uuid, tipo text, titolo text, testo text, url text)
language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  return query
  with scelte as (
    select q.id from public.push_queue q
    where not q.inviata and q.quando <= p_ora and q.quando > p_ora - interval '6 hours'
      and (q.in_invio_dal is null or q.in_invio_dal < p_ora - interval '10 minutes')
      and public._vuole(q.partecipante, q.tipo)
      and not (q.tipo = 'parola' and exists (select 1 from public.push_stato st where st.partecipante = q.partecipante and st.ascolto_fino > p_ora))
    order by q.quando
    for update of q skip locked
  )
  update public.push_queue u set in_invio_dal = p_ora from scelte where u.id = scelte.id
  returning u.id, u.partecipante, u.tipo, u.titolo,
    case when p_ora >= timestamptz '2027-01-31 18:00 Europe/Rome' and u.tipo <> 'partenza'
              and not public._ha_spuntato(u.partecipante, 'passaporto')
         then u.testo || ' · 🛂 Ricorda: controlla il passaporto' else u.testo end,
    u.url;
end
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public._vuole(uuid, text)', 'public._ha_spuntato(uuid, text)', 'public.prepara_partenza(date)', 'public.da_inviare(timestamptz)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.segna_pronto(text, boolean)', 'public.aggiungi_mia(text)', 'public.segna_mia(bigint, boolean)',
    'public.togli_mia(bigint)', 'public.pronti()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

-- Sveglia: ogni ora (al minuto 9) per la data italiana. Solo dove c'è pg_cron (online sì, nei test no).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('promemoria-partenza', '9 * * * *', $c$select public.prepara_partenza((now() at time zone 'Europe/Rome')::date)$c$);
  end if;
end
$$;

commit;
