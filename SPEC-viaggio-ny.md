# Viaggio New York & Messico 2027 – App condivisa

## Visione
Una web app mobile-first (PWA, installabile su Android e iPhone senza store) che sembri il **travel book di un'agenzia di viaggi di lusso**. Accompagna 5 persone in tre fasi:
1. **Scelta**: si sfogliano i luoghi, con foto, video e descrizioni, e si votano.
2. **Pianificazione**: dai voti nasce l'itinerario giorno per giorno.
3. **Viaggio**: sul posto l'app guida passo passo, con percorsi, mappa e audioguide (stile della mia app "Viaggio a Samhain").

Ogni modifica (voto, commento, cambio nell'itinerario) compare a tutti e 5 in tempo reale.

## Stile grafico
- Look editoriale premium, come una rivista di viaggio o il catalogo di un tour operator di fascia alta.
- Foto grandi a tutto schermo (hero), card con immagini e overlay sfumati, parallax leggero.
- Tipografia: un serif elegante per i titoli (es. Playfair Display / Cormorant) e un sans pulito per il testo (es. Inter).
- Palette sobria: avorio e nero, accenti oro; tema scuro per la modalità "in viaggio".
- Micro-animazioni curate (Framer Motion): transizioni tra schede, contatori dei voti animati.
- Icone coerenti (Lucide) e niente emoji nell'interfaccia finale.
- Ogni giorno dell'itinerario ha una sua copertina, come il capitolo di un libro.

## Stack
- Frontend: React + Vite + TypeScript + Tailwind + Framer Motion, configurato come PWA
- Hosting frontend: GitHub Pages (deploy automatico con GitHub Actions)
- Backend: Supabase (Postgres, Realtime, Auth con magic link, Storage per gli audio)
- Mappe: MapLibre o Leaflet con tile OpenStreetMap (gratuite)

## Funzionalità

### 1. Catalogo luoghi
- Scheda di ogni luogo:
  - galleria di foto
  - descrizione breve con curiosità
  - link a 1–3 video YouTube (incorporati)
  - zona, durata consigliata, costo indicativo, orari e link per i biglietti
  - posizione sulla mappa
- Ristoranti e street food in una sezione separata, "Da mangiare".
- **Foto**: solo immagini con licenza riutilizzabile, cioè Wikimedia Commons (con attribuzione) oppure le API di Unsplash/Pexels. Nessuna immagine copiata da siti terzi.
- Contenuti salvati nel database e modificabili da un piccolo pannello admin (solo io).

### 2. Votazione (5 partecipanti)
- Ognuno dà da 1 a 5 stelle a ogni luogo, oppure "imperdibile" / "salto".
- Ogni partecipante ha un "jolly imperdibile" a testa: un luogo che entra comunque nell'itinerario.
- Classifica in tempo reale con gli avatar di chi ha votato.
- Indicatore di completamento, es. "Marco ha votato 18/21".
- Si sbloccano i risultati quando tutti hanno votato (modalità "voto segreto" attivabile).

### 3. Itinerario generato
- Input: classifica dei voti, numero di giorni, data di inizio, ritmo (rilassato / medio / intenso).
- Output: un itinerario giorno per giorno con mattina, pomeriggio e sera:
  - i luoghi sono raggruppati per zona per ridurre gli spostamenti
  - i ristoranti votati sono inseriti vicino ai luoghi del momento giusto
  - il tempo di spostamento tra una tappa e l'altra è stimato (a piedi o con la metro)
- L'itinerario resta modificabile a mano (drag & drop), con le modifiche condivise in tempo reale.
- Il percorso del giorno è visibile sulla mappa.

### 4. Modalità "In viaggio" (passo passo)
- Mostra "Prossima tappa" con le indicazioni (apre Google Maps o Apple Maps).
- Check-in della tappa ("ci siamo") visibile a tutti.
- Avvia l'**audioguida** del luogo.

### 5. Audioguide (stile "Viaggio a Samhain")
- Ogni luogo ha un testo narrativo da ascoltare (2–5 minuti): storia, curiosità, cosa guardare.
- Audio generato in anticipo con un servizio TTS di qualità e salvato su Supabase Storage. Se l'audio manca, si usa come fallback la Web Speech API del browser.
- Player con play/pausa, avanzamento, velocità e trascrizione.
- Download offline prima della partenza, per usare le audioguide senza rete.
- Lingua: italiano.

### 6. Altro
- Commenti per ogni luogo
- Registro attività
- Si vede chi è online
- Sezione Messico (stessa struttura) in una fase successiva

## Modello dati (indicativo)
- `participants` (id, name, color, email, joker_item_id)
- `places` (id, trip, name, category, zone, description, lat, lng, duration_min, est_cost, hours, tickets_url)
- `place_media` (place_id, type: photo | video, url, credit, license, position)
- `audioguides` (place_id, script, audio_url, duration_sec)
- `votes` (place_id, participant_id, stars, flag: must | skip) – chiave unica (place_id, participant_id)
- `comments` (id, place_id, participant_id, text, created_at)
- `itinerary` (id, day, slot, place_id, position, travel_min_from_prev)
- `checkins` (place_id, participant_id, at)
- `activity` (id, participant_id, action, place_id, created_at)
- Row Level Security: accesso consentito solo ai 5 partecipanti; il ruolo admin può modificare i contenuti.

## Ordine di sviluppo
1. Schema Supabase + seed dei dati
2. Catalogo con le schede luogo (grafica curata da subito)
3. Votazione realtime
4. Generatore di itinerario + mappa
5. Audioguide (script, TTS, player, offline)
6. Modalità "In viaggio"

## Dati iniziali – New York

### Luoghi
- MoMA
- National Geographic Encounter
- Madame Tussauds
- Ground Zero / 9/11 Memorial
- Broadway (spettacolo)
- Wall Street / Toro
- Statua della Libertà / Ellis Island (traghetto)
- Upper East Side (Gossip Girl)
- Central Park (Friends)
- Caserma dei Ghostbusters
- Empire State Building
- Messa gospel ad Harlem
- Chinatown / Little Italy
- Ponte di Brooklyn
- Top of the Rock
- Rockefeller Center
- Times Square
- Coney Island
- Madison Square Garden
- Escape Room

### Cibo
- Burger Joint
- Virgil's BBQ
- Crumbl Cookies
- Raising Cane's
- Shake Shack
- Pizza
- Pastrami
- Dunkin' Donuts
- TGI Fridays
- Five Guys
- McDonald's
