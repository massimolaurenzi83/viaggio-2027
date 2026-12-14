import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { verificaVariabili } from './src/lib/variabili'

export default defineConfig(({ mode }) => {
  verificaVariabili(mode, { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env })
  return {
  base: '/viaggio-2027/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Notifiche push: gestite da public/push-sw.js.
        importScripts: ['push-sw.js'],
        // Le foto dei luoghi non entrano nel pacchetto iniziale: si salvano quando si guardano (anche offline dopo).
        globIgnores: ['**/foto/**', '**/icona-1024.png'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/foto/'),
            handler: 'CacheFirst',
            options: { cacheName: 'foto', expiration: { maxEntries: 600 } },
          },
          {
            // Audioguide: dalla cache 'audio' (riempita anche dal tasto "Scarica per l'offline"); range per la barra di avanzamento.
            urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: { cacheName: 'audio', rangeRequests: true, cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 300 } },
          },
          {
            // Allegati delle prenotazioni: dalla rete quando c'è, altrimenti l'ultima copia (il token del link cambia: si ignora la query).
            urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/sign/allegati/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'allegati', matchOptions: { ignoreSearch: true }, expiration: { maxEntries: 100 }, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      includeAssets: ['icona.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'NYC × Mexico 2027',
        short_name: 'Viaggio 2027',
        lang: 'it',
        display: 'standalone',
        start_url: './#/',
        scope: './',
        background_color: '#0A0712',
        theme_color: '#0A0712',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}
})
