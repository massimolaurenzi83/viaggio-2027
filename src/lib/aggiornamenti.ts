// Aggiornamento automatico dell'app installata: la versione nuova si scarica in sottofondo (service worker autoUpdate);
// qui la si mostra senza costringere a chiudere e riaprire l'app.
const SUBITO_ENTRO = 10_000

type Ambiente = {
  sw: ServiceWorkerContainer | undefined
  doc: Pick<Document, 'visibilityState' | 'addEventListener'>
  ricarica: () => void
  adesso: () => number
}

export function attivaAggiornamenti({ sw, doc, ricarica, adesso }: Ambiente): void {
  if (!sw) return
  // Alla primissima apertura il service worker prende il controllo per la prima volta: non è un aggiornamento.
  const aveva = !!sw.controller
  const inizio = adesso()
  let pronta = false, fatto = false
  const ricaricaUnaVolta = () => { if (!fatto) { fatto = true; ricarica() } }

  sw.addEventListener('controllerchange', () => {
    if (!aveva) return
    // Appena aperta: ricarica subito. Durante l'uso: al prossimo ritorno dallo sfondo, per non interrompere niente.
    if (adesso() - inizio < SUBITO_ENTRO) ricaricaUnaVolta(); else pronta = true
  })
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible') return
    if (pronta) { ricaricaUnaVolta(); return }
    void sw.getRegistration().then((r) => r?.update()).catch(() => {})
  })
}
