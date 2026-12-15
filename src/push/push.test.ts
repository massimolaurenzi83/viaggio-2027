import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules() })

async function conPush() {
  vi.stubEnv('VITE_VAPID_PUBLIC', 'BATQzkDJgtuXisi7QGENw2BjIuPTtwREJBgiPMlW6SeOUgOREHxPgz__fOPD7AYsgkajAKHCvIo6S5JhI1cy3rk')
  const sub = { endpoint: 'https://push/1', toJSON: () => ({ endpoint: 'https://push/1', keys: { p256dh: 'k', auth: 'a' } }), unsubscribe: vi.fn(async () => true) }
  const pushManager = { getSubscription: vi.fn(async () => null as typeof sub | null), subscribe: vi.fn(async () => sub) }
  Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve({ pushManager }) }, configurable: true })
  vi.stubGlobal('PushManager', function () {})
  vi.stubGlobal('Notification', { permission: 'default', requestPermission: vi.fn(async () => 'granted') })
  return { sub, pushManager, ...(await import('./push')) }
}

describe('push', () => {
  it('senza chiave VAPID o senza PushManager (iPhone non installato): non supportato', async () => {
    const { pushSupportato, chiediPermesso } = await import('./push')
    expect(pushSupportato()).toBe(false)
    expect(await chiediPermesso()).toBe('denied')
  })

  it('iscrive il telefono e manda endpoint e chiavi al database', async () => {
    const { iscrivi, chiediPermesso, pushManager } = await conPush()
    expect(await chiediPermesso()).toBe('granted')
    const rpc = vi.fn(async () => ({ error: null }))
    await iscrivi(rpc)
    expect(pushManager.subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true }))
    expect(rpc).toHaveBeenCalledWith('iscrivi_push', { p_endpoint: 'https://push/1', p_p256dh: 'k', p_auth: 'a' })
  })

  it('disiscrive: toglie dal database e dal telefono', async () => {
    const { disiscrivi, pushManager, sub } = await conPush()
    pushManager.getSubscription.mockResolvedValue(sub)
    const rpc = vi.fn(async () => ({ error: null }))
    await disiscrivi(rpc)
    expect(rpc).toHaveBeenCalledWith('disiscrivi_push', { p_endpoint: 'https://push/1' })
    expect(sub.unsubscribe).toHaveBeenCalled()
  })

  it('rinnovo all\'apertura: con permesso dato e notifiche volute riscrive l\'iscrizione; altrimenti niente; mai errori', async () => {
    const { rinnovaIscrizione } = await conPush()
    const rpc = vi.fn(async () => ({ error: null }))
    await rinnovaIscrizione(true, rpc)
    expect(rpc).not.toHaveBeenCalled() // permesso ancora da chiedere: non si chiede fuori da un tocco
    vi.stubGlobal('Notification', { permission: 'granted' })
    await rinnovaIscrizione(false, rpc)
    expect(rpc).not.toHaveBeenCalled()
    await rinnovaIscrizione(true, rpc)
    expect(rpc).toHaveBeenCalledWith('iscrivi_push', expect.objectContaining({ p_endpoint: 'https://push/1' }))
    await expect(rinnovaIscrizione(true, async () => ({ error: { message: 'giù' } }))).resolves.toBeUndefined()
  })

  it('segnalaAscolto non fa mai esplodere niente', async () => {
    const { segnalaAscolto } = await import('./push')
    expect(() => segnalaAscolto(3.2, () => { throw new Error('niente rete') })).not.toThrow()
    const rpc = vi.fn(async () => ({ error: null }))
    segnalaAscolto(3.2, rpc)
    expect(rpc).toHaveBeenCalledWith('in_ascolto', { p_minuti: 4 })
  })

  it('stato delle notifiche su questo telefono, per "Il mio profilo"', async () => {
    const { statoNotifiche, pushManager, sub } = await conPush()
    expect(await statoNotifiche()).toBe('da-attivare')
    vi.stubGlobal('Notification', { permission: 'denied' })
    expect(await statoNotifiche()).toBe('negate')
    vi.stubGlobal('Notification', { permission: 'granted' })
    expect(await statoNotifiche()).toBe('non-iscritto')
    pushManager.getSubscription.mockResolvedValue(sub)
    expect(await statoNotifiche()).toBe('attive')
  })

  it('stato: browser senza notifiche (es. dentro WhatsApp o iPhone non installato)', async () => {
    const { statoNotifiche } = await import('./push')
    expect(await statoNotifiche()).toBe('non-supportate')
  })
})
