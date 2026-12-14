// Gestione delle notifiche push nel service worker (caricato da workbox con importScripts).
self.addEventListener('push', (evento) => {
  let d = {}
  try { d = evento.data ? evento.data.json() : {} } catch { d = { testo: evento.data && evento.data.text() } }
  evento.waitUntil(self.registration.showNotification(d.titolo || 'Viaggio 2027', {
    body: d.testo || '',
    icon: 'pwa-192x192.png',
    badge: 'pwa-64x64.png',
    tag: d.tag || undefined,
    data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const destinazione = new URL(`./#${(evento.notification.data && evento.notification.data.url) || '/'}`, self.registration.scope).href
  evento.waitUntil((async () => {
    const finestre = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const f of finestre) {
      if (f.url.startsWith(self.registration.scope)) { await f.focus(); return f.navigate(destinazione) }
    }
    return self.clients.openWindow(destinazione)
  })())
})
