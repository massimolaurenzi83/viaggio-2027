# NYC × Mexico 2027

Web app (PWA) per il viaggio di agosto 2027 a New York e nello Yucatán: voto dei luoghi, itinerario condiviso, guida in viaggio.
Progetto completo: `docs/superpowers/specs/2026-12-14-viaggio-2027-design.md`. Piani per fase: `docs/superpowers/plans/`.

## Com'è fatta
- **Frontend**: React + Vite + TypeScript + Tailwind + Framer Motion, pubblicato su **GitHub Pages** (indirizzi con `#/`).
- **Dati**: **Supabase**. Ogni telefono entra con una sessione anonima; il link personale la collega a uno dei 5 partecipanti (`supabase/migrations/`).
- **Pubblicazione**: automatica a ogni push su `main` (`.github/workflows/pubblica.yml`).
- **Sveglia**: ogni 3 giorni una chiamata tiene attivo il progetto Supabase gratuito, da due parti:
  - GitHub Actions (`.github/workflows/sveglia-supabase.yml`): GitHub però **disattiva le azioni pianificate dopo 60 giorni senza commit**;
  - per questo c'è anche una riga nel `crontab` del server HP (`scripts/sveglia-hp.sh`), che non scade: ogni giorno alle 9:17, 15:17 e 21:17, perché l'HP di notte è spento e cron non recupera le chiamate perse.
  Se Supabase va comunque in pausa, si riattiva gratis dal suo pannello.

## Come si lavora
- Il repository vero è su questo PC: le modifiche si fanno solo qui.
- Installazione, test e build si fanno sul **server HP Lab**:
  ```
  bash scripts/hp.sh "npm install"
  bash scripts/hp.sh "npx vitest run"
  bash scripts/hp.sh "npm run build"
  ```
  Lo script copia il progetto in `~/progetti/viaggio-2027` sull'HP ed esegue lì il comando. Se `npm install` cambia `package-lock.json`, va riportato sul PC.
- **Icona** (timbro "New York • Yucatán • 2027"): si modifica `public/icona.svg`, poi sull'HP
  `PLAYWRIGHT_CORE=~/strumenti/scatti/node_modules/playwright-core/index.js node scripts/icona-png.mjs && npm run icone`
  e si riportano sul PC i PNG e `favicon.ico` di `public/`.

## Link personali
- `node scripts/genera-inviti.mjs` genera i link di tutti e 5; `node scripts/genera-inviti.mjs Aurora` solo quello di Aurora.
- Rigenerare un link scollega i telefoni che usavano quello vecchio.
- Lo script legge `.env.local` (mai nel repository): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_URL`.

## Variabili
- GitHub → *Settings → Secrets and variables → Actions → Variables*: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (la chiave anon è pubblica per natura).
- La chiave `service_role` resta solo in `.env.local` sul PC.
