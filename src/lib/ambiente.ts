export type Ambiente = { os: 'ios' | 'android' | 'altro'; installata: boolean; browserInterno: boolean }

/** Sistema, app installata (schermata Home) e browser interno di WhatsApp/Facebook/Instagram. */
export function rilevaAmbiente(ua: string, standalone: boolean): Ambiente {
  const os = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'altro'
  return { os, installata: standalone, browserInterno: /WhatsApp|FBAN|FBAV|Instagram/.test(ua) }
}

export function ambienteCorrente(): Ambiente {
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return rilevaAmbiente(navigator.userAgent, standalone)
}
