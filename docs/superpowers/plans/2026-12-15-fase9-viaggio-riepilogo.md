# Fase 9 – Modalità "In viaggio" e "Il nostro viaggio": piano di implementazione

> **Per chi esegue:** SOTTO-SKILL RICHIESTA: superpowers:executing-plans.

**Obiettivo:** durante il viaggio la Home porta alla "Prossima tappa" (conto alla rovescia, meteo all'ora della visita, Portami lì, timbro/audioguida/quiz/sfida dalla scheda, mappa offline guidata); a fine viaggio un filmato "Wrapped" di ~1 minuto con numeri, vincitori, foto più votate e pagelle, esportabile come video per WhatsApp.

**Spec:** §16, §18.

## Architettura
- `src/viaggio/oggi.ts`: `giornoDiViaggio(ora, imp)` → `{ paese, giorno } | 'prima' | 'dopo'` (data locale del paese); `ORARI_MOMENTO` (mattina 09:30, pomeriggio 14:30, sera 19:30, ora locale); `prossimaTappa(voci, imp, ora)` → tappa successiva con il suo istante (fuso del luogo, `zonedTime`).
- `src/viaggio/meteo.ts`: Open-Meteo `forecast?hourly=temperature_2m,precipitation_probability,weather_code&timezone=<fuso>`; `meteoAllOra(risposta, istante)`; icona/testo per i codici WMO; copia locale (offline mostra l'ultima).
- `src/pagine/InViaggio.tsx` (`/in-viaggio`): prima del viaggio "Mancano N giorni"; durante: Prossima tappa (countdown, meteo, Portami lì, Apri la scheda), poi le altre del giorno; "Mappa offline" (istruzioni Google Maps per l'area della base); dopo: invito a "Il nostro viaggio". Home: durante il viaggio un riquadro grande "Prossima tappa".
- `src/riepilogo/statistiche.ts`: `statistiche({ voci, giochi, album, persone })` → km (somma delle distanze tra tappe consecutive di ogni giorno + voli NY↔Cancún stimati), tappe, timbri, vincitori (quiz, bingo, parole, punti totali), foto più votata per giorno, canzone del viaggio (brano con più proposte o il primo), pagelle (regole ironiche deterministiche).
- `src/pagine/IlNostroViaggio.tsx` (`/il-nostro-viaggio`): diapositive animate stile trailer, avanzamento automatico ~1 min, tocco per avanti/indietro; "Salva il video": le stesse diapositive disegnate su `<canvas>` 1080×1920 e registrate con `MediaRecorder` (mp4 se supportato, altrimenti webm), poi `navigator.share({ files })` o download.

## Punti di attenzione per la revisione
1. Mezzanotte e fusi: alle 00:30 a Cancún è già il giorno dopo anche se in Italia no.
2. Nessuna tappa oggi / itinerario vuoto: messaggio chiaro, non pagina vuota.
3. Meteo senza rete o previsioni oltre 16 giorni: niente meteo, nessun errore.
4. Riepilogo con pochi dati (nessuna foto, nessun quiz): diapositive saltate, non vuote.
5. iPhone senza MediaRecorder mp4: messaggio "video non disponibile su questo telefono" e il filmato resta guardabile.

### Task 1: oggi/prossima tappa + meteo (test prima)
### Task 2: pagina In viaggio + riquadro in Home
### Task 3: statistiche e pagelle (test prima)
### Task 4: filmato e video
