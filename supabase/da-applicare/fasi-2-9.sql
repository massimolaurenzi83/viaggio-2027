-- Viaggio 2027: tutte le modifiche al database dalla Fase 2 alla Fase 9, in un solo file.
-- Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA (la Fase 1 è già applicata).
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da: 20261215000001_voto.sql, 20261216000001_itinerario.sql, 20261217000001_prenotazioni.sql, 20261218000001_giochi.sql, 20261219000001_push.sql, 20261220000001_album.sql

begin;

-- ===== 20261215000001_voto.sql =====
-- Fase 3: profilo, luoghi, voto, jolly, classifica e voto segreto.
-- Punteggio: stelle 1–5, imperdibile = 6, salto = 0. Classifica per somma, a parità vince chi ha più imperdibili.
-- Voto segreto: ognuno vede solo i propri voti finché tutti e 5 non hanno votato tutti i luoghi attivi del paese.
-- Le scritture passano solo dalle funzioni qui sotto (security definer); le tabelle non sono scrivibili dal client.

-- Profilo ---------------------------------------------------------------------
alter table public.participants
  add column avatar text,
  add column preferenze jsonb not null default '{}'::jsonb,
  add column trailer_visto boolean not null default false,
  add constraint participants_colore_hex check (colore ~ '^#[0-9A-Fa-f]{6}$');

-- Tabelle ---------------------------------------------------------------------
create table public.places (
  slug text primary key,
  nome text not null,
  paese text not null check (paese in ('ny', 'mx')),
  categoria text not null check (categoria in ('luogo', 'cibo')),
  attivo boolean not null default true,
  ordine int not null
);

create table public.votes (
  participant_id uuid not null references public.participants (id) on delete cascade,
  slug text not null references public.places (slug) on delete cascade,
  valore smallint not null check (valore between 0 and 6),
  updated_at timestamptz not null default now(),
  primary key (participant_id, slug)
);

create table public.jokers (
  participant_id uuid not null references public.participants (id) on delete cascade,
  paese text not null check (paese in ('ny', 'mx')),
  slug text not null references public.places (slug) on delete cascade,
  primary key (participant_id, paese)
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  voto_segreto boolean not null default false,
  votazione_aperta boolean not null default true
);
insert into public.settings default values;

-- seed:inizio
insert into public.places (slug, nome, paese, categoria, ordine) values
  ('moma', 'MoMA', 'ny', 'luogo', 1),
  ('national-geographic-encounter', 'National Geographic Encounter', 'ny', 'luogo', 2),
  ('madame-tussauds', 'Madame Tussauds', 'ny', 'luogo', 3),
  ('ground-zero-9-11-memorial', 'Ground Zero e 9/11 Memorial', 'ny', 'luogo', 4),
  ('broadway', 'Broadway (spettacolo)', 'ny', 'luogo', 5),
  ('wall-street-toro', 'Wall Street e il Toro', 'ny', 'luogo', 6),
  ('statua-della-liberta-ellis-island', 'Statua della Libertà ed Ellis Island', 'ny', 'luogo', 7),
  ('upper-east-side-gossip-girl', 'Upper East Side (Gossip Girl)', 'ny', 'luogo', 8),
  ('central-park', 'Central Park (Friends)', 'ny', 'luogo', 9),
  ('caserma-ghostbusters', 'Caserma dei Ghostbusters', 'ny', 'luogo', 10),
  ('empire-state-building', 'Empire State Building', 'ny', 'luogo', 11),
  ('messa-gospel-harlem', 'Messa gospel ad Harlem', 'ny', 'luogo', 12),
  ('chinatown-little-italy', 'Chinatown e Little Italy', 'ny', 'luogo', 13),
  ('ponte-di-brooklyn', 'Ponte di Brooklyn', 'ny', 'luogo', 14),
  ('top-of-the-rock', 'Top of the Rock', 'ny', 'luogo', 15),
  ('rockefeller-center', 'Rockefeller Center', 'ny', 'luogo', 16),
  ('times-square', 'Times Square', 'ny', 'luogo', 17),
  ('coney-island', 'Coney Island', 'ny', 'luogo', 18),
  ('madison-square-garden', 'Madison Square Garden', 'ny', 'luogo', 19),
  ('escape-room', 'Escape room', 'ny', 'luogo', 20),
  ('burger-joint', 'Burger Joint', 'ny', 'cibo', 21),
  ('virgils-bbq', 'Virgil''s BBQ', 'ny', 'cibo', 22),
  ('crumbl-cookies', 'Crumbl Cookies', 'ny', 'cibo', 23),
  ('raising-canes', 'Raising Cane''s', 'ny', 'cibo', 24),
  ('shake-shack', 'Shake Shack', 'ny', 'cibo', 25),
  ('pizza', 'Pizza newyorkese', 'ny', 'cibo', 26),
  ('pastrami', 'Pastrami', 'ny', 'cibo', 27),
  ('dunkin-donuts', 'Dunkin'' Donuts', 'ny', 'cibo', 28),
  ('tgi-fridays', 'TGI Fridays', 'ny', 'cibo', 29),
  ('five-guys', 'Five Guys', 'ny', 'cibo', 30),
  ('mcdonalds', 'McDonald''s', 'ny', 'cibo', 31),
  ('cancun-zona-hotelera', 'Cancún – Zona Hotelera e spiagge', 'mx', 'luogo', 32),
  ('musa-museo-subacqueo', 'MUSA – Museo Subacqueo', 'mx', 'luogo', 33),
  ('isla-mujeres', 'Isla Mujeres', 'mx', 'luogo', 34),
  ('isla-contoy', 'Isla Contoy', 'mx', 'luogo', 35),
  ('holbox', 'Holbox', 'mx', 'luogo', 36),
  ('squalo-balena', 'Nuotata con lo squalo balena', 'mx', 'luogo', 37),
  ('coco-bongo', 'Coco Bongo', 'mx', 'luogo', 38),
  ('puerto-morelos', 'Puerto Morelos', 'mx', 'luogo', 39),
  ('ruta-de-los-cenotes', 'Ruta de los Cenotes (Puerto Morelos)', 'mx', 'luogo', 40),
  ('playa-del-carmen', 'Playa del Carmen e la Quinta Avenida', 'mx', 'luogo', 41),
  ('cozumel', 'Cozumel', 'mx', 'luogo', 42),
  ('xcaret', 'Parco Xcaret', 'mx', 'luogo', 43),
  ('xel-ha', 'Xel-Há', 'mx', 'luogo', 44),
  ('xplor-xenses-xavage', 'Xplor, Xenses e Xavage', 'mx', 'luogo', 45),
  ('akumal', 'Akumal', 'mx', 'luogo', 46),
  ('cenote-dos-ojos', 'Cenote Dos Ojos e Sac Actun', 'mx', 'luogo', 47),
  ('tulum-zona-archeologica', 'Zona archeologica di Tulum', 'mx', 'luogo', 48),
  ('tulum-paese-spiagge', 'Tulum paese e spiagge', 'mx', 'luogo', 49),
  ('gran-cenote', 'Gran Cenote', 'mx', 'luogo', 50),
  ('cenote-calavera-car-wash', 'Cenote Calavera e Car Wash (Aktun Ha)', 'mx', 'luogo', 51),
  ('coba', 'Cobá', 'mx', 'luogo', 52),
  ('cenote-di-coba', 'Cenote di Cobá (Choo-Ha, Tamcach-Ha, Multum-Ha)', 'mx', 'luogo', 53),
  ('sian-kaan-muyil', 'Riserva di Sian Ka''an e Muyil', 'mx', 'luogo', 54),
  ('laguna-bacalar', 'Laguna di Bacalar', 'mx', 'luogo', 55),
  ('valladolid', 'Valladolid', 'mx', 'luogo', 56),
  ('cenote-zaci', 'Cenote Zací', 'mx', 'luogo', 57),
  ('cenote-suytun', 'Cenote Suytun', 'mx', 'luogo', 58),
  ('cenote-oxman', 'Cenote Oxman (Hacienda San Lorenzo)', 'mx', 'luogo', 59),
  ('ek-balam-xcanche', 'Ek Balam e cenote X''Canché', 'mx', 'luogo', 60),
  ('chichen-itza', 'Chichén Itzá', 'mx', 'luogo', 61),
  ('chichen-itza-spettacolo', 'Spettacolo serale di luci a Chichén Itzá', 'mx', 'luogo', 62),
  ('cenote-ik-kil', 'Cenote Ik Kil', 'mx', 'luogo', 63),
  ('cenote-saamal', 'Cenote Saamal (Hacienda Selva Maya)', 'mx', 'luogo', 64),
  ('izamal', 'Izamal', 'mx', 'luogo', 65),
  ('rio-lagartos', 'Río Lagartos', 'mx', 'luogo', 66),
  ('las-coloradas', 'Las Coloradas', 'mx', 'luogo', 67),
  ('el-cuyo', 'El Cuyo', 'mx', 'luogo', 68),
  ('merida', 'Mérida', 'mx', 'luogo', 69),
  ('cenote-homun', 'Cenote di Homún', 'mx', 'luogo', 70),
  ('uxmal-ruta-puuc', 'Uxmal e la Ruta Puuc', 'mx', 'luogo', 71),
  ('celestun', 'Celestún', 'mx', 'luogo', 72),
  ('campeche', 'Campeche', 'mx', 'luogo', 73),
  ('temazcal', 'Temazcal', 'mx', 'luogo', 74),
  ('cucina-yucateca', 'Lezione di cucina yucateca', 'mx', 'luogo', 75),
  ('catamarano-isla-mujeres', 'Catamarano Cancún – Isla Mujeres', 'mx', 'luogo', 76),
  ('quad-giungla', 'Tour in quad nella giungla con cenote', 'mx', 'luogo', 77),
  ('immersioni-sub', 'Immersioni nei cenote o a Cozumel', 'mx', 'luogo', 78),
  ('tequila-mezcal', 'Degustazione di tequila e mezcal', 'mx', 'luogo', 79),
  ('tartarughe-uova', 'Tartarughe che depongono le uova', 'mx', 'luogo', 80),
  ('cochinita-pibil', 'Cochinita pibil', 'mx', 'cibo', 81),
  ('tacos-al-pastor', 'Tacos al pastor', 'mx', 'cibo', 82),
  ('panuchos-salbutes', 'Panuchos e salbutes', 'mx', 'cibo', 83),
  ('sopa-de-lima', 'Sopa de lima', 'mx', 'cibo', 84),
  ('poc-chuc', 'Poc chuc', 'mx', 'cibo', 85),
  ('papadzules', 'Papadzules', 'mx', 'cibo', 86),
  ('ceviche-aguachile', 'Ceviche e aguachile', 'mx', 'cibo', 87),
  ('marquesitas', 'Marquesitas', 'mx', 'cibo', 88),
  ('churros', 'Churros con cioccolata', 'mx', 'cibo', 89),
  ('mercato-28-cancun', 'Mercato 28 di Cancún', 'mx', 'cibo', 90),
  ('cena-cenote-hacienda', 'Cena in un cenote o in una hacienda', 'mx', 'cibo', 91);
-- seed:fine

-- Regole di accesso -------------------------------------------------------------
alter table public.places enable row level security;
alter table public.votes enable row level security;
alter table public.jokers enable row level security;
alter table public.settings enable row level security;
revoke all on public.places, public.votes, public.jokers, public.settings from anon, authenticated;
grant select on public.places, public.votes to authenticated;

-- Funzioni di servizio ------------------------------------------------------------
create or replace function public._partecipante()
returns uuid
language plpgsql stable security definer
set search_path = public, extensions
as $$
declare v uuid := public.current_participant_id();
begin
  if v is null then raise exception 'dispositivo non collegato'; end if;
  return v;
end
$$;

create or replace function public._admin()
returns void
language plpgsql stable security definer
set search_path = public, extensions
as $$
begin
  if not coalesce((select is_admin from public.participants where id = public._partecipante()), false) then
    raise exception 'solo admin';
  end if;
end
$$;

create or replace function public.paese_completo(p_paese text)
returns boolean
language sql stable security definer
set search_path = public, extensions
as $$
  select not exists (
    select 1 from public.participants p cross join public.places pl
    where pl.paese = p_paese and pl.attivo
      and not exists (select 1 from public.votes v where v.participant_id = p.id and v.slug = pl.slug)
  )
$$;

create or replace function public.voti_visibili(p_paese text)
returns boolean
language sql stable security definer
set search_path = public, extensions
as $$
  select not (select voto_segreto from public.settings where id = 1) or public.paese_completo(p_paese)
$$;

create policy "luoghi leggibili dai partecipanti"
  on public.places for select to authenticated
  using (public.current_participant_id() is not null);

create policy "voti propri, e degli altri se non è segreto"
  on public.votes for select to authenticated
  using (
    public.current_participant_id() is not null
    and (participant_id = public.current_participant_id()
         or public.voti_visibili((select pl.paese from public.places pl where pl.slug = votes.slug)))
  );

-- Profilo ----------------------------------------------------------------------
drop function public.chi_sono();
create function public.chi_sono()
returns table (id uuid, nome text, colore text, is_admin boolean, avatar text, preferenze jsonb, trailer_visto boolean)
language sql stable security definer
set search_path = public, extensions
as $$
  select p.id, p.nome, p.colore, p.is_admin, p.avatar, p.preferenze, p.trailer_visto
  from public.participants p
  where p.id = public.current_participant_id()
$$;

create or replace function public.salva_profilo(p_avatar text, p_colore text, p_preferenze jsonb, p_trailer_visto boolean)
returns void
language sql volatile security definer
set search_path = public, extensions
as $$
  update public.participants
  set avatar = p_avatar, colore = p_colore, preferenze = coalesce(p_preferenze, '{}'::jsonb), trailer_visto = p_trailer_visto
  where id = public._partecipante()
$$;

-- Voto ---------------------------------------------------------------------------
create or replace function public.vota(p_slug text, p_valore int)
returns void
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare v_p uuid := public._partecipante();
begin
  if not (select votazione_aperta from public.settings where id = 1) then raise exception 'votazione chiusa'; end if;
  if not exists (select 1 from public.places where slug = p_slug and attivo) then raise exception 'luogo inesistente'; end if;
  if p_valore is null or p_valore not between 0 and 6 then raise exception 'valore non valido'; end if;
  insert into public.votes (participant_id, slug, valore) values (v_p, p_slug, p_valore)
  on conflict (participant_id, slug) do update set valore = excluded.valore, updated_at = now();
end
$$;

create or replace function public.togli_voto(p_slug text)
returns void
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare v_p uuid := public._partecipante();
begin
  if not (select votazione_aperta from public.settings where id = 1) then raise exception 'votazione chiusa'; end if;
  delete from public.votes where participant_id = v_p and slug = p_slug;
end
$$;

create or replace function public.miei_voti()
returns table (slug text, valore int)
language sql stable security definer
set search_path = public, extensions
as $$
  select v.slug, v.valore::int from public.votes v
  join public.places pl on pl.slug = v.slug and pl.attivo
  where v.participant_id = public._partecipante()
  order by pl.ordine
$$;

create or replace function public.usa_jolly(p_slug text)
returns void
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_p uuid := public._partecipante();
  v_paese text;
begin
  if not (select votazione_aperta from public.settings where id = 1) then raise exception 'votazione chiusa'; end if;
  select paese into v_paese from public.places where slug = p_slug and attivo;
  if v_paese is null then raise exception 'luogo inesistente'; end if;
  insert into public.jokers (participant_id, paese, slug) values (v_p, v_paese, p_slug)
  on conflict (participant_id, paese) do update set slug = excluded.slug;
end
$$;

create or replace function public.togli_jolly(p_paese text)
returns void
language sql volatile security definer
set search_path = public, extensions
as $$
  delete from public.jokers where participant_id = public._partecipante() and paese = p_paese
$$;

create or replace function public.miei_jolly()
returns table (paese text, slug text)
language sql stable security definer
set search_path = public, extensions
as $$
  select j.paese, j.slug from public.jokers j where j.participant_id = public._partecipante()
$$;

create or replace function public.avanzamento()
returns table (participant_id uuid, nome text, colore text, avatar text, paese text, votati int, totale int)
language sql stable security definer
set search_path = public, extensions
as $$
  select p.id, p.nome, p.colore, p.avatar, x.paese,
    (select count(*)::int from public.votes v join public.places pl on pl.slug = v.slug
      where v.participant_id = p.id and pl.paese = x.paese and pl.attivo),
    (select count(*)::int from public.places pl where pl.paese = x.paese and pl.attivo)
  from public.participants p cross join (values ('ny'), ('mx')) as x (paese)
  where public._partecipante() is not null
  order by p.created_at, p.nome, x.paese desc
$$;

create or replace function public.classifica(p_paese text)
returns table (slug text, categoria text, punteggio int, imperdibili int, votanti int, jolly text[], voti jsonb)
language sql stable security definer
set search_path = public, extensions
as $$
  select pl.slug, pl.categoria,
    coalesce(sum(v.valore), 0)::int,
    (count(*) filter (where v.valore = 6))::int,
    count(v.slug)::int,
    coalesce((select array_agg(p2.nome order by p2.nome) from public.jokers j
              join public.participants p2 on p2.id = j.participant_id where j.slug = pl.slug), '{}'),
    coalesce(jsonb_agg(jsonb_build_object('nome', p.nome, 'valore', v.valore) order by p.nome)
             filter (where v.slug is not null), '[]'::jsonb)
  from public.places pl
  left join public.votes v on v.slug = pl.slug
  left join public.participants p on p.id = v.participant_id
  where pl.paese = p_paese and pl.attivo
    and public._partecipante() is not null
    and public.voti_visibili(p_paese)
  group by pl.slug, pl.categoria, pl.ordine
  order by 3 desc, 4 desc, pl.ordine
$$;

create or replace function public.stato_voto()
returns table (voto_segreto boolean, votazione_aperta boolean, sbloccata_ny boolean, sbloccata_mx boolean)
language sql stable security definer
set search_path = public, extensions
as $$
  select s.voto_segreto, s.votazione_aperta, public.voti_visibili('ny'), public.voti_visibili('mx')
  from public.settings s
  where s.id = 1 and public._partecipante() is not null
$$;

-- Admin ---------------------------------------------------------------------------
create or replace function public.imposta_voto(p_segreto boolean, p_aperta boolean)
returns void
language plpgsql volatile security definer
set search_path = public, extensions
as $$
begin
  perform public._admin();
  update public.settings set voto_segreto = p_segreto, votazione_aperta = p_aperta where id = 1;
end
$$;

create or replace function public.attiva_luogo(p_slug text, p_attivo boolean)
returns void
language plpgsql volatile security definer
set search_path = public, extensions
as $$
begin
  perform public._admin();
  update public.places set attivo = p_attivo where slug = p_slug;
  if not found then raise exception 'luogo inesistente'; end if;
end
$$;

/** Luoghi tolti dal voto dall'admin: escono dal mazzo e dai contatori di tutti. */
create or replace function public.luoghi_disattivati()
returns setof text language sql stable security definer set search_path = public, extensions
as $$
  select pl.slug from public.places pl where not pl.attivo and public.current_participant_id() is not null
$$;

create or replace function public.luoghi_admin()
returns table (slug text, paese text, categoria text, attivo boolean)
language plpgsql stable security definer
set search_path = public, extensions
as $$
begin
  perform public._admin();
  return query select pl.slug, pl.paese, pl.categoria, pl.attivo from public.places pl order by pl.ordine;
end
$$;

-- Permessi delle funzioni -----------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public._partecipante()', 'public._admin()', 'public.paese_completo(text)', 'public.voti_visibili(text)',
    'public.chi_sono()', 'public.salva_profilo(text, text, jsonb, boolean)',
    'public.vota(text, int)', 'public.togli_voto(text)', 'public.miei_voti()',
    'public.usa_jolly(text)', 'public.togli_jolly(text)', 'public.miei_jolly()',
    'public.avanzamento()', 'public.classifica(text)', 'public.stato_voto()',
    'public.imposta_voto(boolean, boolean)', 'public.attiva_luogo(text, boolean)', 'public.luoghi_admin()', 'public.luoghi_disattivati()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

-- Aggiornamenti in tempo reale dei voti (solo dove esiste Realtime, cioè su Supabase).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.votes;
  end if;
end
$$;

-- ===== 20261216000001_itinerario.sql =====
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

-- ===== 20261217000001_prenotazioni.sql =====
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

-- ===== 20261218000001_giochi.sql =====
-- Fase 7: passaporto (timbri), quiz, sfide fotografiche, parole del giorno, bingo, colonna sonora e punteggi.
-- Lettura per chi è collegato a un partecipante; scrittura solo tramite funzioni.

create table public.checkins (
  partecipante uuid not null references public.participants (id) on delete cascade,
  slug text not null references public.places (slug) on delete cascade,
  vicino boolean not null default false,
  il timestamptz not null default now(),
  primary key (partecipante, slug)
);

create table public.quiz_answers (
  partecipante uuid not null references public.participants (id) on delete cascade,
  slug text not null,
  domanda int not null check (domanda between 0 and 2),
  giusta boolean not null,
  il timestamptz not null default now(),
  primary key (partecipante, slug, domanda)
);

create table public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  partecipante uuid not null references public.participants (id) on delete cascade,
  slug text not null,
  foto text not null,
  il timestamptz not null default now(),
  unique (partecipante, slug)
);

create table public.challenge_votes (
  entry uuid not null references public.challenge_entries (id) on delete cascade,
  partecipante uuid not null references public.participants (id) on delete cascade,
  primary key (entry, partecipante)
);

create table public.word_uses (
  partecipante uuid not null references public.participants (id) on delete cascade,
  parola text not null,
  confermato_da uuid references public.participants (id) on delete set null,
  il timestamptz not null default now(),
  primary key (partecipante, parola)
);

create table public.bingo_cards (
  partecipante uuid primary key references public.participants (id) on delete cascade,
  caselle text[] not null
);

create table public.bingo_marks (
  partecipante uuid not null references public.participants (id) on delete cascade,
  casella int not null check (casella between 0 and 24),
  il timestamptz not null default now(),
  primary key (partecipante, casella)
);

create table public.songs_proposed (
  id uuid primary key default gen_random_uuid(),
  partecipante uuid not null references public.participants (id) on delete cascade,
  paese text not null check (paese in ('ny', 'mx')),
  giorno int not null check (giorno between 0 and 10),
  titolo text not null check (length(titolo) between 1 and 120),
  artista text not null check (length(artista) between 1 and 120),
  perche text not null default '' check (length(perche) <= 300),
  il timestamptz not null default now()
);

create table public.playlists (
  paese text not null check (paese in ('ny', 'mx')),
  giorno int not null check (giorno between 0 and 10),
  link text not null,
  primary key (paese, giorno)
);

do $$
declare tab text;
begin
  foreach tab in array array['checkins', 'quiz_answers', 'challenge_entries', 'challenge_votes', 'word_uses', 'bingo_cards', 'bingo_marks', 'songs_proposed', 'playlists'] loop
    execute format('alter table public.%I enable row level security', tab);
    execute format('revoke all on public.%I from anon, authenticated', tab);
    execute format('grant select on public.%I to authenticated', tab);
    execute format('create policy "lettura partecipanti" on public.%I for select to authenticated using (public.current_participant_id() is not null)', tab);
  end loop;
end
$$;

-- Passaporto ------------------------------------------------------------------------------------
create or replace function public.check_in(p_slug text, p_vicino boolean)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  if not exists (select 1 from public.places where slug = p_slug) then raise exception 'luogo inesistente'; end if;
  insert into public.checkins (partecipante, slug, vicino) values (v_io, p_slug, coalesce(p_vicino, false))
  on conflict do nothing;
  if found then
    perform public._registra('checkin', public._nome_partecipante() || ' ha timbrato il passaporto: ' || public._nome_luogo(p_slug),
      jsonb_build_object('partecipante', v_io, 'slug', p_slug));
  end if;
end
$$;

create or replace function public._annulla_checkin(a public.activity)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  delete from public.checkins where partecipante = (a.dati ->> 'partecipante')::uuid and slug = a.dati ->> 'slug';
  if not found then raise exception 'non più annullabile'; end if;
end
$$;

-- Quiz e sfide -------------------------------------------------------------------------------------
create or replace function public.rispondi_quiz(p_slug text, p_domanda int, p_giusta boolean)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  if p_domanda not between 0 and 2 then raise exception 'domanda inesistente'; end if;
  if not exists (select 1 from public.places where slug = p_slug) then raise exception 'luogo inesistente'; end if;
  insert into public.quiz_answers (partecipante, slug, domanda, giusta) values (public._partecipante(), p_slug, p_domanda, p_giusta)
  on conflict do nothing;
end
$$;

create or replace function public.invia_sfida(p_slug text, p_foto text)
returns uuid language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.places where slug = p_slug) then raise exception 'luogo inesistente'; end if;
  insert into public.challenge_entries (partecipante, slug, foto) values (public._partecipante(), p_slug, p_foto)
  on conflict (partecipante, slug) do update set foto = excluded.foto, il = now()
  returning id into v_id;
  return v_id;
end
$$;

/** Mette o toglie il cuore (alterna). */
create or replace function public.cuore_sfida(p_entry uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  if (select partecipante from public.challenge_entries where id = p_entry) = v_io then raise exception 'non puoi mettere il cuore alla tua foto'; end if;
  delete from public.challenge_votes where entry = p_entry and partecipante = v_io;
  if not found then insert into public.challenge_votes (entry, partecipante) values (p_entry, v_io); end if;
end
$$;

-- Parole del giorno ----------------------------------------------------------------------------------
create or replace function public.ho_usato_parola(p_parola text)
returns void language sql volatile security definer set search_path = public, extensions
as $$ insert into public.word_uses (partecipante, parola) values (public._partecipante(), p_parola) on conflict do nothing $$;

create or replace function public.conferma_parola(p_chi uuid, p_parola text)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  if p_chi = v_io then raise exception 'serve la conferma di un altro'; end if;
  update public.word_uses set confermato_da = v_io where partecipante = p_chi and parola = p_parola;
  if not found then raise exception 'non l''ha usata'; end if;
end
$$;

-- Bingo -----------------------------------------------------------------------------------------------
/** La cartella si fissa la prima volta (25 caselle diverse) e poi resta quella. */
create or replace function public.mia_cartella_bingo(p_caselle text[])
returns text[] language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante(); v text[];
begin
  select caselle into v from public.bingo_cards where partecipante = v_io;
  if found then return v; end if;
  if cardinality(p_caselle) <> 25 or (select count(distinct x) from unnest(p_caselle) x) <> 25 then
    raise exception 'la cartella deve avere 25 caselle diverse';
  end if;
  insert into public.bingo_cards values (v_io, p_caselle);
  return p_caselle;
end
$$;

create or replace function public.segna_bingo(p_casella int, p_segnato boolean)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  if p_casella not between 0 and 24 then raise exception 'casella inesistente'; end if;
  if p_segnato then
    insert into public.bingo_marks (partecipante, casella) values (v_io, p_casella) on conflict do nothing;
  else
    delete from public.bingo_marks where partecipante = v_io and casella = p_casella;
  end if;
end
$$;

/** Le 12 linee del bingo (5 righe, 5 colonne, 2 diagonali) complete per ogni partecipante, con il momento in cui si sono chiuse. */
create or replace function public._linee_bingo()
returns table (partecipante uuid, chiusa_il timestamptz) language sql stable security definer set search_path = public, extensions
as $$
  with linee(n, pos) as (
    select r, array(select r * 5 + c from generate_series(0, 4) c) from generate_series(0, 4) r
    union all select 5 + c, array(select r * 5 + c from generate_series(0, 4) r) from generate_series(0, 4) c
    union all select 10, array[0, 6, 12, 18, 24]
    union all select 11, array[4, 8, 12, 16, 20]
  )
  select m.partecipante, max(m.il)
  from linee l join public.bingo_marks m on m.casella = any (l.pos)
  group by m.partecipante, l.n
  having count(*) = 5
$$;

-- Colonna sonora ---------------------------------------------------------------------------------------
create or replace function public.proponi_brano(p_paese text, p_giorno int, p_titolo text, p_artista text, p_perche text)
returns uuid language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.songs_proposed (partecipante, paese, giorno, titolo, artista, perche)
  values (public._partecipante(), p_paese, p_giorno, trim(p_titolo), trim(p_artista), coalesce(trim(p_perche), ''))
  returning id
$$;

create or replace function public.togli_brano(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  delete from public.songs_proposed where id = p_id and partecipante = public._partecipante();
  if not found then raise exception 'lo può togliere solo chi l''ha proposto'; end if;
end
$$;

create or replace function public.imposta_playlist(p_paese text, p_giorno int, p_link text)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  perform public._admin();
  if p_link is null or trim(p_link) = '' then
    delete from public.playlists where paese = p_paese and giorno = p_giorno;
    return;
  end if;
  if p_link !~ '^https://open\.spotify\.com/' then raise exception 'serve un link di Spotify (https://open.spotify.com/...)'; end if;
  insert into public.playlists values (p_paese, p_giorno, trim(p_link))
  on conflict (paese, giorno) do update set link = excluded.link;
end
$$;

-- Punteggi -------------------------------------------------------------------------------------------------
-- Timbro 10 · risposta giusta 5 · foto della sfida 15 + 2 per cuore · parola usata e confermata 10 · linea di bingo 50.
create or replace function public.punteggi()
returns table (id uuid, nome text, colore text, timbri int, quiz int, sfide int, parole int, bingo int, totale int, prima_linea timestamptz)
language plpgsql stable security definer set search_path = public, extensions
as $$
begin
  perform public._partecipante();
  return query
  with p as (
    select pa.id, pa.nome, pa.colore,
      10 * (select count(*) from public.checkins c where c.partecipante = pa.id)::int as timbri,
      5 * (select count(*) from public.quiz_answers q where q.partecipante = pa.id and q.giusta)::int as quiz,
      (select coalesce(sum(15 + 2 * (select count(*) from public.challenge_votes v where v.entry = e.id)), 0)
         from public.challenge_entries e where e.partecipante = pa.id)::int as sfide,
      10 * (select count(*) from public.word_uses w where w.partecipante = pa.id and w.confermato_da is not null)::int as parole,
      50 * (select count(*) from public._linee_bingo() l where l.partecipante = pa.id)::int as bingo,
      (select min(l.chiusa_il) from public._linee_bingo() l where l.partecipante = pa.id) as prima_linea
    from public.participants pa
  )
  select p.id, p.nome, p.colore, p.timbri, p.quiz, p.sfide, p.parole, p.bingo, p.timbri + p.quiz + p.sfide + p.parole + p.bingo, p.prima_linea
  from p order by 9 desc, p.nome;
end
$$;

-- Permessi e realtime ---------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array['public._annulla_checkin(public.activity)', 'public._linee_bingo()'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.check_in(text, boolean)', 'public.rispondi_quiz(text, int, boolean)', 'public.invia_sfida(text, text)',
    'public.cuore_sfida(uuid)', 'public.ho_usato_parola(text)', 'public.conferma_parola(uuid, text)',
    'public.mia_cartella_bingo(text[])', 'public.segna_bingo(int, boolean)', 'public.proponi_brano(text, int, text, text, text)',
    'public.togli_brano(uuid)', 'public.imposta_playlist(text, int, text)', 'public.punteggi()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

-- Foto delle sfide nel bucket privato "sfide" (solo su Supabase).
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('sfide', 'sfide', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
    on conflict (id) do nothing;
    execute $p$create policy "sfide: lettura partecipanti" on storage.objects for select to authenticated
      using (bucket_id = 'sfide' and public.current_participant_id() is not null)$p$;
    execute $p$create policy "sfide: caricamento partecipanti" on storage.objects for insert to authenticated
      with check (bucket_id = 'sfide' and public.current_participant_id() is not null)$p$;
    -- Si cancellano solo i file che nessuna sfida usa più (foto sostituite o registrazioni fallite).
    execute $p$create policy "sfide: pulizia orfani" on storage.objects for delete to authenticated
      using (bucket_id = 'sfide' and public.current_participant_id() is not null
        and not exists (select 1 from public.challenge_entries e where e.foto = name))$p$;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.checkins, public.challenge_entries, public.challenge_votes,
      public.word_uses, public.bingo_marks, public.songs_proposed, public.playlists;
  end if;
end
$$;

-- ===== 20261219000001_push.sql =====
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

-- ===== 20261220000001_album.sql =====
-- Fase 8: album condiviso. Copia ridotta nel bucket privato "album" (Supabase); originale sull'HP di Ciccio quando risponde.

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  autore uuid not null references public.participants (id) on delete cascade,
  percorso text not null unique,
  paese text check (paese in ('ny', 'mx')),
  giorno int check (giorno between 1 and 10),
  slug text references public.places (slug) on delete set null,
  scattata_il timestamptz,
  byte int not null default 0,
  stato_hp text not null default 'attesa' check (stato_hp in ('attesa', 'inviato')),
  creata_il timestamptz not null default now()
);

create table public.photo_hearts (
  foto uuid not null references public.photos (id) on delete cascade,
  partecipante uuid not null references public.participants (id) on delete cascade,
  primary key (foto, partecipante)
);

do $$
declare tab text;
begin
  foreach tab in array array['photos', 'photo_hearts'] loop
    execute format('alter table public.%I enable row level security', tab);
    execute format('revoke all on public.%I from anon, authenticated', tab);
    execute format('grant select on public.%I to authenticated', tab);
    execute format('create policy "lettura partecipanti" on public.%I for select to authenticated using (public.current_participant_id() is not null)', tab);
  end loop;
end
$$;

create or replace function public.aggiungi_foto(p_percorso text, p_paese text, p_giorno int, p_slug text, p_scattata_il timestamptz, p_byte int)
returns uuid language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.photos (autore, percorso, paese, giorno, slug, scattata_il, byte)
  values (public._partecipante(), p_percorso, p_paese, p_giorno, p_slug, p_scattata_il, greatest(coalesce(p_byte, 0), 0))
  returning id
$$;

create or replace function public.togli_foto(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  delete from public.photos f where f.id = p_id
    and (f.autore = v_io or coalesce((select is_admin from public.participants where id = v_io), false));
  if not found then raise exception 'la può togliere solo chi l''ha caricata (o l''admin)'; end if;
end
$$;

create or replace function public.cuore_foto(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare v_io uuid := public._partecipante();
begin
  if (select autore from public.photos where id = p_id) = v_io then raise exception 'non puoi mettere il cuore alla tua foto'; end if;
  delete from public.photo_hearts where foto = p_id and partecipante = v_io;
  if not found then insert into public.photo_hearts values (p_id, v_io); end if;
end
$$;

create or replace function public.segna_originale(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  update public.photos set stato_hp = 'inviato' where id = p_id and autore = public._partecipante();
  if not found then raise exception 'lo può segnare solo chi l''ha caricata'; end if;
end
$$;

/** Per il servizio dell'HP: la foto è di chi chiama ed è ancora in attesa dell'originale? */
create or replace function public.originale_atteso(p_id uuid)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select exists (select 1 from public.photos where id = p_id and stato_hp = 'attesa'
    and autore = public.current_participant_id())
$$;

/** Byte usati su Supabase: album più le foto delle sfide (stimate a 300 KB l'una, già ridotte allo stesso modo). */
create or replace function public.spazio_album()
returns bigint language plpgsql stable security definer set search_path = public, extensions
as $$
begin
  perform public._admin();
  return coalesce((select sum(byte) from public.photos), 0) + 300000 * (select count(*) from public.challenge_entries);
end
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.aggiungi_foto(text, text, int, text, timestamptz, int)', 'public.togli_foto(uuid)', 'public.cuore_foto(uuid)',
    'public.segna_originale(uuid)', 'public.spazio_album()', 'public.originale_atteso(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('album', 'album', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;
    execute $p$create policy "album: lettura partecipanti" on storage.objects for select to authenticated
      using (bucket_id = 'album' and public.current_participant_id() is not null)$p$;
    execute $p$create policy "album: caricamento partecipanti" on storage.objects for insert to authenticated
      with check (bucket_id = 'album' and public.current_participant_id() is not null)$p$;
    -- Si cancellano solo i file che nessuna foto dell'album usa più (foto tolte o caricamenti a metà).
    execute $p$create policy "album: pulizia orfani" on storage.objects for delete to authenticated
      using (bucket_id = 'album' and public.current_participant_id() is not null
        and not exists (select 1 from public.photos f where f.percorso = name))$p$;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.photos, public.photo_hearts;
  end if;
end
$$;

commit;
