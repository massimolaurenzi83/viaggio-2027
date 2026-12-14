export type Ambiente = {
  os: 'ios' | 'android' | 'altro'
  installata: boolean
  browserInterno: boolean
  /** Chrome, Firefox, Edge… su iPhone: aggiungono alla Home solo un segnalibro, l'app vera si installa da Safari. */
  altroBrowserIos: boolean
}

/** Sistema, app installata (schermata Home), browser interno di WhatsApp/Facebook/Instagram, browser diverso da Safari su iPhone. */
export function rilevaAmbiente(ua: string, standalone: boolean): Ambiente {
  const os = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'altro'
  return {
    os,
    installata: standalone,
    browserInterno: /WhatsApp|FBAN|FBAV|Instagram/.test(ua),
    altroBrowserIos: os === 'ios' && /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua),
  }
}

export function ambienteCorrente(): Ambiente {
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return rilevaAmbiente(navigator.userAgent, standalone)
}
