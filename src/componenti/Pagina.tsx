import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

/** Contenitore di pagina con la transizione d'ingresso (opacità e leggero scorrimento). */
export default function Pagina({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`min-h-dvh bg-notte px-6 pb-10 pt-[max(3rem,env(safe-area-inset-top))] ${className}`}
    >
      {children}
    </motion.main>
  )
}
