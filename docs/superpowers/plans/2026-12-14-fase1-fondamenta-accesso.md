# Fase 1 – Fondamenta e accesso con link personale: piano di sviluppo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** una PWA vuota ma già pubblicata su GitHub Pages, in stile "Cinema/pop", collegata a Supabase, in cui ciascuno dei 5 entra con il proprio link personale (o con il codice di 8 caratteri su iPhone) e viene salutato per nome.

**Architecture:** frontend React + Vite + TypeScript servito da GitHub Pages con indirizzi a hash (`#/...`). L'identità usa l'**accesso anonimo di Supabase**: ogni dispositivo ottiene una sessione anonima persistente, e la funzione SQL `redeem_invite(codice)` la collega a un partecipante. Le regole di accesso (RLS) consentono la lettura solo ai dispositivi collegati. I codici non stanno mai nel repository: li genera uno script sul PC con la chiave di servizio, che resta in `.env.local`.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, React Router v7 (`createHashRouter`), `vite-plugin-pwa`, `@supabase/supabase-js` v2, `lucide-react`, `@fontsource/anton`, `@fontsource-variable/inter`. Test: Vitest, Testing Library, jsdom, `@electric-sql/pglite` per i test SQL. Versioni: le correnti al momento dell'installazione.

**Spec:** `docs/superpowers/specs/2026-12-14-viaggio-2027-design.md` (sezioni 3, 4, 5, 6, 23 punto 1, 24 punto 1).

## Global Constraints

- Interfaccia **solo in italiano**; **nessuna emoji** nell'interfaccia, solo icone `lucide-react`.
- Colori dello stile C: sfondo `#0A0712`, superficie `#17112A`, fucsia `#FF4FA0`, arancio `#FFB13B`, turchese `#28E0C8`; gradiente titoli `linear-gradient(90deg,#FF4FA0,#FFB13B,#28E0C8)`. Titoli in Anton (maiuscolo), testo in Inter. Font ospitati nel progetto (fontsource), mai da CDN.
- Router **solo a hash** (`createHashRouter`). `base` di Vite = `/viaggio-2027/`.
- **Nessun segreto nel repository**, che è pubblico: niente chiave di servizio, niente codici d'invito, niente hash dei codici nelle migrazioni. Nel frontend solo `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
- Partecipanti, colori e ruolo (seed della migrazione): Ciccio `#FF4FA0` (admin), Caterina `#FFB13B`, Biagio `#28E0C8`, Vanessa `#8A5CFF`, Aurora `#FF7A3D`.
- Codice d'invito: 8 caratteri dall'alfabeto `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, mostrato come `XXXX-XXXX`. Link: `<APP_URL>#/invito/<CODICE senza trattino>`.
- Massimo **10 tentativi falliti all'ora** per dispositivo.
- **Lavoro pesante sul server HP** (istruzioni dell'utente): il repository resta sul PC, dove si fanno le modifiche. Installazione delle dipendenze, test e build si eseguono **sull'HP** tramite `scripts/hp.sh`. Sul PC non si esegue `npm install`.
- Commit con la riga finale `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Lo stesso link aperto su un secondo dispositivo**, o di nuovo sullo stesso: deve funzionare ogni volta, senza errori. Il test è in Task 2 (`redeem_invite collega più dispositivi allo stesso partecipante`).
2. **Il codice digitato a mano** con minuscole, spazi, trattino o incollato come link intero: deve essere riconosciuto. Il test è in Task 3 (`normalizzaCodice` / `estraiCodice`).
3. **Codice sbagliato ripetuto:** dopo 10 errori in un'ora deve comparire un messaggio chiaro, senza crash né schermata bianca. Il test SQL è in Task 2, la schermata in Task 5.
4. **Codice rigenerato (link revocato)** mentre un telefono ha ancora la sessione vecchia: l'app deve riportare alla schermata "Inserisci il tuo codice", senza crash. Test in Task 2 (`revoca_dispositivi`) e Task 4 (`caricaPartecipante restituisce null`).
5. **Supabase in pausa o niente rete al primo avvio:** deve comparire "Il server non risponde, riprova tra poco" con un tasto Riprova, non una schermata vuota. Il test è in Task 5.

---

### Task 1: Progetto, stile di base, PWA e lavoro sull'HP

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/router.tsx`, `src/stile.css`, `src/pagine/Home.tsx`, `src/componenti/TitoloGradiente.tsx`, `public/icona.svg`, `.gitignore`, `.env.example`, `scripts/hp.sh`, `vitest.config.ts`, `src/test/setup.ts`
- Test: `src/pagine/Home.test.tsx`

**Interfaces:**
- Produces: `router` (export da `src/router.tsx`, creato con `createHashRouter`); componente `TitoloGradiente({children, className?})`; script `scripts/hp.sh "<comando>"`, che sincronizza il progetto sull'HP ed esegue il comando in `~/progetti/viaggio-2027`.

- [ ] **Step 1: Inizializza git e i file di base.** `git init` nella cartella del progetto. In `.gitignore` metti: `node_modules`, `dist`, `.env*` (tranne `.env.example`), `.superpowers/`, `coverage`. In `.env.example` metti: `VITE_SUPABASE_URL=`, `VITE_SUPABASE_ANON_KEY=`, `SUPABASE_URL=`, `SUPABASE_SERVICE_ROLE_KEY=`, `APP_URL=`.
- [ ] **Step 2: Crea `scripts/hp.sh`.** Lo script deve:
  - usare l'host `hplab@${HP_HOST:-192.168.1.182}` con `ssh -F none -i ~/.ssh/hplab_ed25519 -o UserKnownHostsFile=~/.ssh/hplab_known_hosts`;
  - sull'HP, svuotare `~/progetti/viaggio-2027` **tranne `node_modules`** (con `find … -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +`);
  - inviare il progetto con `tar`, escludendo `node_modules`, `dist`, `.git`, `.env*`, `.superpowers`;
  - eseguire `cd ~/progetti/viaggio-2027 && <argomenti>` e restituire il suo codice di uscita.
- [ ] **Step 3: Crea `package.json`** con gli script `dev`, `build` (`tsc -b && vite build`), `test` (`vitest run`) e `preview`, e con le dipendenze dello stack. `vite.config.ts` deve avere:
  - `base: '/viaggio-2027/'`;
  - i plugin React e Tailwind;
  - `VitePWA` con `registerType: 'autoUpdate'` e un manifest con nome `NYC × Mexico 2027`, nome breve `Viaggio 2027`, `display: 'standalone'`, `start_url: './#/'`, `scope: './'`, `background_color` e `theme_color` `#0A0712`, icone 192/512/maskable generate da `public/icona.svg` con `@vite-pwa/assets-generator` (preset `minimal-2023`).
  L'icona è geometrica e senza testo: per esempio la sagoma di una piramide sotto un sole, con il gradiente dello stile C su sfondo `#0A0712`.
- [ ] **Step 4: Scrivi il test che fallisce** in `src/pagine/Home.test.tsx`:
```tsx
it('mostra il titolo del viaggio', () => {
  render(<Home nome="Ciccio" />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/NYC/i)
  expect(screen.getByText('Ciao Ciccio')).toBeInTheDocument()
})
```
- [ ] **Step 5: Esegui** `bash scripts/hp.sh "npm install && npx vitest run src/pagine/Home.test.tsx"`. Risultato atteso: FAIL, perché `Home` non esiste.
- [ ] **Step 6: Implementa `Home({nome}: {nome: string})`.** È la pagina provvisoria:
  - sfondo `#0A0712`;
  - `<h1>` con `TitoloGradiente` che dice "NYC × Mexico";
  - sotto, "Ciao {nome}" in Inter;
  - riga piccola "Estate 2027 · 5 viaggiatori".
  `src/stile.css` importa Tailwind e i font, e definisce i colori come variabili del tema Tailwind (`--color-notte`, `--color-superficie`, `--color-fucsia`, `--color-arancio`, `--color-turchese`).
- [ ] **Step 7: Esegui** `bash scripts/hp.sh "npx vitest run && npm run build"`. Risultato atteso: PASS, e `dist/` contiene `manifest.webmanifest` e `sw.js`.
- [ ] **Step 8: Commit** con il messaggio `feat: progetto PWA di base in stile Cinema/pop`.

### Task 2: Database, accesso con codice e regole RLS

**Files:**
- Create: `supabase/migrations/20261214000001_accesso.sql`, `tests/db/auth-stub.sql`, `tests/db/helpers.ts`
- Test: `tests/db/accesso.test.ts`

**Interfaces:**
- Produces (SQL, schema `public`):
  - tabella `participants(id uuid pk, nome text unique, colore text, is_admin boolean, invite_hash text unique null, created_at)`, con i 5 partecipanti delle Global Constraints e `invite_hash` nullo;
  - tabella `participant_devices(user_id uuid pk → auth.users on delete cascade, participant_id uuid → participants on delete cascade, created_at)`;
  - tabella `invite_attempts(user_id uuid, ok boolean, at timestamptz default now())`;
  - `current_participant_id() returns uuid`: `security definer`, `stable`, restituisce il partecipante del dispositivo `auth.uid()`;
  - `chi_sono() returns table(id uuid, nome text, colore text, is_admin boolean)`: zero o una riga;
  - `redeem_invite(codice text) returns table(id uuid, nome text, colore text, is_admin boolean)`: `security definer`;
  - `revoca_dispositivi(p_participant uuid) returns void`: eseguibile solo da `service_role`;
  - `ping() returns text`: restituisce `'ok'` ed è eseguibile da `anon`.

Comportamento di `redeem_invite`:
- se `auth.uid()` è nullo, `raise exception 'non autenticato'`;
- se nell'ultima ora ci sono già ≥10 righe `invite_attempts` con `ok=false` per quell'utente, `raise exception 'troppi tentativi'`;
- normalizza il codice con `upper(regexp_replace(codice,'[^A-Za-z0-9]','','g'))`;
- cerca il partecipante con `invite_hash = encode(digest(normalizzato,'sha256'),'hex')` (estensione `pgcrypto`);
- se non lo trova, inserisce il tentativo fallito e **restituisce zero righe**, senza eccezione, così il tentativo resta registrato;
- se lo trova, fa upsert su `participant_devices` per `auth.uid()`, inserisce il tentativo riuscito e restituisce il partecipante.

RLS attiva su tutte e tre le tabelle:
- `participants`: in lettura per `authenticated` solo se `current_participant_id() is not null`; con `revoke select (invite_hash)` e `grant select (id, nome, colore, is_admin, created_at)` a `authenticated`;
- `participant_devices` e `invite_attempts`: nessuna policy, quindi inaccessibili dal client.

- [ ] **Step 1: Scrivi `tests/db/auth-stub.sql`.** Deve riprodurre ciò che Supabase fornisce:
  - lo schema `auth`, con la tabella `auth.users(id uuid primary key)`;
  - la funzione `auth.uid()`, che legge `nullif(current_setting('request.jwt.claim.sub', true), '')::uuid`;
  - i ruoli `anon`, `authenticated` e `service_role`;
  - lo schema `extensions`, dove va installato `pgcrypto` come su Supabase.
- [ ] **Step 2: Scrivi `tests/db/helpers.ts`.** Deve esporre:
  - `creaDb(): Promise<PGlite>`, che crea il database con l'estensione `pgcrypto` da `@electric-sql/pglite/contrib/pgcrypto`, esegue lo stub ed esegue la migrazione;
  - `comeUtente(db, uid: string | null, sql: string, params?: unknown[])`, che dentro una transazione esegue `set local role authenticated`, imposta `request.jwt.claim.sub` e poi la query;
  - `impostaCodice(db, nome, codice)`, che scrive l'hash sha256 esadecimale del codice per quel partecipante.
- [ ] **Step 3: Scrivi i test che falliscono** in `tests/db/accesso.test.ts`, uno per ogni comportamento:
  - `redeem_invite con codice giusto collega il dispositivo e restituisce Ciccio`: codice `K7M2QX9P`, chiamata con `'k7m2-qx9p'`, risultato `nome = 'Ciccio'` e `is_admin = true`;
  - `redeem_invite con codice sbagliato restituisce zero righe e registra il tentativo`;
  - `redeem_invite collega più dispositivi allo stesso partecipante`: due uid diversi, stesso codice, entrambi ottengono `chi_sono().nome = 'Ciccio'`;
  - `redeem_invite blocca dopo 10 tentativi falliti in un'ora`: l'11ª chiamata lancia `troppi tentativi`;
  - `redeem_invite senza sessione lancia non autenticato`;
  - `participants non è leggibile da un dispositivo non collegato`: 0 righe;
  - `participants è leggibile da un dispositivo collegato`: 5 righe, e selezionare `invite_hash` dà un errore di permesso;
  - `revoca_dispositivi scollega i dispositivi`: dopo la chiamata come superutente, `chi_sono()` restituisce 0 righe.
- [ ] **Step 4: Esegui** `bash scripts/hp.sh "npm i -D @electric-sql/pglite && npx vitest run tests/db"`. Risultato atteso: FAIL, perché la migrazione non esiste.
- [ ] **Step 5: Scrivi la migrazione** `supabase/migrations/20261214000001_accesso.sql` con le Interfaces sopra. Le funzioni `security definer` hanno `set search_path = public, extensions`. Revoca `execute` da `public` su tutte le funzioni, poi concedi:
  - `chi_sono` e `redeem_invite` a `authenticated`;
  - `ping` a `anon` e `authenticated`;
  - `revoca_dispositivi` solo a `service_role`.
  La migrazione inizia con `create extension if not exists pgcrypto with schema extensions;` (su Supabase c'è già, nel test la installa nello schema creato dallo stub).
- [ ] **Step 6: Esegui** `bash scripts/hp.sh "npx vitest run tests/db"`. Risultato atteso: PASS, 8 test.
- [ ] **Step 7: Commit** con il messaggio `feat: schema accesso con codice personale e RLS`.

### Task 3: Codici d'invito e script per generare i link

**Files:**
- Create: `src/lib/codici.ts`, `scripts/genera-inviti.mjs`
- Test: `src/lib/codici.test.ts`

**Interfaces:**
- Produces (`src/lib/codici.ts`, senza dipendenze; copia identica in ESM puro `scripts/lib/codici.mjs` per lo script, vedi Step 5):
  - `ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'`
  - `generaCodice(random?: (n: number) => Uint8Array): string`: 8 caratteri, con indice = byte % 32 (non distorto, perché 256 è multiplo di 32);
  - `normalizzaCodice(input: string): string`: maiuscole, rimuove tutto ciò che non è alfanumerico;
  - `estraiCodice(input: string): string | null`: accetta un codice o un link intero che contiene `#/invito/<codice>`, e restituisce il codice normalizzato se ha 8 caratteri dell'alfabeto, altrimenti `null`;
  - `formattaCodice(codice: string): string`: restituisce `XXXX-XXXX`;
  - `linkInvito(appUrl: string, codice: string): string`: restituisce `<appUrl senza # finale>#/invito/<codice>`.

- [ ] **Step 1: Scrivi i test che falliscono:**
```ts
expect(normalizzaCodice(' k7m2-qx9p ')).toBe('K7M2QX9P')
expect(estraiCodice('https://x.github.io/viaggio-2027/#/invito/K7M2QX9P')).toBe('K7M2QX9P')
expect(estraiCodice('k7m2 qx9p')).toBe('K7M2QX9P')
expect(estraiCodice('K7M2QX9')).toBeNull()        // 7 caratteri
expect(estraiCodice('K7M2QX0P')).toBeNull()       // '0' non è nell'alfabeto
expect(formattaCodice('K7M2QX9P')).toBe('K7M2-QX9P')
expect(linkInvito('https://x.github.io/viaggio-2027/', 'K7M2QX9P')).toBe('https://x.github.io/viaggio-2027/#/invito/K7M2QX9P')
expect(generaCodice(() => new Uint8Array([0,1,2,3,4,5,6,7]))).toBe('ABCDEFGH')
expect(generaCodice()).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{8}$/)
```
- [ ] **Step 2: Esegui** `bash scripts/hp.sh "npx vitest run src/lib/codici.test.ts"`. Risultato atteso: FAIL.
- [ ] **Step 3: Implementa `src/lib/codici.ts`** secondo le Interfaces.
- [ ] **Step 4: Esegui di nuovo.** Risultato atteso: PASS.
- [ ] **Step 5: Scrivi `scripts/genera-inviti.mjs`.** Si esegue **sul PC**, perché la chiave di servizio non lascia il PC, ed è Node puro senza dipendenze.
  - Legge `.env.local` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_URL`).
  - Accetta come argomento opzionale un nome; senza argomento lavora su tutti e 5.
  - Per ogni partecipante:
    1. genera il codice con `crypto.getRandomValues`;
    2. calcola lo sha256 esadecimale;
    3. fa `PATCH` su `/rest/v1/participants?nome=eq.<nome>` impostando `invite_hash`;
    4. chiama `POST /rest/v1/rpc/revoca_dispositivi`, così i link vecchi smettono di funzionare;
    5. stampa `Nome: <link> — codice <XXXX-XXXX>`.
  - Le intestazioni sono `apikey` e `Authorization: Bearer <service key>`.
  - In caso di risposta non 2xx, stampa l'errore ed esce con codice 1.
  - La logica dei codici è la stessa di `src/lib/codici.ts`: copia le 4 funzioni in `scripts/lib/codici.mjs` e aggiungi a `codici.test.ts` un test che verifica che entrambe le versioni diano gli stessi risultati sugli esempi dello Step 1.
- [ ] **Step 6: Commit** con il messaggio `feat: codici d'invito e script dei link personali`.

### Task 4: Client Supabase e sessione del partecipante

**Files:**
- Create: `src/lib/supabase.ts`, `src/lib/sessione.ts`, `src/lib/SessioneContext.tsx`
- Test: `src/lib/sessione.test.ts`

**Interfaces:**
- Consumes: `estraiCodice` (Task 3); le RPC `redeem_invite` e `chi_sono` (Task 2).
- Produces:
  - `type Partecipante = { id: string; nome: string; colore: string; isAdmin: boolean }`
  - `class ErroreServer extends Error` (rete o server non raggiungibile), `class ErroreTroppiTentativi extends Error`, `class ErroreCodice extends Error` (codice non valido)
  - `assicuraSessione(client): Promise<void>`: se non c'è sessione, chiama `signInAnonymously()`
  - `accediConCodice(client, input: string): Promise<Partecipante>`: chiama `estraiCodice`; se il risultato è null lancia `ErroreCodice`; poi `assicuraSessione`, poi `rpc('redeem_invite', {codice})`; con zero righe lancia `ErroreCodice`; se il messaggio contiene `troppi tentativi` lancia `ErroreTroppiTentativi`; un errore di rete o fetch diventa `ErroreServer`
  - `caricaPartecipante(client): Promise<Partecipante | null>`: senza sessione restituisce null, senza chiamate di rete; altrimenti `rpc('chi_sono')`; con zero righe restituisce null
  - `SessioneProvider` e `useSessione(): { stato: 'caricamento' | 'ospite' | 'pronto' | 'errore'; partecipante: Partecipante | null; accedi(input: string): Promise<void>; riprova(): void }`. `accedi` aggiorna `partecipante` e `stato='pronto'` se riesce, altrimenti rilancia lo stesso errore di `accediConCodice` (le pagine lo mostrano).
- `src/lib/supabase.ts` esporta `supabase`, creato con `createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } })`.

- [ ] **Step 1: Scrivi i test che falliscono** con un client finto (`{ auth: { getSession, signInAnonymously }, rpc }` costruito con `vi.fn`):
  - `accediConCodice crea la sessione anonima se manca e restituisce il partecipante`;
  - `accediConCodice con zero righe lancia ErroreCodice`;
  - `accediConCodice con input non valido lancia ErroreCodice senza chiamare la rete`;
  - `accediConCodice con errore 'troppi tentativi' lancia ErroreTroppiTentativi`;
  - `accediConCodice con TypeError di fetch lancia ErroreServer`;
  - `caricaPartecipante senza sessione restituisce null senza rpc`;
  - `caricaPartecipante con chi_sono vuoto restituisce null` (caso del link revocato);
  - `caricaPartecipante mappa is_admin in isAdmin`.
- [ ] **Step 2: Esegui** `bash scripts/hp.sh "npx vitest run src/lib/sessione.test.ts"`. Risultato atteso: FAIL.
- [ ] **Step 3: Implementa** `sessione.ts` e `SessioneContext.tsx`. Il provider, al montaggio, chiama `caricaPartecipante`: il risultato porta a `pronto`, `null` porta a `ospite`, `ErroreServer` porta a `errore`.
- [ ] **Step 4: Esegui di nuovo.** Risultato atteso: PASS.
- [ ] **Step 5: Commit** con il messaggio `feat: sessione anonima collegata al partecipante`.

### Task 5: Schermate di invito, accesso e installazione

**Files:**
- Create: `src/lib/ambiente.ts`, `src/pagine/Invito.tsx`, `src/pagine/Accedi.tsx`, `src/pagine/Installa.tsx`, `src/componenti/AvvisoServer.tsx`, `src/componenti/Protetta.tsx`
- Modify: `src/router.tsx`, `src/main.tsx`
- Test: `src/lib/ambiente.test.ts`, `src/pagine/Invito.test.tsx`, `src/pagine/Accedi.test.tsx`

**Interfaces:**
- Consumes: `useSessione`, `accediConCodice` ed errori (Task 4); `formattaCodice` (Task 3).
- Produces: `rilevaAmbiente(ua: string, standalone: boolean): { os: 'ios' | 'android' | 'altro'; installata: boolean; browserInterno: boolean }`. Lo `standalone` viene da `matchMedia('(display-mode: standalone)').matches || navigator.standalone === true`. `browserInterno` vale true se lo user agent contiene `WhatsApp`, `FBAN`, `FBAV` o `Instagram`.
- Rotte:
  - `#/invito/:codice` → `Invito`
  - `#/accedi` → `Accedi`
  - `#/installa` → `Installa`, che riceve il codice in `state` del router
  - `#/` → `Protetta` che contiene `Home`. `Protetta` mostra uno spinner in `caricamento`, porta a `#/accedi` in `ospite` e mostra `AvvisoServer` in `errore`.

Comportamento di `Invito`:
- **browser interno:** pagina "Apri questo link in Safari o Chrome", con il codice formattato e un tasto Copia link;
- **altrimenti:** chiama `accedi(codice)`. Se riesce:
  - **iOS non installata:** porta a `#/installa` con il codice;
  - **altri casi:** porta a `#/`, con un banner "Installa l'app" quando non è installata.
- **`ErroreCodice`:** "Questo link non è valido o è stato sostituito. Chiedi a Ciccio un link nuovo."
- **`ErroreTroppiTentativi`:** "Troppi tentativi: riprova tra un'ora."
- **`ErroreServer`:** il componente `AvvisoServer`, con "Il server non risponde, riprova tra poco" e il tasto Riprova.

`Installa` (iOS):
- 3 passaggi illustrati con icone Lucide (`Share`, `SquarePlus`, `Smartphone`): "Tocca Condividi", "Aggiungi alla schermata Home", "Apri l'app dall'icona e inserisci il codice";
- il codice è grande, in Anton, formattato `XXXX-XXXX`, con il tasto Copia.

`Accedi`:
- un campo per il codice ("Inserisci il tuo codice o incolla il link") e il tasto Entra;
- mostra gli stessi messaggi d'errore di `Invito`; quando riesce, porta a `#/`.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `rilevaAmbiente`:
    - lo UA di iPhone Safari con `standalone=false` dà `{os:'ios', installata:false, browserInterno:false}`;
    - lo UA Android Chrome dà `os:'android'`;
    - uno UA con `WhatsApp/2.24` dà `browserInterno:true`;
    - `standalone=true` dà `installata:true`.
  - `Invito`, con `useSessione` finto e il router in memoria:
    - un codice valido su Android porta a `/`;
    - un codice valido su iOS non installata porta a `/installa` e mostra `K7M2-QX9P`;
    - `ErroreCodice` mostra il testo "non è valido";
    - `ErroreTroppiTentativi` mostra "riprova tra un'ora";
    - `ErroreServer` mostra "Il server non risponde" e un pulsante "Riprova".
  - `Accedi`: l'input `k7m2 qx9p` chiama `accedi` con `'k7m2 qx9p'` e porta a `/`.
- [ ] **Step 2: Esegui** `bash scripts/hp.sh "npx vitest run src/lib/ambiente.test.ts src/pagine"`. Risultato atteso: FAIL.
- [ ] **Step 3: Implementa** le pagine e le rotte. Lo stile è C: sfondo notte, titoli Anton con gradiente, pulsanti in pillola bianchi con testo scuro, e transizioni di pagina con Framer Motion (opacità e leggero scorrimento verticale, circa 250 ms).
- [ ] **Step 4: Esegui** `bash scripts/hp.sh "npx vitest run && npm run build"`. Risultato atteso: tutti PASS e la build OK.
- [ ] **Step 5: Commit** con il messaggio `feat: schermate invito, accesso e installazione su iPhone`.

### Task 6: Pubblicazione automatica e keep-alive

**Files:**
- Create: `.github/workflows/pubblica.yml`, `.github/workflows/sveglia-supabase.yml`, `README.md`

**Interfaces:**
- Consumes: le variabili del repository GitHub `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (sono *Variables*, non segreti: la chiave anon è pubblica per natura); la RPC `ping` (Task 2).

- [ ] **Step 1: Scrivi `pubblica.yml`.**
  - Si avvia con un push su `main` e con `workflow_dispatch`.
  - Job `build`, su `ubuntu-latest`: checkout, setup-node 22 con cache npm, `npm ci`, `npm test`, `npm run build` con le due variabili `VITE_*` prese da `vars.*`, e `actions/upload-pages-artifact` con `path: dist`.
  - Job `deploy`: `actions/deploy-pages`, con i permessi `pages: write` e `id-token: write` e l'environment `github-pages`.
- [ ] **Step 2: Scrivi `sveglia-supabase.yml`.**
  - Ha `schedule: cron '17 6 */3 * *'` e `workflow_dispatch`.
  - Esegue `curl -fsS -X POST "$URL/rest/v1/rpc/ping" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{}'` con le stesse variabili.
  - Fallisce, e quindi GitHub manda un'email, se la risposta non è 2xx.
- [ ] **Step 3: Scrivi `README.md`** in italiano con: com'è fatto il progetto, come si lavora (le modifiche sul PC, test e build sull'HP con `scripts/hp.sh`), come si generano i link (`node scripts/genera-inviti.mjs [Nome]`) e dove stanno le variabili.
- [ ] **Step 4: Verifica la sintassi.** Esegui `bash scripts/hp.sh "npx --yes js-yaml .github/workflows/pubblica.yml >/dev/null && npx --yes js-yaml .github/workflows/sveglia-supabase.yml >/dev/null && echo ok"`. Risultato atteso: `ok`. La verifica vera è l'esecuzione verde del Task 7.
- [ ] **Step 5: Commit** con il messaggio `ci: pubblicazione su GitHub Pages e sveglia Supabase`.

### Task 7: Messa in linea con Ciccio e prova sui telefoni

Questo task richiede azioni di Ciccio, perché crea account e servizi a suo nome. L'esecutore lo guida passo passo, **una cosa alla volta**, e non inserisce mai password né chiavi al posto suo.

- [ ] **Step 1 (Ciccio): progetto Supabase.** Crea un progetto gratuito su supabase.com, nella regione `East US` (più vicina a New York e al Messico). Poi va in *Authentication → Sign In / Providers* e attiva **Anonymous sign-ins**. Infine, da *Project Settings → API*, copia URL, chiave `anon` e chiave `service_role` in `.env.local` sul PC.
- [ ] **Step 2 (Ciccio, guidato): applica la migrazione.** Incolla il contenuto di `supabase/migrations/20261214000001_accesso.sql` in *SQL Editor* ed esegui. Verifica: `select nome from participants` restituisce i 5 nomi.
- [ ] **Step 3 (Ciccio): repository GitHub.** Crea il repository pubblico `viaggio-2027`. In *Settings → Pages* sceglie come sorgente **GitHub Actions**; in *Settings → Secrets and variables → Actions → Variables* inserisce `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Poi scrive `APP_URL=https://<utente>.github.io/viaggio-2027/` in `.env.local`.
- [ ] **Step 4: Primo push.** Esegui `git remote add origin https://github.com/<utente>/viaggio-2027.git`, `git branch -M main` e `git push -u origin main`. Verifica: l'azione "pubblica" diventa verde e la pagina mostra l'accesso (perché senza sessione porta a `#/accedi`).
- [ ] **Step 5: Avvia a mano la sveglia** dalla scheda Actions (`workflow_dispatch`). Risultato atteso: verde.
- [ ] **Step 5b: Sveglia di riserva sull'HP.** Esegui `bash scripts/sveglia-hp.sh`. Risultato atteso: `1` (la riga è nel crontab dell'HP).
- [ ] **Step 6: Genera i link.** Esegui `node scripts/genera-inviti.mjs Ciccio`. Risultato atteso: viene stampato il link con il codice.
- [ ] **Step 7 (Ciccio): prova su Android.** Apri il link su Android e verifica il saluto "Ciao Ciccio". Installa l'app, riaprila dall'icona e verifica che sia ancora collegata.
- [ ] **Step 8 (Ciccio): prova su iPhone.** Apri il link in Safari: deve comparire la schermata di installazione con il codice. Installa l'app, aprila e inserisci il codice: deve comparire "Ciao Ciccio".
- [ ] **Step 9: Verifica la revoca.** Esegui di nuovo `node scripts/genera-inviti.mjs Ciccio`. Il telefono, alla riapertura, deve tornare alla schermata "Inserisci il tuo codice", e il nuovo link deve funzionare.
- [ ] **Step 10: Genera i link** per Caterina, Biagio, Vanessa e Aurora, da mandare su WhatsApp quando Ciccio lo decide.

---

## Prossimi piani (uno per fase, scritti dopo la consegna di questa)

2. Catalogo e schede luogo (contenuti "per il voto" di 20 + 11 luoghi a New York e 60 in Messico, foto con licenza).
3. Trailer, "chi sei" + funzioni, voto a swipe in tempo reale, classifica, vista dei luoghi votati.
4. Generatore dell'itinerario, modifica condivisa con Annulla, mappe.
5. Prenotazioni con procedura guidata.
6. Audioguide.
7. Notifiche push, giochi, colonna sonora, conto alla rovescia, fusi orari.
8. Album con doppio salvataggio (Supabase + HP via Tailscale Funnel).
9. Modalità "In viaggio" e riepilogo finale.
