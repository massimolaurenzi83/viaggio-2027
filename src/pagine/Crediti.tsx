import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'

/** Autori e licenze di tutte le foto (Wikimedia Commons). */
export default function Crediti() {
  const conFoto = LUOGHI.filter((l) => l.foto.length > 0)
  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-5xl">Crediti foto</TitoloGradiente>
      <p className="mt-4 text-sm text-white/70">
        Tutte le foto vengono da Wikimedia Commons, con licenze libere. Grazie agli autori.
      </p>
      {conFoto.map((l) => (
        <section key={l.slug} className="mt-8">
          <h2 className="font-semibold">{l.nome}</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {l.foto.map((f, i) => (
              <li key={f.file}>
                <a href={f.fonte} target="_blank" rel="noreferrer" className="text-white/70 underline decoration-white/30">
                  Foto {i + 1}: {f.autore} · {f.licenza}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Pagina>
  )
}
