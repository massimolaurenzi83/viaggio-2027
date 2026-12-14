import { Camera, Compass, Heart, Map, Music, Palmtree, Plane, Sparkles, Star, Sun, Ticket, Waves, type LucideIcon } from 'lucide-react'

export const AVATAR: Record<string, { icona: LucideIcon; nome: string }> = {
  plane: { icona: Plane, nome: 'Aereo' },
  palmtree: { icona: Palmtree, nome: 'Palma' },
  camera: { icona: Camera, nome: 'Macchina fotografica' },
  music: { icona: Music, nome: 'Musica' },
  sun: { icona: Sun, nome: 'Sole' },
  waves: { icona: Waves, nome: 'Onde' },
  compass: { icona: Compass, nome: 'Bussola' },
  map: { icona: Map, nome: 'Mappa' },
  ticket: { icona: Ticket, nome: 'Biglietto' },
  star: { icona: Star, nome: 'Stella' },
  heart: { icona: Heart, nome: 'Cuore' },
  sparkles: { icona: Sparkles, nome: 'Scintille' },
}

export const COLORI = ['#FF4FA0', '#FFB13B', '#28E0C8', '#8A5CFF', '#FF7A3D', '#3DA9FF', '#7CDB4A', '#FF5A5A']

/** Cerchio colorato con l'icona scelta in "Chi sei"; senza icona mostra l'iniziale del nome. */
export default function Avatar({ avatar, colore, nome, dimensione = 40, className = '' }: {
  avatar: string | null; colore: string; nome: string; dimensione?: number; className?: string
}) {
  const Icona = avatar ? AVATAR[avatar]?.icona : undefined
  return (
    <span
      role="img"
      aria-label={nome}
      className={`inline-grid shrink-0 place-items-center rounded-full font-titolo text-notte ${className}`}
      style={{ width: dimensione, height: dimensione, background: colore, fontSize: dimensione * 0.5 }}
    >
      {Icona ? <Icona size={dimensione * 0.55} strokeWidth={2.2} aria-hidden /> : nome.slice(0, 1).toUpperCase()}
    </span>
  )
}
