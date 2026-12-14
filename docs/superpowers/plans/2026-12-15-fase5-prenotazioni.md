# Fase 5 – Prenotazioni con procedura guidata: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** chiunque dei 5 aggiunge voli, hotel, auto, escursioni o guide e biglietti con una procedura "una domanda per schermata":
- spiegazione di dove trovare il dato sulla conferma;
- allegato sempre visibile in alto;
- controlli automatici;
- domanda letta a voce e risposta dettabile;
- riepilogo da confermare.

Le prenotazioni influenzano l'itinerario: un volo fissa le date, un hotel fissa la base, un biglietto blocca la tappa. Sulla scheda del luogo compare "Già pagato".

**Architecture:**
- I **passi** di ogni tipo sono dati, in `src/prenotazioni/passi.ts`: domanda, spiegazione, campo, validatore. La procedura è un unico componente che li percorre.
- **Validatori** puri (`valida.ts`): PNR di 6 caratteri, codice volo (2 caratteri IATA + 1–4 cifre), orari HH:MM, date dentro la finestra del viaggio e coerenti tra loro.
- **Database:**
  - migrazione `20261217000001_prenotazioni.sql` con la tabella `bookings` (tipo, dati jsonb, fuso, giorno/paese collegati, slug del luogo collegato, allegato, creato_da);
  - RPC `salva_prenotazione` e `togli_prenotazione`, entrambe con registro in `activity`;
  - allegati su Supabase Storage, bucket privato `allegati` letto con URL firmati. La policy si scrive nella migrazione.
- **Voce:**
  - lettura con la Web Speech API, `speechSynthesis` con voce `it-IT`;
  - dettatura con `webkitSpeechRecognition` dove esiste. Altrimenti il microfono non compare e si scrive.
- **Effetti sull'itinerario**, calcolati sul client, nessuna riscrittura automatica:
  - volo: suggerisce data di inizio e ordine, con il pulsante "Usa queste date";
  - hotel: mostra la base in quei giorni nell'Itinerario;
  - biglietto con orario: lucchetto "Prenotato alle 10:30" sulla tappa del giorno.
- **Offline:** la lista delle prenotazioni e gli allegati già aperti vanno in cache (workbox, NetworkFirst su Storage).
- **Promemoria la sera prima:** la parte push è nella Fase 7. Qui si salva solo il dato.

**Spec:** §11, §17, §21.

## Global Constraints
- Tipi: `volo`, `hotel`, `auto`, `escursione`, `biglietto`.
- Passi:
  - **volo:** compagnia, codice volo, data, partenza (aeroporto + ora), arrivo (aeroporto + ora), PNR;
  - **hotel:** nome, indirizzo (ricerca Nominatim + conferma con un tocco), check-in, check-out, codice;
  - **auto:** noleggiatore, ritiro (luogo, data, ora), riconsegna, codice;
  - **escursione:** nome, luogo collegato (opzionale), data, ora, punto d'incontro, codice;
  - **biglietto:** luogo collegato, data, ora (opzionale), codice.
- Ogni prenotazione: allegato opzionale (PDF o immagine, max 10 MB) e note. Il fuso viene dal luogo o dall'aeroporto (tabella IATA ridotta: JFK, LGA, EWR, CUN, MID e i principali europei di partenza).
- Finestra del viaggio: da 2 giorni prima della partenza a 16 giorni dopo. Fuori finestra: avviso, ma si può salvare ("Sicuro? È fuori dalle date del viaggio").
- Indirizzo hotel con Nominatim, rispettandone la policy: al massimo 1 richiesta al secondo, ricerca solo al tocco su "Cerca" (non a ogni tasto), attribuzione OSM visibile.

## Review Focus
1. Allegato grande o di formato sbagliato: messaggio chiaro, nessun caricamento a metà.
2. Dettatura non disponibile (Firefox, iOS in certi casi): niente pulsante morto.
3. Tornare indietro nella procedura non deve perdere le risposte; uscire chiede conferma se ci sono dati.
4. Volo notturno (arrivo il giorno dopo): l'arrivo prima della partenza nello stesso giorno è un avviso, non un blocco.
5. Allegati privati: un URL firmato scaduto viene rinnovato in silenzio; mai URL pubblici.

---

### Task 1: Validatori e passi
- **Files:** `src/prenotazioni/{tipi,valida,passi,aeroporti}.ts` e i test.
- Test:
  - PNR `ABC12D` valido, `ABC12` no;
  - codice volo `AZ 610` / `az610` → `AZ610`, `B6123` valido, `123` no;
  - orario `9:05` → `09:05`, `25:00` no;
  - data fuori finestra → avviso, non errore;
  - check-out prima del check-in → errore;
  - fuso da `JFK` → `America/New_York`, da `CUN` → `America/Cancun`, da `MID` → `America/Merida`.

### Task 2: Database e allegati
- **Files:** `supabase/migrations/20261217000001_prenotazioni.sql`, `tests/db/prenotazioni.test.ts`.
- Contenuto della migrazione:
  - tabella `bookings`, solo lettura per i partecipanti;
  - RPC `salva_prenotazione(p_id uuid null, p_tipo, p_dati jsonb, p_allegato text null)` per creare o aggiornare, con registro;
  - `togli_prenotazione(p_id)` con registro, annullabile (nuovo ramo in `annulla`).
- Bucket `allegati` privato: lettura e scrittura solo per chi è collegato a un partecipante, percorso `<uuid>/<nome>`. Va scritto in un blocco `do` condizionato all'esistenza di `storage.buckets`, così PGlite non si rompe.
- Test:
  - salva e aggiorna, registro "Biagio ha aggiunto il volo AZ610";
  - annulla della rimozione;
  - nessuna scrittura diretta.

### Task 3: Procedura guidata
- **Files:** `src/pagine/{Prenotazioni,NuovaPrenotazione}.tsx`, `src/componenti/{Procedura,Microfono,AllegatoInAlto}.tsx` e i test.
- `/prenotazioni`: lista per giorno con icona del tipo, orario locale, codice copiabile e "Apri allegato"; pulsante "Aggiungi".
- `/prenotazioni/nuova`:
  - scelta del tipo (5 carte grandi);
  - un passo per schermata con barra di avanzamento, "Ascolta" (legge domanda e spiegazione) e microfono, se disponibile;
  - "Indietro" e "Avanti"; Avanti è disattivato se il dato non è valido, gli avvisi non bloccano;
  - riepilogo con "Modifica" per ogni riga, poi "Salva".
- Allegato: si carica al primo passo e resta in alto, in miniatura cliccabile.
- Test:
  - percorso completo di un volo con dati validi, poi `salva` chiamato con dati normalizzati;
  - PNR sbagliato blocca Avanti;
  - Indietro conserva le risposte;
  - microfono assente senza Web Speech;
  - allegato troppo grande → messaggio.

### Task 4: Effetti su itinerario e schede
- **Files:** `src/prenotazioni/effetti.ts` e il suo test; modifiche a `Itinerario.tsx`, `Giorno.tsx`, `Scheda.tsx`.
- `effetti(prenotazioni, impostazioni)` restituisce:
  - `{ dateSuggerite?: { dataInizio, ordine } }`, dal primo volo che arriva a JFK/LGA/EWR o a CUN;
  - `basiDaHotel: Map<giorno, nome>`;
  - `bloccate: Map<slug, { ora, codice }>`.
- Itinerario: banner "Il volo dice: partenza il 16/08, prima New York. Usa queste date". Giorno: lucchetto sulla tappa. Scheda: "Già pagato" con il codice.

### Task 5: Revisione finale
