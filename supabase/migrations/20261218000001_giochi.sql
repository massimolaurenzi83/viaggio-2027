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
