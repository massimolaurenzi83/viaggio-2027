#!/usr/bin/env node
// Genera gli MP3 delle audioguide (da eseguire sull'HP, nella copia di lavoro).
//   node scripts/audio/genera.mjs --motore piper|azure|elevenlabs --voce <voce> [--slug x] [--versione classica|express] [--campione] [--forza]
// Senza --campione scrive public/audio/<slug>-<versione>.mp3 e aggiorna public/audio/indice.json (rifà solo ciò che è cambiato).
// Con --campione scrive docs/campioni-voce/<slug>-<versione>-<motore>-<voce>.mp3 (per far scegliere la voce).
// Chiavi solo come variabili d'ambiente temporanee: AZURE_TTS_KEY (+ AZURE_TTS_REGIONE), ELEVENLABS_KEY. Mai su disco.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { daRigenerare, hashTesto, pezzi, ssml } from './voce.mjs'

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1] }
const flag = (n) => process.argv.includes(`--${n}`)
const motore = arg('motore'), voce = arg('voce')
if (!['piper', 'azure', 'elevenlabs'].includes(motore) || !voce) { console.error('Uso: --motore piper|azure|elevenlabs --voce <voce>'); process.exit(1) }

const cartellaTesti = 'src/contenuti/audioguide'
const slugs = arg('slug') ? [arg('slug')] : readdirSync(cartellaTesti).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
const versioni = arg('versione') ? [arg('versione')] : ['classica', 'express']
const campione = flag('campione')
const uscita = campione ? 'docs/campioni-voce' : 'public/audio'
mkdirSync(uscita, { recursive: true })
const fileIndice = join(uscita, 'indice.json')
const indice = !campione && existsSync(fileIndice) ? JSON.parse(readFileSync(fileIndice, 'utf8')) : {}
const tmp = join(tmpdir(), `audioguide-${process.pid}`)
mkdirSync(tmp, { recursive: true })

const mp3 = (entrata, file) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', entrata, '-ac', '1', '-ar', '44100', '-b:a', '64k', file])
const durata = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())

async function sintetizza(testo, file) {
  if (motore === 'piper') {
    const modello = join(process.env.PIPER_VOCI ?? `${process.env.HOME}/strumenti/piper-voci`, `${voce}.onnx`)
    const wav = join(tmp, 'p.wav')
    execFileSync(process.env.PIPER_BIN ?? `${process.env.HOME}/strumenti/piper-venv/bin/piper`, ['--model', modello, '--sentence-silence', '0.4', '--length-scale', '1.08', '--output-file', wav], { input: testo.replace(/\s+/g, ' ') })
    return mp3(wav, file)
  }
  const parti = []
  for (const [i, p] of pezzi(testo, motore === 'azure' ? 6000 : 4500).entries()) {
    let r
    if (motore === 'azure') {
      const regione = process.env.AZURE_TTS_REGIONE ?? 'westeurope'
      r = await fetch(`https://${regione}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': process.env.AZURE_TTS_KEY ?? '', 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'audioguide' },
        body: ssml(p, voce),
      })
    } else {
      r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voce}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': process.env.ELEVENLABS_KEY ?? '', 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: p, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2 } }),
      })
    }
    if (!r.ok) throw new Error(`${motore}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
    const f = join(tmp, `parte-${i}.mp3`)
    writeFileSync(f, Buffer.from(await r.arrayBuffer()))
    parti.push(f)
  }
  if (parti.length === 1) return mp3(parti[0], file)
  const lista = join(tmp, 'lista.txt')
  writeFileSync(lista, parti.map((f) => `file '${f}'`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-ac', '1', '-ar', '44100', '-b:a', '64k', file])
}

let fatti = 0
for (const slug of slugs) {
  const testi = JSON.parse(readFileSync(join(cartellaTesti, `${slug}.json`), 'utf8'))
  for (const v of versioni) {
    const testo = testi[v]?.testo
    if (!testo) continue
    const chiave = `${slug}-${v}`
    const hash = hashTesto(testo, `${motore}:${voce}`)
    if (!campione && !flag('forza') && !daRigenerare(indice, chiave, hash)) continue
    const file = join(uscita, campione ? `${chiave}-${motore}-${voce.replace(/[^\w-]/g, '')}.mp3` : `${chiave}.mp3`)
    await sintetizza(testo, file)
    if (!campione) indice[chiave] = { durata: Math.round(durata(file)), hash }
    console.log(`${file}  ${Math.round(durata(file))} s`)
    fatti++
  }
}
if (!campione) writeFileSync(fileIndice, JSON.stringify(indice, null, 2) + '\n')
rmSync(tmp, { recursive: true, force: true })
console.log(`Fatto: ${fatti} file.`)
