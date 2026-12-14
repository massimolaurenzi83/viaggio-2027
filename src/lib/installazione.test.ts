import { describe, it, expect, vi } from 'vitest'
import { creaInstallazione } from './installazione'

function eventoInstallazione(scelta: 'accepted' | 'dismissed') {
  const e = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: string }>
  }
  e.prompt = vi.fn(async () => {})
  e.userChoice = Promise.resolve({ outcome: scelta })
  return e
}

describe('creaInstallazione', () => {
  it('senza la proposta del browser non è disponibile', async () => {
    const inst = creaInstallazione(new EventTarget())
    expect(inst.disponibile()).toBe(false)
    expect(await inst.installa()).toBe('non-disponibile')
  })

  it('trattiene la proposta del browser e la apre al tocco', async () => {
    const target = new EventTarget()
    const inst = creaInstallazione(target)
    const avvisato = vi.fn()
    inst.iscriviti(avvisato)
    const e = eventoInstallazione('accepted')
    target.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(true)
    expect(inst.disponibile()).toBe(true)
    expect(avvisato).toHaveBeenCalled()
    expect(await inst.installa()).toBe('accettata')
    expect(e.prompt).toHaveBeenCalledOnce()
    expect(inst.disponibile()).toBe(false)
  })

  it('se la persona annulla restituisce rifiutata', async () => {
    const target = new EventTarget()
    const inst = creaInstallazione(target)
    target.dispatchEvent(eventoInstallazione('dismissed'))
    expect(await inst.installa()).toBe('rifiutata')
  })

  it("a installazione avvenuta non propone più l'installazione", () => {
    const target = new EventTarget()
    const inst = creaInstallazione(target)
    target.dispatchEvent(eventoInstallazione('accepted'))
    target.dispatchEvent(new Event('appinstalled'))
    expect(inst.disponibile()).toBe(false)
  })
})
