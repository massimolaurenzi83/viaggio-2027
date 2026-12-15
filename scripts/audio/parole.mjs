#!/usr/bin/env node
// Genera gli MP3 della pronuncia delle parole del giorno (da eseguire sull'HP, nella copia di lavoro).
//   node scripts/audio/parole.mjs [--forza]
// Scrive public/audio/parole/<id>.mp3 e public/audio/parole/indice.json (rifà solo ciò che è cambiato).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { daRigenerare, hashTesto } from './voce.mjs'
import { testoDaDire, voceParola } from './parole-voce.mjs'

const forza = process.argv.includes('--forza')
const parole = JSON.parse(readFileSync('src/contenuti/parole.json', 'utf8'))
const uscita = 'public/audio/parole'
mkdirSync(uscita, { recursive: true })
const fileIndice = join(uscita, 'indice.json')
const indice = existsSync(fileIndice) ? JSON.parse(readFileSync(fileIndice, 'utf8')) : {}
const wav = join(tmpdir(), `parola-${process.pid}.wav`)
const voci = process.env.PIPER_VOCI ?? `${process.env.HOME}/strumenti/piper-voci`
const piper = process.env.PIPER_BIN ?? `${process.env.HOME}/strumenti/piper-venv/bin/piper`

let fatti = 0
for (const p of parole) {
  const voce = voceParola(p.lingua), testo = testoDaDire(p), hash = hashTesto(testo, `piper:${voce}`)
  const file = join(uscita, `${p.id}.mp3`)
  if (!forza && existsSync(file) && !daRigenerare(indice, p.id, hash)) continue
  execFileSync(piper, ['--model', join(voci, `${voce}.onnx`), '--length-scale', '1.15', '--sentence-silence', '0.2', '--output-file', wav], { input: testo })
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-af', 'adelay=150', '-ac', '1', '-ar', '44100', '-b:a', '64k', file])
  const durata = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())
  indice[p.id] = { durata: Math.round(durata * 10) / 10, hash }
  fatti++
  console.log(`${p.id}: ${durata.toFixed(1)} s (${voce}) «${testo}»`)
}
rmSync(wav, { force: true })
writeFileSync(fileIndice, JSON.stringify(indice, null, 2) + '\n')
console.log(`Fatte ${fatti} su ${parole.length}.`)
