# Fase 4 – Itinerario generato, modifiche condivise e mappe: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** dai voti nasce l'itinerario giorno per giorno (4 giorni a NY, 10 in Messico), con mattina, pomeriggio e sera, i luoghi raggruppati per zona, i cibi votati vicino alle tappe e una copertina "da locandina" per ogni giorno. Tutti e 5 lo modificano in tempo reale: c'è un registro delle attività con "Annulla" e ogni giorno ha la sua mappa.

**Architecture:**
- Il **generatore** è una funzione pura in TypeScript (`src/itinerario/genera.ts`), testabile e spiegabile, che gira nel browser di chi preme "Genera".
- Il risultato si salva su Supabase con una migrazione `20261216000001_itinerario.sql`:
  - tabelle `itinerary_items`, `itinerary_settings` e `activity`;
  - RPC `security definer` che scrivono sempre anche il registro.
- Realtime su `itinerary_items` e `activity` per aggiornamenti e notifiche discrete.
- La mappa del giorno usa Leaflet con tile OSM (uso normale, niente scaricamento in massa); "Portami lì" apre Google Maps, o Apple Maps su iPhone.

**Spec:** §10, §17, §18 (mappe), SPEC-viaggio-ny §3.

## Global Constraints
- Input del generatore:
  - classifica di ogni paese (punteggi, imperdibili, jolly);
  - giorni: NY 4, Messico 10;
  - data di inizio: 15/08/2027, modificabile (anche 16);
  - ritmo rilassato, medio o intenso;
  - ordine: prima NY poi Messico, modificabile.
- Si genera solo quando la classifica del paese è visibile (voto non segreto, oppure completo) **[proposta di Claude]**: così non si rivelano voti segreti.
- I jolly entrano sempre. Poi, in ordine di punteggio, entrano i luoghi finché le giornate sono piene secondo il ritmo:
  - rilassato: 2 tappe al giorno;
  - medio: 3;
  - intenso: 4.
  - Le tappe da mezza giornata o più (durata ≥ 4 h, o in Messico `daCancun` ≥ 2 h) contano doppio.
- In Messico l'app propone le **basi** (Cancún/Riviera, Tulum, Valladolid, Mérida/Bacalar se votati) in base a dove si concentrano i luoghi scelti, con le notti per base. Un luogo con l'etichetta `lontano` entra solo se è nel ritmo o ha un jolly.
- Ogni tappa ha un **motivo** in chiaro: "4 su 5 l'hanno votata, 2 imperdibili", oppure "Jolly di Aurora".
- Modifiche:
  - chiunque riordina le tappe nel giorno (trascinandole) o le sposta in un altro giorno o momento (foglio "Sposta");
  - toglie o aggiunge un luogo;
  - ogni modifica finisce in `activity` con prima/dopo, e "Annulla" la ripristina;
  - in caso di modifiche simultanee vince l'ultima.
- Se i voti cambiano dopo la generazione: avviso "I voti sono cambiati" e proposta di rigenerare. Mai riscrivere da soli.
- Fusi: ogni giorno mostra il fuso del luogo (`America/New_York`, `America/Cancun`, `America/Merida`) e, quando cambia, una riga "Orologi indietro di un'ora".

## Review Focus
1. Due persone che spostano lo stesso luogo nello stesso momento: lo stato finale deve essere coerente (una sola copia del luogo) e l'altra persona viene avvisata.
2. "Annulla" di una modifica già superata da un'altra: si annulla solo se il luogo è ancora dove la modifica l'aveva messo; altrimenti messaggio "non più annullabile".
3. Pochi voti, o tutti salti: il generatore deve produrre giorni sensati (riempiti con i più votati, mai vuoti senza spiegazione).
4. Più jolly di quanti ne entrino nei giorni: avviso esplicito, nessun jolly perso in silenzio.
5. Il cambio della data di inizio sposta le date di tutti i giorni senza toccare le tappe.

---

### Task 1: Generatore (funzione pura)
**Files:**
- Create:
  - `src/itinerario/tipi.ts`;
  - `src/itinerario/durata.ts`, che legge "2 ore", "1 h 30 – 2 h", "3 – 4 ore" e "Una colazione o un pranzo" e restituisce minuti stimati;
  - `src/itinerario/genera.ts` e il suo test.

**Interfaces – produces:**
- `type Momento = 'mattina' | 'pomeriggio' | 'sera'`.
- `type Tappa = { slug: string; giorno: number; momento: Momento; ordine: number; motivo: string }`.
- `type Ritmo = 'rilassato' | 'medio' | 'intenso'`.
- `genera({ paese, giorni, ritmo, classifica: RigaClassifica[], luoghi: Luogo[] }): { tappe: Tappa[]; basi?: { nome: string; giorni: number[] }[]; esclusi: { slug: string; perche: string }[] }`.
- Algoritmo:
  1. Prende i candidati: jolly, poi i luoghi per punteggio (punteggio > 0).
  2. Calcola il peso di ogni candidato dalla durata.
  3. Raggruppa per vicinanza con un k-means semplice sulle coordinate, k = numero di giorni (NY) o di basi (MX), inizializzato in modo deterministico con i luoghi più votati.
  4. Assegna i gruppi ai giorni: in Messico in ordine geografico da Cancún verso ovest, così il viaggio è un percorso e non un ping-pong.
  5. Riempie mattina e pomeriggio con le tappe più lunghe e la sera con quelle serali (etichetta `orari-da-verificare`, oppure nomi come "spettacolo" o "Broadway"); i cibi vanno a pranzo o cena nel giorno con il centro più vicino.
  6. I luoghi in eccesso vanno in `esclusi`, con il perché.
- Deterministico: stessi dati, stesso risultato.
- Test:
  - i jolly entrano sempre;
  - il ritmo limita le tappe;
  - i luoghi vicini finiscono nello stesso giorno (dati finti con coordinate di due zone);
  - Broadway va di sera;
  - il cibo va nel giorno più vicino;
  - con classifica vuota l'esito è vuoto e `esclusi` è vuoto;
  - motivi in italiano;
  - durata: casi del parser.

### Task 2: Database dell'itinerario e registro
**Files:** `supabase/migrations/20261216000001_itinerario.sql`, `supabase/itinerario.test.ts` (PGlite).

- Tabelle:
  - `itinerary_settings(id = 1, data_inizio date default '2027-08-15', ritmo text default 'medio', ordine text default 'ny-mx', generato_il timestamptz, voti_al_momento jsonb)`;
  - `itinerary_items(id uuid, paese, giorno int, momento, slug, ordine int, motivo text, aggiornato_da uuid, aggiornato_il timestamptz, unique (paese, slug))`;
  - `activity(id bigserial, chi uuid, quando timestamptz, tipo text, testo text, dati jsonb, annullata bool)`.
- RPC, tutte con scrittura nel registro:
  - `salva_itinerario(p_paese, p_tappe jsonb)` sostituisce le tappe del paese; tipo `genera`;
  - `sposta_tappa(p_id, p_giorno, p_momento, p_ordine)` con testo "Vanessa ha spostato Coney Island a giovedì sera";
  - `togli_tappa(p_id)`;
  - `aggiungi_tappa(p_paese, p_slug, p_giorno, p_momento)`;
  - `riordina(p_paese, p_giorno, p_momento, p_ids uuid[])`;
  - `annulla(p_activity_id)`: ripristina `dati.prima` se lo stato attuale coincide ancora con `dati.dopo`, altrimenti errore `non più annullabile`;
  - `imposta_viaggio(p_data_inizio, p_ritmo, p_ordine)`.
- Lettura: `select` su `itinerary_items`, `itinerary_settings` e `activity` (ultime 100) per i partecipanti. Realtime su `itinerary_items` e `activity`.
- Test PGlite:
  - ogni RPC scrive nel registro;
  - "annulla" funziona e rifiuta se superato;
  - `unique (paese, slug)`;
  - nessuna scrittura diretta sulle tabelle.

### Task 3: Pagina Itinerario (`/itinerario/:paese`) e giorno (`/giorno/:paese/:n`)
**Files:**
- `src/pagine/Itinerario.tsx` e `Giorno.tsx`, con i test;
- `src/componenti/CopertinaGiorno.tsx`;
- `src/lib/useItinerario.ts`.

- **Itinerario**:
  - copertine orizzontali "da locandina", una per giorno: foto della tappa principale, "GIORNO 3", data (es. gio 19 agosto), titolo della zona e numero di tappe;
  - sopra: data di inizio, ritmo e ordine (modificabili) e il pulsante "Genera" / "Rigenera" (conferma se esiste già);
  - in Messico: striscia delle basi con le notti.
- **Giorno**:
  - mattina, pomeriggio e sera con le tappe (carta compatta: foto, nome, durata, motivo);
  - trascinamento per riordinare nello stesso momento (framer-motion `Reorder`);
  - pulsante "Sposta" (foglio con giorno e momento), "Togli" e "Aggiungi un luogo" (lista dei non inseriti, ordinata per punteggio);
  - riga del fuso;
  - "Portami lì" per ogni tappa.
- Notifica discreta (toast) quando arriva un'attività di un altro: "Vanessa ha spostato Coney Island a giovedì".
- Avviso "I voti sono cambiati": confronto tra `voti_al_momento` e la classifica attuale.
- Test:
  - copertine e date (15/08 → domenica 15 agosto 2027, giorno 2 = lunedì 16);
  - "Genera" chiama `salva_itinerario` con l'esito del generatore;
  - "Sposta" chiama `sposta_tappa`;
  - toast di un'attività altrui;
  - avviso dei voti cambiati.

### Task 4: Registro attività (`/attivita`) e mappa del giorno
**Files:** `src/pagine/Attivita.tsx`, `src/componenti/MappaGiorno.tsx` e i test; dipendenza `leaflet`.

- **Registro**: lista con avatar, testo, "3 min fa" e "Annulla" (disattivato se già annullata). Errore "non più annullabile" mostrato chiaro.
- **MappaGiorno**:
  - Leaflet con tile OSM e attribuzione "© OpenStreetMap";
  - segnaposti numerati nell'ordine della giornata e una linea tra le tappe;
  - caricata solo quando la sezione è visibile;
  - stile scuro: filtro CSS sulle tile;
  - se il caricamento fallisce: "Mappa non disponibile offline".
- `linkPortamiLi(luogo, os)`: Apple Maps su iOS (`maps.apple.com/?q=`), Google Maps altrove.
- Home: card "Itinerario" (prossimo giorno o "da generare").
- Test:
  - registro e Annulla;
  - `linkPortamiLi`;
  - la mappa riceve le tappe nell'ordine (Leaflet sostituito da un finto nei test).

### Task 5: Revisione finale
Revisione dell'intero ramo con il modello più capace, poi le correzioni.
