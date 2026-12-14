// Foglio provini: le foto piccole dei luoghi indicati, una riga per luogo, per controllarle a occhio.
// Sull'HP: node scripts/contenuti/provino.mjs <slug> [slug ...]   -> /tmp/provino.jpg
import { existsSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

const L = 300, A = 200, ETICHETTA = 28, PER_RIGA = 3
const slugs = process.argv.slice(2)
const pezzi = []
let y = 0
for (const slug of slugs) {
  const luogo = JSON.parse(readFileSync(`src/contenuti/luoghi/${slug}.json`, 'utf8'))
  const testo = `${slug} (${luogo.foto?.length ?? 0} foto)`.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  pezzi.push({
    input: Buffer.from(`<svg width="${L * PER_RIGA}" height="${ETICHETTA}"><text x="6" y="20" font-family="DejaVu Sans" font-size="18" fill="#fff">${testo}</text></svg>`),
    left: 0, top: y,
  })
  y += ETICHETTA
  for (const [i, f] of (luogo.foto ?? []).slice(0, PER_RIGA).entries()) {
    const file = `public/${f.file.replace(/\.webp$/, '-piccola.webp')}`
    if (!existsSync(file)) continue
    pezzi.push({ input: await sharp(file).resize(L, A, { fit: 'cover' }).toBuffer(), left: i * L, top: y })
  }
  y += A + 6
}
await sharp({ create: { width: L * PER_RIGA, height: Math.max(y, 1), channels: 3, background: '#0A0712' } })
  .composite(pezzi).jpeg({ quality: 70 }).toFile('/tmp/provino.jpg')
console.log('/tmp/provino.jpg pronto')
