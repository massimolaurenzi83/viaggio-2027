import { useSyncExternalStore } from 'react'

export type EsitoInstallazione = 'accettata' | 'rifiutata' | 'non-disponibile'

type PropostaBrowser = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: string }>
}

/**
 * Chrome su Android annuncia con `beforeinstallprompt` che l'app si può installare.
 * Tratteniamo l'annuncio per aprire la finestra di installazione quando la persona tocca "Installa".
 * (Safari su iPhone non lo annuncia mai: lì servono le istruzioni.)
 */
export function creaInstallazione(target: EventTarget) {
  let proposta: PropostaBrowser | null = null
  const iscritti = new Set<() => void>()
  const avvisa = () => iscritti.forEach((fn) => fn())

  target.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    proposta = e as PropostaBrowser
    avvisa()
  })
  target.addEventListener('appinstalled', () => {
    proposta = null
    avvisa()
  })

  return {
    disponibile: () => proposta !== null,
    iscriviti(fn: () => void) {
      iscritti.add(fn)
      return () => { iscritti.delete(fn) }
    },
    async installa(): Promise<EsitoInstallazione> {
      const p = proposta
      if (!p) return 'non-disponibile'
      proposta = null // il browser permette di usarla una volta sola
      avvisa()
      await p.prompt()
      const { outcome } = await p.userChoice
      return outcome === 'accepted' ? 'accettata' : 'rifiutata'
    },
  }
}

// Creata al caricamento dell'app, perché il browser può mandare l'annuncio subito.
const installazione = creaInstallazione(window)

export function useInstallazione() {
  const disponibile = useSyncExternalStore(installazione.iscriviti, installazione.disponibile)
  return { disponibile, installa: installazione.installa }
}
