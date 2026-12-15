# Messa in linea finale: i passaggi di Ciccio

Le cose da fare tu, in ordine. Le chiavi segrete non passano mai da Claude né dal repository.

## 1. Il database (2 minuti)
1. Apri Supabase → il progetto del viaggio → **SQL Editor** → **New query**.
2. Apri il file `supabase/da-applicare/fasi-2-9.sql`, copia tutto il contenuto e incollalo.
3. Premi **Run**. Deve finire con "Success. No rows returned".
   - Se compare un errore non è cambiato niente (è tutto in un'unica transazione): copia il messaggio a Claude.
   - Va eseguito **una sola volta**.

## 2. Le notifiche push (10 minuti)
Segui `docs/messa-in-linea-push.md`: variabile su GitHub, tre segreti su Supabase, pubblicazione della funzione `invia-push` e sveglia ogni 15 minuti.

## 3. Gli originali delle foto sul tuo HP (facoltativo, 15 minuti)
Segui `server-hp/album/README.md` (servizio sull'HP e Tailscale Funnel). Senza questo passaggio l'album funziona lo stesso: le foto restano in Supabase in versione ridotta.

## 4. La pubblicazione
Dici a Claude "pubblica": fa il push su GitHub e in pochi minuti l'app si aggiorna da sola sui telefoni.

## 5. Il test finale insieme
Sul tuo iPhone, dall'app installata da Safari:
- voto, itinerario, prenotazioni (con un allegato PDF), passaporto e giochi;
- album: carica 2 foto e scarica l'archivio;
- dettatura vocale nei campi di testo;
- "In viaggio" e "Il nostro viaggio" (anche "Salva il video");
- una notifica di prova.

## 6. I link agli altri 4
Solo dopo il test: Claude prepara i codici d'invito, tu li mandi.
