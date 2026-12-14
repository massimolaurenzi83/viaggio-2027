// Screenshot delle pagine dell'app a misura di telefono (375 px), con un Chromium vero. Si esegue sull'HP:
//   bash scripts/hp.sh "INVITO=<codice> PLAYWRIGHT_CORE=~/strumenti/scatti/node_modules/playwright-core/index.js \
//     VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node scripts/scatti.mjs /luoghi/mx /luogo/chichen-itza"
// Avvia il server di sviluppo, entra con il codice d'invito (mai scritto nel repo) e salva /tmp/scatti/<pagina>.png.
// Senza database: VITE_DEMO=1 node scripts/scatti.mjs /vota/ny …  (dati finti in memoria, nessun codice).
import { mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const pagine = process.argv.slice(2)
const demo = process.env.VITE_DEMO === '1'
if ((!process.env.INVITO && !demo) || !pagine.length) {
  console.error('Servono INVITO=<codice> e almeno una pagina, es. /luogo/chichen-itza')
  process.exit(1)
}

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' })
await server.listen()
const base = 'http://localhost:5199/viaggio-2027/'
rmSync('/tmp/scatti', { recursive: true, force: true })
mkdirSync('/tmp/scatti', { recursive: true })

const browser = await chromium.launch()
// Viewport da telefono ma user agent da computer: così l'app non chiede di installarsi.
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.error('errore nella pagina:', e.message))
if (!demo) {
  await page.goto(`${base}#/invito/${process.env.INVITO}`)
  await page.waitForURL((u) => u.hash === '#/', { timeout: 20000 })
}

for (const p of pagine) {
  await page.goto(`${base}#${p}`)
  await page.waitForTimeout(demo ? 1500 : 800)
  // Scorre fino in fondo per far caricare le immagini "lazy", poi torna su.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) }
    window.scrollTo(0, 0)
  })
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(600)
  const nome = p.replace(/^\//, '').replace(/[^a-z0-9-]+/gi, '_') || 'home'
  await page.screenshot({ path: `/tmp/scatti/${nome}.png`, fullPage: true })
  console.log(`/tmp/scatti/${nome}.png`)
}
await browser.close()
await server.close()
