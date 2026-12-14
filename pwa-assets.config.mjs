// Icone dell'app da public/icona-1024.png (prima scripts/icona-png.mjs, poi npm run icone).
// L'icona ha già lo sfondo scuro fino ai bordi: niente margini bianchi su iPhone e Android.
import { defineConfig, minimal2023Preset as base } from '@vite-pwa/assets-generator/config'

const sfondo = { padding: 0, resizeOptions: { background: '#0A0712' } }

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...base,
    transparent: { ...base.transparent, padding: 0 },
    maskable: { ...base.maskable, ...sfondo },
    apple: { ...base.apple, ...sfondo },
  },
  images: ['public/icona-1024.png'], // disegnata da scripts/icona-png.mjs
})
