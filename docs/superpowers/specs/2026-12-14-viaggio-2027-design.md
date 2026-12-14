# Viaggio 2027 – New York & Yucatán: documento di progetto

Data: 14/12/2026 · Autore delle decisioni: Ciccio (organizzatore) · Base di partenza: `SPEC-viaggio-ny.md` (questo documento la aggiorna e, dove diverge, prevale).
Riferimento tecnico e di contenuti: la web app `E:\Applicazioni Claude\viaggio-samhain\web` (struttura dei dati per luogo, scheda evento, audioguida, meteo, offline).

Legenda: **[deciso]** = scelto da Ciccio in conversazione · **[proposta di Claude]** = scelta fatta dal progettista e accettata implicitamente, correggibile · **[al costruttore]** = dettaglio lasciato a chi sviluppa.

---

## 1. Intento e perché

Cinque persone (Ciccio, la moglie Caterina, l'amico Biagio, la moglie Vanessa e la figlia **Aurora, 15 anni, liceo linguistico**) devono decidere insieme cosa vedere in un viaggio di circa 14 giorni (**4 a New York + 10 in Messico, penisola dello Yucatán**, trasferimenti esclusi), con partenza **15 o 16 agosto 2027**. Nulla è ancora prenotato.

L'app serve a:
1. far **votare** a tutti i luoghi in modo divertente;
2. trasformare i voti in un **itinerario condiviso** che si costruisce strada facendo (anche con voli, hotel ed escursioni man mano prenotati);
3. **accompagnare il viaggio** come faceva Samhain (scheda tappa, Naviga, audioguida, meteo), con giochi e contenuti che coinvolgano anche un'adolescente.

Deve essere **"wow"**: la prima apertura deve stupire.

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**
- Prima apertura spettacolare (trailer + accoglienza personale).
- Voto veloce e giocoso (swipe), completabile da tutti e 5.
- Itinerario generato dai voti, modificabile da tutti, aggiornato in tempo reale.
- Durante il viaggio: guida passo passo, audioguide, giochi, album, notifiche utili.
- Costo zero (salvo eventi straordinari, vedi §4).

**Non-obiettivi**
- Pubblicazione su Google Play / App Store.
- Uso da parte di persone esterne ai 5.
- Lingue diverse dall'italiano nell'interfaccia (lo slang/spagnolo/maya è contenuto didattico, non localizzazione).
- Prenotare o pagare dall'app.

**Anti-obiettivi (sarebbe un fallimento anche se "funziona")**
- Un'app noiosa o "da adulti" che Aurora non apre.
- Orari sbagliati per via dei fusi (soprattutto Quintana Roo vs Yucatán).
- Dati inseriti male nelle prenotazioni che rovinano l'itinerario.
- Perdere le foto del viaggio.
- Emoji nell'interfaccia finale (si usano icone Lucide e illustrazioni).

## 3. Pubblicazione e vincoli (approvati da Ciccio)

- **PWA** installabile da browser: Android (Chrome) e iPhone (Safari → "Aggiungi alla schermata Home"). Su iPhone si usa **solo installata** (serve per notifiche push e per non perdere i dati offline). **[deciso]**
- **Hosting**: GitHub Pages in **HTTPS**, deploy automatico con GitHub Actions. Il codice del repository è pubblico (piano gratuito): nessun segreto nel codice, i dati sono protetti da Supabase. **[deciso]**
- **Nessun account sviluppatore**, nessuna revisione store, nessuna dichiarazione speciale.
- **Costi**: GitHub Pages gratis; Supabase piano gratuito (no carta); TTS per le audioguide gratis o pochi euro una tantum; Tailscale gratis.

## 4. Approcci considerati

| # | Approccio | Pro | Contro |
|---|---|---|---|
| **1 – scelto** | React + Vite + TypeScript + Tailwind + Framer Motion, PWA su GitHub Pages; Supabase (Postgres, Realtime, Storage, Edge Functions) | Il migliore per animazioni "wow", molte schermate, tempo reale, upload, push; rispetta lo SPEC | Codice nuovo (Samhain si riusa come idee, non come codice); Supabase gratuito si sospende dopo 7 giorni di inattività |
| 2 | Estendere il codice vanilla JS di Samhain + Supabase | Audioguida/meteo/offline già provati | Samhain è solo consultazione: con voto, swipe, album, giochi e prenotazioni diventa ingestibile; animazioni più povere |
| 3 | React + Firebase | Nessuna sospensione, push FCM affidabile | Storage richiede piano Blaze con carta; diverge dallo SPEC |

**Scelto: 1** da Ciccio, dopo aver chiesto quale fosse il più funzionale alle decisioni prese e alla pubblicazione HTTPS su GitHub.

Accorgimenti per restare gratis **[proposta di Claude, accettata]**:
- **Contenuti statici** (foto dei luoghi, audioguide MP3, illustrazioni dei timbri, dati dei luoghi in JSON di partenza) stanno **nel repository su GitHub Pages**, non su Supabase. Supabase contiene solo dati dinamici.
- **Keep-alive**: un workflow GitHub Actions pianificato interroga Supabase ogni 3 giorni per evitare la sospensione.
- **Routing con hash** (`#/...`), perché GitHub Pages non gestisce le rotte SPA.

## 5. Accesso e identità

- **Link personale** per ciascuno dei 5, inviato da Ciccio su **WhatsApp**. Nessuna email, nessuna password. **[deciso]**
- Aprendo il link l'app riconosce la persona, crea una sessione persistente sul dispositivo e la saluta per nome ("Ciao Aurora"). Nessuno può votare al posto di un altro.
- Nomi visualizzati: **Ciccio, Caterina, Biagio, Vanessa, Aurora**. Ciccio è **admin** (gestione contenuti, generazione link).
- Meccanismo tecnico (es. token d'invito scambiato da una Edge Function con una sessione Supabase) **[al costruttore]**, con vincoli: niente email, link revocabile/rigenerabile dall'admin, sessione che sopravvive alla chiusura dell'app, Row Level Security che consente l'accesso solo ai 5.
- Se lo stesso link viene aperto su un secondo dispositivo (es. telefono + tablet) deve funzionare.

## 6. Stile grafico **[deciso: stile C "Cinema / pop"]**

Sostituisce lo stile "avorio e oro" dello SPEC.
- Sfondo molto scuro (`#0A0712` circa), foto a tutto schermo con sfumature scure, **titoli enormi condensati** (tipo Anton / Bebas) con **gradiente tramonto fucsia → arancio → turchese** (`#FF4FA0`, `#FFB13B`, `#28E0C8`), testo sans pulito (Inter).
- Card scorrevoli orizzontali in stile piattaforma di streaming, etichette pillola ("TOP 3", "IN STAGIONE").
- Micro-animazioni curate (Framer Motion): transizioni, timbri, contatori, carte dello swipe.
- Icone Lucide, nessuna emoji. Ogni giorno dell'itinerario ha una copertina "da locandina di film".
- Bozze di riferimento: `.superpowers/brainstorm/*/content/stile-grafico.html` (opzione C) e `voto-v2.html`.
- Font solo con licenza OFL, ospitati nel repo.

## 7. Flusso della prima apertura **[deciso]**

```
[Trailer ~60"] → [Chi sei + funzioni] → [Vota New York] → [Vota Messico] → [Classifica] → [Itinerario]
```

1. **Trailer di circa 1 minuto**: illustra l'app e le sue funzioni alternate all'anteprima dei luoghi con foto, prima New York poi Yucatán. Realizzato **come sequenza animata nell'app** (foto con effetto Ken Burns, titoli animati, passaggio NY → Messico), non come file video **[proposta di Claude]**: leggero, offline, aggiornabile. Saltabile e rivedibile dal menu. Eventuale musica: solo libera da diritti **[al costruttore]**.
2. **Chi sei + funzioni**: saluto per nome (dal link), scelta avatar/foto e colore, interruttori per notifiche (generali, parole del giorno, promemoria), audioguida preferita (Classica/Express), posizione per i check-in. Grafica a tema NY + Messico.
3. **Voto** di New York poi del Messico (vedi §8).

## 8. Votazione **[deciso: swipe]**

- Una **carta grande per luogo**: foto, zona, durata, costo, riquadro "Il lato di Aurora"; tocco sulla carta = scheda completa (galleria, video YouTube, dettagli).
- Gesti: **destra = mi piace** (poi compaiono **1–5 stelle**), **sinistra = salto**, **su = imperdibile**; tre pulsanti equivalenti sotto la carta.
- **Jolly imperdibile**: uno a testa (dallo SPEC) – un luogo che entra comunque nell'itinerario. **[al costruttore]** se uno per paese o uno in totale: proposta di Claude **uno per paese** (NY e Messico hanno itinerari distinti).
- Contatore "7 / 21", barra di avanzamento, **avatar dei 5** con chi ha finito; "Biagio ha votato 18/21".
- Si può tornare indietro e cambiare voto finché la votazione è aperta.
- **Voto segreto** attivabile dall'admin: risultati visibili solo quando tutti hanno finito (dallo SPEC).
- **Classifica** in tempo reale (o allo sblocco) con avatar dei votanti.
- Ristoranti/cibo si votano in una sezione separata "Da mangiare" (dallo SPEC), stesso meccanismo.
- Luoghi **fuori stagione o con avvertenze** per agosto mostrano un'etichetta (es. "IN STAGIONE" per squalo balena e tartarughe; avviso sargassum sulle spiagge della Riviera Maya; nota uragani).

## 9. Catalogo dei luoghi

- **New York**: elenco dello SPEC, **senza la voce "???"**, tolta da Ciccio **[deciso]**: 20 luoghi più 11 voci in "Da mangiare".
- **Messico**: `CHECKLIST-luoghi-messico.md` (60 voci in 7 sezioni A–G). **[deciso] Vanno al voto tutte e 60.**
- **Rivedere e cambiare i voti [deciso]**: nell'app c'è una vista dei luoghi votati, con i voti propri e, se il voto non è segreto, quelli di tutti. Serve a farsi un'idea di cosa si può vedere. Ogni voto si può **cambiare in qualsiasi momento**, anche dopo la prima passata. **[proposta di Claude]** Se l'itinerario esiste già, un cambio di voto non lo riscrive da solo: l'app avvisa "i voti sono cambiati" e propone di rigenerare i giorni interessati. La voce 6 resta "Nuotata con lo squalo balena" (è snorkeling, la scheda lo spiega). **[deciso]**
- Scheda di ogni luogo (ispirata all'evento di Samhain): galleria foto con crediti, descrizione breve con curiosità, 1–3 video YouTube incorporati, zona, durata, costo indicativo, orari, link biglietti, posizione, consigli pratici, "da sapere" (storia, leggende, aneddoti), **"Il lato di Aurora"**, audioguide, quiz, sfida fotografica, brani della colonna sonora collegati, fuso orario.
- **Foto**: solo Wikimedia Commons (con attribuzione e licenza) o API Unsplash/Pexels. Nessuna immagine da siti terzi. Le foto sono scaricate, ridimensionate e servite da GitHub Pages.
- **"Il lato di Aurora"** **[deciso]**: riquadro in ogni scheda, visibile a tutti, titolo fisso "Il lato di Aurora", tono leggero/ironico, richiami a serie, film, musica, social (es. scalinata del Met – Gossip Girl; caserma dei Ghostbusters; il punto e l'ora per lo scatto al cenote Suytun).
- **Pannello admin** (solo Ciccio): modifica contenuti, ordine, attivazione/disattivazione luoghi, voto segreto, link d'invito.

## 10. Itinerario generato

**Input**: classifica, jolly, giorni (4 NY + 10 Messico), data di inizio (15 o 16/08/2027, modificabile), ritmo (rilassato/medio/intenso), prenotazioni già inserite.

**Ipotesi di partenza [proposte di Claude, accettate]**
- Ordine: **prima New York, poi Messico** (volo interno NY → Cancún, rientro da Cancún), modificabile.
- Spostamenti: a piedi + metro a NY; **auto a noleggio** in Messico.
- **Basi in Messico proposte dall'app** in base a dove si concentrano i luoghi più votati (es. Playa del Carmen / Tulum / Valladolid), con notti per base; Holbox o Bacalar valgono una notte dedicata se votati.

**Output**: giorni con mattina/pomeriggio/sera; luoghi raggruppati per zona (campo `zone` della checklist); ristoranti votati vicino alle tappe del momento giusto; tempo di spostamento stimato tra tappe; copertina per ogni giorno.

**Modifiche [deciso: tutti e 5 liberamente]**
- Drag & drop, modifiche in tempo reale per tutti.
- **[proposta di Claude, accettata]**: ogni modifica genera una notifica discreta ("Vanessa ha spostato Coney Island a giovedì"); il **registro attività** ha il tasto **Annulla** per ogni modifica; in caso di modifica simultanea dello stesso giorno vince l'ultima e l'altro viene avvisato.

L'algoritmo di generazione (euristica di raggruppamento, pesi stelle/imperdibile/jolly, gestione del ritmo) **[al costruttore]**, con il vincolo che sia spiegabile ("Chichén Itzá è qui perché 4 su 5 l'hanno votata imperdibile").

## 11. Prenotazioni con procedura guidata **[deciso, versione 2]**

Sezione unica per voli, hotel, auto, escursioni/guide, biglietti. Qualsiasi dei 5 può aggiungere.
1. Scelta del **tipo**; ogni tipo ha la sua sequenza di passi.
2. **Una domanda per schermata** con spiegazione di dove trovare il dato sulla conferma (es. "codice del volo: 2 lettere + numeri, accanto al logo", "PNR: 6 caratteri, *Booking reference*"); l'**allegato** (PDF o screenshot) resta visibile in alto mentre si compila.
3. **Controlli automatici**: formati (PNR, codici volo, orari), date coerenti con il viaggio e tra loro, indirizzo hotel scelto da ricerca su mappa e confermato con un tocco.
4. **Guida vocale**: ogni passo si può ascoltare; le risposte si possono **dettare** al microfono (Web Speech; se non disponibile si scrive).
5. **Riepilogo finale** da confermare prima del salvataggio.

Effetti sull'itinerario: un volo fissa giorni e ordine NY/Messico; un hotel fissa la base di quei giorni e l'app ridistribuisce le tappe; un biglietto con orario blocca la tappa; la scheda del luogo mostra "Già pagato". Documenti **scaricabili offline**; **promemoria la sera prima** con codice prenotazione. Lettura automatica dei PDF: esclusa per ora.

## 12. Audioguide **[deciso]**

- Due versioni per luogo: **Classica** (3–5 min: storia, curiosità, cosa guardare) ed **Express** (~90 s, aneddoti curiosi e divertenti). Scelta nel player; preferenza predefinita nelle impostazioni.
- **Voce naturale da audioguida professionale [deciso da Ciccio, 14/12]**: niente voce robotica come in Samhain. Prima di generare tutto, Ciccio ascolta 2–3 campioni dello stesso testo con servizi diversi e sceglie.
- Audio **generato in anticipo** con un TTS di qualità in italiano e servito come MP3 da GitHub Pages. Fallback: Web Speech API (con la nota che su iPhone si ferma a schermo spento). Servizio TTS **[al costruttore]**, spesa massima pochi euro.
- Player: play/pausa, avanzamento, velocità, trascrizione; mini-player persistente come in Samhain; **download offline** prima della partenza.

## 13. Colonna sonora **[deciso]**

- Per ogni giorno e trasferimento: scaletta di 10–15 brani legati al luogo, con una riga sul perché e il tasto **"Apri su Spotify"** (link di ricerca o al brano).
- Ciccio crea le playlist su Spotify dalla lista e incolla il link nell'app → tasto "Ascolta la playlist del giorno". Nessuna integrazione con l'API Spotify.
- Aurora (e tutti) possono **proporre brani**.
- Nessun testo di canzoni riprodotto nell'app.

## 14. Giochi e coinvolgimento

- **Passaporto con timbri [deciso]**: pagine NY e Messico; al check-in ("ci siamo", visibile a tutti) compare un **timbro illustrato** del luogo con animazione; verifica di prossimità se la posizione è attiva (altrimenti fiducia); classifica timbri e traguardi (es. "Esploratore dei cenote" = 5 cenote).
- **Sfide e quiz [deciso]**: 3 domande dopo ogni audioguida; **sfida fotografica** per tappa (foto caricata nell'album, votata dagli altri); **bingo di viaggio** con cartella per tutto il viaggio (vince la prima riga). Punti in un'unica classifica.
- **Parola del giorno [deciso + estensione]**: slang americano a NY, spagnolo messicano o maya yucateco in Messico, con pronuncia vocale ed esempio. Usarla davvero = sfida con punti, confermata da un altro. Per Aurora (linguistico): **notifiche push a sorpresa 2–4 al giorno** in orari casuali ragionevoli (mai di notte né durante un'audioguida), **legate al luogo** in cui ci si trova (mercato → contrattare, ristorante → ordinare); disattivabili per persona.
- **Conto alla rovescia + curiosità del giorno [deciso]**: in home, foto di sfondo che cambia (NY/Messico), curiosità che apre la scheda del luogo, promemoria a chi non ha finito di votare.

## 15. Album condiviso **[deciso]**

- Album per tappa e per giorno, caricamento dal telefono, cuori; le foto delle sfide entrano automaticamente.
- **Doppio salvataggio [deciso]**:
  - **copia ridotta su Supabase Storage** (visibile subito a tutti, anche se l'HP è spento);
  - **originale in alta qualità sul server HP Lab** di Ciccio, raggiungibile da internet in HTTPS tramite **Tailscale Funnel** (gratuito, nessuna porta aperta, nessun dominio).
- Se l'HP non è raggiungibile, l'originale resta in coda sul telefono e viene inviato quando torna disponibile (o resta almeno la copia ridotta) **[al costruttore il dettaglio]**.
- Download dell'archivio completo a fine viaggio.
- Vincolo: l'HP deve restare acceso e connesso ad agosto 2027. Il servizio di ricezione sull'HP (endpoint di upload autenticato, salvataggio su disco) **[al costruttore]**; il repository resta sul PC, l'HP ospita solo il servizio.

## 16. "Il nostro viaggio" – riepilogo finale **[deciso]**

Filmato animato di ~1 minuto in stile "Wrapped", stessa grafica del trailer: km percorsi, tappe, timbri, vincitori di quiz/bingo/parole, foto più votata di ogni giorno, canzone del viaggio, "pagella" ironica per ciascuno dei 5. Rivedibile ed **esportabile come video** da condividere su WhatsApp (generazione nel browser **[al costruttore]**).

## 17. Fusi orari **[deciso]**

- Ogni tappa/prenotazione ha il suo fuso IANA; orari, notifiche, conto alla rovescia e promemoria sono sempre nell'**ora locale del luogo**:
  - New York `America/New_York` (ad agosto −6 h dall'Italia);
  - Quintana Roo `America/Cancun` (Cancún, Riviera Maya, Tulum, Bacalar, Holbox: −7 h);
  - Yucatán `America/Merida` (Valladolid, Chichén Itzá, Izamal, Río Lagartos, Mérida: −8 h). Il Messico non ha più l'ora legale dal 2022.
- **Push a tutti per cambiare l'ora sugli orologi** come promemoria a ogni cambio di fuso: all'arrivo a NY, all'arrivo a Cancún, all'ingresso/uscita dallo stato dello Yucatán (in base all'itinerario e, se attiva, alla posizione), al rientro in Italia. Es.: "Benvenuti nello Yucatán: gli orologi vanno indietro di un'ora".

## 18. Modalità "In viaggio" (dallo SPEC, con decisioni)

- "Prossima tappa" con conto alla rovescia, meteo all'ora della visita (Open-Meteo, come Samhain), check-in, avvio audioguida, sfida e quiz.
- **Mappe [deciso]**: il tasto "Portami lì" apre **Google Maps** (o Apple Maps su iPhone). Nell'app una mappa del giorno online (MapLibre/Leaflet con tile OSM, solo uso normale). **Mappe offline solo su richiesta**: **[proposta di Claude]** pulsante "Mappa offline" che guida a salvare l'area della base in Google Maps (funzione offline di Google Maps), senza scaricare tile OSM in massa.
- Tema scuro coerente con lo stile C.

## 19. Notifiche push

Web Push (VAPID) inviato da **Supabase Edge Functions** + cron. Su iPhone solo con app installata. Tipi: modifiche itinerario, promemoria voto, parole del giorno a sorpresa, promemoria prenotazioni la sera prima, cambio fuso orario, check-in degli altri, sfide. Ogni tipo disattivabile per persona.

## 20. Altro (dallo SPEC)

Commenti per luogo; registro attività (con Annulla); presenza online (chi è connesso); sezione Messico con la stessa struttura di NY (non più "fase successiva": il voto del Messico fa parte del primo flusso).

## 21. Modello dati (aggiornato, indicativo)

Dallo SPEC: `participants` (+ `nickname`, `avatar`, `color`, `invite_token_hash`, preferenze), `places` (+ `country` NY/MX, `timezone`, `season_flags`, `aurora_note`), `place_media`, `audioguides` (+ `version` classica/express), `votes` (stelle, flag must/skip, unica per luogo+partecipante), `jokers` (uno per paese per partecipante), `comments`, `itinerary` (+ `locked_by_booking`), `checkins`, `activity` (+ dati per Annulla).
Nuove: `bookings` (tipo, campi per tipo, fuso, allegato, creato da), `songs` (giorno/luogo, titolo, artista, perché, link, proposto da), `playlists` (giorno, link Spotify), `quiz_questions` / `quiz_answers`, `challenges` / `challenge_entries`, `bingo_cards`, `words` (lingua, testo, pronuncia, esempio, contesto luogo), `photos` (url ridotta, url originale HP, stato invio, tappa, autore, cuori), `push_subscriptions`, `points` (o vista aggregata), `settings` (voto segreto, date, ritmo).
Contenuti dei luoghi preparati come file JSON nel repo (come `docs/contenuti` di Samhain) e caricati nel database con uno script di seed.

## 22. Produzione dei contenuti

Claude prepara per ogni luogo: descrizione, consigli, "da sapere", "Il lato di Aurora", audioguida Classica ed Express, 3 domande di quiz, sfida fotografica, brani collegati, parole del giorno contestuali, foto con licenza e crediti, video YouTube, dati pratici (orari, prezzi, link ufficiali) **da verificare** prima della partenza (prezzi e orari 2027).

## 23. Ordine di sviluppo [proposta di Claude]

1. Progetto, deploy GitHub Pages, Supabase, link personali, keep-alive.
2. Catalogo + schede luogo con stile C (contenuti NY + Messico selezionati).
3. Trailer + "chi sei" + voto a swipe realtime + classifica.
4. Generatore itinerario + modifica condivisa + registro/Annulla + mappe.
5. Prenotazioni con procedura guidata.
6. Audioguide (script, TTS, player, offline).
7. Push (fusi, parole, promemoria), giochi (passaporto, quiz, sfide, bingo), colonna sonora, conto alla rovescia.
8. Album con doppio salvataggio (Supabase + HP via Tailscale Funnel).
9. Modalità "In viaggio" e riepilogo finale.

Il voto deve essere disponibile **presto** (mesi prima di agosto), quindi le fasi 1–3 hanno priorità.

## 24. Scelte fatte dopo la revisione [proposte di Claude]

1. **Link personale su iPhone**: su iPhone l'app installata ha una memoria separata da Safari, quindi il link aperto in Safari non basta. Flusso: il link apre una pagina di benvenuto con le istruzioni "Aggiungi alla schermata Home" e mostra un **codice personale di 6 caratteri**; al primo avvio dall'icona l'app chiede il codice (o di incollare il link) e poi resta collegata. Su Android il link funziona direttamente. Se WhatsApp apre il link nel suo browser interno, la pagina invita ad aprirlo in Safari/Chrome.
2. **Spazio dell'album su Supabase**: copia ridotta a circa 1600 px lato lungo, circa 300 KB, cioè circa 3.000 foto in 1 GB. Il pannello admin mostra lo spazio usato e avvisa all'80%. Nessuna cancellazione automatica. La copia su Supabase è quella garantita. L'originale sull'HP è "il prima possibile": resta in coda sul telefono finché l'HP non risponde.
3. **Server HP come fase separata**: l'album funziona da subito solo con Supabase. L'invio degli originali all'HP è una fase a sé (§23, punto 8), aggiungibile senza toccare il resto.
4. **Notifiche "legate al luogo"**: su iPhone un'app installata dal browser non può leggere la posizione in background. Le notifiche a sorpresa e quelle di cambio fuso orario si programmano quindi **in base all'itinerario** (la tappa prevista in quell'ora). Quando l'app è aperta e la posizione è attiva, si usa la posizione vera per correggere, per esempio per il passaggio Quintana Roo → Yucatán.
5. **Contenuti in due livelli**:
   - per il **voto** servono, per tutti i luoghi, foto, descrizione breve, dati pratici e "Il lato di Aurora": si producono subito, così il voto si apre presto;
   - audioguide, quiz, sfide e brani si producono **solo per i luoghi che entrano nell'itinerario**, dopo il voto.
6. **Regole del voto**:
   - punteggio di ogni persona per ogni luogo: stelle da 1 a 5, imperdibile = 6, salto = 0;
   - classifica per somma, a parità vince chi ha più "imperdibile";
   - il jolly (uno per paese) fa entrare comunque il luogo nell'itinerario;
   - voto segreto spento all'inizio, attivabile dall'admin;
   - l'admin può chiudere e riaprire la votazione.
7. **Pronuncia delle parole del giorno**: le parole in inglese e spagnolo hanno audio preparato prima, con una voce madrelingua di quella lingua. Il maya yucateco non ha voci sintetiche: si usa la voce spagnola più la pronuncia scritta "all'italiana".
8. **Licenze**: Claude prepara crediti e licenze di ogni foto, come in Samhain (`docs/licenze`). I video si incorporano da YouTube. La musica si linka a Spotify, senza riprodurla né copiarla.

## 25. Da chiarire / lasciato al costruttore

- **Da Ciccio**: niente in sospeso. Messico: tutte e 60 le voci. New York: voce "???" tolta.
- **Al costruttore**: meccanismo esatto del link personale; algoritmo dell'itinerario; scelta TTS; servizio di upload sull'HP; generazione del video finale; musica del trailer (solo libera da diritti); dettagli dell'offline (service worker, cache audio/foto/documenti).
