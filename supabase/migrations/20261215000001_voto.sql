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
