// Disegna public/icona.svg in PNG 1024×1024 (public/icona-1024.png) con un Chromium vero:
// il generatore delle icone non sa disegnare il testo sul cerchio, Chromium sì, e con il carattere Anton dell'app.
// Si esegue sull'HP: bash scripts/hp.sh "PLAYWRIGHT_CORE=~/strumenti/scatti/node_modules/playwright-core/index.js node scripts/icona-png.mjs"
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const anton = readFileSync(require.resolve('@fontsource/anton/files/anton-latin-400-normal.woff2')).toString('base64')
const svg = readFileSync('public/icona.svg', 'utf8').replace('<svg ', '<svg width="1024" height="1024" ')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
await page.setContent(`<style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${anton})}
html,body{margin:0;background:#0A0712}</style>${svg}`)
await page.evaluate(() => document.fonts.ready)
await page.locator('svg').screenshot({ path: 'public/icona-1024.png' })
await browser.close()
console.log('public/icona-1024.png pronta')
