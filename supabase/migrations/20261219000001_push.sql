-- Fase 7: notifiche push (Web Push). Le notifiche si mettono in coda (push_queue); la funzione del server "invia-push",
-- chiamata ogni 15 minuti, manda quelle scadute. Ogni tipo rispetta le preferenze della persona:
--   gruppo (modifiche, timbri, cambi di fuso) → preferenze.notifiche; parola → preferenze.parole; promemoria e voto → preferenze.promemoria.

create table public.push_subscriptions (
  endpoint text primary key,
  partecipante uuid not null references public.participants (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  aggiornata_il timestamptz not null default now()
);

create table public.push_queue (
  id bigserial primary key,
  partecipante uuid not null references public.participants (id) on delete cascade,
  tipo text not null check (tipo in ('gruppo', 'fuso', 'parola', 'promemoria', 'voto')),
  titolo text not null,
  testo text not null,
  url text not null default '/',
  quando timestamptz not null default now(),
  chiave text unique,
  inviata boolean not null default false,
  -- Prenotata da un invio in corso (la funzione del server): un altro invio sovrapposto non la riprende.
  in_invio_dal timestamptz
);
create index push_queue_da_inviare on public.push_queue (quando) where not inviata;

create table public.push_stato (
  partecipante uuid primary key references public.participants (id) on delete cascade,
  ascolto_fino timestamptz
);

alter table public.push_subscriptions enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_stato enable row level security;
revoke all on public.push_subscriptions, public.push_queue, public.push_stato from anon, authenticated;

-- Iscrizione del telefono ----------------------------------------------------------------------
create or replace function public.iscrivi_push(p_endpoint text, p_p256dh text, p_auth text)
returns void language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.push_subscriptions (endpoint, partecipante, p256dh, auth) values (p_endpoint, public._partecipante(), p_p256dh, p_auth)
  on conflict (endpoint) do update set partecipante = excluded.partecipante, p256dh = excluded.p256dh, auth = excluded.auth, aggiornata_il = now()
$$;

create or replace function public.disiscrivi_push(p_endpoint text)
returns void language sql volatile security definer set search_path = public, extensions
as $$ delete from public.push_subscriptions where endpoint = p_endpoint and partecipante = public._partecipante() $$;

/** L'app segnala che si sta ascoltando un'audioguida: le parole a sorpresa aspettano. */
create or replace function public.in_ascolto(p_minuti int)
returns void language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.push_stato values (public._partecipante(), now() + make_interval(mins => least(greatest(p_minuti, 0), 30)))
  on conflict (partecipante) do update set ascolto_fino = excluded.ascolto_fino
$$;

-- Coda ----------------------------------------------------------------------------------------------
create or replace function public._vuole(p_partecipante uuid, p_tipo text)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select coalesce((p.preferenze ->> (case p_tipo when 'parola' then 'parole' when 'promemoria' then 'promemoria' when 'voto' then 'promemoria' else 'notifiche' end))::boolean, true)
  from public.participants p where p.id = p_partecipante
$$;

create or replace function public._accoda(p_partecipante uuid, p_tipo text, p_titolo text, p_testo text, p_url text, p_quando timestamptz, p_chiave text)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  if public._vuole(p_partecipante, p_tipo) then
    insert into public.push_queue (partecipante, tipo, titolo, testo, url, quando, chiave)
    values (p_partecipante, p_tipo, p_titolo, p_testo, p_url, p_quando, p_chiave)
    on conflict (chiave) do nothing;
  end if;
end
$$;

/** Ogni voce del registro (modifiche, timbri, annullamenti) avvisa gli altri quattro. */
create or replace function public._avvisa_gruppo()
returns trigger language plpgsql volatile security definer set search_path = public, extensions
as $$
declare p record;
begin
  for p in select id from public.participants where id is distinct from new.chi loop
    perform public._accoda(p.id, 'gruppo', 'Viaggio 2027', new.testo, '/attivita', now(), 'att-' || new.id || '-' || p.id);
  end loop;
  return new;
end
$$;
create trigger avvisa_gruppo after insert on public.activity for each row execute function public._avvisa_gruppo();

-- Notifiche programmate (da chiamare ogni giorno, per il giorno dopo e per oggi) -----------------------
/** Fuso del posto in cui si è quel giorno: New York, Cancún (Messico) o Roma fuori dal viaggio. */
create or replace function public._fuso_del_giorno(p_giorno date)
returns text language sql stable security definer set search_path = public, extensions
as $$
  select case
    when s.data_inizio is null then 'Europe/Rome'
    when p_giorno >= s.data_inizio + case when s.ordine = 'ny-mx' then 0 else 10 end
     and p_giorno < s.data_inizio + case when s.ordine = 'ny-mx' then 4 else 14 end then 'America/New_York'
    when p_giorno >= s.data_inizio and p_giorno < s.data_inizio + 14 then 'America/Cancun'
    else 'Europe/Rome' end
  from public.itinerary_settings s where s.id = 1
$$;

/** Prenotazione cambiata o tolta: via i promemoria non ancora inviati (prepara_notifiche li riscrive se servono). */
create or replace function public._pulisci_promemoria()
returns trigger language plpgsql security definer set search_path = public, extensions
as $$
begin
  delete from public.push_queue where chiave like 'pren-' || old.id || '-%' and not inviata;
  return null;
end
$$;
create trigger pulisci_promemoria after update or delete on public.bookings for each row execute function public._pulisci_promemoria();

create or replace function public.prepara_notifiche(p_oggi date)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare
  s public.itinerary_settings%rowtype;
  inizio_ny date; inizio_mx date; fine date; fuso_oggi text; nome_paese text;
  p record; b record; k int; n int; mancano int;
begin
  select * into s from public.itinerary_settings where id = 1;
  if not found or s.data_inizio is null then return; end if;
  inizio_ny := s.data_inizio + case when s.ordine = 'ny-mx' then 0 else 10 end;
  inizio_mx := s.data_inizio + case when s.ordine = 'ny-mx' then 4 else 0 end;
  fine := s.data_inizio + 14;

  -- Promemoria delle prenotazioni di domani: alle 20 di oggi, nell'ora del posto in cui si è stasera
  -- (la sera prima del volo d'andata si è ancora in Italia). Una sola notifica per prenotazione e persona:
  -- se la prenotazione cambia, quella non ancora inviata si riscrive.
  for b in select * from public.bookings where data = p_oggi + 1 loop
    for p in select id from public.participants loop
      delete from public.push_queue where chiave = 'pren-' || b.id || '-' || p.id and not inviata;
      perform public._accoda(p.id, 'promemoria', 'Domani: ' || b.titolo,
        coalesce('Ore ' || coalesce(b.dati ->> 'partenza', b.dati ->> 'ora', b.dati ->> 'oraRitiro'),
                 case when b.tipo = 'hotel' then 'Check-in' else 'Controlla i dettagli' end) || ' · apri la prenotazione',
        '/prenotazioni', (p_oggi + time '20:00') at time zone public._fuso_del_giorno(p_oggi), 'pren-' || b.id || '-' || p.id);
    end loop;
  end loop;

  -- Cambi di fuso orario: arrivo a New York, arrivo in Messico (alle 8 locali), rientro (alle 8 in Italia).
  for p in select id from public.participants loop
    if p_oggi = inizio_ny then
      perform public._accoda(p.id, 'fuso', 'Cambio d''ora', 'Benvenuti a New York: orologi indietro di 6 ore rispetto all''Italia.', '/',
        (p_oggi + time '08:00') at time zone 'America/New_York', 'fuso-ny-' || p_oggi || '-' || p.id);
    elsif p_oggi = inizio_mx then
      perform public._accoda(p.id, 'fuso', 'Cambio d''ora',
        case when s.ordine = 'ny-mx' then 'Benvenuti in Messico: a Cancún gli orologi vanno indietro di un''altra ora (7 ore meno dell''Italia).'
             else 'Benvenuti in Messico: a Cancún gli orologi vanno indietro di 7 ore rispetto all''Italia.' end, '/',
        (p_oggi + time '08:00') at time zone 'America/Cancun', 'fuso-mx-' || p_oggi || '-' || p.id);
    elsif p_oggi = fine then
      perform public._accoda(p.id, 'fuso', 'Cambio d''ora', 'Bentornati! Rimettete gli orologi all''ora italiana.', '/',
        (p_oggi + time '08:00') at time zone 'Europe/Rome', 'fuso-it-' || p_oggi || '-' || p.id);
    end if;
  end loop;

  -- Parole a sorpresa: solo nei giorni di viaggio, da 2 a 4, tra le 9 e le 21 locali (orari fissi per persona e giorno).
  if p_oggi >= s.data_inizio and p_oggi < fine then
    fuso_oggi := case when p_oggi >= inizio_ny and p_oggi < inizio_ny + 4 then 'America/New_York' else 'America/Cancun' end;
    nome_paese := case when fuso_oggi = 'America/New_York' then 'New York' else 'Messico' end;
    for p in select id from public.participants loop
      k := 2 + abs(hashtext(p.id::text || p_oggi::text)) % 3;
      for n in 1..k loop
        perform public._accoda(p.id, 'parola', 'Parola a sorpresa · ' || nome_paese, 'Hai un minuto? C''è una parola da usare adesso, e vale punti.', '/parole',
          (p_oggi + time '09:00' + make_interval(mins => abs(hashtext(p.id::text || p_oggi::text || n)) % 720)) at time zone fuso_oggi,
          'parola-' || p_oggi || '-' || n || '-' || p.id);
      end loop;
    end loop;
  end if;

  -- Promemoria del voto: la domenica alle 19 (ora italiana) prima del viaggio, a chi deve ancora votare.
  if p_oggi < s.data_inizio and extract(dow from p_oggi) = 0 then
    for p in select id from public.participants loop
      select count(*) into mancano from public.places pl
      where not exists (select 1 from public.votes v where v.participant_id = p.id and v.slug = pl.slug);
      if mancano > 0 then
        perform public._accoda(p.id, 'voto', 'Il voto vi aspetta', 'Ti mancano ' || mancano || ' luoghi da votare: bastano pochi swipe.', '/',
          (p_oggi + time '19:00') at time zone 'Europe/Rome', 'voto-' || p_oggi || '-' || p.id);
      end if;
    end loop;
  end if;
end
$$;

-- Per la funzione del server (service_role) ------------------------------------------------------
/**
 * Le notifiche da mandare adesso, "prenotate" per questo invio: un invio sovrapposto non le riprende,
 * e se nessuno conferma (segna_inviate) tornano disponibili dopo 10 minuti. Le preferenze si ricontrollano qui:
 * chi ha appena spento un tipo non riceve nemmeno quelle già in coda.
 */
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
  returning u.id, u.partecipante, u.tipo, u.titolo, u.testo, u.url;
end
$$;

create or replace function public.segna_inviate(p_ids bigint[])
returns void language sql volatile security definer set search_path = public, extensions
as $$ update public.push_queue set inviata = true where id = any (p_ids) $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public._vuole(uuid, text)', 'public._accoda(uuid, text, text, text, text, timestamptz, text)', 'public._avvisa_gruppo()',
    'public._fuso_del_giorno(date)', 'public._pulisci_promemoria()',
    'public.prepara_notifiche(date)', 'public.da_inviare(timestamptz)', 'public.segna_inviate(bigint[])'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['public.iscrivi_push(text, text, text)', 'public.disiscrivi_push(text)', 'public.in_ascolto(int)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;
