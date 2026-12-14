import { describe, it, expect } from 'vitest'
import { rilevaAmbiente } from './ambiente'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const CHROME_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'
const WHATSAPP = 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 WhatsApp/2.24.25.78'

describe('rilevaAmbiente', () => {
  it('iPhone Safari non installata', () => {
    expect(rilevaAmbiente(IPHONE, false)).toEqual({ os: 'ios', installata: false, browserInterno: false, altroBrowserIos: false })
  })
  it("Chrome su iPhone non può installare l'app come app", () => {
    expect(rilevaAmbiente(CHROME_IPHONE, false)).toMatchObject({ os: 'ios', altroBrowserIos: true })
    expect(rilevaAmbiente(ANDROID, false).altroBrowserIos).toBe(false)
  })
  it('Android Chrome', () => {
    expect(rilevaAmbiente(ANDROID, false).os).toBe('android')
  })
  it('browser interno di WhatsApp', () => {
    expect(rilevaAmbiente(WHATSAPP, false).browserInterno).toBe(true)
  })
  it('app installata', () => {
    expect(rilevaAmbiente(IPHONE, true).installata).toBe(true)
  })
  it('iPad che si presenta come Mac non è riconosciuto come iOS', () => {
    expect(rilevaAmbiente('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', false).os).toBe('altro')
  })
})
