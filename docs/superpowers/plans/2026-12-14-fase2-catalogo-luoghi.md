# Fase 2 – Catalogo dei luoghi: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** sfogliare i 91 luoghi del viaggio (New York 20 + 11 "Da mangiare", Messico 60) con carte e schede complete in stile C, pronte per il voto della Fase 3.

**Architecture:** i contenuti sono file JSON nel repository (`src/contenuti/luoghi/<slug>.json`), uno per luogo, caricati nell'app con `import.meta.glob` e validati da test. L'elenco ufficiale dei 91 luoghi (ordine, paese, categoria, sezione) è codice (`src/contenuti/elenco.ts`). Le foto vengono da Wikimedia Commons tramite uno script sull'HP che le scarica, le riduce in WebP e scrive i crediti nel JSON. Niente database in questa fase: la tabella `places` nascerà nella Fase 3 insieme ai voti, con lo slug come chiave.

**Tech Stack:** React 19, react-router 8 (hash), Tailwind v4, framer-motion, lucide-react, Vitest + Testing Library; script Node 22 sull'HP con `sharp` (già presente tramite `@vite-pwa/assets-generator`).

**Spec:** `docs/superpowers/specs/2026-12-14-viaggio-2027-design.md` (§8, §9, §17, §22, §24.5, §24.8). Elenchi: `SPEC-viaggio-ny.md` ("Dati iniziali – New York") e `CHECKLIST-luoghi-messico.md`.

## Global Constraints

- Lingua dell'interfaccia e dei contenuti: italiano. Niente emoji nell'interfaccia.
- Stile C "Cinema/pop": sfondo `#0A0712`, superficie `#17112A`, fucsia `#FF4FA0`, arancio `#FFB13B`, turchese `#28E0C8`; titoli Anton con gradiente (`TitoloGradiente`), testo Inter.
- Foto **solo** da Wikimedia Commons (licenze CC0, Public domain, CC BY, CC BY-SA), con autore, licenza e link alla fonte mostrati sulla foto e nella pagina Crediti. Nessuna immagine da siti terzi.
- Video: solo YouTube incorporato (`youtube-nocookie.com/embed/<id>`), mai scaricato.
- New York: 20 luoghi + 11 cibi, senza la voce "???". Messico: tutte e 60 le voci della checklist, nelle sezioni A–G.
- Dati pratici (orari, prezzi, link) sono indicativi: ogni scheda mostra "Dati indicativi, da verificare per agosto 2027".
- Fusi: `America/New_York`; Quintana Roo `America/Cancun`; stati di Yucatán e Campeche `America/Merida`.
- Il voto (Fase 3) usa per ogni carta: foto, zona, durata, costo, etichette, "Il lato di Aurora". Questi campi sono obbligatori.
- Lavoro pesante (test, build, script con rete e `sharp`) sull'HP con `bash scripts/hp.sh "<comando>"`; i file generati tornano sul PC.

## Review Focus

1. Un luogo con una sola foto, o senza video: la scheda deve restare bella (niente riquadri vuoti né errori).
2. Testi lunghi o nomi lunghi (es. "Cenote di Cobá (Choo-Ha, Tamcach-Ha, Multum-Ha)") su schermo da 360 px: niente testo che esce dalla carta.
3. Uno slug sconosciuto in `#/luogo/<slug>` (link vecchio o sbagliato): pagina "Luogo non trovato" con ritorno al catalogo, non uno schermo bianco.
4. Senza rete (app aperta in aereo): il catalogo e le foto già viste devono comparire.
5. Coordinate sbagliate (es. lat/lng invertite): un test rifiuta posizioni fuori dalle aree di New York e della penisola dello Yucatán.

---

### Task 1: Modello dei contenuti, elenco ufficiale e validatore

**Files:**
- Create: `src/contenuti/tipi.ts`, `src/contenuti/elenco.ts`, `src/contenuti/valida.ts`, `src/contenuti/catalogo.ts`
- Test: `src/contenuti/elenco.test.ts`, `src/contenuti/valida.test.ts`, `src/contenuti/catalogo.test.ts`

**Interfaces:**
- Produces (`tipi.ts`):
  ```ts
  export type Paese = 'ny' | 'mx'
  export type Categoria = 'luogo' | 'cibo'
  export type Sezione = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
  export type Fuso = 'America/New_York' | 'America/Cancun' | 'America/Merida'
  export type Etichetta = 'in-stagione' | 'sargassum' | 'lontano' | 'orari-da-verificare'
  export type Foto = { file: string; autore: string; licenza: string; fonte: string }   // file: 'foto/<slug>/1.webp'
  export type Video = { id: string; titolo: string }
  export type VoceElenco = { slug: string; nome: string; paese: Paese; categoria: Categoria; sezione?: Sezione; numero?: number }
  export type Luogo = VoceElenco & {
    zona: string; durata: string; costo: string; daCancun?: string
    descrizione: string; curiosita: string; daSapere: string[]; consigli: string[]
    orari?: string; biglietti?: { prezzo: string; link?: string; note?: string }
    posizione: { lat: number; lng: number }; mappa: string   // mappa = testo per la ricerca su Google Maps
    fuso?: Fuso; aurora: string; etichette: Etichetta[]
    foto: Foto[]; video: Video[]
  }
  ```
- Produces (`elenco.ts`): `export const ELENCO: VoceElenco[]` — i 91 luoghi nell'ordine dello SPEC (NY: 20 luoghi, poi 11 cibi) e della checklist (MX: numeri 1–60, sezioni A–G; G = categoria `cibo`, il resto `luogo`). Slug in minuscolo con trattini, senza accenti (es. `empire-state-building`, `chichen-itza`, `cenote-suytun`, `cochinita-pibil`).
- Produces (`valida.ts`): `export function validaLuogo(l: unknown, voce?: VoceElenco): string[]` — elenco di errori in italiano, vuoto se valido.
- Produces (`catalogo.ts`): `export const LUOGHI: Luogo[]` (file presenti, nell'ordine di `ELENCO`), `export function luogoPerSlug(slug: string): Luogo | undefined`, `export function luoghiDi(paese: Paese, categoria?: Categoria): Luogo[]`.

- [ ] **Step 1: test dell'elenco** (`elenco.test.ts`): 31 voci `ny` (20 `luogo` + 11 `cibo`), 60 voci `mx` con `numero` da 1 a 60 senza buchi; sezioni MX: A = 1–7, B = 8–16, C = 17–24, D = 25–37, E = 38–42, F = 43–49, G = 50–60; G tutte `cibo`; slug unici e conformi a `/^[a-z0-9]+(-[a-z0-9]+)*$/`; nessun nome contiene "???".
- [ ] **Step 2: test del validatore** (`valida.test.ts`) con un luogo d'esempio valido costruito nel test: valido → `[]`; mancano `aurora`/`descrizione`/`zona`/`durata`/`costo` → un errore per ciascuno; `foto` vuoto → errore; foto senza `autore`, `licenza` o `fonte` → errore; licenza fuori da CC0/Public domain/CC BY*/CC BY-SA* → errore; `posizione` NY fuori dal riquadro lat 40.45–41.0, lng −74.3…−73.65 → errore; MX fuori da lat 17.8–22.0, lng −91.0…−86.6 → errore; `fuso` obbligatorio per `luogo` e coerente con il paese (`ny` → `America/New_York`); `video.id` diverso da `/^[A-Za-z0-9_-]{11}$/` → errore; slug/paese/categoria diversi dalla `voce` passata → errore.
- [ ] **Step 3: test del catalogo** (`catalogo.test.ts`): ogni file in `src/contenuti/luoghi/` corrisponde a una voce di `ELENCO` ed è valido (`validaLuogo(l, voce)` → `[]`); ogni `foto.file` esiste in `public/`; `luogoPerSlug('non-esiste')` → `undefined`. (Il test "tutte le 91 voci hanno un file" arriva nel Task 6.)
- [ ] **Step 4: eseguire sull'HP** `bash scripts/hp.sh "npx vitest run src/contenuti"` → FAIL (moduli mancanti).
- [ ] **Step 5: implementare** i quattro file. `catalogo.ts` usa `import.meta.glob('./luoghi/*.json', { eager: true, import: 'default' })`.
- [ ] **Step 6: eseguire** → PASS (con zero file di contenuto il test del catalogo passa).
- [ ] **Step 7: commit** `feat: modello dei contenuti, elenco dei 91 luoghi e validatore`.

### Task 2: Utilità della scheda (ora locale, mappa, etichette)

**Files:**
- Create: `src/lib/luogo.ts`; Test: `src/lib/luogo.test.ts`

**Interfaces:**
- Produces:
  - `oraLocale(fuso: Fuso, adesso: Date): { ora: string; differenza: string }` — `ora` "HH:MM" nel fuso; `differenza` rispetto a `Europe/Rome`, es. "6 h indietro rispetto all'Italia".
  - `linkMappa(l: Pick<Luogo, 'mappa'>): string` → `https://www.google.com/maps/search/?api=1&query=<mappa codificata>`.
  - `ETICHETTE: Record<Etichetta, { testo: string; tono: 'turchese' | 'arancio' | 'fucsia' }>` con testi: `in-stagione` "In stagione ad agosto", `sargassum` "Possibile sargassum", `lontano` "Serve una notte in più", `orari-da-verificare` "Date e orari da verificare".
- [ ] **Step 1: test**: con `new Date('2027-08-20T12:00:00Z')` → New York `ora` "08:00", differenza "6 h indietro rispetto all'Italia"; Cancún "07:00", "7 h indietro…"; Mérida "06:00", "8 h indietro…". `linkMappa({ mappa: 'Cenote Suytun, Valladolid' })` contiene `query=Cenote%20Suytun%2C%20Valladolid`.
- [ ] **Step 2: FAIL**, **Step 3: implementare** con `Intl.DateTimeFormat` e `timeZone`, **Step 4: PASS**, **Step 5: commit** `feat: ora locale, link mappa ed etichette dei luoghi`.

### Task 3: Script delle foto da Wikimedia Commons

**Files:**
- Create: `scripts/contenuti/commons.mjs` (funzioni pure), `scripts/contenuti/foto.mjs` (rete + `sharp`), `scripts/contenuti/provino.mjs` (foglio provini)
- Test: `scripts/contenuti/commons.test.mjs` con `scripts/contenuti/__fixtures__/imageinfo.json`

**Interfaces:**
- Produces (`commons.mjs`):
  - `creditoDaImageinfo(info): { autore, licenza, fonte } | null` — da `extmetadata` (`Artist` ripulito dall'HTML, `LicenseShortName`, `descriptionurl`); `null` se la licenza non è ammessa.
  - `licenzaAmmessa(nome: string): boolean` — CC0, "Public domain", "CC BY …", "CC BY-SA …"; no "NC", "ND", "Fair use".
  - `scegliCandidati(pagine, n): pagina[]` — scarta immagini con lato lungo < 1200 px o in verticale con rapporto > 1.3, ordina per dimensione.
- `foto.mjs <slug> [titolo-file ...]`: legge `src/contenuti/luoghi/<slug>.json`; se ha `fotoRicerca: string[]` cerca su Commons (`generator=search&gsrnamespace=6`), altrimenti usa i titoli `File:` passati; scarica fino a 3 foto, crea `public/foto/<slug>/<n>.webp` (1280 px di larghezza, qualità 78) e `<n>-piccola.webp` (480 px), scrive `foto` nel JSON e toglie `fotoRicerca`. User-Agent generico `viaggio-2027-app/1.0`, una richiesta alla volta.
- `provino.mjs <slug...>`: crea `/tmp/provino.jpg` con le foto piccole affiancate e lo slug, per controllarle a occhio.
- [ ] **Step 1: test** di `creditoDaImageinfo` (fixture con licenza "CC BY-SA 4.0" e `Artist` in HTML → autore senza tag; fixture "CC BY-NC" → `null`), `licenzaAmmessa`, `scegliCandidati`.
- [ ] **Step 2: FAIL**, **Step 3: implementare**, **Step 4: PASS** (`vitest.config.ts` include già `scripts/**`).
- [ ] **Step 5: commit** `feat: script per foto e crediti da Wikimedia Commons`.

### Task 4: Script dei video candidati

**Files:**
- Create: `scripts/contenuti/youtube.mjs` (funzioni pure), `scripts/contenuti/video.mjs`; Test: `scripts/contenuti/youtube.test.mjs`

**Interfaces:**
- `estraiVideo(html: string, n: number): { id: string; titolo: string; canale: string }[]` — legge `ytInitialData` della pagina dei risultati di YouTube.
- `video.mjs "<ricerca>"` stampa i primi 6 candidati (id, titolo, canale) e, per ogni id, verifica con `https://www.youtube.com/oembed?url=…` che esista e sia incorporabile. La scelta finale (1–3 video, preferendo canali ufficiali, guide in italiano, video recenti) la fa chi scrive il contenuto.
- [ ] Step test con una fixture HTML ridotta (2 video) → FAIL → implementare → PASS → commit `feat: script per scegliere i video YouTube`.

### Task 5: Pagine del catalogo, della scheda e dei crediti

**Files:**
- Create: `src/pagine/Catalogo.tsx`, `src/pagine/Scheda.tsx`, `src/pagine/Crediti.tsx`, `src/componenti/CartaLuogo.tsx`, `src/componenti/Galleria.tsx`, `src/componenti/LatoAurora.tsx`
- Modify: `src/router.tsx`, `src/pagine/Home.tsx`, `vite.config.ts`
- Test: `src/pagine/Catalogo.test.tsx`, `src/pagine/Scheda.test.tsx`, `src/pagine/Crediti.test.tsx`, `src/pagine/Home.test.tsx`

**Interfaces:**
- Consumes: `LUOGHI`, `luoghiDi`, `luogoPerSlug` (Task 1); `oraLocale`, `linkMappa`, `ETICHETTE` (Task 2).
- Routes (tutte dentro `Protetta`): `/luoghi/:paese` (`ny` | `mx`), `/luogo/:slug`, `/crediti`.
- `CartaLuogo({ luogo, onApri? })`: foto piccola a tutto riquadro con sfumatura, nome in Anton, zona · durata · costo, etichette. La riuserà il voto a swipe.
- `LatoAurora({ testo })`: riquadro con il titolo fisso "Il lato di Aurora".
- **Catalogo**: titolo "New York" o "Messico", interruttore tra i due paesi; NY in due gruppi "Da vedere" e "Da mangiare"; MX raggruppato per sezione con i titoli della checklist (A "Cancún e isole del nord", B "Riviera Maya", C "Tulum, Cobá e Sian Ka'an", D "Entroterra fino a Chichén Itzá", E "Oltre Chichén Itzá", F "Esperienze", G "Da mangiare"); griglia a una colonna sotto 640 px, due sopra. Un paese senza contenuti mostra "Le schede stanno arrivando".
- **Scheda**: galleria a scorrimento con credito su ogni foto ("Foto: autore · licenza", link alla fonte); nome; riga zona · durata · costo; etichette; descrizione e curiosità; "Il lato di Aurora"; consigli; "Da sapere"; orari e biglietti (prezzo, note, pulsante "Biglietti" se c'è il link); pulsante "Apri in Google Maps"; "Ora locale 08:00 · 6 h indietro rispetto all'Italia" (se `fuso`); video incorporati in `iframe` con `loading="lazy"`, altrimenti nessuna sezione video; nota "Dati indicativi, da verificare per agosto 2027"; pulsante indietro al catalogo. Slug sconosciuto → "Luogo non trovato" con link al catalogo.
- **Crediti**: tutte le foto di tutti i luoghi, raggruppate per luogo, con autore, licenza e link.
- **Home**: due grandi carte "New York" e "Messico" con il numero di luoghi, che portano al catalogo; link "Crediti foto" in fondo.
- `vite.config.ts`: in `workbox.runtimeCaching` una regola `CacheFirst` per `/foto/` (`cacheName: 'foto'`, `expiration.maxEntries: 600`); le foto restano fuori dal precache (`globIgnores: ['**/foto/**']`).
- [ ] **Step 1: test** con contenuti finti iniettati da `vi.mock('../contenuti/catalogo', …)`: il catalogo NY mostra "Da vedere" e "Da mangiare" e le carte; MX mostra i titoli di sezione presenti; la scheda mostra "Il lato di Aurora", il credito della prima foto, il link Google Maps con `query=`; scheda con 1 foto e 0 video non mostra la sezione video; slug sconosciuto mostra "Luogo non trovato"; Crediti elenca autore e licenza; Home ha i link `/luoghi/ny` e `/luoghi/mx`.
- [ ] **Step 2: FAIL**, **Step 3: implementare**, **Step 4: PASS + build**.
- [ ] **Step 5: commit** `feat: catalogo, schede dei luoghi e crediti delle foto`.

### Task 6: Contenuti dei 91 luoghi

Prima tre schede campione (`empire-state-building`, `chichen-itza`, `cochinita-pibil`), controllate con screenshot a 375 px nel browser integrato; poi i lotti, **un agente alla volta** (modello Sonnet), ciascuno con questo compito: scrivere i JSON del lotto secondo `src/contenuti/tipi.ts`, con `fotoRicerca` (2–3 ricerche in inglese per Commons) e `video` scelti con `scripts/contenuti/video.mjs`; testi in italiano, tono vivace, "Il lato di Aurora" leggero e ironico, adatto a 15 anni, con richiami a serie, film, musica e social veri e verificabili.

Lotti: (1) NY luoghi 1–10, (2) NY luoghi 11–20, (3) NY cibi, (4) MX A + B, (5) MX C + D 25–30, (6) MX D 31–37 + E, (7) MX F + G.

Per ogni lotto:
- [ ] scrivere i JSON; [ ] `bash scripts/hp.sh "node scripts/contenuti/foto.mjs <slug>"` per ogni slug e riportare sul PC `public/foto/<slug>/` e i JSON aggiornati; [ ] provino delle foto e sostituzione di quelle sbagliate (titoli `File:` espliciti); [ ] `npx vitest run src/contenuti` → PASS; [ ] commit `feat(contenuti): <lotto>`.

Alla fine:
- [ ] aggiungere a `catalogo.test.ts` il test "ogni voce di ELENCO ha la sua scheda" (91 su 91) → PASS.
- [ ] file `docs/contenuti/verifiche.md` con i dati pratici da ricontrollare prima della partenza (prezzi, orari, spettacoli serali, stagioni).
- [ ] suite completa + build sull'HP → PASS; commit.

### Task 7: Revisione finale della fase

- [ ] Revisione dell'intero ramo della fase (un revisore, modello più capace), correzioni con test che prima falliscono, suite verde.
- [ ] Screenshot a 375 px di Home, catalogo NY, catalogo MX, una scheda per tipo: controllo visivo dello stile C.
