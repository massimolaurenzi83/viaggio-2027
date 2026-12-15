// "Pronti a partire": le voci della lista di controllo. Le spunte stanno nel database (tabella pronti);
// gli id "passaporto", "esta", "messico" e "gruppo-assicurazione" li usano anche i promemoria push.

export type VocePronti = { id: string; titolo: string; spiega?: string; link?: { url: string; etichetta: string }; soloPer?: string }

const VIAGGIARE_SICURI_MX = { url: 'https://www.viaggiaresicuri.it/find-country/country/MEX', etichetta: 'Viaggiare Sicuri: Messico' }

/** Per persona: ognuno spunta i suoi. */
export const DOCUMENTI: VocePronti[] = [
  {
    id: 'passaporto', titolo: 'Passaporto controllato',
    spiega: 'Deve essere elettronico (c\'è l\'icona della fotocamera in copertina) e scadere dopo il 20 febbraio 2028: il Messico chiede 6 mesi di validità. Se non va bene, rinnovalo subito: in Questura servono mesi.',
    link: { url: 'https://www.passaportonline.poliziadistato.it/', etichetta: 'Agenda passaporto online' },
  },
  {
    id: 'esta', titolo: 'ESTA approvata',
    spiega: 'Serve per entrare negli Stati Uniti. Costa 40 dollari ed è valida 2 anni. Fallo solo sul sito ufficiale: i siti intermediari chiedono anche il doppio.',
    link: { url: 'https://esta.cbp.dhs.gov/', etichetta: 'Sito ufficiale ESTA' },
  },
  {
    id: 'messico', titolo: 'Ingresso in Messico verificato',
    spiega: 'Niente visto. Servono passaporto, volo di ritorno e alloggi prenotati. Controlla se il modulo d\'ingresso (FMM) si compila online o in aereo.',
    link: VIAGGIARE_SICURI_MX,
  },
  { id: 'copie', titolo: 'Copie dei documenti', spiega: 'Foto di passaporto ed ESTA nel telefono e una copia di carta in valigia, separata dagli originali.' },
  {
    id: 'minori', titolo: 'Documenti per minorenni', soloPer: 'Aurora',
    spiega: 'Il Messico controlla di più chi viaggia sotto i 18 anni. Verificate cosa serve, soprattutto se non viaggi con entrambi i genitori.',
    link: VIAGGIARE_SICURI_MX,
  },
]

/** Di gruppo: basta che uno spunti e vale per tutti. */
export const GRUPPO: VocePronti[] = [
  { id: 'gruppo-assicurazione', titolo: 'Assicurazione sanitaria per tutti', spiega: 'Negli Stati Uniti un pronto soccorso costa migliaia di dollari: serve una polizza con spese mediche alte, per tutti e 5.' },
  { id: 'gruppo-auto', titolo: 'Auto a noleggio prenotata', spiega: 'Per muoversi nello Yucatán. Prenotarla presto costa meno.' },
  { id: 'gruppo-patente', titolo: 'Patente internazionale per chi guida', spiega: 'In Messico è consigliata insieme alla patente italiana: si chiede alla Motorizzazione.' },
  { id: 'gruppo-adattatori', titolo: 'Adattatori di corrente', spiega: 'Negli Stati Uniti e in Messico le prese sono americane (tipo A e B).' },
]

/** In valigia: le voci già pronte; ognuno può aggiungere le sue. */
export const VALIGIA: VocePronti[] = [
  { id: 'scarpe', titolo: 'Scarpe comode per camminare' },
  { id: 'felpa', titolo: 'Felpa leggera per l\'aria condizionata' },
  { id: 'powerbank', titolo: 'Power bank e caricabatterie' },
  { id: 'costume', titolo: 'Costume (anche due)' },
  { id: 'crema', titolo: 'Crema solare biodegradabile (obbligatoria nei cenotes)' },
  { id: 'repellente', titolo: 'Repellente per zanzare' },
  { id: 'scarpette', titolo: 'Scarpette da scoglio' },
  { id: 'cappello', titolo: 'Cappello e occhiali da sole' },
  { id: 'farmaci', titolo: 'Farmaci personali e cerotti' },
  { id: 'telo', titolo: 'Telo mare in microfibra' },
]

export const documentiPer = (nome: string) => DOCUMENTI.filter((v) => !v.soloPer || v.soloPer === nome)

/** Quante voci ha da spuntare quella persona, escluse le sue voci aggiunte. */
export const vociPer = (nome: string) => documentiPer(nome).length + GRUPPO.length + VALIGIA.length
