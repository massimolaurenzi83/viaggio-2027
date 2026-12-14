import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowRight, Download } from 'lucide-react'
import { ambienteCorrente } from '../lib/ambiente'
import { luoghiDi } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'
import TitoloGradiente from '../componenti/TitoloGradiente'

const PAESI: { paese: Paese; nome: string; sotto: string }[] = [
  { paese: 'ny', nome: 'New York', sotto: '4 giorni nella città che non dorme mai' },
  { paese: 'mx', nome: 'Messico', sotto: '10 giorni tra cenote, piramidi e Caraibi' },
]

/** Home: saluto, i due paesi del viaggio e promemoria di installazione. */
export default function Home({ nome }: { nome: string }) {
  const ambiente = ambienteCorrente()
  const daInstallare = !ambiente.installata && ambiente.os !== 'altro'
  return (
    <main className="min-h-dvh bg-notte px-6 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
      <TitoloGradiente className="text-6xl">NYC × Mexico</TitoloGradiente>
      <p className="mt-6 text-2xl font-semibold">Ciao {nome}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/60">Estate 2027 · 5 viaggiatori</p>
      {daInstallare && (
        <Link
          to="/installa"
          className="mt-8 flex items-center gap-3 rounded-2xl bg-superficie p-4 font-semibold ring-1 ring-fucsia/60"
        >
          <Download className="shrink-0 text-fucsia" aria-hidden /> Salva l'app sul telefono
        </Link>
      )}

      <div className="mt-8 flex flex-col gap-4">
        {PAESI.map(({ paese, nome: nomePaese, sotto }, i) => {
          const luoghi = luoghiDi(paese)
          const foto = luoghi.find((l) => l.categoria === 'luogo')?.foto[0] ?? luoghi[0]?.foto[0]
          return (
            <motion.div key={paese} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.12 }}>
              <Link to={`/luoghi/${paese}`} className="group relative block h-52 overflow-hidden rounded-3xl bg-superficie ring-1 ring-white/10">
                {foto && <img src={urlFoto(foto.file, true)} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-notte via-notte/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                  <div>
                    <h2 className="font-titolo text-5xl uppercase leading-none tracking-wide">{nomePaese}</h2>
                    <p className="mt-1 text-sm text-white/75">{sotto}</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-notte"><ArrowRight aria-hidden /></span>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>

      <Link to="/crediti" className="mt-10 block text-center text-xs text-white/40 underline">Crediti foto</Link>
    </main>
  )
}
