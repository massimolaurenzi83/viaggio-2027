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
