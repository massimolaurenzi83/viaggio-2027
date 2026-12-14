import type { ReactNode } from 'react'

type Props = { children: ReactNode; className?: string; livello?: 1 | 2 }

/** Titolo grande in Anton maiuscolo con il gradiente tramonto dello stile Cinema/pop. */
export default function TitoloGradiente({ children, className = '', livello = 1 }: Props) {
  const Tag = livello === 1 ? 'h1' : 'h2'
  return (
    <Tag className={`gradiente-tramonto font-titolo uppercase pt-[0.12em] leading-[1] tracking-wide ${className}`}>
      {children}
    </Tag>
  )
}
